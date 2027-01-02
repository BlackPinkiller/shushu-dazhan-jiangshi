# 丧尸怎么画的那段（src/horde.js 的 man、old、pick、made、parts，gl.js 的 many，body.js 的 down，main.js 的 back、lick），编成机器码。只管常见的；少见的停下来交还给 horde.js
# 全按双精度算，跟脚本里一个算法，写出来的数逐位一样：那边改了，这边跟着改，跑 python tools/wasm/men.py（一分多钟），再用 tools/mencheck.mjs 四张图对一遍。改了 phys.py 的摆法也要重跑
import base64, os, re, ast, numba, numpy as np
from wasm import *; import wasm as W0; import phys as P; import llvmlite.binding as b
from numba import types
f64 = types.float64; DP = types.CPointer(f64); G = globals()
for k in dir(P):
    if k.startswith('o_'): G[k] = getattr(P, k)
MAX, LANES, NCOL = P.MAX, P.LANES, P.NCOL; RN, NP, CAP, PC = 2200, 12, 90000, 34; HS, STORE = 16384, 1300000
# 多出来的那块：先排双精度的表，再排小数、整数、字节
at = [0]; LAY = {}
def put(k, n, w):
    at[0] = (at[0] + 15) // 16 * 16; LAY[k] = (at[0], n, w); G[('d_' if w == 8 else 'x_' if w in (4, -4) else 'b_') + k] = at[0] // abs(w); at[0] += n * abs(w)
