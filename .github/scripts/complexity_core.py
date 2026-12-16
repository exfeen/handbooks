"""Measures how a program's work and memory grow with its input.

The learner's code is rewritten so that every loop turn, call and recursive
step adds to a counter, and so that built-in operations add what they really
cost (a slice of k items adds k, sorting n items adds n log n, `x in a_list`
adds the items looked at). The program then runs on inputs of growing size and
the counts are matched against the usual growth classes. Counting steps instead
of reading a clock gives the same answer on every machine. Memory is the peak
allocated during the run, not counting the input, plus the recursion depth.

Same code runs in Pyodide and CPython.
"""
import ast, bisect, collections, copy, functools, heapq, inspect, io, itertools, math, random, sys, time, tracemalloc

STEP_LIMIT = 400_000      # steps in one run
TOTAL_STEPS = 1_500_000   # steps for growing one size
SECONDS = 15.0            # wall time, only as a last resort: results must not depend on speed
TOP_BYTES = 3_000_000     # stop growing once a run needs this much
TOP_SIZE = 8192           # largest input that has to be built
TOP_VALUE = 1 << 17       # largest input when it costs next to nothing
TOLERANCE = 0.05


class _Budget(BaseException):
    """The run used up its steps. Not an Exception, so user code rarely catches it."""


# ---------------------------------------------------------------- counting

class _Meter:
    def __init__(self):
        self.steps = self.depth = self.deepest = 0
        self.huge = False      # a number past 128 bits turned up
        self.sieve = False     # the code steps through multiples, the one place n log log n comes from
        self.limit = STEP_LIMIT

    def add(self, k):
        self.steps += k
        if self.steps > self.limit:
            raise _Budget


_m = _Meter()
_HUGE = 1 << 128
_SEQ = (list, tuple, str, bytes, bytearray)
_SEQ_SET = frozenset(_SEQ)
_SIZED = frozenset(_SEQ + (set, frozenset, dict, collections.deque, collections.Counter,
                           collections.defaultdict, collections.OrderedDict))


def _tick():
    _m.steps += 1
    if _m.steps > _m.limit:
        raise _Budget


def _enter():
    _m.steps += 1
    _m.depth += 1
    if _m.depth > _m.deepest:
        _m.deepest = _m.depth
    if _m.steps > _m.limit:
        raise _Budget


def _leave():
    _m.depth -= 1


def _counted(it, per=1):
    for x in it:
        _m.add(per)
        yield x


def _eat(x):
    """An argument that will be read to the end: add its length, or count it as it is read."""
    try:
        _m.add(len(x))
        return x
    except TypeError:
        return _counted(x) if hasattr(x, "__iter__") else x


def _made(r):
    """A value just built by copying: a slice, a concatenation, an unpacking."""
    if r.__class__ in _SIZED:
        _m.add(len(r))
    elif r.__class__ is int and r > _HUGE:
        _m.huge = True
    return r


def _log(n):
    return max(n, 1).bit_length()


def _contains(x, box, flip=False):
    found = x in box
    c = box.__class__
    if c is str or c is bytes or c is bytearray:
        _m.add(len(box))
    elif c is list or c is tuple or c is collections.deque:
        _m.add(len(box) if not found else next(i for i, v in enumerate(box) if v is x or v == x) + 1)
    else:
        _m.add(1)
    return found is not flip


def _compare(a, b, op):
    c = a.__class__
    if c in _SEQ_SET and b.__class__ is c and len(a) > 1 and (len(a) == len(b) or op not in ("==", "!=")):
        if c is str or a == b:
            # Text stops at the first difference, as lists do.
            same = len(a) if a == b else next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), 0) + 1
        else:
            same = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), 0) + 1
        _m.add(same)
    elif c is b.__class__ and c in _SIZED and c not in _SEQ_SET and len(a) == len(b):
        _m.add(len(a))
    return _OPS[op](a, b)


_OPS = {"==": lambda a, b: a == b, "!=": lambda a, b: a != b, "<": lambda a, b: a < b,
        "<=": lambda a, b: a <= b, ">": lambda a, b: a > b, ">=": lambda a, b: a >= b,
        "&": lambda a, b: a & b, "-": lambda a, b: a - b}


def _setop(a, b, op):
    if a.__class__ in _SIZED:
        _m.add(min(len(a), len(b)) if op == "&" else len(a))
    return _OPS[op](a, b)


def _grow(target, value):
    """The right side of `target += value`."""
    c = target.__class__
    if c is int:
        if target > _HUGE:
            _m.huge = True
        return value
    if c is str or c is tuple or c is bytes:
        _m.add(len(target) + len(value))
    elif c is list or c is collections.deque or c is bytearray:
        return _eat(value)
    elif c in _SIZED and value.__class__ in _SIZED:
        _m.add(len(value))
    return value


def _delete(box, at=None):
    if box.__class__ is list or box.__class__ is bytearray:
        if at.__class__ is int:
            _m.add(len(box) - at if at >= 0 else -at)
        else:
            _m.add(len(box))


# What built-in functions cost. Each entry may change the arguments (to count
# a lazy one as it is read) and returns (args, extra cost after the call).

def _sorting(r):
    """n log n comparisons; comparing two texts reads their shared start."""
    each = 1
    if len(r) > 1 and r[0].__class__ is str:
        shared = 0
        for x, y in zip(r, r[1:]):
            if x == y:
                shared += len(x)
            else:
                for p, q in zip(x, y):
                    if p != q:
                        break
                    shared += 1
        each += shared // len(r)
    _m.add(len(r) * _log(len(r) - 1) * each)


def _c_sort(a, k):
    return (_eat(a[0]),) + a[1:], _sorting


def _c_first(a, k):
    return ((_eat(a[0]),) + a[1:], None) if a else (a, None)


def _c_minmax(a, k):
    if len(a) == 1:
        return _c_first(a, k)
    _m.add(len(a))
    return a, None


def _c_lazy_first(a, k):      # any, all: may stop early
    return (_counted(a[0]),), None


def _c_second(a, k):
    return (a[0], _eat(a[1])) + a[2:], None


def _c_result(a, k):
    return a, _made


def _c_print(a, k):
    for x in a:
        _m.add(len(x) if x.__class__ in _SIZED else 1)
    # The text print makes is thrown away at once: don't count it as the program's memory.
    return tuple(x for x in a if x.__class__ not in _SIZED), None


def _c_int(a, k):
    if a and a[0].__class__ is str:
        _m.add(len(a[0]))
    return a, None


def _c_zip(a, k):
    return a, None


def _through(f):
    """map(list, rows) calls `list` from C: send it through the counter."""
    try:
        costly = f in _COST
    except TypeError:
        costly = False
    return (lambda *x: _call(f, *x)) if costly or isinstance(f, type(str.upper)) else f


def _c_map(a, k):
    return (_through(a[0]),) + a[1:], None


def _c_heap(a, k):
    _m.add(_log(len(a[0])))
    return a, None


def _c_nbest(a, k):
    xs = a[1] if hasattr(a[1], "__len__") else list(a[1])
    _m.add(len(xs) * _log(min(a[0], len(xs))))
    return (a[0], xs) + a[2:], None


def _c_bisect(a, k):
    _m.add(_log(len(a[0])))
    return a, None


def _c_insort(a, k):
    _m.add(_log(len(a[0])) + len(a[0]))
    return a, None


def _c_deepcopy(a, k):
    todo, n = [a[0]], 0
    while todo:
        x = todo.pop()
        n += 1
        if isinstance(x, dict):
            todo.extend(x.values())
        elif isinstance(x, (list, tuple, set, frozenset, collections.deque)):
            todo.extend(x)
    _m.add(n)
    return a, None


def _c_pow(a, k):
    if len(a) == 3 and isinstance(a[1], int):
        _m.add(abs(a[1]).bit_length())
    return a, None


def _c_upto(a, k):
    if isinstance(a[0], int):
        _m.add(abs(a[-1]))
    return a, None


_COST = {
    sorted: _c_sort, sum: _c_first, min: _c_minmax, max: _c_minmax, any: _c_lazy_first, all: _c_lazy_first,
    list: _c_first, tuple: _c_first, set: _c_first, frozenset: _c_first, dict: _c_first,
    bytes: _c_result, bytearray: _c_result, str: _c_result, repr: _c_result, int: _c_int, print: _c_print,
    map: _c_map, filter: _c_map, pow: _c_pow,
    collections.Counter: _c_first, collections.deque: _c_first, collections.OrderedDict: _c_first,
    collections.defaultdict: lambda a, k: _c_second(a, k) if len(a) > 1 else (a, None),
    functools.reduce: _c_second,
    heapq.heappush: _c_heap, heapq.heappop: _c_heap, heapq.heapreplace: _c_heap, heapq.heappushpop: _c_heap,
    heapq.heapify: _c_first, heapq.nlargest: _c_nbest, heapq.nsmallest: _c_nbest,
    bisect.bisect_left: _c_bisect, bisect.bisect_right: _c_bisect, bisect.bisect: _c_bisect,
    bisect.insort: _c_insort, bisect.insort_left: _c_insort, bisect.insort_right: _c_insort,
    copy.copy: _c_first, copy.deepcopy: _c_deepcopy,
    math.factorial: _c_upto, math.comb: _c_upto,
}
for _name in ("heappush_max", "heappop_max", "heapreplace_max", "heappushpop_max"):
    if hasattr(heapq, _name):
        _COST[getattr(heapq, _name)] = _c_heap


