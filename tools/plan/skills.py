"""skills.txt（一个职业五行：名字|用什么|干什么，再加 3、6、9、10 级各四样）→ skills.js"""
import re, json, os, sys; V = os.path.dirname(os.path.abspath(sys.argv[0])); L = [l.strip() for l in open(V + '/skills.txt', encoding='utf8') if l.strip()]; o = {}; seen = {}
for i in range(0, len(L), 5):
    n, g, d = L[i].split('|'); T = []
    for r in L[i + 1:i + 5]:
        R = [re.match(r'(\S+) (\S+) (.+)', q).groups() for q in r.split('；')]; assert len(R) == 4, (n, r)
        assert len({q[1] for q in R}) == 4, ('同一排图重了', n, r); T.append([list(q) for q in R])
        for q in R:
            assert q[0] not in seen, ('名字重了', q[0], n, seen.get(q[0])); seen[q[0]] = n
            if q[1] == 'h_': q[1:]; 
            elif not os.path.exists(f'{V}/as/{q[1]}.webp'): print('没图', q[0], q[1])
    a = [q[1] for t in T for q in t]; dup = {x for x in a if a.count(x) > 1}; dup and print(n, '图用了两回', dup); o[n] = dict(g=g, d=d, T=T)
J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':')); open(V + '/skills.js', 'w', encoding='utf8', newline='\n').write('// skills.py 从 skills.txt 生成，别直接改\nconst JOBS = {\n' + ',\n'.join(f' {k}: {J(v)}' for k, v in o.items()) + '\n};\n'); print(len(o), '个职业', len(seen), '样技能')