for k, n in dict(par=64, fr=16 * 36 * 8, dn=10 * 134 * 8, pt=16 * 14 * 8, helm=8, cut=40, dur=16, fl=160, ksc=32).items(): put(k, n, 8)
for k, n in dict(data=CAP * 16, p=RN * 24, bx=RN, by=RN, up=RN, own=RN * PC * 12, bin=960, binP=960, bt=MAX, pose=(340 + 6 * 36) * 24, dq=24, st=STORE).items(): put(k, n, 4)
for k, n in dict(tv=RN, keep=256, cutI=40, clip=64, kdk=32, hk=HS, ho=HS, hc=HS, out=8).items(): put(k, n, -4)
for k, n in dict(cnt=RN, kd=MAX).items(): put(k, n, 1)
EXT = at[0]
SRC = r'''
@inl
def clamp(v, a, b): return a if v < a else b if v > b else v
@inl
def fr1(v): return v - math.floor(v)
@inl
def ss(a, b, x):
    x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x)
@inl
def top(A, l, x):
    c = int((x + 620.) / 16.)
    return 0. if c < 0 or c >= NCOL else A[o_top + l * NCOL + c]
@inl
def lamp(D, k, px, py):
    o = d_par + 16 + k * 4; dx = px - D[o]; dy = py - D[o + 1]; a = math.sqrt(dx * dx + dy * dy) / D[o + 2]; return clamp((a - .7) / .7, 0., 1.) * D[o + 3] + 1. - D[o + 3]
@inl
def dim(D, px, py):
    a = lamp(D, 0, px, py); b = lamp(D, 1, px, py); return a if a < b else b
@inl
def spr(X, D, n, t, x, y, w, h, rot, cr, cg, cb, a, fog, flip, skew, dr):
    o = x_data + n * 16; X[o] = x; X[o + 1] = y; X[o + 2] = w; X[o + 3] = h
    X[o + 4] = D[t + 2] if flip else D[t]; X[o + 5] = D[t + 1]; X[o + 6] = D[t] if flip else D[t + 2]; X[o + 7] = D[t + 3]
    X[o + 8] = cr; X[o + 9] = cg; X[o + 10] = cb; X[o + 11] = a; X[o + 12] = rot; X[o + 13] = fog; X[o + 14] = skew; X[o + 15] = dr
@inl
def many(X, n, q, m, x, y, c, s, k, cr, cg, cb, a, fog, ro):
    o = x_data + n * 16
    for j in range(m):
        u = X[q + 4] * k; v = X[q + 5] * k; X[o] = x + c * u - s * v; X[o + 1] = y + s * u + c * v; X[o + 2] = X[q + 6] * k; X[o + 3] = X[q + 7] * k
        X[o + 4] = X[q]; X[o + 5] = X[q + 1]; X[o + 6] = X[q + 2]; X[o + 7] = X[q + 3]
        X[o + 8] = X[q + 9] * cr; X[o + 9] = X[q + 10] * cg; X[o + 10] = X[q + 11] * cb; X[o + 11] = a; X[o + 12] = X[q + 8] + ro; X[o + 13] = fog; X[o + 14] = 0.; X[o + 15] = 0.; o += 16; q += 12
@inl
def piece(X, D, o, t, x, y, w, h, a, c, s, r, g, b):
    u = D[t + 4] * w; v = D[t + 5] * h; X[o] = D[t]; X[o + 1] = D[t + 1]; X[o + 2] = D[t + 2]; X[o + 3] = D[t + 3]
    X[o + 4] = x + (c * u - s * v); X[o + 5] = y + (s * u + c * v); X[o + 6] = w * D[t + 6]; X[o + 7] = h * D[t + 7]; X[o + 8] = a; X[o + 9] = r; X[o + 10] = g; X[o + 11] = b
@inl
def limb(X, D, o, t, q, a, b, sc, f):
    x = X[q + a * 2]; y = X[q + a * 2 + 1]; dx = X[q + b * 2] - x; dy = X[q + b * 2 + 1] - y; L = math.sqrt(dx * dx + dy * dy); c = 1.; s = 0.
    if L == 0.: d = 9. * sc
    else: d = 9. * sc / L; c = -dy / L; s = dx / L
    piece(X, D, o, t, x + dx * d, y + dy * d, 26. * sc, 26. * sc, math.atan2(dx, -dy), c, s, .8 if f else 1., .8 if f else 1., .82 if f else 1.)
@inl
def trunk(X, D, o, t, q, a, e, px, py, k, sc):
    ux = X[q + a] - X[q + e]; uy = X[q + a + 1] - X[q + e + 1]; L = math.sqrt(ux * ux + uy * uy); c = 1.; s = 0.
    if L == 0.: d = k * sc
    else: d = k * sc / L; c = uy / L; s = -ux / L
    piece(X, D, o, t, px + ux * d, py + uy * d, 26. * sc, 26. * sc, math.atan2(-ux, uy), c, s, 1., 1., 1.)
@inl
def parts(X, Y, D, kind, q, sc, m, o0):
    T = d_pt + kind * 112; o = o0
    if m != 2047:
        for z in range(10):
            I = x_cutI + z * 4; a = m >> Y[I] & 1
            if a == (m >> Y[I + 1] & 1) or o - o0 >= 240: continue
            j = q + Y[I + 2] * 2; to = q + Y[I + 3] * 2; sg = 1. if a else -1.; dx = (X[j] - X[to]) * sg; dy = (X[j + 1] - X[to + 1]) * sg; r = D[d_cut + z * 4]; L = math.sqrt(dx * dx + dy * dy); e = r * .62 * sc / (L if L != 0. else 1.); d = r * 1.9 * sc; c = .8 if Y[I + 3] in (6, 7, 10, 11) else 1.
            piece(X, D, o, T + 104, X[j] + dx * e, X[j + 1] + dy * e, d, d, D[d_cut + z * 4 + 1], D[d_cut + z * 4 + 2], D[d_cut + z * 4 + 3], c, c, c); o += 12
    for z in range(6):
        k, a, b, f = ((6, 1, 6, 1), (7, 6, 7, 1), (9, 10, 11, 1), (8, 3, 10, 1), (5, 8, 9, 0), (4, 3, 8, 0))[z]
        if m >> k & 1: limb(X, D, o, T + k * 8, q, a, b, sc, f); o += 12
    if m >> 10 & 1: trunk(X, D, o, T + 88, q, 4, 6, (X[q + 4] + X[q + 6]) / 2., (X[q + 5] + X[q + 7]) / 2., 3.125, sc); o += 12
    if m >> 1 & 1:
        trunk(X, D, o, T + 80, q, 2, 4, (X[q + 2] + X[q + 4]) / 2., (X[q + 3] + X[q + 5]) / 2., -2.625, sc); o += 12
        if D[T + 96 + 2] != 0.:
            dx = X[q + 6] - X[q + 2]; dy = X[q + 3] - X[q + 7]; L = math.sqrt(dx * dx + dy * dy); c = 1.; s = 0.
            if L != 0.: c = dy / L; s = dx / L
            piece(X, D, o, T + 96, (X[q + 2] + X[q + 6]) / 2., (X[q + 3] + X[q + 7]) / 2., 26. * sc, 26. * sc, math.atan2(dx, dy), c, s, 1., 1., 1.); o += 12
    if m & 1: trunk(X, D, o, T, q, 0, 2, X[q + 2], X[q + 3], 5., sc); o += 12
    if m >> 2 & 1: limb(X, D, o, T + 16, q, 1, 4, sc, 0); o += 12
    if m >> 3 & 1: limb(X, D, o, T + 24, q, 4, 5, sc, 0); o += 12
    return (o - o0) // 12
# 关节在哪：躺着的 134 格接在站着的 36 格后头，大块头另一套
@inl
def jat(f, brute, kind): return x_pose + ((340 + (kind - 10) * 36 if kind > 9 and f < 1000 else 170 if brute else 0) + (f if f < 1000 else f - 964)) * 24
# 拼好的样子，拼过一次就存着
@inl
def made(X, Y, D, f, m, kind, brute, piv):
    key = ((f if f < 1000 else f - 936) * 2048 + m) * 64 + kind + 1; h = (key * 40503 >> 7) & 16383
    while True:
        k = Y[x_hk + h]
        if k == key: return h
        if k == 0: break
        h = (h + 1) & 16383
    if Y[x_out + 1] > 9000 or Y[x_out + 2] > STORE - 500:
        for z in range(16384): Y[x_hk + z] = 0
        Y[x_out + 1] = 0; Y[x_out + 2] = 0; h = (key * 40503 >> 7) & 16383
    J = jat(f, brute, kind)
    for z in range(12): X[x_dq + z * 2] = X[J + z * 2]; X[x_dq + z * 2 + 1] = X[J + z * 2 + 1] - piv
    o = Y[x_out + 2]; c = parts(X, Y, D, kind, x_dq, 1., m, x_st + o); Y[x_hk + h] = key; Y[x_ho + h] = x_st + o; Y[x_hc + h] = c; Y[x_out + 1] += 1; Y[x_out + 2] = o + c * 12; return h
@inl
def hat(X, D, n, hx, hy, nx, ny, sc, cr, cg, cb, al, fog):
    w = 14. * sc; a = math.atan2(nx - hx, hy - ny); c = math.cos(a); q = math.sin(a); u = D[d_helm + 4] * w; v = D[d_helm + 5] * w
    spr(X, D, n, d_helm, hx + c * u - q * v, hy + q * u + c * v, w * D[d_helm + 6], w * D[d_helm + 7], a, cr, cg, cb, al, fog, False, 0., 0.)
@inl
def hatat(X, D, n, f, brute, x, y, ro, sc, cr, cg, cb, al, fog):
    J = jat(f, brute, 0); piv = 18. if f < 1000 else 3.; C = math.cos(ro); Q = math.sin(ro)
    a = X[J] * sc; b = (X[J + 1] - piv) * sc; X[x_dq] = x + C * a - Q * b; X[x_dq + 1] = y + piv * sc + Q * a + C * b
    a = X[J + 2] * sc; b = (X[J + 3] - piv) * sc; X[x_dq + 2] = x + C * a - Q * b; X[x_dq + 3] = y + piv * sc + Q * a + C * b
    hat(X, D, n, X[x_dq], X[x_dq + 1], X[x_dq + 2], X[x_dq + 3], sc, cr, cg, cb, al, fog)
@inl
def cell(x, y):
    a = int(y / 50.); b = int((x + 40.) / 60.); return min(max(a, 0), 19) * 48 + min(max(b, 0), 47)
@inl
def crowd(X, T, x, y, h):
    m = X[x_binP + cell(x, y)]; k = 1. if m < 3. else 1.9 / m; v = h * .61803 + T * .05; return clamp((k - (v - math.floor(v))) / (k * .25), 0., 1.)
@inl
def fire(X, D, n, st, k, x, y, w, h, a, fl, sk): spr(X, D, n, d_fl + (st * 20 + int(k) % 20) * 4, x + sk * h * .5, y + h * .5, w, h, 0., .94, .9, .92, a * .8, 0., fl, sk, 20.)
@inl
def lean(A, l, x, dep, ay, til, k):
    sl = 0.
    if k != 0. and top(A, l, x) > 26.: sl = (top(A, l, x - 22.) - top(A, l, x + 22.)) / 44.
    return k * (-math.atan(clamp(sl, -.7, 1.7)) + til * (.55 if dep > 6. or ay > 24. else .12))
def men(A, C, B, X, Y, D, q, e, n, behind):
    P = d_par; l0 = D[P]; r0 = D[P + 1]; nl = D[P + 2]; T = D[P + 3]; t = D[P + 4]; AL = D[P + 5]; ka = D[P + 6]; kb = D[P + 7]; kr = D[P + 8]; KF = int(D[P + 9]); lazy = D[P + 10] != 0.; H6 = D[P + 11]
    while q < e:
        i = C[o_rank + q]; q += 1
        if B[o_tp + i] or (behind and A[o_x + i] < -300. and A[o_y + i] < H6): continue
        ty = B[o_type + i]; kd = B[BKD + i]; id = C[o_id + i]; bt = X[x_bt + i]; zz = A[o_z + i]; ox = zz * 90.; oy = zz * 190.; ax = A[o_ax + i]; ay = A[o_ay + i]; R0 = A[o_r0 + i]; burn = A[o_burn + i]; st = B[o_st + i]; HD = A[o_hs + i]; X0 = ax + ox; vr = B[o_vr + i]
        if ty > 3 or n > 89800: q -= 1; break
        cull = X0 < l0 or X0 > r0 or (HD > 54. and ((id + KF) & 3) != 0)
        dt = t - A[o_ant + i]; an = B[o_an + i]; fl = A[o_fl + i]; tum = A[o_tum + i]; mi = B[o_mi + i]; on = an >= 10 and an < 200; g = C[o_rg + i] - 1; ek = 0; kind = 0; x = A[o_x + i]; y = A[o_y + i]; way = 0; u = 0.; c0 = 0; c1 = 0; cat = 0; fly = False; brute = ty == 2
        if not cull:
            ek = 0 if (kd == 20 and bt == 0.) or (kd == 14 and A[o_hp + i] <= A[o_mhp + i] * .48) else kd; kind = Y[x_kdk + ek]
            if bt > 0. or kind == -1 or (kind >= 0 and brute) or (ty < 2 and vr > 7): q -= 1; break
            if kind < 0: kind = 9 if brute else 8 if ty == 3 else vr
            if g >= 0:
                if X[x_up + g] > 0.: q -= 1; break
            elif st and on and dt > 2.6 and fl <= 0.: way = 1
            elif st or fl > 0. or tum > 0. or on:
                crawl = (mi & 24) == 24
                if not on:
                    if st or not crawl: q -= 1; break
                else:
                    c0 = Y[x_clip + (an - 10) * 4]; c1 = Y[x_clip + (an - 10) * 4 + 1]; cat = Y[x_clip + (an - 10) * 4 + 2]; vy = A[o_vy + i]; vx = A[o_vx + i]; sp = math.sqrt(vx * vx + vy * vy); hit0 = B[o_con + i] > 0 or y < A[o_r + i] + 3.; fly = fl > 0. and sp > 110. and not (hit0 and vy < 40.); u = dt * (.78 if brute else 1.); go = False
                    if cat == 0: go = not fly and (hit0 or not fl > 0.)
                    elif fly and fl > .2 and sp > 170. and u > .1: go = True
                    elif st: go = cat == 1 or cat == 2
                    elif cat == 1 or cat == 2: go = u >= D[d_dur + an - 10]
                    else: go = not fl > 0. and tum <= .56 and u > .34
                    if go: q -= 1; break
                    way = 2
        # 身上着火的，先在背后垫一团大的
        if burn > 0. and HD <= 30.:
            Y0 = ay - R0 + oy; w = crowd(X, T, X0, Y0 + 18., id)
            if w > 0.:
                s = (D[d_ksc + kd] if D[d_ksc + kd] != 0. else 1.95 if brute else 1.28 if ty == 3 else R0 / 8. * 1.1) * (.84 + .3 * (id % 7) / 7.) * (.4 + .6 * w); sk = clamp(-A[o_avx + i] / 600., -.2, .2)
                if st: fire(X, D, n, 0, T * 10. + id * 5.1, X0, Y0 - 3., 36. * s, 16. * s, w, (id & 1) != 0, 0.)
                else: fire(X, D, n, 1, T * 11. + id * 7.3, X0 - 1., Y0 + 3., 20. * s, 45. * s, w, (id & 1) != 0, sk)
                n += 1
        if cull: continue
        sc = D[d_ksc + ek] if D[d_ksc + ek] != 0. else 1.95 if brute else 1.28 if ty == 3 else R0 / 8. * 1.1; fog = .04 + .16 * zz; hit = A[o_hit + i]
        # 人多的时候隔一帧照上一帧的样子画
        if lazy and ((id + KF) & 1) and A[o_lu + i] > 0. and ek < 2 and not st and g < 0 and burn <= 0. and hit <= 0. and fl <= 0. and tum <= 0. and not on:
            if HD > 46.: continue
            L = A[o_lu + i]; f = C[o_fr + i]; ro = A[o_dro + i]; m0 = mi & ~24 if f >= 1000 and (mi & 24) == 24 else mi; by = ay - R0 + oy; CO = math.cos(ro); SI = math.sin(ro)
            if m0 & 63:
                piv = 18. if f < 1000 else 3.; h = made(X, Y, D, f, Y[x_keep + (m0 & 63) + (id & 3) * 64], kind, brute, piv); m = Y[x_hc + h]; many(X, n, Y[x_ho + h], m, X0, by + piv * sc, CO, SI, sc, L * .97, L, L * 1.03, 1., fog, ro); n += m
            elif f >= 1000:
                o = d_dn + (kind * 134 + f - 1000) * 8; a = D[o + 4] * sc; b = D[o + 5] * sc - 3. * sc; spr(X, D, n, o, X0 + CO * a - SI * b, by + 3. * sc + SI * a + CO * b, D[o + 6] * sc, D[o + 7] * sc, ro, L * .97, L, L * 1.03, 1., fog, False, 0., 0.); n += 1
            else:
                o = d_fr + (kind * 36 + f) * 8; w = 60. * sc; u = D[o + 4] * w; v = D[o + 5] * w; spr(X, D, n, o, X0 + CO * u - SI * v, by + 18. * sc + SI * u + CO * v, w * D[o + 6], w * D[o + 7], ro, L * .97, L, L * 1.03, 1., fog, False, 0., 0.); n += 1
            if kd == 1 and not mi & 1: hatat(X, D, n, f, brute, X0, by, ro, sc, L * .97, L, L * 1.03, 1., fog); n += 1
            continue
        l = B[o_lane + i]; dep = top(A, l, x) - y - A[o_r + i]; dep = dep if dep > 0. else 0.; hid = 0.
        if dep > 0.:
            for z in range(1, 4):
                if z > l: break
                hid += clamp(top(A, l - z, x + 9. * z) - y + 4. - 19. * z, 0., 18.)
            if hid > dep: hid = dep
        hid = HD + (hid - HD) * (kb if HD > 54. else ka); A[o_hs + i] = hid
        if hid > 46.: continue
        L = (1. - .5 * clamp(hid / 58., 0., 1.)) * (.84 + .3 * (id * 61 % 17) / 17.) * (1. + nl * (.12 + .62 * dim(D, x + ox, y + oy + 14.))); cr = L * .97; cg = L; cb = L * 1.03; al = AL; A[o_lu + i] = L
        if hit > 0.: cr += hit * .5; cg += hit * .4; cb += hit * .3
        if st:
            life = A[o_life + i]; k = A[o_ct + i] / life; al = clamp((1. - k) * 4.5, 0., 1.); cr *= .8; cg *= .75; cb *= .75
            if life < 1.4 or burn > 0. or B[o_why + i] >= 4:
                k = clamp(k * 3., 0., 1.) if life < 1.4 else .75; cr *= 1. - .8 * k; cg *= 1. - .84 * k; cb *= 1. - .84 * k
        elif burn > 0.: cr *= .46; cg *= .37; cb *= .34
        elif A[o_mad + i] > 0.: cr *= 1.1; cg *= .97; cb *= .95
        sx = X0; sy = 0.
        if g >= 0:
            m = Y[x_keep + (mi & 63) + (id & 3) * 64]; o = x_p + g * 24; at = x_own + g * 408; bx = X[x_bx + g]; by = X[x_by + g]
            if Y[x_tv + g] != m:
                for z in range(12): X[x_dq + z * 2] = X[o + z * 2] - bx; X[x_dq + z * 2 + 1] = X[o + z * 2 + 1] - by
                Y[x_tv + g] = m; B[BCNT + g] = parts(X, Y, D, kind, x_dq, sc, m, at)
            k2 = B[BCNT + g]; many(X, n, at, k2, bx + ox, by + oy, 1., 0., 1., cr, cg, cb, al, fog, 0.); n += k2; sx = X[o + 4] + ox; sy = X[o + 5] + oy
            if ek == 1 and m & 1: hat(X, D, n, X[o] + ox, X[o + 1] + oy, X[o + 2] + ox, X[o + 3] + oy, sc, cr, cg, cb, al, fog); n += 1
        else:
            air = False
            if way == 1: f = C[o_fr + i]; ro = A[o_dro + i]
            elif way == 2:
                v = float(int(u * 16.)); v = v if v > 0. else 0.; f = 1000 + c0 + int(min(float(c1 - 1), v)); air = cat == 0; til = (id * 7919 % 100) / 100. - .5
                k = 0. if cat < 2 else 1. - ss(0., .4, u) if cat == 2 else 1. if cat == 3 else ss(0., .3, u) if cat == 4 else ss(.3, .6, u); to = til * .5 if air else lean(A, l, x, dep, ay, til, k); ro = A[o_dro + i]; ro = ro + (to - ro) * (.1 if air else .2)
            else:
                P0 = A[o_ph + i]; dro = A[o_dro + i]
                if (mi & 24) == 24:
                    B[o_an + i] = 6; sl = (top(A, l, x - 22.) - top(A, l, x + 22.)) / 44.; ro = dro + (-math.atan(clamp(sl, -.5, 1.7)) - dro) * kr; f = 1126 + int(fr1(P0 * 1.5) * 8.)
                else:
                    sp = -A[o_avx + i]; onG = ay < R0 + 5.
                    if onG and dep < 16.: w = 3 if B[o_dz + i] and not brute else 2 if sp < 16. and x < 60. else 1 if sp > 88. else 0
                    elif dep > 22.: w = 4
                    else: w = 2 if x < 30. and dep < 14. else 5
                    if w != an and (an == 255 or dt > .5): B[o_an + i] = w; A[o_ant + i] = t
                    else: w = an
                    til = (id * 7919 % 100) / 100. - .5; ro = 0.
                    if w == 0: f = int(fr1(P0 * .8) * 8.)
                    elif w == 1: f = 8 + int(fr1(P0) * 8.)
                    elif w == 2:
                        f = 22 + int(fr1(P0 * 1.6) * 4.)
                        if not onG: ro = til * .5
                    elif w == 3: f = 32 + int(fr1(P0 * .9) * 4.)
                    elif w == 4: v = fr1(P0 * .7 + id * .37); f = 16 + int(v * 6.) if id & 3 else 26 + int(v * 4.); ro = til * 1.7
                    else:
                        sl = (top(A, l, x - 26.) - top(A, l, x + 26.)) / 52.; f = 16 + int(fr1(P0 * 1.15) * 6.); ro = (0. if x < 30. else -math.atan(clamp(sl, -.5, 2.)) * .42) + til * .5
                    ro = dro + (ro - dro) * kr
            if ek == 2 and f >= 1000: f = 30 + (id & 1) if st else 26 if (mi & 24) == 24 else 32; air = False
            C[o_fr + i] = f; A[o_dro + i] = ro; m0 = mi & ~24 if f >= 1000 and (mi & 24) == 24 and not st else mi; by = ay - (A[o_r + i] if st else R0) + oy; y1 = ay + oy + 2. if air else by; CO = math.cos(ro); SI = math.sin(ro)
            if m0 & 63 or (ek > 1 and f >= 1000):
                piv = 18. if f < 1000 else 3.; h = made(X, Y, D, f, Y[x_keep + (m0 & 63) + (id & 3) * 64], kind, brute, piv); m = Y[x_hc + h]; many(X, n, Y[x_ho + h], m, sx, y1 + piv * sc, CO, SI, sc, cr, cg, cb, al, fog, ro); n += m; sy = y1 + (0. if air else 18. if f < 1000 else 6.) * sc
            elif f >= 1000:
                o = d_dn + (kind * 134 + f - 1000) * 8; a = D[o + 4] * sc; b = D[o + 5] * sc - 3. * sc; spr(X, D, n, o, sx + CO * a - SI * b, y1 + 3. * sc + SI * a + CO * b, D[o + 6] * sc, D[o + 7] * sc, ro, cr, cg, cb, al, fog, False, 0., 0.); n += 1; sx += a; sy = y1 + D[o + 5] * sc
            else:
                sy = by + 18. * sc; o = d_fr + (kind * 36 + f) * 8; w = 60. * sc; u = D[o + 4] * w; v = D[o + 5] * w; spr(X, D, n, o, sx + CO * u - SI * v, sy + SI * u + CO * v, w * D[o + 6], w * D[o + 7], ro, cr, cg, cb, al, fog, False, 0., 0.); n += 1
            if ek == 1 and not mi & 1: hatat(X, D, n, f, brute, sx, y1, ro, sc, cr, cg, cb, al, fog); n += 1
        # 身上再冒一两条小火苗
        if burn > 0. and hid < 30.:
            z = cell(sx, sy); X[x_bin + z] += 1.; w = crowd(X, T, sx, sy, id)
            if w > 0. and not X[x_binP + z] > 4.:
                s = sc * (.85 if st else 1.) * (.45 + .55 * w); sk = clamp(-A[o_avx + i] / 600., -.2, .2); k = 2. if st else 1.
                fire(X, D, n, 1, T * 12. + id * 3.7, sx + (id * 13 % 7 - 3) * k * s, sy - (4. if st else 8.) * s, 8. * s, 14. * s, w, (id & 1) != 0, sk); n += 1
                if id % 3 == 0: fire(X, D, n, 1, T * 11. + id * 9.1, sx + (id * 29 % 7 - 3) * k * s, sy + (-3. if st else 3.) * s, 7. * s, 11. * s, w, (id & 2) != 0, sk); n += 1
    Y[x_out] = n; return q
'''
class Load(ast.NodeTransformer):        # 从数组里读出来的都当双精度、长整数
    def visit_Subscript(s, n):
        s.generic_visit(n)
        if not isinstance(n.ctx, ast.Load) or not isinstance(n.value, ast.Name): return n
        f = {'A': 'F8', 'X': 'F8', 'B': 'I8', 'C': 'I8', 'Y': 'I8'}.get(n.value.id); return ast.Call(ast.Name(f, ast.Load()), [n], []) if f else n