def _whole(s, a):
    _m.add(len(s))
    return a


def _arg(s, a):
    return (_eat(a[0]),) + a[1:] if a else a


def _args_all(s, a):
    return tuple(_eat(x) for x in a)


def _m_sort(s, a):
    _sorting(s if s and s[0].__class__ is not str else sorted(s))
    return a


def _m_pop(s, a):
    if a:
        _m.add(len(s) - a[0] if a[0] >= 0 else -a[0])
    return a


def _m_insert(s, a):
    _m.add(max(1, len(s) - a[0]) if a[0] >= 0 else -a[0])
    return a


def _m_join(s, a):
    parts = a[0] if a[0].__class__ in (list, tuple) else list(_eat(a[0]))
    _m.add(len(parts) + sum(map(len, parts)))
    return (parts,)


def _m_common(s, a):
    k = a[0] if a and a[0] is not None else len(s)
    _m.add(len(s) * _log(min(k, len(s))))
    return a


def _m_both(s, a):
    _m.add(len(s))
    return _args_all(s, a)


def _m_and(s, a):
    if a and a[0].__class__ in (set, frozenset):
        _m.add(min(len(s), len(a[0])))
        return a
    return _args_all(s, a)


def _m_rotate(s, a):
    _m.add(min(abs(a[0]) if a else 1, len(s)))
    return a


def _m_prefix(s, a):
    _m.add(len(a[0]) if a[0].__class__ is str else 1)
    return a


_TEXT = {n: _whole for n in ("capitalize casefold center count decode encode endswith expandtabs find format index isalnum isalpha "
                             "isascii isdecimal isdigit islower isnumeric isspace istitle isupper ljust lower lstrip "
                             "partition replace rfind rindex rjust rpartition rsplit rstrip split splitlines strip "
                             "swapcase title translate upper zfill").split()}
_TEXT.update(join=_m_join, startswith=_m_prefix, endswith=_m_prefix)
_DICT = {"copy": _whole, "update": _arg, "clear": _whole}
_METHODS = {
    list: {"sort": _m_sort, "pop": _m_pop, "insert": _m_insert, "extend": _arg, "remove": _whole, "index": _whole,
           "count": _whole, "reverse": _whole, "copy": _whole},
    str: _TEXT, bytes: _TEXT, bytearray: dict(_TEXT, extend=_arg, pop=_m_pop, insert=_m_insert),
    tuple: {"index": _whole, "count": _whole},
    dict: _DICT, collections.defaultdict: _DICT, collections.OrderedDict: _DICT,
    collections.Counter: dict(_DICT, most_common=_m_common, subtract=_arg, total=_whole),
    set: {"copy": _whole, "update": _args_all, "union": _m_both, "difference": _m_both, "intersection": _m_and,
          "symmetric_difference": _m_both, "issubset": _whole, "issuperset": _arg, "isdisjoint": _arg,
          "intersection_update": _m_and, "difference_update": _args_all},
    collections.deque: {"extend": _arg, "extendleft": _arg, "rotate": _m_rotate, "remove": _whole, "index": _whole,
                        "count": _whole, "insert": _whole, "copy": _whole, "reverse": _whole},
}
_METHODS[frozenset] = _METHODS[set]


def _call(f, *a, **k):
    """Every call to something the learner did not write goes through here."""
    _m.steps += 1
    owner = getattr(f, "__self__", None)
    if owner is not None and owner.__class__ in _METHODS:
        rule = _METHODS[owner.__class__].get(f.__name__)
        if rule:
            a = rule(owner, a)
        return f(*a, **k)
    try:
        rule = _COST.get(f)
    except TypeError:
        rule = None
    if rule is None:
        if f is zip and len(a) > 3:
            return _counted(zip(*a, **k), len(a))
        return f(*a, **k)
    a, after = rule(a, k)
    r = f(*a, **k)
    if after:
        after(r)
    return r


# ---------------------------------------------------------------- rewriting

# Calls that need the caller's own frame, or cost one step however big the argument is.
_PLAIN = {"super", "locals", "globals", "vars", "dir", "eval", "exec", "len", "range", "isinstance", "enumerate",
          "reversed", "iter", "next", "abs", "ord", "chr", "divmod", "round", "input", "id", "hash", "type", "bool", "float",
          "property", "staticmethod", "classmethod", "getattr", "setattr", "hasattr", "callable"}
_BIN = {ast.Add, ast.Mult, ast.BitOr, ast.BitXor, ast.Mod}
_CMP = {ast.Eq: "==", ast.NotEq: "!=", ast.Lt: "<", ast.LtE: "<=", ast.Gt: ">", ast.GtE: ">="}


def _ref(name):
    return ast.Name(name, ast.Load())


def _mk(name, *args):
    return ast.Call(_ref(name), list(args), [])


def _number(n):
    """Surely a plain number or None: nothing to count."""
    if isinstance(n, ast.Constant):
        return not isinstance(n.value, (str, bytes))
    if isinstance(n, ast.UnaryOp):
        return _number(n.operand) or isinstance(n.op, ast.Not)
    if isinstance(n, ast.BinOp):
        return isinstance(n.op, (ast.FloorDiv, ast.Div, ast.Pow, ast.LShift, ast.RShift)) or (
            not isinstance(n.op, (ast.Mult, ast.Mod)) and (_number(n.left) or _number(n.right)))
    return isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in ("len", "int", "abs", "ord")


class _Rewrite(ast.NodeTransformer):
    def __init__(self, own):
        self.own = own     # functions and classes the learner wrote

    def _tick_first(self, node):
        self.generic_visit(node)
        node.body.insert(0, ast.Expr(_mk("_tick")))
        return node

    visit_For = visit_While = visit_AsyncFor = _tick_first

    def visit_FunctionDef(self, node):
        node.decorator_list = [self.visit(d) for d in node.decorator_list]
        node.args = self.visit(node.args)
        node.returns = None
        body = [self.visit(s) for s in node.body]
        flat = []
        for s in body:
            flat.extend(s if isinstance(s, list) else [s])
        node.body = [ast.Expr(_mk("_enter")),
                     ast.Try(body=flat, handlers=[], orelse=[], finalbody=[ast.Expr(_mk("_leave"))])]
        return node

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_arguments(self, node):
        self.generic_visit(node)
        return node

    def visit_AnnAssign(self, node):      # annotations do no work
        if node.value is None:
            return ast.Pass()
        self.generic_visit(node)
        return node

    def visit_arg(self, node):
        node.annotation = None
        return node

    def visit_Lambda(self, node):
        self.generic_visit(node)
        node.body = ast.BoolOp(ast.Or(), [_mk("_tick"), node.body])
        return node

    def _comp(self, node):
        self.generic_visit(node)
        if isinstance(node, ast.DictComp):
            node.key = ast.BoolOp(ast.Or(), [_mk("_tick"), node.key])
        else:
            node.elt = ast.BoolOp(ast.Or(), [_mk("_tick"), node.elt])
        for i, g in enumerate(node.generators):
            g.ifs = [ast.BoolOp(ast.Or(), [_mk("_tick"), c]) for c in g.ifs]
            if i:
                g.iter = ast.BoolOp(ast.Or(), [_mk("_tick"), g.iter])
        return node

    visit_ListComp = visit_SetComp = visit_GeneratorExp = visit_DictComp = _comp

    def visit_YieldFrom(self, node):
        self.generic_visit(node)
        node.value = _mk("_counted", node.value)
        return node

    def visit_Call(self, node):
        self.generic_visit(node)
        f = node.func
        if isinstance(f, ast.Name) and (f.id in self.own or f.id in _PLAIN):
            return node
        if isinstance(f, ast.Attribute):
            if f.attr in self.own and f.attr not in _SHARED_NAMES:
                return node
            if f.attr in ("append", "add", "popleft", "appendleft", "get", "items", "keys", "values"):
                return node     # one step, already covered by the loop or call around it
            if isinstance(f.value, ast.Call) and isinstance(f.value.func, ast.Name) and f.value.func.id == "super":
                return node
        elif not isinstance(f, ast.Name):
            return node
        return ast.Call(_ref("_call"), [f] + node.args, node.keywords)

    def visit_BinOp(self, node):
        numbers = _number(node.left) or _number(node.right)
        if isinstance(node.op, ast.Mult):
            numbers = _number(node.left) and _number(node.right)
        self.generic_visit(node)
        if numbers:
            return node
        if type(node.op) in _BIN:
            return _mk("_made", node)
        if isinstance(node.op, (ast.BitAnd, ast.Sub)):
            return _mk("_setop", node.left, node.right, ast.Constant("&" if isinstance(node.op, ast.BitAnd) else "-"))
        return node

    def visit_AugAssign(self, node):
        plain = _number(node.value)
        self.generic_visit(node)
        if not plain and isinstance(node.op, (ast.Add, ast.BitOr, ast.BitAnd, ast.Sub, ast.BitXor)):
            if isinstance(node.target, ast.Name):
                node.value = _mk("_grow", _ref(node.target.id), node.value)
            else:
                node.value = _mk("_made", node.value)
        return node

    def visit_Compare(self, node):
        numbers = any(_number(x) for x in [node.left] + node.comparators)
        self.generic_visit(node)
        if len(node.ops) != 1:
            return node
        op, b = node.ops[0], node.comparators[0]
        if isinstance(op, (ast.In, ast.NotIn)):
            return _mk("_contains", node.left, b, ast.Constant(isinstance(op, ast.NotIn)))
        if numbers or type(op) not in _CMP:
            return node
        return _mk("_compare", node.left, b, ast.Constant(_CMP[type(op)]))

    def visit_Subscript(self, node):
        self.generic_visit(node)
        if isinstance(node.ctx, ast.Load) and isinstance(node.slice, ast.Slice):
            return _mk("_made", node)
        return node

    def visit_Assign(self, node):
        self.generic_visit(node)
        if any(isinstance(t, ast.Subscript) and isinstance(t.slice, ast.Slice) for t in node.targets):
            node.value = _mk("_made", node.value)
        return node

    def visit_Delete(self, node):
        out = []
        for t in node.targets:
            if isinstance(t, ast.Subscript) and isinstance(t.value, (ast.Name, ast.Attribute)):
                at = [] if isinstance(t.slice, ast.Slice) else [copy.deepcopy(t.slice)]
                box = copy.deepcopy(t.value)
                box.ctx = ast.Load()
                out.append(ast.Expr(_mk("_delete", box, *at)))
        self.generic_visit(node)
        return out + [node]

    def _display(self, node):
        self.generic_visit(node)
        if isinstance(getattr(node, "ctx", ast.Load()), ast.Load) and (
                any(isinstance(e, ast.Starred) for e in getattr(node, "elts", [])) or
                isinstance(node, ast.Dict) and None in node.keys):
            return _mk("_made", node)
        return node

    visit_List = visit_Tuple = visit_Set = visit_Dict = _display

    def visit_JoinedStr(self, node):
        self.generic_visit(node)
        return _mk("_made", node)

    def visit_FormattedValue(self, node):
        self.generic_visit(node)
        return node


