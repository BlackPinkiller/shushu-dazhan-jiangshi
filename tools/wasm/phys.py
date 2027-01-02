# 尸群的碰撞，每一步里最贵的那段（src/sim.js 的 physics 调它）。改完跑 python tools/wasm/phys.py，写出 src/phys.js
# 数据都摊在一块内存里：小数一堆、整数一堆、字节一堆，每样占 MAX 格，顺序照下面三张表。sim.js 的数组就开在这块内存上，不用来回拷
import base64, math, os, re; from wasm import *
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src'); BASE = open(os.path.join(SRC, 'base.js'), encoding='utf-8').read()
num = lambda k: float(re.search(r'\b' + k + r' = (-?[\d.]+)', BASE).group(1)); MAX, LANES, CELL, X0, NX, NY, COLW, NCOL, WD = (int(num(k)) for k in ('MAX', 'LANES', 'CELL', 'X0', 'NX', 'NY', 'COLW', 'NCOL', 'WD')); NC = NX * NY; assert (X0, CELL, COLW, WD, num('SHX'), num('SHY'), num('GRAV'), num('GU')) == (-620, 18, 16, 300, 90, 190, 1500, .9)        # 下面算小数的地方直接写了这几个数
FF = 'x y px py vx vy r fl tum ct im ax ay avx avy burn z hit sp drv slow slT slK eye mad life r0 wf zo ph hp mhp bd rot dro hs lu ant et'.split(); TF = 'sx sy sr sm sl sk svx svy'.split()        # 后一排是按格子排好的临时份：排在一起的在内存里也挨着，找得快
UU = 'lane type st con es km dz tp dn an vr why by mi'.split(); TU = 'sf sc'.split(); II = 'cell ord id rg fr'.split()
G = globals(); PAIR = 7; NEAR = 28
for T in (FF + TF, UU + TU, II):
    for i, k in enumerate(T): G['o_' + k] = i * MAX
NFC, NUC, NIC = len(FF), len(UU), len(II)
o_top = len(FF + TF) * MAX; o_cs = len(II) * MAX; o_pair = o_cs + NC * LANES + 2; o_big = o_pair + MAX * PAIR; o_hot = o_big + MAX; HOT = 4000; o_ls = o_hot + HOT * 2 + 1; o_pv = o_ls + LANES + 2; o_lp = o_pv + MAX * PAIR; o_lq = o_lp + LANES; o_m4 = o_lq + LANES
o_pe = o_top + NCOL * LANES; o_pw = o_pe + MAX * PAIR; o_pi = o_pw + MAX * PAIR; o_pj = o_pi + MAX * PAIR; o_par = o_pj + MAX * PAIR; NF = o_par + 24; o_odd = o_m4 + 1; o_out = o_odd + MAX; o_rank = o_out + 4; o_bk = o_rank + MAX; NI = o_bk + 128; o_pn = len(UU + TU) * MAX; NU = o_pn + MAX * PAIR; ITER = 4; PM = MAX * PAIR - 1; MC = NC * LANES