def compile_():
    import math
    g = {**G, 'math': math, 'F8': np.float64, 'I8': np.int64, 'inl': numba.njit(inline='always', error_model='numpy', _nrt=False)}; g['BKD'] = 0; g['BCNT'] = 0
    # kd、cnt 在多出来的那块里，从 B 的开头数过去
    base = P.NF * 4 + 1024 + P.NI * 4; XB = (base + P.NU + 65535) // 65536 * 65536; g['BKD'] = XB + LAY['kd'][0] - base; g['BCNT'] = XB + LAY['cnt'][0] - base
    t = ast.fix_missing_locations(Load().visit(ast.parse(SRC))); exec(compile(t, 'men', 'exec'), g); fn = g['men']
    i4 = types.int32; j = numba.njit(i4(F, I, U, F, I, DP, i4, i4, i4, i4), _nrt=False, error_model='numpy', boundscheck=False)(fn); cr = list(j.overloads.values())[0]; ir = cr.library.get_llvm_str(); name = cr.fndesc.llvm_func_name
    tm = b.Target.from_triple('wasm32-unknown-unknown').create_target_machine(cpu='generic', features=W0.FEAT, opt=3, reloc='static', codemodel='default')
    ir = re.sub(r'target datalayout = "[^"]*"', f'target datalayout = "{tm.target_data}"', ir); ir = re.sub(r'target triple = "[^"]*"', 'target triple = "wasm32-unknown-unknown"', ir); ir = ir.replace('numba_fixed_atan2', 'atan2')
    m = b.parse_assembly(ir)
    for f in m.functions:
        if f.is_declaration: continue
        f.linkage = 'external' if f.name == name else 'internal'
    for v in m.global_variables:
        if not v.is_declaration: v.linkage = 'internal'
    m.verify(); pto = b.create_pipeline_tuning_options(speed_level=3, size_level=0); pto.loop_vectorization = pto.slp_vectorization = pto.loop_unrolling = True; pb = b.create_pass_builder(tm, pto)
    for _ in range(2): pm = pb.getModulePassManager(); pm.run(m, pb)
    print('剩下的函数', [(f.name[:40], f.is_declaration) for f in m.functions]); return tm.emit_object(m), XB