_SHARED_NAMES = set().union(*(_METHODS[t] for t in _METHODS))


def _own_names(tree):
    own = set()
    for n in ast.walk(tree):
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            own.add(n.name)
        elif isinstance(n, ast.Assign) and isinstance(n.value, ast.Lambda):
            own.update(t.id for t in n.targets if isinstance(t, ast.Name))
    return own


def _steps_by_variable(tree):
    for n in ast.walk(tree):
        step = n.args[2] if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "range" and len(n.args) == 3 else \
            n.step if isinstance(n, ast.Slice) else None
        if isinstance(step, (ast.Name, ast.BinOp)):
            return True
    return False


def _instrument(tree, name="<your code>", own=()):
    _m.sieve = _steps_by_variable(tree)
    tree = _Rewrite(_own_names(tree) | set(own)).visit(tree)
    return compile(ast.fix_missing_locations(tree), name, "exec")


_HOOKS = {f.__name__: f for f in (_tick, _enter, _leave, _counted, _made, _contains, _compare, _setop, _grow, _delete, _call)}


class _Sink(io.TextIOBase):
    def write(self, s):
        return len(s)


# ---------------------------------------------------------------- one run

_SMALL = range(-5, 257)


def _left_in_input(fn):
    """Bytes of new numbers the run stored inside the input itself (in-place work)."""
    seen, total = set(), 0
    todo = [c.cell_contents for c in (getattr(fn, "__closure__", None) or ())]
    while todo:
        x = todo.pop()
        if id(x) in seen:
            continue
        seen.add(id(x))
        if x.__class__ is int or x.__class__ is float:
            if not (x.__class__ is int and x in _SMALL) and tracemalloc.get_object_traceback(x):
                total += sys.getsizeof(x)
        elif isinstance(x, dict):
            todo.extend(x.values())
        elif isinstance(x, (list, tuple, set, frozenset, collections.deque)):
            todo.extend(x)
        elif hasattr(x, "__dict__") and not isinstance(x, type) and not callable(x):
            todo.extend(vars(x).values())
    return total


def _once(fn):
    """Run fn and return (steps, bytes, recursion depth)."""
    _m.steps = _m.depth = _m.deepest = 0
    _m.huge = False
    tracemalloc.start()
    try:
        base = tracemalloc.get_traced_memory()[0]
        tracemalloc.reset_peak()
        result = fn()
        if inspect.isgenerator(result):
            collections.deque(_counted(result), maxlen=0)
        now, peak = tracemalloc.get_traced_memory()
        used = peak - base
        if now - base > 1000:
            used = max(0, used - _left_in_input(fn))
        return _m.steps, used, _m.deepest
    finally:
        tracemalloc.stop()


class _Lab:
    """Runs a maker at chosen sizes and keeps what it measured."""
    def __init__(self, make, repeats=1):
        self.make, self.repeats = make, repeats
        self.points, self.total, self.error = {}, 0, None
        self.t0 = time.perf_counter()

    def spent(self):
        return self.total > TOTAL_STEPS or time.perf_counter() - self.t0 > SECONDS

    def at(self, *sizes):
        """Steps at these sizes, None if no such input exists; raises _Budget when too big."""
        if sizes in self.points:
            p = self.points[sizes]
            return p and p[0]
        worst = None
        for r in range(self.repeats):
            random.seed(1000 + r)
            fns = self.make(*sizes)
            if fns is None:
                self.points[sizes] = None
                return None
            runs = []
            for fn in (fns if isinstance(fns, (list, tuple)) else [fns]):
                try:
                    runs.append(_once(fn))
                finally:
                    self.total += _m.steps
            got = tuple(max(x[i] for x in runs) for i in range(3))
            worst = got if worst is None else tuple(a + b for a, b in zip(worst, got))
        self.points[sizes] = tuple(x / self.repeats for x in worst)
        self.total += worst[1] // 20     # filling memory takes time too
        return self.points[sizes][0]


# ---------------------------------------------------------------- growth classes

_SUP = {"2": "²", "3": "³", "4": "⁴", "5": "⁵"}
_SUPER_LETTERS = dict(zip("abcdefghijklmnoprstuvwxyzABDEGHIJKLMNOPRTUVW", "ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂ"))


def _raised(base, v):
    return base + (_SUPER_LETTERS[v] if v in _SUPER_LETTERS else f"^{v}")


def _lg(n):
    return math.log2(n) if n > 1 else 0.0


# name -> (order of growth, value, text, names of lower terms that may ride along)
_POLY = [
    ("1", lambda n: 1.0, lambda v: "1", ()),
    ("log", _lg, lambda v: f"log {v}", ("1",)),
    ("log2", lambda n: _lg(n) ** 2, lambda v: f"log² {v}", ("log", "1")),
    ("sqrt", math.sqrt, lambda v: f"√{v}", ("1",)),
    ("n", float, lambda v: v, ("1",)),
    ("nloglog", lambda n: n * _lg(max(_lg(n), 1)), lambda v: f"{v} log log {v}", ("n", "1")),
    ("nlog", lambda n: n * _lg(n), lambda v: f"{v} log {v}", ("n", "1")),
    ("nsqrt", lambda n: n * math.sqrt(n), lambda v: f"{v}√{v}", ("n", "1")),
    ("n2", lambda n: float(n) ** 2, lambda v: f"{v}²", ("n", "1")),
    ("n2log", lambda n: n * n * _lg(n), lambda v: f"{v}² log {v}", ("n2", "n")),
    ("n3", lambda n: float(n) ** 3, lambda v: f"{v}³", ("n2", "n")),
    ("n4", lambda n: float(n) ** 4, lambda v: f"{v}⁴", ("n3", "n2")),
    ("n5", lambda n: float(n) ** 5, lambda v: f"{v}⁵", ("n4", "n3")),
]
_EXP = [
    ("phi", lambda n: 1.6180339887 ** n, lambda v: _raised("1.618", v), ("n", "1")),
    ("phin", lambda n: n * 1.6180339887 ** n, lambda v: f"{v}·" + _raised("1.618", v), ("phi", "1")),
    ("2", lambda n: 2.0 ** n, lambda v: _raised("2", v), ("n", "1")),
    ("2n", lambda n: n * 2.0 ** n, lambda v: f"{v}·" + _raised("2", v), ("2", "n")),
    ("2n2", lambda n: n * n * 2.0 ** n, lambda v: f"{v}²·" + _raised("2", v), ("2n", "2")),
    ("3", lambda n: 3.0 ** n, lambda v: _raised("3", v), ("2", "1")),
    ("3n", lambda n: n * 3.0 ** n, lambda v: f"{v}·" + _raised("3", v), ("3", "2")),
    ("4r", lambda n: 4.0 ** n / math.sqrt(n), lambda v: _raised("4", v) + f"/√{v}", ("2", "1")),
    ("4", lambda n: 4.0 ** n, lambda v: _raised("4", v), ("2", "1")),
    ("4n", lambda n: n * 4.0 ** n, lambda v: f"{v}·" + _raised("4", v), ("4", "2")),
    ("fact", lambda n: float(math.factorial(min(n, 100))), lambda v: f"{v}!", ("2", "1")),
    ("factn", lambda n: n * float(math.factorial(min(n, 100))), lambda v: f"{v}·{v}!", ("fact", "1")),
]
_CLASS = {c[0]: c for c in _POLY + _EXP}
_RANK = {c[0]: i for i, c in enumerate(_POLY + _EXP)}
_ORDER = {"1": 0, "log": 0.1, "log2": 0.2, "sqrt": 0.5, "n": 1, "nloglog": 1.05, "nlog": 1.1, "nsqrt": 1.5, "n2": 2,
          "n2log": 2.1, "n3": 3, "n4": 4, "n5": 5}