# 普通丧尸（活着走的、躺着的尸体）自己怎么动。着火的、到点该没的、高级的、上了墙头的不在这儿算，记进 odd，sim.js 的 physics 一只只来（两边写的是同一套，改一边记得改另一边）
def walk(A, C, B, n, tick, night, lost, allodd):
    P = o_par; dt = A[P]; SX = A[P + 1]; FAR = A[P + 2]; surge = A[P + 3]; sl0 = A[P + 4]; mad = A[P + 5]; K0 = A[P + 6]; wv = A[P + 7]; X1 = A[P + 8]; Y1 = A[P + 9]; R1 = A[P + 10]; X2 = A[P + 11]; Y2 = A[P + 12]; R2 = A[P + 13]; FX = A[P + 14]; m = 0
    for i in range(n):
        st = B[o_st + i]; ty = B[o_type + i]; x = A[o_x + i]; y = A[o_y + i]; z = A[o_z + i]
        odd = ty > 3 or B[o_tp + i] != 0 or A[o_burn + i] > 0. or (not st and (allodd or x + z * 90. > SX))
        if st and not odd:
            c = A[o_ct + i] + dt; L = A[o_life + i]
            if x < 0. and not lost and L - c > .7: L = c + .7; A[o_life + i] = L
            if c >= L: odd = True
            else:
                A[o_ct + i] = c
                if (C[o_id + i] + tick) & 3 == 0: c /= L; A[o_r + i] = A[o_r0 + i] * (1. - .72 * c * math.sqrt(math.sqrt(c)))
        if odd: C[o_odd + m] = i; m += 1; continue
        if A[o_hit + i] > 0.: A[o_hit + i] -= dt * 5.
        fl = A[o_fl + i]; tum = A[o_tum + i]; r = A[o_r + i]
        if fl > 0.:
            fl -= dt; A[o_fl + i] = fl
            if not st: tum = max(tum, 1.35 + np.float32(C[o_id + i] & 7) * .1)
        if tum > 0. and ((fl <= 0. and (B[o_con + i] or y < r + 6.)) or st): tum -= dt
        A[o_tum + i] = tum; sl = A[o_slow + i]; vx = A[o_vx + i]; vy = A[o_vy + i]; F = np.float32(0)
        if not st:
            on = False
            if night: a = x + z * 90.; b = y + z * 190.; c = (b - Y1) * 1.25; d = (b - Y2) * 1.25; on = (a - X1) * (a - X1) + c * c < R1 or (a - X2) * (a - X2) + d * d < R2
            e = A[o_eye + i]; d = 0
            if on:
                e += dt
                if e < 2.4: sl = min(sl, .75 if ty == 2 else .42); d = 1
            elif e > 0.: e -= dt * .5
            A[o_eye + i] = e; B[o_dz + i] = d
        if A[o_slT + i] > 0.: A[o_slT + i] -= dt; sl = min(sl, A[o_slK + i])
        if not st and fl <= 0. and tum <= 0.:
            m9 = 1.7 if A[o_mad + i] > 0. else 1.; v = -A[o_sp + i] * sl * m9 * (wv if wv >= 0. else A[o_wf + i])
            if x > FX: v *= max(.06, 1. + FAR * min(1., (x - FX) / 320.))
            a = (v - vx) * 9.; d = np.float32(B[o_lane + i]) - sl0; f = 1500. * (.86 if B[o_con + i] else .5) * A[o_drv + i] * mad * m9 * K0
            if d < 2. and d > -2.: f *= 1. + .45 * surge
            if ty == 2: f *= 1.15
            if sl < 1.: f *= .5
            if FAR < 0. and x > FX: f *= 1. - FAR * min(1., (x - FX) / 160.)
            F = -f if a < -f else f * .6 if a > f * .6 else a
        elif (st or fl <= 0.) and y < r + 3.: F = -vx * (24. if st else 12.)
        A[o_slow + i] = 1.; vx += F * dt; vy -= 1500. * dt; mv = 1100. if fl > 0. else 330.; s2 = vx * vx + vy * vy
        if s2 > mv * mv: c = mv / math.sqrt(s2); vx *= c; vy *= c
        A[o_vx + i] = vx; A[o_vy + i] = vy; A[o_px + i] = x + vx * dt; A[o_py + i] = y + vy * dt; B[o_km + i] = 0
    return m

# 每步过一遍全体：前后站位、走路的相位、换条、数人头。sim.js 的 statStep 调它。墙头上的记进 odd，数出来的写在 out
def stat(A, C, B, n, dt, wallH, seed):
    al = 0; over = 0; near = 0; m = 0; half = wallH * .5
    for i in range(n):
        l = B[o_lane + i]; z = A[o_z + i]; A[o_z + i] = z + ((np.float32(l) + .5) * .1 + A[o_zo + i] - z) * (.025 if B[o_tp + i] else .09)
        if B[o_st + i]: continue
        x = A[o_x + i]; y = A[o_y + i]; ty = B[o_type + i]
        if x > -300. or y > half: al += 1
        if x < 700.: near += 1
        if x < -5. and y > wallH and A[o_fl + i] <= 0.:
            if ty != 6: over += 1
            if x > -300.: C[o_odd + m] = i; m += 1
        a = A[o_avx + i]; b = A[o_avy + i]; sp = math.sqrt(a * a + b * b); con = B[o_con + i]
        A[o_ph + i] += dt * (.5 + .3 * np.float32(C[o_id + i] % 7) / 7. + sp / 130. if con > 2 and sp < 34. else .9 + sp / 62.)
        # 换条：旁边那条低就往那边去，整堵尸墙才齐
        if con and not B[o_tp + i] and ty < 9:
            seed = seed * 1664525 + 1013904223; u = (seed >> 12) & 65535
            if u < 3277:
                c = int((x + 620.) / 16.); k = l + (1 if u & 1 else -1); r = A[o_r + i]
                if k >= 0 and k < LANES and c > 0 and c < NCOL - 1:
                    t = A[o_top + k * NCOL + c]
                    if t < y - r * 1.1 or (y < 14. and t < 10.): B[o_lane + i] = k
                seed = seed * 1664525 + 1013904223; u = (seed >> 12) & 65535
                if y > 40. and u < 2294 and c >= 0 and c < NCOL and A[o_top + l * NCOL + c] - y < r * 2.:
                    e = np.float32(u) / 2294.; A[o_tum + i] = 1. + .4 * e; A[o_vx + i] += 60. + 130. * e; A[o_vy + i] += 20. + 100. * (1. - e)
    C[o_out] = al; C[o_out + 1] = over; C[o_out + 2] = near; C[o_out + 3] = seed
    return m
# 活着的高级丧尸有哪些，顺便给发狂的计时
def scan(A, C, B, n, dt):
    m = 0
    for i in range(n):
        if A[o_mad + i] > 0.: A[o_mad + i] -= dt
    for i in range(n):
        C[o_odd + m] = i; m += 1 if B[o_type + i] > 3 and not B[o_st + i] else 0
    return m