def link(o, name):        # 跟 wasm.py 的一样，多留下要从网页借的那几个函数（sin、cos、atan、atan2）
    p = 8; S = []; nimp = 0; imps = []
    while p < len(o): k = o[p]; n, q = rd(o, p + 1); S.append((k, o[q:q + n])); p = q + n
    for k, d in S:
        if k == 2:
            n, q = rd(d, 0)
            for _ in range(n):
                l, q = rd(d, q); q += l; l, q = rd(d, q); nm = d[q:q + l].decode(); q += l; kind = d[q]; q += 1
                if kind == 0: _, q = rd(d, q); nimp += 1
                elif kind == 2: fl, q = rd(d, q); _, q = rd(d, q); q = rd(d, q)[1] if fl & 1 else q
                elif kind == 3: q += 2
                else: raise SystemExit('没见过的 ' + str((kind, nm)))
                imps.append((kind, nm))
    print('借用', imps); assert not any(k == 3 for k, _ in imps), imps
    out = bytearray(o[:8]); ex = leb(1) + leb(len(name)) + name.encode() + b'\0' + leb(nimp)
    for k, d in S:
        if k == 0: continue
        if k == 10: out += b'\7' + leb(len(ex)) + ex
        out += bytes([k]) + leb(len(d)) + d
    return bytes(out)
if __name__ == '__main__':
    o, XB = compile_(); w = link(o, 'men'); print('字节', len(w), '多要内存', EXT // 1024, 'KB')
    open(os.path.join(P.SRC, 'menwasm.js'), 'w', encoding='utf-8', newline='\n').write(f"// 自动写出来的，别手改：python tools/wasm/men.py。丧尸怎么画的那段，编译好的。XB：要的表从内存哪儿开始；MORE：比碰撞多要几页\nexport const XB = {XB}, MORE = {(EXT + 65535) // 65536}, LAY = {__import__('json').dumps(LAY)}, CODE = '{base64.b64encode(w).decode()}';\n" + '''// 那块内存里的各样：表、片子、布娃娃……（sim.X）\nexport const extOf = B => { const o = {}; for (const k in LAY) { const [at, n, w] = LAY[k]; o[k] = new (w === 8 ? Float64Array : w === 4 ? Float32Array : w === -4 ? Int32Array : Uint8Array)(B.buf, XB + at, n); } return o; };\n''')