def _solve(rows, ys, negative=False):
    """Least squares on relative error, trying every subset of terms. Coefficients
    are >= 0; with negative=True only the first (leading) one has to be."""
    k = len(rows[0])
    best = None
    for mask in range(1, 1 << k):
        use = [j for j in range(k) if mask >> j & 1]
        A = [[sum(r[i] * r[j] / (y * y) for r, y in zip(rows, ys)) for j in use] for i in use]
        b = [sum(r[i] / y for r, y in zip(rows, ys)) for i in use]
        n, ok = len(use), True
        scale = [A[i][i] ** 0.5 or 1.0 for i in range(n)]
        A = [[A[i][j] / scale[i] / scale[j] for j in range(n)] for i in range(n)]
        b = [b[i] / scale[i] for i in range(n)]
        for c in range(n):
            p = max(range(c, n), key=lambda i: abs(A[i][c]))
            if abs(A[p][c]) < 1e-10:
                ok = False
                break
            A[c], A[p], b[c], b[p] = A[p], A[c], b[p], b[c]
            for i in range(n):
                if i != c:
                    f = A[i][c] / A[c][c]
                    A[i] = [x - f * y for x, y in zip(A[i], A[c])]
                    b[i] -= f * b[c]
        if not ok:
            continue
        x = [b[i] / A[i][i] / scale[i] for i in range(n)]
        if (x[0] if negative and use[0] == 0 else min(x)) < 0:
            continue
        coef = [0.0] * k
        for j, v in zip(use, x):
            coef[j] = v
        err = [abs(sum(c * t for c, t in zip(coef, r)) / y - 1) for r, y in zip(rows, ys)]
        score = (sum(e * e for e in err) / len(err)) ** 0.5
        if best is None or score < best[0] - 1e-9:
            best = (score, coef)
    return best or (9.9, [0.0] * k)