# 照 ord 把每一列都重新排一遍（px、py、cell、ord 每步都重算，不用管）。sim.js 的 resort 调它
def sort(A, C, B, n):
    for c in range(NFC):
        if c == 2 or c == 3: continue
        q = c * MAX
        for i in range(n): A[o_sm + i] = A[q + C[o_ord + i]]
        for i in range(n): A[q + i] = A[o_sm + i]
    for c in range(2, NIC):
        q = c * MAX
        for i in range(n): C[o_rank + i] = C[q + C[o_ord + i]]
        for i in range(n): C[q + i] = C[o_rank + i]
    for c in range(NUC):
        q = c * MAX
        for i in range(n): B[o_sf + i] = B[q + C[o_ord + i]]
        for i in range(n): B[q + i] = B[o_sf + i]
    for i in range(n): C[o_ord + i] = i
    return 0
# 布娃娃要管的：已经软着的、死了的、飞着的、挨了重的。记进 odd
def limp(A, C, B, n, gu):
    m = 0
    for i in range(n):
        C[o_odd + m] = i; m += 1 if C[o_rg + i] or (B[o_st + i] or A[o_fl + i] > 0. or A[o_tum + i] > gu) and B[o_type + i] < 9 else 0
    return m
# 画的先后：镜头里的按远近一排一排排好（rank），bk[b] 是第 b 排到哪儿为止。镜头外头的不排、不画
def rank(A, C, B, n, l, r, nb):
    m = 0
    for b in range(nb + 2): C[o_bk + b] = 0
    for i in range(n):
        z = A[o_z + i]; x = A[o_ax + i] + z * 90.
        if (x < l or x > r) and B[o_type + i] < 9: B[o_sf + i] = 255; continue
        b = int((np.float32(1.46) - z) * 66.); b = 0 if b < 0 else nb - 1 if b > nb - 1 else b; B[o_sf + i] = b; C[o_bk + b + 1] += 1; m += 1
    for b in range(nb): C[o_bk + b + 1] += C[o_bk + b]
    for i in range(n):
        b = B[o_sf + i]
        if b < 255: C[o_rank + C[o_bk + b]] = i; C[o_bk + b] += 1
    return m

def pre(A, C, B, n):
    # 分格：每条道自己一层格子，爬墙的（km 的 1）格子 sim.js 已经填好，在墙头上的是 km 的 2
    for c in range(MC + 2): C[o_cs + c] = 0
    for i in range(n):
        if B[o_km + i] & 1: c = C[o_cell + i]
        else:
            cx = int((A[o_px + i] + 620.) / 18.); cy = int(A[o_py + i] / 18.); cx = 1 if cx < 1 else NX - 2 if cx > NX - 2 else cx; cy = 0 if cy < 0 else NY - 2 if cy > NY - 2 else cy
            c = B[o_lane + i] * NC + cy * NX + cx; C[o_cell + i] = c
        C[o_cs + c + 1] += 1
    s = 0
    for c in range(MC + 2): s += C[o_cs + c]; C[o_cs + c] = s
    # 摆好：cs[c] 是 c 的开头，cs[c+1] 是结尾
    for q in range(n):
        i = n - 1 - q; c = C[o_cell + i] + 1; a = C[o_cs + c] - 1; C[o_cs + c] = a; C[o_ord + a] = i
    for c in range(MC): C[o_cs + c] = C[o_cs + c + 1]
    C[o_cs + MC] = n; C[o_cs + MC + 1] = n; nb = 0
    for a in range(n):
        i = C[o_ord + a]; l = B[o_lane + i]; r = A[o_r + i]; st = B[o_st + i]; y = A[o_y + i]; x = A[o_x + i]; im = A[o_im + i]; lie = 0.
        # 躺在野地里的尸体谁也推不动：活的从上面迈过去，后倒的叠在上面。埋进尸堆里的照旧一起挤
        if st and A[o_fl + i] <= 0. and A[o_ct + i] > .2 and y < r + 14.:
            c = int((x + 620.) / 16.); t = 0. if c < 0 or c >= NCOL else A[o_top + l * NCOL + c]; t = (t - 46.) / 40.; lie = 1. - (0. if t < 0. else 1. if t > 1. else t)
        A[o_sx + a * 2] = A[o_px + i]; A[o_sx + a * 2 + 1] = A[o_py + i]; A[o_sr + a] = r; A[o_sm + a] = im; A[o_sl + a] = lie; A[o_sk + a] = .97 if st else .75; B[o_sc + a] = 0
        B[o_sf + a] = 1 if B[o_type + i] == 6 and B[o_es + i] == 1 and not st else B[o_km + i] & 2
        if r > 10.: C[o_big + nb] = a; nb += 1
    return nb

