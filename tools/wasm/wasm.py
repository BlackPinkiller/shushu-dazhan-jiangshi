# 把一个只有数值循环的 python 函数编成网页能跑的机器码（带向量指令）。用的是电脑上现成的 numba 和 llvmlite，不用另装东西。
import os; os.environ['NUMBA_OPT'] = '0'
import re, ast, inspect, numba, numpy as np, llvmlite.binding as b
from numba import types
f32, i32, u8 = types.float32, types.int32, types.uint8; F, I, U = types.CPointer(f32), types.CPointer(i32), types.CPointer(u8)
b.initialize_all_targets(); b.initialize_all_asmprinters()
FEAT = '+simd128,+nontrapping-fptoint,+bulk-memory,+sign-ext'
def leb(n):
    o = bytearray()
    while True:
        c = n & 127; n >>= 7
        if n: o.append(c | 128)
        else: o.append(c); return bytes(o)
def rd(d, p):
    r = s = 0
    while True:
        c = d[p]; p += 1; r |= (c & 127) << s; s += 7
        if c < 128: return r, p
class Single(ast.NodeTransformer):        # 带小数点的数一律当单精度。不改的话 python 按双精度算，来回转换慢一倍；所以跟小数一起算的整数要写成 1.
    def __init__(s): s.g = {}
    def visit_Constant(s, n):
        if type(n.value) is not float: return n
        k = f'_f{len(s.g)}'; s.g[k] = np.float32(n.value); return ast.Name(k, ast.Load())
def single(fn, src=None):
    v = Single(); t = ast.fix_missing_locations(v.visit(ast.parse(src or inspect.getsource(fn)))); g = dict(fn.__globals__); g.update(v.g); exec(compile(t, fn.__name__, 'exec'), g); return g[fn.__name__]
def obj(fn, sig, src=None):
    """一个函数编成一个目标文件"""
    fn = single(fn, src)
    j = numba.njit(sig, _nrt=False, error_model='numpy', boundscheck=False, fastmath={'nnan', 'ninf', 'nsz', 'contract', 'afn', 'arcp'})(fn)
    cr = list(j.overloads.values())[0]; ir = cr.library.get_llvm_str(); name = cr.fndesc.llvm_func_name
    tm = b.Target.from_triple('wasm32-unknown-unknown').create_target_machine(cpu='generic', features=FEAT, opt=3, reloc='static', codemodel='default')
    ir = re.sub(r'target datalayout = "[^"]*"', f'target datalayout = "{tm.target_data}"', ir); ir = re.sub(r'target triple = "[^"]*"', 'target triple = "wasm32-unknown-unknown"', ir)
    m = b.parse_assembly(ir); keep = m.get_function(name)
    for f in m.functions:
        if f.name != name and not f.is_declaration: f.linkage = 'internal'
        elif f.name == name: f.linkage = 'external'
    for g in m.global_variables:
        if not g.is_declaration: g.linkage = 'internal'
    m.verify(); pto = b.create_pipeline_tuning_options(speed_level=3, size_level=0); pto.loop_vectorization = pto.slp_vectorization = pto.loop_unrolling = True; pb = b.create_pass_builder(tm, pto)
    pm = pb.getModulePassManager(); pm.run(m, pb); pm = pb.getModulePassManager(); pm.run(m, pb)
    left = [f.name for f in m.functions if not f.is_declaration and f.name != name]
    if left: raise SystemExit('多出来的函数：' + str(left))
    return tm.emit_object(m)
def raw(ir, name):
    """直接写的 LLVM 代码（要指定四个一组的时候用）编成目标文件"""
    tm = b.Target.from_triple('wasm32-unknown-unknown').create_target_machine(cpu='generic', features=FEAT, opt=3, reloc='static', codemodel='default')
    m = b.parse_assembly(f'target datalayout = "{tm.target_data}"\ntarget triple = "wasm32-unknown-unknown"\n' + ir); m.verify(); pb = b.create_pass_builder(tm, b.create_pipeline_tuning_options(speed_level=3, size_level=0)); pm = pb.getModulePassManager(); pm.run(m, pb); return tm.emit_object(m)
def link(o, name):
    """目标文件加上出口，去掉没用的段"""
    assert o[:8] == b'\0asm\1\0\0\0'; p = 8; S = []; nimp = 0; imps = []
    while p < len(o):
        k = o[p]; n, q = rd(o, p + 1); S.append((k, o[q:q + n])); p = q + n
    for k, d in S:
        if k == 2:
            n, q = rd(d, 0)
            for _ in range(n):
                l, q = rd(d, q); mod = d[q:q + l]; q += l; l, q = rd(d, q); nm = d[q:q + l].decode(); q += l; kind = d[q]; q += 1
                if kind == 0: _, q = rd(d, q); nimp += 1
                elif kind == 1: q += 1; fl, q = rd(d, q); _, q = rd(d, q); q = rd(d, q)[1] if fl & 1 else q
                elif kind == 2: fl, q = rd(d, q); _, q = rd(d, q); q = rd(d, q)[1] if fl & 1 else q
                elif kind == 3: q += 2
                imps.append((kind, nm))
    if nimp or any(k == 3 for k, _ in imps): raise SystemExit('还要别的东西，网页里没有：' + str(imps))
    out = bytearray(o[:8]); ex = leb(1) + leb(len(name)) + name.encode() + b'\0' + leb(nimp)
    for k, d in S:
        if k == 0: continue
        if k == 10: out += b'\7' + leb(len(ex)) + ex
        out += bytes([k]) + leb(len(d)) + d
    return bytes(out)
