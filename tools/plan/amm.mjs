import { pathToFileURL } from 'url'; const m = await import(pathToFileURL(process.argv[2]).href), I = 'gew98 leef m1 mp18 w1897 mp40 m1928 mp5 stg44 m4a1 an94 gew98s mosin stick rg m79 grof vickers maxim10 dshk m2 mk19 m134 pdr2 bofors flak36 stokes t92 grw34 pm38 lewis'.split(' '), o = {};
for (const l of m.LINES) for (const g of l.guns) if (I.includes(g.id)) o[g.id] = g.ammo.map(a => [a.name || a.n, a.desc || a.d || a.note]);
for (const i of I) console.log(i + ' ' + JSON.stringify(o[i]));