def _fit_one(ns, ys, tolerance, exponential=False):
    """Name of the growth class of ys(ns), and how far off the fit is."""
    if len(ns) < 3:
        return None, 9.9
    ys = [max(y, 1e-9) for y in ys]
    keep = max(5, len(ns) * 2 // 3)
    ns, ys = ns[-keep:], ys[-keep:]
    if max(ys) <= min(ys) * 1.02 + 2:
        return "1", 0.0
    classes = _EXP if exponential else _POLY
    tried = []
    for name, value, _, lower in classes:
        terms = [value] + [_CLASS[l][1] for l in lower]
        try:
            rows = [[t(n) for t in terms] for n in ns]
            score, coef = _solve(rows, ys)
            if score > 0.012 and len(ns) > len(terms) + 1 and name not in ("log2", "sqrt", "nloglog", "nsqrt"):
                # Warm-up can make the smaller terms negative, as in n(n - 1)/2.
                score2, coef2 = _solve(rows, ys, True)
                if score2 < 0.012 and score2 < score / 3:
                    score, coef = score2, coef2
        except OverflowError:
            continue
        share = coef[0] * rows[-1][0] / ys[-1]
        if name != "1" and share < 0.08 or name == "nloglog" and (not _m.sieve or len(ns) < 6 or ns[-1] < 1024):
            continue
        if exponential and abs(ys[-1] / ys[-2] * value(ns[-2]) / value(ns[-1]) - 1) > 0.08:
            continue     # the last step up doesn't match, so smaller terms made up the difference
        limit = min(tolerance, 0.02) if name in ("nloglog", "log2", "nsqrt") else tolerance
        tried.append((name, score, limit))
    good = [t for t in tried if t[1] <= t[2]]
    if good:
        first = good[0]
        if first[0] == "n" and first[1] < 0.035:
            good = [t for t in good if t[0] != "nloglog" or t[1] < 0.004]
        rival = min(good, key=lambda t: t[1])
        if first[1] > 0.004 and rival[1] < first[1] / 6:
            first = rival     # a bigger class wins only by fitting far better
        return first[0], first[1]
    best = min(tried, key=lambda t: t[1], default=(None, 9.9))
    return best[0], best[1]


# ---------------------------------------------------------------- growing the input

def _sweep(lab, at, start=4):
    """Grow one size. Returns the sizes that ran, doubling, or one by one if the cost explodes."""
    ok, n, blown = [], start, None
    while True:
        try:
            got = at(n)
        except (_Budget, RecursionError, MemoryError) as e:
            blown = None if isinstance(e, RecursionError) else n
            break
        except Exception as e:
            if ok or n > 64:
                break
            lab.error = e
            n *= 2
            continue
        if got is not None:
            ok.append(n)
        elif ok or n > 4096:
            break
        cheap = got is not None and got < 3000
        if lab.spent() or n >= (TOP_VALUE if cheap else TOP_SIZE) or (len(ok) > 4 and lab.points[at.sizes(n)] and lab.points[at.sizes(n)][1] > TOP_BYTES):
            break
        if _m.huge and len(ok) > 4:
            break     # past this, giant numbers would be measured instead of the algorithm
        step = 4 if n >= TOP_SIZE else 2
        if got is not None and len(ok) > 1:
            before = lab_steps(lab, at, ok[-2]) or 1
            if got * max(2, got / before) > STEP_LIMIT * 1.5:
                blown = n * 2
                break
        n *= step
    if blown and blown <= 64:
        lo = 2
        ok = [x for x in ok if x < lo]
        fine = []
        for x in range(lo, blown + 1):
            try:
                got = at(x)
            except (_Budget, RecursionError, MemoryError):
                break
            except Exception as e:
                lab.error = e
                continue
            if got is not None:
                fine.append(x)
                if len(fine) > 2 and got * got / max(1, lab_steps(lab, at, fine[-2]) or 1) > STEP_LIMIT:
                    break
            if lab.spent():
                break
        return fine, True
    return ok, False


def lab_steps(lab, at, n):
    p = lab.points.get(at.sizes(n))
    return p and p[0]


class _Line:
    """One size moves, the others stay put."""
    def __init__(self, lab, i, others):
        self.lab, self.i, self.others = lab, i, others

    def sizes(self, n):
        return self.others[:self.i] + (n,) + self.others[self.i:]

    def __call__(self, n):
        return self.lab.at(*self.sizes(n))


def _classify(ns, ys, small_range, tolerance):
    """Try steady growth first; with few small sizes also try the exploding classes."""
    name, score = _fit_one(ns, ys, tolerance)
    if small_range and len(ns) >= 4:
        ename, escore = _fit_one(ns, ys, tolerance, True)
        ratios = [b / a for a, b in zip(ys[-4:], ys[-3:]) if a]
        # Polynomials slow down (the ratio of neighbours falls towards 1); powers don't.
        poly_ratio = ((ns[-1] / ns[-2]) ** 5.5) if ns[-2] else 9
        if ename and (escore < score or (ratios and ratios[-1] > poly_ratio)):
            if name is None or score > 0.02 or ratios[-1] > poly_ratio:
                return ename, escore
        if score > 0.1 and len(ns) >= 6 and ys[-5] > 0:
            # Uneven but exploding (odd and even sizes may differ): name the nearest base.
            base = (ys[-1] / ys[-5]) ** (1 / (ns[-1] - ns[-5]))
            if base > 1.5:
                near = {"phi": 1.618, "2": 2, "3": 3, "4": 4, "fact": 6}
                return min(near, key=lambda c: abs(math.log(near[c] / base))), 0.5
    return name, score


def _space_class(ns, pts, small_range, tname, alone=True):
    """Bytes and recursion depth are judged apart: depth is exact, while bytes
    jump as lists and dicts make room ahead of time. Filling memory takes steps, so space
    never grows faster than time (unless time is flat because another size, held still here, costs more)."""
    explodes = tname not in _ORDER
    mem, depth = [p[1] for p in pts], [float(p[2]) for p in pts]
    out = [("1", 0.0)]
    if max(depth) - min(depth) >= 2:
        name, score = _classify(ns, depth, small_range, 0.03)
        out.append(({"log2": "log", "nloglog": "n", "nsqrt": "n", "nlog": "n"}.get(name, name), score))
    each = mem[-1] / max(depth[-1], 1)
    if out[-1][0] != "n" or each > (48 if small_range else 200):    # else: only the few numbers each waiting call holds
        out.append(_bytes_class(ns, mem, small_range, explodes))
    most = max((o for o in out if o[0]), key=lambda o: _RANK[o[0]])
    return most if tname is None or not alone and _ORDER.get(tname, 9) < 1 or _RANK[most[0]] <= _RANK[tname] else (tname, 0.1)


def _bytes_class(ns, mem, small_range, explodes):
    """Python keeps one shared copy of each number up to 256, and makes a new object for every
    bigger one. So memory per item goes up once, when the numbers in play pass 256. That point
    is tried at several sizes, so the jump is not taken for faster growth."""
    grew = max(mem) - min(mem)
    score, coef = _solve([[float(n), 1.0] for n in ns[-4:]], [m + 1.0 for m in mem[-4:]]) if len(ns) > 3 else (9.9, [0, 0])
    steady = score < 0.01
    if grew <= (200 if small_range else 400):
        # Little, but steady: a string needs only one byte for each letter.
        each = [(b - a) / (m - n) for n, m, a, b in zip(ns[-4:], ns[-3:], mem[-4:], mem[-3:])]
        even = min(each[-2:], default=0) > 0.6 * max(each[-2:], default=0)
        return ("n", score) if grew > 40 and ns[-1] >= 32 and steady and even and coef[0] >= 0.9 else ("1", 0.0)
    if ns[-1] >= 1024 and grew < ns[-1] * (0.9 if steady else 1.5):
        # Far less than one slot per item: a few numbers, or (steady) one giant number, which
        # needs half a byte for each digit.
        return "1", 0.0
    if len(ns) > 4 and not explodes and ns[-1] >= 4 * ns[-3] and mem[-1] < (1.1 if steady else 1.5) * mem[-3]:
        return "1", 0.0      # levelling off: the same slots, holding bigger numbers
    lo = max(0, min(len(ns) // 3, len(ns) - 4))
    base = min(mem) * 0.9
    rise = math.log(max(mem[-1] - base, 1) / max(mem[lo] - base, 64)) / math.log(ns[-1] / ns[lo])
    if len(ns) > 3 and ns[-1] >= 4 * ns[-4]:      # what it settles down to
        steps = any(b < a * 1.1 for a, b in zip(mem[-4:], mem[-3:]))      # goes up in steps, as a set does
        less = 0 if steps else base
        rise = min(rise, 0.1 + (not steps) * 0.1 + math.log((mem[-1] - less) / max(mem[-4] - less, 64)) / math.log(ns[-1] / ns[-4]))
    ys = [m + 200.0 for m in mem]       # so that a few stray bytes don't count
    tried = []
    for name in ("1", "n", "n2", "n3") + (tuple(c[0] for c in _EXP) if explodes else ()):
        f = _CLASS[name][1]
        lower = [_CLASS[l][1] for l in _CLASS[name][3]]
        for t in (0, 16, 32, 64, 128, 256):
            if t and (name not in _ORDER or ns[-1] <= t):
                continue
            rows = [[f(n)] + ([f(n) * max(0.0, 1 - t / n) ** (name != "1" or n <= t)] if t else [])
                    + [g(n) for g in lower] + ([1.0] if name != "1" and "1" not in _CLASS[name][3] else []) for n in ns]
            score, coef = _solve(rows[-max(5, len(ns) * 3 // 4):], ys[-max(5, len(ns) * 3 // 4):])
            lead = (coef[0] * rows[-1][0] + (coef[1] * rows[-1][1] if t else 0)) / ys[-1]
            if t and name in _ORDER and name != "1" and coef[1] > 160 and rise > _ORDER[name] + 0.5:
                continue     # more than a few numbers for each item: not that jump
            if lead > 0.15:
                tried.append((name, score))
    for i, (name, score) in enumerate(tried):
        if score < (0.05 if name == "1" else 0.14) and (name not in ("n2", "n3") or score < 0.03 or rise > _ORDER[name] - 0.5):
            if name == "1" and score > 0.01:
                # Flat or nearly flat on the whole, but is it really a small steady climb?
                for other, better in tried[i + 1:]:
                    if other == "n" and better < score / 2.5:
                        return other, better
            return name, score
    if explodes and tried:
        return min(tried, key=lambda t: t[1])
    # Too jumpy to fit (sets make room four times over): go by the overall slope.
    return ("1" if rise < 0.2 else "n" if rise < 1.5 else "n2" if rise < 2.5 else "n3"), 0.1


def _text(name, v):
    return _CLASS[name][2](v)


# ---------------------------------------------------------------- two sizes

_GRID = ["1", "log", "n", "nlog", "n2", "n2log", "n3", "n4"]


def _joint(points, fa, fb, tolerance, grid=_GRID):
    """Best match made of one or two terms A(a)·B(b), given how each size grows alone."""
    rows = [(a, b, max(y, 1e-9)) for (a, b), y in points]
    ys = [r[2] for r in rows]
    top = max(range(len(rows)), key=lambda i: ys[i])
    lesser = lambda f: [c for c in grid if _RANK[c] < _RANK[f]] if f in grid else ["1", "n"]

    def value(t):
        return [_CLASS[t[0]][1](a) * _CLASS[t[1]][1](b) for a, b, _ in rows]

    def fit(ts):
        extra = []
        for t in ts:      # each term may bring its own smaller parts along
            extra += [(l, t[1]) for l in _CLASS[t[0]][3][:1]] + [(t[0], l) for l in _CLASS[t[1]][3][:1]]
        extra = [e for e in dict.fromkeys(extra) if e not in ts and e != ("1", "1")][:3]
        cols = [value(t) for t in list(ts) + extra]
        basis = [[c[i] for c in cols] + [1.0] for i in range(len(rows))]
        score, coef = _solve(basis, ys)
        if score > 0.012 and len(rows) > len(cols) + 3:
            score2, coef2 = _solve(basis, ys, True)
            if score2 < score / 3 and min(coef2[:len(ts)]) > 0:
                score, coef = score2, coef2
        share = min(max(coef[j] * cols[j][i] / ys[i] for i in range(len(rows))) for j in range(len(ts)))
        return score if share > 0.12 else 9.0

    plain = [(fit(ts), i, ts) for i, ts in enumerate(([(fa, "1"), ("1", fb)], [(fa, fb)]))]
    best = min(plain)
    if best[0] <= tolerance:
        return best[2], best[0]
    tries = []
    for x in lesser(fa):
        for y in lesser(fb):
            if x == y == "1" or "log" in y and fa in ("log", "nlog", "n2log") or "log" in x and fb in ("log", "nlog", "n2log"):
                continue
            tries.append([(fa, y), (x, fb)])
    if {fa, fb} <= {"n", "nlog"}:      # sort both, then compare every pair
        tries += [[("n", "n"), ("nlog", "1"), ("1", "nlog")], [("n", "n"), ("nlog", "1")], [("n", "n"), ("1", "nlog")]]
    scored = sorted((fit(ts), i, ts) for i, ts in enumerate(tries))
    if scored and scored[0][0] < best[0] * 0.7:
        close = [t for t in scored if t[0] <= max(scored[0][0] * 1.5, 0.015)]
        best = min(close, key=lambda t: sum(_RANK[x] for p in t[2] for x in p))
    return best[2], best[0]


def _together(points, fa, fb):
    """Grow both sizes at once: a sum then grows like its bigger part, a product
    like both parts together. Returns the terms, and how far off that is."""
    if fa not in _ORDER or fb not in _ORDER:
        return None, 9.0
    rises = []
    for ratio in (4, 2, 0.5, 0.25, 1):
        run = sorted((a, y) for (a, b), y in points if b == a * ratio)[-3:]
        if len(run) > 1 and run[0][1] > 0:
            rises.append(math.log(run[-1][1] / run[0][1]) / math.log(run[-1][0] / run[0][0]))
    if not rises:
        return None, 9.0
    rise = sorted(rises)[len(rises) // 2]
    a, b = _ORDER[fa], _ORDER[fb]
    summed, multiplied = abs(rise - max(a, b)), abs(rise - a - b)
    if summed < multiplied:
        return [(fa, "1"), ("1", fb)], summed
    return [(fa, fb)], multiplied


def _sum_or_product(use, lines):
    """For space. If the two needs add up, a big run needs A(a) + B(b) less what they share;
    if they multiply, A(a) times B(b). Compares both guesses with the runs where both sizes are big."""
    size = lambda p: p[1] + 30 * p[2]
    (na, _, la, *_), (nb, _, lb, *_) = lines
    ha, hb = lb.others[0], la.others[0]      # what each size was while the other one grew
    floor = min(size(p) for p in use.values()) * 0.9
    summed, multiplied, small = [], [], False
    for (a, b), p in use.items():
        one, two, base = use.get((a, hb)), use.get((ha, b)), use.get((ha, hb))
        if a == ha or b == hb or not (one and two and base):
            continue
        x, y, z, got = size(one) - floor, size(two) - floor, size(base) - floor, max(size(p) - floor, 1)
        if max(x / z, z / x) < 1.5 or max(y / z, z / y) < 1.5:
            small = True     # one of them hardly matters, as it would in a product
            continue
        summed.append(abs(math.log(max(x + y - z, 1) / got)))
        multiplied.append(abs(math.log(max(x * y / z, 1) / got)))
    if not summed:
        return "sum" if small else None
    # With a real product the sum is far off, so the sum gets the benefit of the doubt.
    s, m = sum(summed) / len(summed), sum(multiplied) / len(multiplied)
    return None if min(s, m) > 0.6 else "product" if m < s * 0.7 else "sum"


def _product(t, va, vb):
    a, b = (_text(t[0], va) if t[0] != "1" else ""), (_text(t[1], vb) if t[1] != "1" else "")
    if not a or not b:
        return a or b
    logs = [x for x in (a, b) if x.startswith("log")]
    rest = [x for x in (a, b) if not x.startswith("log")]
    return " ".join(x for x in ("·".join(rest), " · ".join(logs)) if x)


def _sum_text(ts, va, vb):
    if len(ts) == 2:
        pair = set(ts)
        if pair == {("log", "1"), ("1", "log")}:
            return f"log({va}·{vb})"
        if pair == {("nlog", "n"), ("n", "nlog")}:
            return f"{va}·{vb} log({va}·{vb})"
        if pair == {("nlog", "1"), ("1", "nlog")}:
            return f"({va} + {vb}) log({va} + {vb})"
        split = {"nlog": ("n", "log"), "n2log": ("n2", "log")}
        for side in (0, 1):
            for x, y in ((ts[0], ts[1]), (ts[1], ts[0])):
                # V log V + E log V reads better as (V + E) log V
                if x[side] in split and split[x[side]][1] == y[side] and x[1 - side] == "1":
                    v, w = (va, vb) if side == 0 else (vb, va)
                    return f"({_text(split[x[side]][0], v)} + {_text(y[1 - side], w)}) log {v}"
        ts = sorted(ts, key=lambda t: (t[0] == "1", -_RANK[t[0]]))
    return " + ".join(_product(t, va, vb) for t in ts)


# ---------------------------------------------------------------- the measurement

def _measure(make, names, repeats=1):
    lab = _Lab(make, repeats)
    old_limit = sys.getrecursionlimit()
    try:
        if len(names) == 1:
            return _measure_one(lab, names[0])
        return _measure_two(lab, names)
    finally:
        sys.setrecursionlimit(old_limit)


def _table(lab, keys):
    rows = [[list(k), int(lab.points[k][0]), int(lab.points[k][1] + 100 * lab.points[k][2])] for k in keys if lab.points.get(k)]
    if len(rows) > 6:
        rows = rows[-6:]
    return rows


def _measure_one(lab, v):
    line = _Line(lab, 0, ())
    ns, small = _sweep(lab, line)
    if len(ns) < 4:
        return _failed(lab)
    pts = [lab.points[(n,)] for n in ns]
    tname, tscore = _classify(ns, [p[0] for p in pts], small, TOLERANCE)
    if tname is None:
        return _failed(lab)
    sname, _ = _space_class(ns, pts, small, tname)
    return {"time": f"O({_text(tname, v)})", "space": f"O({_text(sname, v)})", "sure": tscore <= TOLERANCE * 1.6,
            "vars": [v], "rows": _table(lab, [(n,) for n in ns]), "from": ns[0], "to": ns[-1]}


def _line_for(lab, i):
    """Grow size i while the other one is held: big enough to matter, small enough to afford."""
    best = None
    for hold in (64, 256, 16, 1024, 8, 5):
        line = _Line(lab, i, (hold,))
        if best is None or hold < 64:
            try:      # skip a hold that leaves no room to reach size 64
                a, b = line(8), line(16)
                if a and b and hold > 5 and b * (b / a) ** 2 > STEP_LIMIT * 1.5:
                    continue
            except (_Budget, RecursionError, MemoryError):
                if hold > 5:
                    continue
            except Exception:
                pass
        ns, small = _sweep(lab, line, 2 if hold <= 8 else 4)
        if len(ns) > 4 and not small and lab.points.get(line.sizes(ns[-1] * 2), 0) is None:
            near = [n for n in ns if n * 4 <= hold]     # k close to n behaves oddly
            ns = near if len(near) > 3 else [n for n in ns if n * 2 <= hold] or ns
        if len(ns) > 4 and ns[0] > 8 and ns[-1] >= ns[0] * 16:
            ns = [n for n in ns if n >= ns[0] * 4] if ns[-1] >= ns[0] * 32 else ns[1:]
        if len(ns) < 3:
            continue
        rank = (not small, min(len(ns), 5), -hold if small else 0)
        if best is None or rank > best[0]:
            best = (rank, ns, small, line)
        if rank[:2] == (True, 5) or lab.spent():
            break
    return best and best[1:]


def _measure_two(lab, names):
    got = _measure_pair(lab, names)
    if got.get("sure"):
        return got
    # The two sizes don't separate cleanly (or explode): grow them together instead.
    both = _Lab(lambda n: lab.make(n, n), lab.repeats)
    one = _measure_one(both, names[0])
    if "failed" in one or not one["sure"]:
        return one if "failed" in got else got
    return dict(one, together=list(names))


def _measure_pair(lab, names):
    va, vb = names
    lines = []
    for i in (0, 1):
        lab.total = 0
        got = _line_for(lab, i)
        if got is None:
            return _failed(lab)
        ns, small, line = got
        pts = [lab.points[line.sizes(n)] for n in ns]
        grows = _classify(ns, [p[0] for p in pts], small, TOLERANCE)
        lines.append((ns, small, line, grows, _space_class(ns, pts, small, grows[0], False)))
    use = {}
    for ns, small, line, *_ in lines:
        for n in ns:
            use[line.sizes(n)] = lab.points[line.sizes(n)]
    bound = any(p is None for k, p in lab.points.items())
    lab.total = 0
    for s in (8, 16, 32, 64, 128, 256, 512):
        for pair in ((s, 8 * s), (8 * s, s), (s, 4 * s), (4 * s, s)) if bound else ((s, 4 * s), (4 * s, s), (s, 2 * s), (2 * s, s)):
            try:
                if not lab.spent() and lab.at(*pair) is not None:
                    use[pair] = lab.points[pair]
            except (_Budget, RecursionError, MemoryError):
                break
            except Exception:
                pass
    # Tiny inputs are mostly start-up cost; leave them out when there is plenty.
    big = {k: p for k, p in use.items() if min(k) >= 8}
    if len(big) >= 10 and not (lines[0][1] or lines[1][1]):
        use = big

    (ta, sa), (tb, sb) = lines[0][3:], lines[1][3:]
    if not ta[0] or not tb[0]:
        return _failed(lab)

    none = [k for k, p in lab.points.items() if p is None]
    inside = none and not any(p and b > a for (a, b), p in lab.points.items())      # the second size never goes past the first

    def smaller(ts):
        """Leave out terms that another one always covers, such as k in n + k when k is at most n."""
        if any(x not in _ORDER for t in ts for x in t):
            return ts
        order = [(_ORDER[x], _ORDER[y]) for x, y in ts]

        def covers(big, small):
            (x1, y1), (x2, y2) = big, small
            return x2 <= x1 and y2 <= y1 or inside and y2 >= y1 and x2 + y2 <= x1 + y1 + 1e-9
        keep = []
        for i, t in enumerate(ts):
            if not any(j != i and covers(order[j], order[i]) and not (covers(order[i], order[j]) and i < j) for j in range(len(ts))):
                keep.append(t)
        return keep

    # Few sizes fit between limits such as V - 1 <= E <= V²: an odd shape then says little.
    cramped = any(len(l[0]) < 5 and not l[1] and l[3][0] in ("sqrt", "nsqrt", "log2") for l in lines)

    def both(fa, fb, values, exact):
        if fa == "1" or fb == "1":
            return (_text(fb, vb) if fa == "1" else _text(fa, va)), 0.0
        terms, score = _joint(values, fa, fb, TOLERANCE * 1.4) if exact else (None, 9.0)
        if score > TOLERANCE * 1.4:
            rough, off = _together(values, fa, fb)
            if rough and off < 0.35:
                terms, score = rough, 0.1
        if terms is None:
            terms, score = _joint(values, fa, fb, 0.25, ["1", "n", "n2"])
        return _sum_text(smaller(terms), va, vb), score

    t, ts = both(ta[0], tb[0], [(k, p[0]) for k, p in use.items()], True)
    how = _sum_or_product(use, lines) if "1" not in (sa[0], sb[0]) else None
    if how:
        s = _sum_text(smaller([(sa[0], "1"), ("1", sb[0])] if how == "sum" else [(sa[0], sb[0])]), va, vb)
    else:
        floor = min(p[1] for p in use.values())
        deep = max(p[2] for p in use.values()) * 150 > max(p[1] for p in use.values()) - floor
        s, _ = both(sa[0], sb[0], [(k, p[2] if deep else max(p[1] - floor * 0.8, 40)) for k, p in use.items()], False)
    keys = [line.sizes(n) for ns, _, line, *_ in lines for n in ns[-3:]]
    return {"time": f"O({t})", "space": f"O({s})", "sure": max(ts, ta[1], tb[1]) <= 0.12 and not cramped, "vars": [va, vb],
            "rows": _table(lab, keys), "from": min(map(min, use)), "to": max(map(max, use))}


def _failed(lab):
    e = lab.error
    return {"failed": "error" if e is not None else "slow", "error": f"{type(e).__name__}: {e}"[:200] if e is not None else None}


def measure_problem(code, prelude, bench):
    """A sheet problem: bench(n) builds an input of size n and returns the call to measure."""
    g = {"__name__": "__main__", "random": random, **_HOOKS}
    tree = ast.parse(code)
    own = _own_names(tree)
    _m.steps, _m.limit = 0, STEP_LIMIT
    old = sys.stdout
    sys.stdout = _Sink()
    try:
        exec(_instrument(tree), g)
        if prelude:
            p = ast.parse(prelude)
            exec(compile(p, "<helpers>", "exec"), g)
        b = ast.parse(bench)
        # The call being measured is a lambda inside bench: count built-ins it uses directly, too.
        exec(compile(b, "<bench>", "exec"), g)
        fn = g["bench"]
        names = list(inspect.signature(fn).parameters)
        got = _measure(fn, names, 5 if "random" in code else 1)
        got["legend"] = inspect.getdoc(fn) or ""
        return got
    finally:
        sys.stdout = old
        _m.steps = 0
        _m.limit = float("inf")


# ---------------------------------------------------------------- any program: find its inputs and grow them

_READS_TEXT = {"list", "set", "Counter", "sorted", "tuple", "len", "reversed", "enumerate", "deque"}


def _literal(node):
    try:
        return True, ast.literal_eval(node)
    except Exception:
        return False, None


def _growable(v):
    return isinstance(v, (list, tuple, set, dict, str)) and len(v) >= 2


def _is_int(v):
    return v.__class__ is int


class _Inputs(ast.NodeTransformer):
    """Replaces the data written into a program with _in(i), so it can be swapped for bigger data."""
    def __init__(self, tree):
        self.defs = {n.name: n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.ClassDef))}
        self.found = []      # (value, name, line)
        self.spare = []      # range(10) or a list written straight into a loop: used if there is nothing else
        self.entered = set()

    def take(self, node, name, text=True, number=True):
        ok, v = _literal(node)
        if not ok or not (_growable(v) and (text or not isinstance(v, str)) or number and _is_int(v) and v >= 2):
            return None
        self.found.append((v, name or f"the data on line {node.lineno}", node.lineno))
        return ast.copy_location(ast.Call(_ref("_in"), [ast.Constant(len(self.found) - 1)], []), node)

    def visit_FunctionDef(self, node):
        return node

    visit_AsyncFunctionDef = visit_ClassDef = visit_Lambda = visit_JoinedStr = visit_FunctionDef

    def visit_Assign(self, node):
        name = node.targets[0].id if isinstance(node.targets[0], ast.Name) else None
        if isinstance(node.targets[0], ast.Tuple) and isinstance(node.value, ast.Tuple) and len(node.targets[0].elts) == len(node.value.elts):
            node.value.elts = [self.take(v, getattr(t, "id", None)) or self.visit(v) for t, v in zip(node.targets[0].elts, node.value.elts)]
            return node
        node.value = self.take(node.value, name) or self.visit(node.value)
        return node

    def visit_AnnAssign(self, node):
        if node.value is not None:
            node.value = self.take(node.value, getattr(node.target, "id", None)) or self.visit(node.value)
        return node

    def visit_For(self, node):
        ok, v = _literal(node.iter)
        if not ok:
            node.iter = self.visit(node.iter)
        elif _growable(v):
            self.spare.append((node.iter, v, "the loop's list"))
        node.body = [self.visit(s) for s in node.body]
        return node

    def visit_Call(self, node):
        f = node.func
        name = f.id if isinstance(f, ast.Name) else f.attr if isinstance(f, ast.Attribute) else ""
        own = self.defs.get(name)
        if isinstance(own, ast.ClassDef):
            own = next((m for m in own.body if isinstance(m, ast.FunctionDef) and m.name == "__init__"), None)
        params = [a.arg for a in own.args.posonlyargs + own.args.args] if own else []
        if params[:1] == ["self"]:
            params = params[1:]
        if own and isinstance(self.defs.get(name), ast.FunctionDef) and not params and name not in self.entered:
            self.entered.add(name)       # main(): its data counts as the program's data
            own.body = [self.visit(s) for s in own.body]
        if isinstance(f, ast.Attribute):
            f.value = self.visit(f.value)
        args = []
        for i, a in enumerate(node.args):
            got = None
            if name in self.defs:
                got = self.take(a, params[i] if i < len(params) else None)
            elif name == "range" and len(node.args) - 1 == min(i, 1):
                ok, v = _literal(a)
                if ok and _is_int(v) and v >= 2:
                    self.spare.append((a, v, "the number in range()"))
            elif name != "print":
                got = self.take(a, None, text=name in _READS_TEXT, number=False)
            args.append(got or self.visit(a))
        node.args = args
        for k in node.keywords:
            k.value = (self.take(k.value, k.arg) if name in self.defs else None) or self.visit(k.value)
        return node


def _order_of(v):
    if all(a <= b for a, b in zip(v, v[1:])):
        return "up"
    return "down" if all(a >= b for a, b in zip(v, v[1:])) else "mixed"


def _more_numbers(v, n, shape, rnd, tight=False):
    lo, hi = min(v), max(v)
    whole = all(_is_int(x) or isinstance(x, bool) for x in v)
    kinds = sorted(set(v))
    if len(kinds) <= 3 and len(v) > len(kinds) or any(isinstance(x, bool) for x in v):
        out = [rnd.choice(kinds) for _ in range(n)]
    elif whole and tight:
        out = [rnd.randint(lo, hi) for _ in range(n)]
    elif whole and len(kinds) == len(v):
        if hi - lo == len(v) - 1:                          # 1..n or 0..n-1 in some order
            out = list(range(lo, lo + n))
        else:
            spread = max(hi - lo + 1, 2) * max(1, n // len(v) + 1)
            out = rnd.sample(range(lo, lo + min(max(spread, n), 1 << 30)), n)
        rnd.shuffle(out)
    elif whole:
        spread = max(1, (hi - lo) * max(1, n // len(v)))
        out = [lo + rnd.randint(0, spread) for _ in range(n)]
    else:
        out = [round(rnd.uniform(lo, hi), 3) for _ in range(n)]
    kind = _order_of(v)
    if kind != "mixed" or shape:
        out.sort(reverse=kind == "down" if kind != "mixed" else shape == 2)
    return out


def _more_words(v, n, rnd):
    letters = sorted(set("".join(v))) or ["a"]
    out = list(v)[:n]
    while len(out) < n:
        size = len(rnd.choice(v)) or 1
        out.append("".join(rnd.choice(letters) for _ in range(size)))
    return out


def _looks_like_graph(rows, names):
    return all(isinstance(r, (list, tuple, set)) for r in rows) and all(x.__class__ in (int, str) and x in names for r in rows for x in r) \
        and any(rows)


def _more_graph(names, n, rnd, both_ways, make):
    nbrs = {x: [] for x in names}
    for i in range(1, n):
        for j in {i - 1 if i % 2 else rnd.randrange(i), rnd.randrange(i)}:
            nbrs[names[j]].append(names[i])
            if both_ways:
                nbrs[names[i]].append(names[j])
    return {k: make(v) for k, v in nbrs.items()}


def _bigger(v, n, shape, rnd, tight=False):
    """Data of size n that looks like v: same kind of values, same order if it was sorted."""
    if isinstance(v, str):
        if shape and len(set(v)) > 1 and v.isalnum():
            return (v[0] * n if shape == 1 else "".join(rnd.choice(v) for _ in range(n)))
        return v * max(1, round(n / len(v)))
    if isinstance(v, dict):
        keys = list(v)
        ints = all(_is_int(k) for k in keys)
        names = keys[:n] + [(max(keys) + 1 + i if ints else f"v{i}") for i in range(n - len(keys))]
        if _looks_like_graph(list(v.values()), v):
            both = all(k in v[x] for k in v for x in v[k])
            return _more_graph(names, len(names), rnd, both, type(next(iter(v.values()))))
        return {k: v.get(k, v[rnd.choice(keys)]) for k in names}
    items = list(v)
    if all(isinstance(x, (int, float)) for x in items):
        return type(v)(_more_numbers(items, n, shape, rnd, tight))
    if all(isinstance(x, str) for x in items):
        widths = {len(x) for x in items}
        if len(widths) == 1 and len(items) > 2 and widths == {len(items)} and len(set("".join(items))) <= 4:
            cells = sorted(set("".join(items)))       # a drawn grid
            return type(v)("".join(rnd.choice(cells) for _ in range(n)) for _ in range(n))
        return type(v)(_more_words(items, n, rnd))
    if all(isinstance(x, (list, tuple)) and x for x in items) and all(not isinstance(c, (list, tuple, dict)) for x in items for c in x):
        widths = {len(x) for x in items}
        inner = type(items[0])
        if len(widths) == 1 and (w := widths.pop()) <= 3 and (len(items) != w or w == 2) and all(_is_int(c) for x in items for c in x):
            rows = []          # pairs: edges, intervals, points
            ahead = all(x[0] < x[1] for x in items) if w > 1 else False
            joined = min(c for x in items for c in x[:2]) in (0, 1) and w > 1 and len({c for x in items for c in x[:2]}) == max(c for x in items for c in x[:2]) + (min(c for x in items for c in x[:2]) == 0)
            low = min(c for x in items for c in x[:2])
            for i in range(n):
                if joined:
                    a, b = rnd.randint(0, i) + low, i + 1 + low
                    if i == n - 1:
                        a, b = 0 + low, n - 1 + low
                else:
                    a = rnd.randint(0, 4 * n)
                    b = a + rnd.randint(1, 20) if ahead else rnd.randint(0, 4 * n)
                rest = [rnd.choice(items)[2]] if w == 3 else []
                rows.append(inner(([a, b] + rest)[:w]))
            if _order_of(items) == "up" and not joined:
                rows.sort()
            return type(v)(rows)
        if len({len(x) for x in items}) == 1:        # a table: n rows, n columns
            flat = [c for x in items for c in x]
            if all(isinstance(c, (int, float)) for c in flat):
                in_rows = all(_order_of(x) == "up" for x in items)
                cells = _more_numbers(flat, n * n, 1 if in_rows else 0, rnd)
            else:
                cells = [rnd.choice(flat) for _ in range(n * n)]
            return type(v)(inner(cells[i * n:(i + 1) * n]) for i in range(n))
    if _looks_like_graph(items, range(len(items))):
        both = all(i in items[j] for i in range(len(items)) for j in items[i])
        return type(v)(_more_graph(list(range(n)), n, rnd, both, type(items[0])).values())
    return type(v)(items[i % len(items)] for i in range(n))


def _size_word(v):
    if isinstance(v, str):
        return "length of"
    if isinstance(v, dict):
        return "entries in"
    rows = [x for x in v] if isinstance(v, (list, tuple)) else []
    grown = _bigger(v, 5, 0, random.Random(1)) if rows and isinstance(rows[0], (list, tuple, str)) else []
    if len(grown) == 5 and all(hasattr(r, "__len__") and len(r) == 5 for r in grown) and len(rows[0]) == len(rows):
        return "rows (and columns) of"
    return "length of"


def _grown_stdin(stdin, n, rnd):
    """Input lines: the longest row of numbers (or words) grows; a count line follows it."""
    lines = stdin.rstrip("\n").split("\n")
    rows = [l.split() for l in lines]
    wide = [i for i, r in enumerate(rows) if len(r) > 1]
    sizes = {len(rows[i]) for i in wide}
    out = []
    for i, r in enumerate(rows):
        if i in wide:
            try:
                out.append(" ".join(map(str, _more_numbers([int(x) for x in r], n, 0, rnd))))
            except ValueError:
                out.append(" ".join(_more_words(r, n, rnd)))
        elif len(r) == 1 and r[0].isdigit() and int(r[0]) in sizes:
            out.append(str(n))
        elif not wide and len(r) == 1 and r[0].isdigit():
            out.append(str(n))
        elif not wide and len(r) == 1:
            out.append(_bigger(r[0], n, 0, rnd) if len(r[0]) > 1 else r[0])
        else:
            out.append(lines[i])
    return "\n".join(out) + "\n"


def measure_script(code, extra="", stdin=""):
    """Any program: grow the lists, strings and numbers written at its top level (or its input lines)."""
    tree = ast.parse(code + ("\n\n" + extra if extra.strip() else ""))
    find = _Inputs(tree)
    tree.body = [find.visit(s) for s in tree.body]
    if not find.found and not stdin.strip():
        for node, v, name in find.spare:
            find.found.append((v, name, node.lineno))
            swap = ast.copy_location(ast.Call(_ref("_in"), [ast.Constant(len(find.found) - 1)], []), node)
            for parent in ast.walk(tree):
                if isinstance(parent, ast.Call):
                    parent.args = [swap if a is node else a for a in parent.args]
                elif isinstance(parent, ast.For) and parent.iter is node:
                    parent.iter = swap
    values = [f[0] for f in find.found]
    data = [i for i, v in enumerate(values) if not _is_int(v)]
    numbers = [i for i, v in enumerate(values) if _is_int(v)]
    reads = bool(stdin.strip()) and any(isinstance(n, ast.Name) and n.id in ("input", "stdin") or
                                        isinstance(n, ast.Attribute) and n.attr == "stdin" for n in ast.walk(tree))
    if not values and not reads:
        return {"failed": "fixed", "error": None}
    # A number that states a size (len of a list, count of nodes) has to grow with it.
    sizes = set()
    for i in data:
        v = values[i]
        sizes.add(len(v))
        if isinstance(v, (list, tuple)) and all(isinstance(x, (list, tuple)) and len(x) in (2, 3) and _is_int(x[0]) and _is_int(x[1]) for x in v):
            sizes.add(max(max(x[0], x[1]) for x in v) + 1)
            sizes.add(max(max(x[0], x[1]) for x in v))
    linked = [i for i in numbers if values[i] in sizes and data]
    free = [i for i in numbers if i not in linked]
    program = _instrument(tree)
    sink = _Sink()
    saved = sys.stdout, sys.stdin
    shapes = [0, 1, 2] if any(not isinstance(values[i], dict) and _order_of_any(values[i]) == "mixed" for i in data) else [0]

    worst = {}       # numbers that only decide when to stop: held where they cost most
    tight = []

    def start(n, held):
        runs = []
        primes = {i: _next_prime(x) for i, x in held.items()} if held and not (data or reads) and min(held.values()) >= 64 else {}
        for shape in shapes:
            for pick in [held] + ([primes] if primes and primes != held else []):
                rnd = random.Random(n * 7 + shape)
                now = {**worst, **pick}
                grown = [now[i] if i in now else _bigger(v, n, shape, rnd, bool(tight)) if i in data and n else n if i in linked and n else v
                         for i, v in enumerate(values)]
                text = _grown_stdin(stdin, n, rnd) if reads and n else stdin

                def go(grown=grown, text=text):
                    sys.stdin = io.StringIO(text)
                    g = {"__name__": "__main__", "_in": grown.__getitem__, **_HOOKS}
                    exec(program, g)
                runs.append(go)
        return runs

    def cost(n, held):
        """Most steps and bytes over the shapes; endless when over budget."""
        _m.limit = STEP_LIMIT // 8
        try:
            got = [_once(f) for f in start(n, held)]
        except (_Budget, RecursionError, MemoryError):
            return 1e12, 0
        except Exception:
            return 0, 0
        finally:
            _m.limit = STEP_LIMIT
        return max(g[0] for g in got), max(g[1] for g in got)

    sys.stdout = sink
    _m.steps, _m.limit = 0, STEP_LIMIT
    try:
        ok = []
        for s in list(shapes):      # keep the shapes this program accepts
            shapes[:] = [s]
            try:
                _once(start(8 if data or reads else 0, {})[0])
                ok.append(s)
            except (_Budget, RecursionError):
                ok.append(s)
            except Exception:
                pass
        shapes[:] = ok
        if not ok:
            return {"failed": "shape", "error": None}

        def moves(i):
            """How fast the work grows with a number. 0 when it only picks a stopping point."""
            v = values[i]
            if not (data or reads):
                low, mid, big = (cost(0, {i: v * m}) for m in (1, 64, 4096))
                if mid[0] >= 1e12 or big[0] > mid[0] > low[0]:
                    return big[0] / max(1, low[0])
                return big[1] / 1e5 if big[1] > 2 * mid[1] and big[1] > 1e5 else 0.0
            small, mid, big = (cost(128, {i: v * m}) for m in (1, 4, 16))
            if min(small[0], mid[0], big[0]) >= 1e12:
                small, mid, big = (cost(32, {i: v * m}) for m in (1, 4, 16))
            if big[0] > mid[0] * 1.2 and mid[0] > small[0] * 1.1:
                return big[0] / max(1, small[0])
            if big[1] > mid[1] * 2 and mid[1] > small[1] * 1.5:
                return big[1] / max(1, small[1])
            tries = {v: small[0], v * 4: mid[0], v * 16: big[0], -1: cost(128, {i: -1})[0], v * 4096: cost(128, {i: v * 4096})[0]}
            top = max(tries, key=tries.get)
            if tries[top] > small[0] * 1.2 and tries[top] < 1e12:
                worst[i] = top
            elif tries[top] < 1e12:      # a lucky early stop may show at some sizes only
                def total(x):
                    return sum(cost(n, {i: x})[0] for n in (16, 32, 48, 64, 96, 128))
                usual = total(v)
                far = max((-1, v * 4096), key=total)
                if usual * 1.02 < total(far) < 1e12:
                    worst[i] = far
            return 0.0

        ranked = sorted(((moves(i), -i) for i in free[:4]), reverse=True)
        live = [-j for m, j in ranked if m > 0]
        taken, names, legend = set(), [], []

        def letter(i, default):
            own = find.found[i][1]
            c = own if own.isidentifier() and len(own) == 1 and own not in taken else next(x for x in (default, "k", "m", "t", "w") if x not in taken)
            taken.add(c)
            return c

        if data or reads:
            taken.add("n")
            names.append("n")
            what = [f"{_size_word(values[i])} {find.found[i][1]}" for i in data[:3]]
            legend.append("n: " + (", ".join(what) if what else "how much input is read"))
            live = live[:1]
        for i in live[:2]:
            c = letter(i, "n" if not names else "k")
            names.append(c)
            own = find.found[i][1]
            legend.append(f"{c}: " + (f"the value of {own}" if own != c else "its value"))
        if not names:
            return {"time": "O(1)", "space": "O(1)", "sure": True, "vars": [], "rows": [], "from": 0, "to": 0, "auto": True,
                    "legend": "the numbers in the program don't change how much work it does"}
        if data or reads:
            within = live and values[live[0]] <= min([len(values[i]) for i in data] or [0])
            tight[:] = live if not within else []
            make = (lambda n, k: None if within and k > n else start(n, {live[0]: k})) if live else (lambda n: start(n, {}))
        elif len(live) == 2:
            make = lambda a, b: start(0, {live[0]: a, live[1]: b})
        else:
            make = lambda a: start(0, {live[0]: a})
        got = _measure(make, names, 5 if "random" in code else 1)
        got.update(auto=True, legend=", ".join(legend))
        return got
    finally:
        sys.stdout, sys.stdin = saved
        _m.steps = 0
        _m.limit = float("inf")


def _next_prime(x):
    x = max(x, 2)
    while x < 1 << 30 and any(x % d == 0 for d in range(2, math.isqrt(x) + 1)):
        x += 1
    return x


def _order_of_any(v):
    if isinstance(v, str):
        return "mixed" if len(set(v)) > 1 and v.isalnum() else "up"
    try:
        return _order_of(list(v)) if isinstance(v, (list, tuple)) and all(isinstance(x, (int, float)) for x in v) else "up"
    except TypeError:
        return "up"


def complexity_json(mode, code, a="", b="", c=""):
    import json
    try:
        got = measure_problem(code, a, b) if mode == "problem" else measure_script(code, a, b)
    except _Budget:
        got = {"failed": "slow", "error": None}
    except Exception as e:
        got = {"failed": "error", "error": f"{type(e).__name__}: {e}"[:200]}
    return json.dumps(got)
