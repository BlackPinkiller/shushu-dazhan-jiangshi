// 开发页用：等游戏真的装好，再把几样常用的挂到 window 上。在控制台 await import('/tools/boot.js')
while (!document.body.classList.contains('ready')) await new Promise(r => setTimeout(r, 200));
await new Promise(r => setTimeout(r, 1200));
Object.assign(window, { D: await import('/tools/dev.js'), S_: __sd.sim, Rd: (await import('/src/road.js')).Road, Base: (await import('/src/campui.js')).Base, C_: document.querySelector('#c') });
