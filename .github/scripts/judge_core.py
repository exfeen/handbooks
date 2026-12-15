"""Runs a solution against a problem's tests, one case per top-level
statement that contains an assert. Same code runs in Pyodide and CPython."""
import ast, io, sys, time, traceback

def _short(s, n=400):
    return s if len(s) <= n else s[: n - 1] + "…"

def _err(e, user_file="<your code>"):
    tb = traceback.extract_tb(e.__traceback__)
    line = next((f.lineno for f in reversed(tb) if f.filename == user_file), None)
    if isinstance(e, SyntaxError) and e.filename == user_file:
        line = e.lineno
    msg = "".join(traceback.format_exception_only(type(e), e)).strip().splitlines()[-1]
    return {"type": type(e).__name__, "msg": _short(msg), "line": line}

def _is_case(node):
    # A helper function or class that asserts inside is setup, not a case.
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
        return False
    return any(isinstance(n, ast.Assert) for n in ast.walk(node))

def judge(user_code, test_code, stdin=""):
    g = {"__name__": "__main__"}
    out = io.StringIO()
    old = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(stdin)
    t_start = time.perf_counter()
    cases, verdict, error = [], "Accepted", None
    try:
        try:
            exec(compile(user_code, "<your code>", "exec"), g)
        except SyntaxError as e:
            return {"verdict": "Compile Error", "error": _err(e), "cases": [], "stdout": out.getvalue()}
        except Exception as e:
            return {"verdict": "Runtime Error", "error": _err(e), "cases": [], "stdout": out.getvalue()}
        tree = ast.parse(test_code)
        pending_setup_error = None
        for node in tree.body:
            src = ast.get_source_segment(test_code, node) or ""
            if not _is_case(node):
                try:
                    exec(compile(ast.Module([node], []), "<test>", "exec"), g)
                except Exception as e:
                    pending_setup_error = e
                continue
            info = {"n": len(cases) + 1, "src": _short(src)}
            t0 = time.perf_counter()
            try:
                if pending_setup_error:
                    raise pending_setup_error
                t = node.test if isinstance(node, ast.Assert) else None
                if isinstance(t, ast.Compare) and len(t.ops) == 1 and isinstance(t.ops[0], ast.Eq):
                    info["call"] = _short(ast.get_source_segment(test_code, t.left) or "")
                    got = eval(compile(ast.Expression(t.left), "<test>", "eval"), g)
                    exp = eval(compile(ast.Expression(t.comparators[0]), "<test>", "eval"), g)
                    info["got"], info["exp"] = _short(repr(got)), _short(repr(exp))
                    if isinstance(got, str) and isinstance(exp, str) and "\n" in exp:
                        info["got_text"], info["exp_text"] = _short(got, 2000), _short(exp, 2000)
                    info["status"] = "pass" if got == exp else "fail"
                else:
                    exec(compile(ast.Module([node], []), "<test>", "exec"), g)
                    info["status"] = "pass"
            except AssertionError:
                info["status"] = "fail"
            except Exception as e:
                info["status"], info["error"] = "error", _err(e)
            pending_setup_error = None
            info["ms"] = round((time.perf_counter() - t0) * 1000, 1)
            cases.append(info)
            if info["status"] != "pass" and verdict == "Accepted":
                verdict = "Wrong Answer" if info["status"] == "fail" else "Runtime Error"
                error = info.get("error")
    finally:
        sys.stdout, sys.stdin = old
    return {"verdict": verdict, "error": error, "cases": cases, "stdout": _short(out.getvalue(), 4000),
            "ms": round((time.perf_counter() - t_start) * 1000, 1)}

def run(user_code, prelude, sample, stdin=""):
    """Run mode: your code, the hidden helpers, then the editable sample."""
    g = {"__name__": "__main__"}
    out = io.StringIO()
    old = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(stdin)
    t0 = time.perf_counter()
    err = None
    try:
        exec(compile(user_code, "<your code>", "exec"), g)
        if prelude:
            exec(compile(prelude, "<helpers>", "exec"), g)
        if sample:
            exec(compile(sample, "<sample>", "exec"), g)
    except BaseException as e:
        err = _err(e) if not isinstance(e, SyntaxError) or e.filename != "<sample>" else _err(e, "<sample>")
    finally:
        sys.stdout, sys.stdin = old
    return {"stdout": _short(out.getvalue(), 8000), "error": err, "ms": round((time.perf_counter() - t0) * 1000, 1)}