# 个头大的再找一圈，然后排好推的先后。m0 是 find 找到的对数
def plan(A, C, B, n, nb, m0):
    m = m0
    # 个头大的看得远一点
    for q in range(nb):
        a = C[o_big + q]; i = C[o_ord + a]; c = C[o_cell + i]; l = c // NC; c -= l * NC; cy = c // NX; cx = c - cy * NX; r = A[o_sr + a]; w = 3 if r > 18. else 2; x = A[o_sx + a * 2]; y = A[o_sx + a * 2 + 1]
        if cy >= NY - 1: continue
        for gy in range(max(0, cy - w), min(NY - 2, cy + w) + 1):
            for gx in range(max(0, cx - w), min(NX - 1, cx + w) + 1):
                if abs(gx - cx) < 2 and abs(gy - cy) < 2: continue
                c2 = l * NC + gy * NX + gx
                for b in range(C[o_cs + c2], C[o_cs + c2 + 1]):
                    e = A[o_sr + b]
                    if e > 10. and C[o_ord + b] < i: continue
                    dx = A[o_sx + b * 2] - x; dy = A[o_sx + b * 2 + 1] - y; e += r
                    if dx * dx + dy * dy < e * e and m < PM: C[o_pair + m] = (a | b << 16) if a < b else (b | a << 16); m += 1
    # 推开要用的数先按顺序摆好：躺在野地上的横着推不动，活的踩过去也只挪一点点。
    # 十条道互不相干，每次从剩得最多的八条道各取一对，凑成两组、一组四对，四对一起算（solve）；剩下凑不齐的单个算（rest）
    k = 0
    for l in range(LANES): C[o_lp + l] = C[o_ls + l]; C[o_lq + l] = l
    while True:
        for i in range(1, LANES):
            a = C[o_lq + i]; v = C[o_ls + a + 1] - C[o_lp + a]; j = i - 1
            while j >= 0 and C[o_ls + C[o_lq + j] + 1] - C[o_lp + C[o_lq + j]] < v: C[o_lq + j + 1] = C[o_lq + j]; j -= 1
            C[o_lq + j + 1] = a
        w = 8; a = C[o_lq + 7]; v = C[o_ls + a + 1] - C[o_lp + a]
        if v <= 0: w = 4; a = C[o_lq + 3]; v = C[o_ls + a + 1] - C[o_lp + a]
        if v <= 0: break
        if v > 8: v = 8
        for q in range(w):
            a = C[o_lq + q]; j = C[o_lp + a]; C[o_lp + a] = j + v
            for i in range(v): C[o_pv + k + i * w + q] = C[o_pair + j + i]
        k += v * w
    m4 = k
    for l in range(LANES):
        for i in range(C[o_lp + l], C[o_ls + l + 1]): C[o_pv + k] = C[o_pair + i]; k += 1
    for i in range(m0, m): C[o_pv + k] = C[o_pair + i]; k += 1
    for k in range(m):
        v = C[o_pv + k]; i = v & 65535; j = (v >> 16) & 65535; mi = A[o_sm + i]; mj = A[o_sm + j]; c = .82 / (mi + mj); mi *= c; mj *= c; li = A[o_sl + i]; lj = A[o_sl + j]
        e = A[o_sr + i] + A[o_sr + j]
        A[o_pe + k] = e; A[o_pw + k] = mi; A[o_pi + k] = mi * (1. - li) * (1. - A[o_sk + i] * lj); A[o_pj + k] = mj * (1. - lj) * (1. - A[o_sk + j] * li)
    C[o_m4] = m4
    return m

# 凑不齐四对的单个推；再撞墙、落地
def rest(A, C, B, n, wallH, lost, m, m4, first):
    full = wallH * .82
    # 挨着几只：头一遍边推边数。先数完再推会少数几个，少数了就少减速，尸墙会高出两成
    if first:
        for k in range(m4):
            if B[o_pn + k]: v = C[o_pv + k]; B[o_sc + (v & 65535)] += 1; B[o_sc + ((v >> 16) & 65535)] += 1
    for k in range(m4, m):
        v = C[o_pv + k]; i = o_sx + 2 * (v & 65535); j = o_sx + 2 * ((v >> 16) & 65535); x = A[i]; y = A[i + 1]; dx = A[j] - x; dy = A[j + 1] - y; e = A[o_pe + k]; d2 = dx * dx + dy * dy
        if d2 >= e * e: continue
        if first: B[o_sc + (v & 65535)] += 1; B[o_sc + ((v >> 16) & 65535)] += 1
        if d2 < .0001: dx = .5; dy = .5; d2 = .5
        d = math.sqrt(d2); c = (e - d) / d; dx *= c; dy *= c; mi = A[o_pw + k]; A[i] = x - dx * A[o_pi + k]; A[i + 1] = y - dy * mi; A[j] += dx * A[o_pj + k]; A[j + 1] += dy * (.82 - mi)
    for a in range(n):
        r = A[o_sr + a]; q = o_sx + a * 2; x = A[q]; y = A[q + 1]; f = B[o_sf + a]
        if f:
            if f == 2:
                if x < -292.: A[q] = -292.
                elif x > -6.: A[q] = -6.
                if y < wallH + r * .8:
                    A[q + 1] = wallH + r * .8
                    if not B[o_sc + a]: B[o_sc + a] = 1
            continue
        if x < r:
            i = C[o_ord + a]; st = B[o_st + i]
            if x < -300. - r:
                if x < -600.: A[q] = -600.
            elif y > wallH - r * .35 and (A[o_x + i] < 0. or (st and lost) or (not st and A[o_top + B[o_lane + i] * NCOL + 39] > full)):
                if y < wallH + r * .8: y = wallH + r * .8; A[q + 1] = y
            elif x > -40.: A[q] = r
            else: A[q] = -300. - r
        if y < r * .85: A[q + 1] = r * .85
    return 0

