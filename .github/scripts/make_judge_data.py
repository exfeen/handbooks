#!/usr/bin/env python3
"""Judge data for the practice runner, one entry per DSA Sheet problem.

For each problem it takes the last (best) approach and makes:
  starter  the function or class signatures the tests call, bodies empty
  tests    the hidden tests Submit runs
  prelude  helper code the tests define (TreeNode, build, ...), run before your cases
  sample   setup code plus 2 or 3 editable cases {call, exp} for Run
  bench    builds inputs of growing size, for measuring time and space
  best     the stated time and space of that approach

Every reference solution must be Accepted, every starter must compile and
every sample case must pass with the reference. Prints the JSON to stdout
and any problems to stderr (exit code 1).

Called by build_python_sheet.py in its own process:
    python3 -I .github/scripts/make_judge_data.py content/python-sheet
"""
import ast
import copy
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from judge_core import judge, try_cases, _is_case  # noqa: E402


def stub(node):
    node = copy.deepcopy(node)
    node.decorator_list = []
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        node.returns = None
        for a in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
            a.annotation = None
        if node.args.vararg: node.args.vararg.annotation = None
        if node.args.kwarg: node.args.kwarg.annotation = None
        node.body = [ast.Pass()]
    else:  # class: keep method signatures only
        body = [stub(n) for n in node.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))
                and (n.name == "__init__" or not n.name.startswith("_"))]
        node.body = body or [ast.Pass()]
    return node

def starter(code, test):
    tree = ast.parse(code)
    used = {n.id for n in ast.walk(ast.parse(test)) if isinstance(n, ast.Name)}
    parts = []
    for n in tree.body:
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and n.name in used:
            parts.append(ast.unparse(stub(n)))
        elif isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id in used for t in n.targets):
            parts.append(ast.unparse(n))
    s = "\n\n\n".join(parts)
    import re
    return re.sub(r"(?m)^( +)pass$", r"\1# Write your solution here.\n\1pass", s) + "\n"

def split_test(test, starter_src):
    """Hidden helpers (prelude) plus up to three sample cases the learner can
    edit: setup lines before the first case, then {call, exp} pairs. Lines
    between cases join the next case's call, so class problems keep their order."""
    import re
    tree = ast.parse(test)
    printer = None
    if "redirect_stdout" in test:
        names = [n.name for n in ast.parse(starter_src).body if isinstance(n, ast.FunctionDef)]
        printer = names[0] if len(names) == 1 else None
    prelude, setup, cases, pending = [], [], [], []
    seen_case = False
    for node in tree.body:
        if len(cases) >= 3:
            break
        src = ast.get_source_segment(test, node) or ""
        if not _is_case(node):
            if isinstance(node, (ast.FunctionDef, ast.ClassDef, ast.Import, ast.ImportFrom)):
                prelude.append(src)
            elif (len(src) < 700 and "random" not in src
                  and not (isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id.startswith("_") for t in node.targets))):
                (pending if seen_case else setup).append(src)
            continue
        seen_case = True
        t = node.test if isinstance(node, ast.Assert) else None
        if t is None:
            pending = []
            continue
        left = right = None
        if isinstance(t, ast.Compare) and len(t.ops) == 1 and isinstance(t.ops[0], (ast.Eq, ast.Is)):
            left = ast.get_source_segment(test, t.left); right = ast.get_source_segment(test, t.comparators[0])
        elif isinstance(t, ast.Call):
            left, right = ast.get_source_segment(test, t), "True"
        elif isinstance(t, ast.UnaryOp) and isinstance(t.op, ast.Not) and isinstance(t.operand, ast.Call):
            left, right = ast.get_source_segment(test, t.operand), "False"
        elif (isinstance(t, ast.BoolOp) and isinstance(t.op, ast.And) and all(
                isinstance(v, ast.Compare) and len(v.ops) == 1 and isinstance(v.ops[0], ast.Eq) for v in t.values)):
            # assert a == x and b == y  ->  (a, b) expected (x, y)
            left = "(" + ", ".join(ast.get_source_segment(test, v.left) for v in t.values) + ")"
            right = "(" + ", ".join(ast.get_source_segment(test, v.comparators[0]) for v in t.values) + ")"
        m = re.match(r"^run\((.*)\)$", left or "") if printer else None
        if m:
            cases.append({"call": "\n".join(pending + [f"{printer}({m.group(1)})"]), "exp": None})
        elif left and right and len(left) < 160 and len(right) < 160 and "\n" not in left + right:
            cases.append({"call": "\n".join(pending + [left]), "exp": right})
        pending = []
    if not cases:
        # Tests that only call a checker, like check([3, 1, 2]): those calls
        # become cases with no expected value (a wrong answer raises).
        setup = []
        for node in tree.body:
            if isinstance(node, (ast.FunctionDef, ast.ClassDef, ast.Import, ast.ImportFrom)):
                continue
            src = ast.get_source_segment(test, node) or ""
            if "random" in src or len(src) > 700:
                break
            if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
                cases.append({"call": src, "exp": ""})
                if len(cases) == 3:
                    break
            elif not cases:
                setup.append(src)
            else:
                break
    return "\n\n".join(prelude), {"setup": "\n".join(setup), "cases": cases}


def main():
    data, problems = {}, []
    for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.json"))):
        with open(f, encoding="utf-8") as fh:
            sec = json.load(fh)
        for b in sec["blocks"]:
            if b["t"] != "drill":
                continue
            a = b["approaches"][-1]
            key = f'{sec["id"]}|drill|{b["title"]}'
            st = starter(a["code"], a["test"])
            prelude, sample = split_test(a["test"], st)
            # Printing problems: the expected picture is what the reference prints.
            ref = try_cases(a["code"], prelude, sample["setup"], [dict(x, exp=x["exp"] or "") for x in sample["cases"]])
            for x, r in zip(sample["cases"], ref["cases"]):
                if x["exp"] is None:
                    x["exp"] = r.get("printed", "").rstrip("\n")
            ref = try_cases(a["code"], prelude, sample["setup"], sample["cases"])
            # Keep the cases up to the first one the reference can't pass
            # (it leaned on a line left out of the sample).
            good = 0
            for r in ref["cases"]:
                if r["status"] not in ("pass", "ran"):
                    break
                good += 1
            sample["cases"] = sample["cases"][:good]
            data[key] = {"starter": st, "tests": a["test"], "prelude": prelude, "sample": sample,
                         "best": [a["time"], a["space"]]}
            if b.get("bench"):
                data[key]["bench"] = b["bench"]
            ok = judge(a["code"], a["test"])
            empty = judge(st, a["test"])
            if ok["verdict"] != "Accepted":
                problems.append(f"{key}: reference solution gets {ok['verdict']} {ok.get('error') or ''}")
            if empty["verdict"] == "Compile Error":
                problems.append(f"{key}: starter code does not compile")
            if ref["error"] or not sample["cases"]:
                problems.append(f"{key}: no sample case passes with the reference {ref['error'] or ''}")
    sys.stdout.write(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    for p in problems:
        print(p, file=sys.stderr)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