def _norm(s):
    lines = [l.rstrip() for l in str(s).split("\n")]
    while lines and not lines[-1]:
        lines.pop()
    while lines and not lines[0]:
        lines.pop(0)
    return "\n".join(lines)

def _matches(got, has_value, printed, exp, g):
    """Expected can be a Python value (5, [1, 2], "abc", True) or plain text.
    A call that returns nothing is compared by what it printed."""
    try:
        val, is_value = eval(exp, g), True
    except Exception:
        val, is_value = None, False
    if is_value and has_value and got is not None:
        try:
            if isinstance(got, float) or isinstance(val, float):
                import math
                if isinstance(got, (int, float)) and isinstance(val, (int, float)):
                    return math.isclose(got, val, rel_tol=1e-9, abs_tol=1e-9)
            if got == val:
                return True
        except Exception:
            pass
    if got is None and printed.strip():
        return _norm(printed) == _norm(exp)
    text = got if isinstance(got, str) else repr(got)
    return _norm(text) == _norm(exp)

def try_cases(user_code, prelude, setup, cases, stdin=""):
    """Run mode: your code, then each of your test cases in order, sharing
    one namespace. A case is code whose last line is the value to check;
    an empty expected just shows the result."""
    g = {"__name__": "__main__"}
    out = io.StringIO()
    old = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(stdin)
    t0 = time.perf_counter()
    err, results = None, []
    try:
        try:
            exec(compile(user_code, "<your code>", "exec"), g)
            if prelude:
                exec(compile(prelude, "<helpers>", "exec"), g)
        except BaseException as e:
            err = _err(e)
        else:
            if setup and setup.strip():
                try:
                    exec(compile(setup, "<setup>", "exec"), g)
                except BaseException as e:
                    err = _err(e)
                    err["where"] = "setup"
            for i, c in enumerate(cases if err is None else []):
                call = (c.get("call") or "").strip()
                exp = c.get("exp") or ""
                if not call:
                    continue
                info = {"n": i + 1, "call": _short(call, 2000)}
                buf = io.StringIO()
                sys.stdout = buf
                c0 = time.perf_counter()
                try:
                    tree = ast.parse(call, "<case>")
                    last = tree.body.pop() if tree.body and isinstance(tree.body[-1], ast.Expr) else None
                    exec(compile(tree, "<case>", "exec"), g)
                    got = eval(compile(ast.Expression(last.value), "<case>", "eval"), g) if last else None
                    printed = buf.getvalue()
                    info["printed"] = _short(printed, 4000)
                    if last is not None and not (got is None and printed):
                        info["got"] = _short(got if isinstance(got, str) and "\n" in got else repr(got), 4000)
                    if exp.strip():
                        info["exp"] = _short(exp, 4000)
                        info["status"] = "pass" if _matches(got, last is not None, printed, exp, g) else "fail"
                    else:
                        info["status"] = "ran"
                except BaseException as e:
                    info["printed"] = _short(buf.getvalue(), 4000)
                    info["status"], info["error"] = "error", _err(e)
                    if exp.strip():
                        info["exp"] = _short(exp, 4000)
                finally:
                    sys.stdout = out
                info["ms"] = round((time.perf_counter() - c0) * 1000, 1)
                results.append(info)
    finally:
        sys.stdout, sys.stdin = old
    return {"stdout": _short(out.getvalue(), 8000), "error": err, "cases": results,
            "ms": round((time.perf_counter() - t0) * 1000, 1)}


import json as _json

def judge_json(code, test, stdin=""):
    return _json.dumps(judge(code, test, stdin))

def run_json(code, prelude, sample, stdin=""):
    return _json.dumps(run(code, prelude, sample, stdin))

def cases_json(code, prelude, setup, cases_text, stdin=""):
    return _json.dumps(try_cases(code, prelude, setup, _json.loads(cases_text), stdin))