def post(A, C, B, n, dt, hot, m):
    # 画在哪（ax、ay）：挤在一起的时候真位置一直在抖，画的只跟它大概往哪去；飞着的、没人挤的跟得紧
    idt = 1. / dt
    for a in range(n):
        i = C[o_ord + a]; px = A[o_sx + a * 2]; py = A[o_sx + a * 2 + 1]; con = B[o_sc + a]; fl = A[o_fl + i]; B[o_con + i] = con; A[o_px + i] = px; A[o_py + i] = py
        k = .6 if fl > 0. or A[o_tum + i] > 0. else .045 if con > 1 else .2; nx = (px - A[o_x + i]) * idt; ny = (py - A[o_y + i]) * idt; u = A[o_avx + i]; w = A[o_avy + i]; u += (nx - u) * k; w += (ny - w) * k; A[o_avx + i] = u; A[o_avy + i] = w
        ex = px - A[o_ax + i]; ey = py - A[o_ay + i]; f = (abs(ex) + abs(ey) - 10.) / 30.; f = k + .1 * (0. if f < 0. else 1. if f > 1. else f); A[o_ax + i] += u * dt + ex * f; A[o_ay + i] += w * dt + ey * f
        if con: q = .86 if B[o_st + i] else .93; nx *= q; ny *= q
        t = A[o_vy + i] + 260.
        if ny > t and fl <= 0.: ny = t
        A[o_svx + a] = nx; A[o_svy + a] = ny; A[o_x + i] = px; A[o_y + i] = py
    # 身上蹭着，带一点摩擦
    for k in range(m):
        v = C[o_pair + k]; i = v & 65535; j = (v >> 16) & 65535; y = (A[o_svy + j] - A[o_svy + i]) * .05; A[o_svy + i] += y; A[o_svy + j] -= y
        if A[o_sl + i] + A[o_sl + j] <= .5: x = (A[o_svx + j] - A[o_svx + i]) * .05; A[o_svx + i] += x; A[o_svx + j] -= x
    for a in range(n): i = C[o_ord + a]; A[o_vx + i] = A[o_svx + a]; A[o_vy + i] = A[o_svy + a]
    # 每列多高
    for k in range(NCOL * LANES): A[o_top + k] *= .8
    for i in range(n):
        if A[o_fl + i] > 0. or (not B[o_con + i] and A[o_y + i] > 24.) or B[o_type + i] > 8: continue
        c = int((A[o_x + i] + 620.) / 16.); h = A[o_y + i] + A[o_r + i]
        if c < 0 or c >= NCOL: continue
        c += o_top + B[o_lane + i] * NCOL
        if h > A[c]: A[c] = h
    # 一个着火一个没着的挨在一起：列出来，烧不烧过去 sim.js 掷骰子
    q = 0
    if hot:
        for k in range(m):
            v = C[o_pair + k]; i = C[o_ord + (v & 65535)]; j = C[o_ord + ((v >> 16) & 65535)]; f = A[o_burn + i] > 0.
            if f != (A[o_burn + j] > 0.) and q < HOT: C[o_hot + q * 2] = i if f else j; C[o_hot + q * 2 + 1] = j if f else i; q += 1
    C[o_hot + HOT * 2] = q
    return 0

