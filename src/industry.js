// 每个型号只列可以接续的前型，分叉可独立发展。探索取得的图纸同样有效。
export const BRANCHES = {
  gun75:[], qf45:['gun75'], m101:['gun75','qf45'], d30:['m101'], m777:['d30'],
  s1917:[], gun152:['s1917'], gun203:['s1917'], s7:['gun203'], pzh:['gun152'],
  m240fr:[], mort240:['m240fr'], s4:['mort240'],
  nbw41:[], katyusha:['nbw41'], bm21:['katyusha'], m270:['bm21'], bm30:['bm21'], tos1:['bm30','m270'],
  po2:[], il2:['po2'], p47:['il2'], ju87:['il2'], ac47:['p47','ju87'], f4:['p47','ju87'], ah1:['ac47','f4'], ah64:['ah1'], ac130:['ac47'], a10:['f4'],
  bertha:[], karl:['bertha'], k5:[], bp44:['k5'], iowa:[], himars:[]
};
import { of, reach } from './realm.js';
// at 第几小时前后画得完（真玩的钟头），work 多少活
const tech=(name,pic,at,work,desc,pre)=>({name,pic,at,work,desc,pre});
// 各据点自己的守法和营生
export const LOCALS=of({
  bay:null,
  mill:{title:'高炉',at:{ladle2:[330,230],blast2:[800,230],granul:[565,480]},plans:{
    ladle2:tech('大号钢包','i_ladle',33,13900,'钢水范围 +16%，伤害 +50%。'),
    blast2:tech('热风炉','i_stove',37.5,16000,'钢包接满加快 55%，每天多烧 50% 木料。','ladle2'),
    granul:tech('水淬渣','i_slagw',43,17800,'墙根积渣高度 −40%，铲渣得到的钢材 +50%。')}},
  port:{title:'码头',at:{canning:[330,230],saltpan:[800,230],buoy:[565,480]},plans:{
    canning:tech('罐头生产线','i_canline',56.5,20400,'码头产出的罐头肉 +80%。'),
    saltpan:tech('盐田','i_saltpan',61,22000,'码头产出的调料 +70%。','canning'),
    buoy:tech('雾灯浮标','i_buoy',59.5,21500,'水下的丧尸显形，移动速度 −25%。')}},
  dam:{title:'水电',at:{shock:[240,190],shock2:[620,190],turbine:[240,470],gate:[620,470],catch:[980,470]},plans:{
    shock:tech('电网','i_shock',78.5,24000,'铁丝网通电，减速更多，持续造成伤害。'),
    shock2:tech('高压电网','i_shock2',87,26500,'电网伤害 +80%。','shock'),
    turbine:tech('水轮机大修','i_turbine',81,24500,'发电量 +30%。'),
    gate:tech('快速闸门','i_gate',84,25600,'开闸少放 20% 的水，间隔缩短 30%。','turbine'),
    catch:tech('引水渠','i_canal',90,27200,'每天来水 +25%。','gate')}},
});
const ALL={
  bay:{
    standard:tech('弹药标准化','i_abox',6,1350,'城防重武器耗弹 −24%，支援装箱节省零件和炮弹。'),
    series:tech('批量装配','i_vise',11,3100,'城防重武器耗弹 −33%，支援装箱省工省料。','standard'),
    haul:tech('铁路运输','rail',13.5,4100,'货运站沿线多带 60 千克，往返各少走一夜。'),
    fleet:tech('增挂机车','rail',26,7400,'沿线运力提高到 110 千克。','haul'),
    hoist:tech('重型起吊','g_gun203',19,5600,'城防重武器磨损 −25%，降低支援维修成本，可吊装巨炮。','series'),
    propellant:tech('火箭弹流水线','g_katyusha',21,6300,'火箭炮补给大幅节省零件、炮弹和汽油。','series'),
    aviation:tech('航空检修','g_il2',24.5,7100,'减少飞机维护和出动补给，可提前升空待命。','series')},
  mill:{
    automated:tech('自动装填','g_pzh',39,14400,'重武器耗弹 −23%，装填加快 12%，支援装箱省工省料。','hoist'),
    foundry:tech('巨炮铸造','g_karl',46.5,17800,'攻城炮补给减耗，能铸造列车炮弹。','automated'),
    siding:tech('专用炮位','g_gustav',49,18600,'列车炮可以覆盖整条战线。','foundry'),
    presses:tech('重型压机','g_karl',51.5,19400,'批量压制巨型弹体，大幅缩短工时，减少攻城炮补给用料。','automated')},
  port:{
    pods:tech('整箱换装','g_bm21',60,21800,'城防重武器耗弹 −44%，大型火箭炮和高级飞机装箱节省约三分之二零件。','automated')}
};
export const INDUSTRY=Object.assign({},...Object.keys(ALL).filter(reach).map(k=>ALL[k]),LOCALS?.plans);
// 货运干线和支线。只改变出发时的小队参数，不给已在路上的队伍追加物资。
export const FREIGHT=['rail','dock','field','depot','lab','bridge'];
// 实验室那头没有铁轨，坐到军械库下车：去的最后一夜、回的头一夜靠走。ride 是 [去程几夜, 第几夜往回走]，没坐火车是 0
export const riding=(pl,night,back,ride)=>!!ride&&!(pl==='lab'&&ride[0]>1&&night===(back?ride[1]+1:ride[0]));
// 同一件事按路走了几成算：过了军械库那一截在路上走。日志、地图上的小队照这个
export const aboard=(pl,u)=>!(pl==='lab'&&u>.785);
export const POINTS=['自动调车','营地弯道','远郊支线','专用炮位'];