# 找挨着的，一次比四只：自己这格后面的、右边一格、上面一排三格，都是连着的两段。写进 pair，每条道从第几对开始记在 ls。直接写的 LLVM 代码
def find_ir():
    L = []; o = L.append; t = [0]
    def v(x): t[0] += 1; o(f'  %t{t[0]} = {x}'); return f'%t{t[0]}'
    F4, I4 = '<4 x float>', '<4 x i32>'; var = lambda k: o(f'  %{k} = alloca i32'); get = lambda k: v(f'load i32, ptr %{k}'); put = lambda k, x: o(f'  store i32 {x}, ptr %{k}'); ci = lambda i: v(f'load i32, ptr {v(f"getelementptr i32, ptr %C, i32 {i}")}'); add = lambda a, b_: v(f'add i32 {a}, {b_}'); lab = lambda k: o(f'{k}:'); br = lambda k: o(f'  br label %{k}'); cb = lambda c, a, b_: o(f'  br i1 {c}, label %{a}, label %{b_}')
    fp = lambda i: v(f'getelementptr float, ptr %A, i32 {i}'); sh = lambda x, y, m, T: v(f'shufflevector {T} {x}, {T} {y}, <4 x i32> <{", ".join(f"i32 {c}" for c in m)}>'); sp4 = lambda x, T, E: v(f'shufflevector {T} {v(f"insertelement {T} poison, {E} {x}, i32 0")}, {T} poison, <4 x i32> zeroinitializer'); f = lambda op, a, b_: v(f'f{op} nnan ninf nsz contract {F4} {a}, {b_}')
    lab('entry'); [var(k) for k in ('m', 'l', 'c', 'cy', 'cx', 'a', 'b', 'hi', 'part', 'lo2', 'hi2', 'mr')]; put('m', 0); put('l', 0); br('lane')
    lab('lane'); l = get('l'); o(f'  store i32 {get("m")}, ptr {v(f"getelementptr i32, ptr %C, i32 {add(l, o_ls)}")}'); cb(v(f'icmp slt i32 {l}, {LANES}'), 'lane1', 'out')
    lab('lane1'); put('c', v(f'mul i32 {get("l")}, {NC}')); br('cell')
    lab('cell'); c = get('c'); c0 = v(f'mul i32 {get("l")}, {NC}'); cb(v(f'icmp slt i32 {c}, {add(c0, NC - NX)}'), 'cell1', 'lane2')
    lab('cell1'); c = get('c'); p = add(c, o_cs); a0, a1 = ci(p), ci(add(p, 1)); put('a', a0); cb(v(f'icmp slt i32 {a0}, {a1}'), 'cell2', 'cell3')
    lab('cell2'); p = add(get('c'), o_cs); aend = ci(add(p, 1)); h1 = ci(add(p, 2)); l2 = ci(add(p, NX - 1)); h2 = ci(add(p, NX + 2)); br('row')
    lab('row'); cb(v(f'icmp slt i32 {get("m")}, {PM - 6000}'), 'row1', 'cell3'); lab('row1'); a = get('a'); put('mr', get('m'));        # 刚涌出来时一格能挤几百只，写满了就不再记
    xy = v(f'load <2 x float>, ptr {fp(add(v(f"shl i32 {a}, 1"), o_sx))}, align 4'); x = sp4(v(f'extractelement <2 x float> {xy}, i32 0'), F4, 'float'); y = sp4(v(f'extractelement <2 x float> {xy}, i32 1'), F4, 'float'); r = sp4(v(f'fadd contract float {v(f"load float, ptr {fp(add(a, o_sr))}, align 4")}, 1.5'), F4, 'float'); a4 = sp4(a, I4, 'i32'); br('go0')
    for part, lo, hi in ((0, None, h1), (1, l2, h2)):
        lab(f'go{part}'); lo = lo or add(a, 1); hi4 = sp4(hi, I4, 'i32'); put('b', lo); cb(v(f'icmp slt i32 {lo}, {hi}'), f'in{part}', f'end{part}')
        lab(f'in{part}'); b_ = get('b'); q = add(v(f'shl i32 {b_}, 1'), o_sx); u, w = v(f'load {F4}, ptr {fp(q)}, align 4'), v(f'load {F4}, ptr {fp(add(q, 4))}, align 4'); R = v(f'load {F4}, ptr {fp(add(b_, o_sr))}, align 4')
        dx, dy = f('sub', sh(u, w, (0, 2, 4, 6), F4), x), f('sub', sh(u, w, (1, 3, 5, 7), F4), y); e = f('add', R, r); near = v(f'fcmp olt {F4} {f("add", f("mul", dx, dx), f("mul", dy, dy))}, {f("mul", e, e)}'); idx = v(f'add {I4} {sp4(b_, I4, "i32")}, <i32 0, i32 1, i32 2, i32 3>'); near = v(f'and <4 x i1> {near}, {v(f"icmp slt {I4} {idx}, {hi4}")}')
        bits = v(f'zext i4 {v(f"bitcast <4 x i1> {near} to i4")} to i32'); cb(v(f'icmp eq i32 {bits}, 0'), f'nx{part}', f'hit{part}')
        lab(f'hit{part}'); pv = v(f'or {I4} {a4}, {v(f"shl {I4} {idx}, <i32 16, i32 16, i32 16, i32 16>")}'); m = get('m')
        for k in range(4): o(f'  store i32 {v(f"extractelement {I4} {pv}, i32 {k}")}, ptr {v(f"getelementptr i32, ptr %C, i32 {add(m, o_pair)}")}'); m = add(m, v(f'and i32 {v(f"lshr i32 {bits}, {k}")}, 1'))
        put('m', m); q = v(f'sub i32 {m}, {get("mr")}'); cb(v(f'icmp slt i32 {q}, {NEAR}'), f'nx{part}', 'rowend')        # 一只最多记这么多：诱饵引得几千只叠在一格的时候，不封顶会写过头，把后面的表冲坏，画面就停了
        lab(f'nx{part}'); b_ = add(get('b'), 4); put('b', b_); cb(v(f'icmp slt i32 {b_}, {hi}'), f'in{part}', f'end{part}'); lab(f'end{part}')
        if not part: br('go1')
    br('rowend'); lab('rowend'); a = add(get('a'), 1); put('a', a); cb(v(f'icmp slt i32 {a}, {aend}'), 'row', 'cell3')
    lab('cell3'); put('c', add(get('c'), 1)); br('cell'); lab('lane2'); put('l', add(get('l'), 1)); br('lane'); lab('out'); o(f'  ret i32 {get("m")}')
    return 'define i32 @find(ptr %A, ptr noalias %C) {\n' + '\n'.join(L) + '\n}\n'

# 四对一起推：P 位置（x y 挨着），V 哪两只，E 两只半径加起来，W I J 各让多少。这段要指定四个一组，直接写 LLVM 代码
def solve_ir():
    L = []; o = L.append; t = [0]
    def v(x): t[0] += 1; o(f'  %t{t[0]} = {x}'); return f'%t{t[0]}'
    F4, F2 = '<4 x float>', '<2 x float>'; sp = lambda c: f'<float {c}, float {c}, float {c}, float {c}>'
    f = lambda op, a, b_: v(f'f{op} nnan ninf nsz contract {F4} {a}, {b_}')
    ld4 = lambda p: v(f'load {F4}, ptr {v(f"getelementptr float, ptr {p}, i32 %k")}, align 4')
    E, W, WI, WJ = ld4('%E'), ld4('%W'), ld4('%I'), ld4('%J'); pi, pj, a, b_ = [], [], [], []
    for q in range(4):
        x = v(f'load i32, ptr {v(f"getelementptr i32, ptr %V, i32 {v(f"add nuw nsw i32 %k, {q}")}")}, align 4'); i, j = v(f'and i32 {x}, 65535'), v(f'lshr i32 {x}, 16')
        for g, P, D in ((i, pi, a), (j, pj, b_)): p = v(f'getelementptr <2 x float>, ptr %P, i32 {g}'); P.append(p); D.append(v(f'load {F2}, ptr {p}, align 4'))
    sh = lambda x, y, m, T: v(f'shufflevector {T} {x}, {T} {y}, <4 x i32> <{", ".join(f"i32 {c}" for c in m)}>')
    def soa(D): l, h = sh(D[0], D[1], (0, 1, 2, 3), F2), sh(D[2], D[3], (0, 1, 2, 3), F2); return sh(l, h, (0, 2, 4, 6), F4), sh(l, h, (1, 3, 5, 7), F4)
    xi, yi = soa(a); xj, yj = soa(b_); dx, dy = f('sub', xj, xi), f('sub', yj, yi); d2 = f('add', f('mul', dx, dx), f('mul', dy, dy)); near = v(f'fcmp olt {F4} {d2}, {f("mul", E, E)}')
    o(f'  store <4 x i8> {v(f"zext <4 x i1> {near} to <4 x i8>")}, ptr {v("getelementptr i8, ptr %N, i32 %k")}, align 1')
    any_ = v(f'call i1 @llvm.vector.reduce.or.v4i1(<4 x i1> {near})'); o(f'  br i1 {any_}, label %hit, label %next'); o('hit:')
    zero = v(f'fcmp olt {F4} {d2}, {sp("0x3F1A36E2E0000000")}'); sel = lambda c, x, y: v(f'select <4 x i1> {c}, {F4} {x}, {F4} {y}'); H = sp('5.000000e-01'); dx, dy, d2 = sel(zero, H, dx), sel(zero, H, dy), sel(zero, H, d2)
    d = v(f'call {F4} @llvm.sqrt.v4f32({F4} {d2})'); c = sel(near, f('div', f('sub', E, d), d), 'zeroinitializer'); dx, dy = f('mul', dx, c), f('mul', dy, c)
    nx, ny = f('sub', xi, f('mul', dx, WI)), f('sub', yi, f('mul', dy, W)); mx, my = f('add', xj, f('mul', dx, WJ)), f('add', yj, f('mul', dy, f('sub', sp('0x3FEA3D70A0000000'), W)))
    for X, Y, P in ((nx, ny, pi), (mx, my, pj)):
        l, h = sh(X, Y, (0, 4, 1, 5), F4), sh(X, Y, (2, 6, 3, 7), F4)
        for q in range(4): w = v(f'shufflevector {F4} {l if q < 2 else h}, {F4} poison, <2 x i32> <i32 {q % 2 * 2}, i32 {q % 2 * 2 + 1}>'); o(f'  store {F2} {w}, ptr {P[q]}, align 4')
    body = '\n'.join(L)
    return f"""declare {F4} @llvm.sqrt.v4f32({F4})
declare i1 @llvm.vector.reduce.or.v4i1(<4 x i1>)
define void @solve(ptr %P, ptr noalias %V, ptr noalias %E, ptr noalias %W, ptr noalias %I, ptr noalias %J, ptr noalias %N, i32 %m) {{
entry:
  %e = icmp sgt i32 %m, 0
  br i1 %e, label %loop, label %out
loop:
  %k = phi i32 [ 0, %entry ], [ %k1, %next ]
{body}
  br label %next
next:
  %k1 = add nuw nsw i32 %k, 4
  %go = icmp slt i32 %k1, %m
  br i1 %go, label %loop, label %out
out:
  ret void
}}
"""

if __name__ == '__main__':
    sig = {'walk': i32(F, I, U, i32, i32, i32, i32, i32), 'pre': i32(F, I, U, i32), 'plan': i32(F, I, U, i32, i32, i32), 'stat': i32(F, I, U, i32, f32, f32, i32), 'scan': i32(F, I, U, i32, f32), 'limp': i32(F, I, U, i32, f32), 'sort': i32(F, I, U, i32), 'rank': i32(F, I, U, i32, f32, f32, i32), 'rest': i32(F, I, U, i32, f32, i32, i32, i32, i32), 'post': i32(F, I, U, i32, f32, i32, i32)}; w = {k: link(obj(G[k], s), k) for k, s in sig.items()}; w['solve'] = link(raw(solve_ir(), 'solve'), 'solve'); w['find'] = link(raw(find_ir(), 'find'), 'find'); q = lambda T: '[' + ', '.join(f"'{k}'" for k in T) + ']'
    pages = (4 * (NF + NI) + NU + 65535) // 65536 + 1; W = ', '.join(f"{k}: '{base64.b64encode(d).decode()}'" for k, d in w.items())
    out = f"""// 自动写出来的，别手改：python tools/wasm/phys.py。尸群碰撞那一段，编译好的，比写成脚本快好几倍。后头多留 MORE 页给画丧尸的（men.js）
import {{ MORE }} from './menwasm.js';
export const F32 = {q(FF)}, U8 = {q(UU)}, I32 = {q(II)}, AT = {{ top: {o_top}, cs: {o_cs}, hot: {o_hot}, hots: {o_hot + HOT * 2}, par: {o_par}, odd: {o_odd}, out: {o_out}, rank: {o_rank}, bk: {o_bk} }};
const NF = {NF}, NI = {NI}, PAGES = {pages}, W = {{ {W} }}, M = {{}};
const load = (k, m) => new WebAssembly.Instance(M[k] ||= new WebAssembly.Module(Uint8Array.from(atob(W[k]), c => c.charCodeAt(0))), {{ env: {{ __linear_memory: m }} }}).exports[k];
// 旧一点的 Edge、Chrome 不许网页的主线程当场编译或装载超过 4KB 的，只能在后台装好等着：网页里头一份这样来，另一个线程和命令行照旧当场装
let ripe = null; if (typeof document !== 'undefined') {{ const m = new WebAssembly.Memory({{ initial: PAGES + MORE }}), E = {{}}; await Promise.all(Object.keys(W).map(async k => {{ E[k] = (await WebAssembly.instantiate(Uint8Array.from(atob(W[k]), c => c.charCodeAt(0)), {{ env: {{ __linear_memory: m }} }})).instance.exports[k]; }})); ripe = {{ m, E }}; }}
export const hot = () => {{ const q = ripe; ripe = null; return q; }};
export function body(q, more = 0) {{
  const m = q ? q.m : new WebAssembly.Memory({{ initial: PAGES + more }}), a = 1024, c = a + NF * 4, u = c + NI * 4, R = new Int32Array(m.buffer, 0, 1), m4 = new Int32Array(m.buffer, c + {o_m4} * 4, 1), [walk, pre, find, plan, solve, rest, post, stat, scan, limp, rank, sort] = ['walk', 'pre', 'find', 'plan', 'solve', 'rest', 'post', 'stat', 'scan', 'limp', 'rank', 'sort'].map(k => q ? q.E[k] : load(k, m)), P = [a + {o_sx} * 4, c + {o_pv} * 4, a + {o_pe} * 4, a + {o_pw} * 4, a + {o_pi} * 4, a + {o_pj} * 4, u + {o_pn}];
  return {{ mem: m, buf: m.buffer, a, c, u, walk(n, tick, night, lost, all) {{ walk(0, 8, a, c, u, n, tick, night, lost, all); return R[0]; }}, stat(n, dt, h, seed) {{ stat(0, 8, a, c, u, n, dt, h, seed); return R[0]; }}, scan(n, dt) {{ scan(0, 8, a, c, u, n, dt); return R[0]; }}, sort(n) {{ sort(0, 8, a, c, u, n); }}, limp(n, g) {{ limp(0, 8, a, c, u, n, g); return R[0]; }}, rank(n, l, r, nb) {{ rank(0, 8, a, c, u, n, l, r, nb); return R[0]; }}, run(n, wallH, lost, dt, hot) {{ pre(0, 8, a, c, u, n); const nb = R[0]; plan(0, 8, a, c, u, n, nb, find(a, c)); const k = R[0], q = m4[0]; for (let i = 0; i < {ITER}; i++) {{ solve(...P, q); rest(0, 8, a, c, u, n, wallH, lost, k, q, i ? 0 : 1); }} post(0, 8, a, c, u, n, dt, hot, k); return k; }} }};
}}
// 同一套东西的源码，另开一个线程算的时候用（twin.js）
export const source = () => `const NF = ${{NF}}, NI = ${{NI}}, PAGES = ${{PAGES}}, W = ${{JSON.stringify(W)}}, M = {{}}; const load = ${{load}}; ${{body}}`;
"""
    open(os.path.join(SRC, 'phys.js'), 'w', encoding='utf-8', newline='\n').write(out); print('写好了：', {k: len(d) for k, d in w.items()}, '字节，内存', pages * 64, 'KB')
