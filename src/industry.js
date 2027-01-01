// 每个型号只列可以接续的前型，分叉可独立发展。探索取得的图纸同样有效。
export const BRANCHES = {
  gun75:[], m101:['gun75'], d30:['m101'], m777:['d30'],
  s1917:[], gun203:['s1917'], gun152:['s1917'], s7:['gun203'], pzh:['gun152'],
  m240fr:[], mort240:['m240fr'], s4:['mort240'],
  nbw41:[], katyusha:['nbw41'], m270:['katyusha'], bm21:['katyusha'], tos1:['katyusha'],
  il2:[], ju87:['il2'], ac47:['il2'], a10:['ju87','ac47'],
  bertha:[], karl:['bertha']
};
import { of } from './realm.js';
const tech=(name,pic,at,work,desc,pre)=>({name,pic,at,work,desc,pre});
// 各据点自己的守法和营生
export const LOCALS=of({
  bay:null,
  mill:{title:'高炉',at:{ladle2:[330,230],blast2:[800,230],granul:[565,480]},plans:{
    ladle2:tech('大号钢包','i_ladle',106,35000,'钢水范围 +16%，伤害 +50%。'),
    blast2:tech('热风炉','i_stove',113,38000,'钢包接满加快 55%，每天多烧 50% 木料。','ladle2'),
    granul:tech('水淬渣','i_slagw',122,41000,'墙根积渣高度 −40%，铲渣得到的钢材 +50%。')}},
  port:{title:'码头',at:{canning:[330,230],saltpan:[800,230],buoy:[565,480]},plans:{
    canning:tech('罐头生产线','i_canline',145,43000,'码头产出的罐头肉 +80%。'),
    saltpan:tech('盐田','i_saltpan',153,45000,'码头产出的调料 +70%。','canning'),
    buoy:tech('雾灯浮标','i_buoy',150,45000,'水下的丧尸显形，移动速度 −25%。')}},
  dam:{title:'水电',at:{shock:[240,190],shock2:[620,190],turbine:[240,470],gate:[620,470],catch:[980,470]},plans:{
    shock:tech('电网','i_shock',183,48000,'铁丝网通电，减速更多，持续造成伤害。'),
    shock2:tech('高压电网','i_shock2',199,54000,'电网伤害 +80%。','shock'),
    turbine:tech('水轮机大修','i_turbine',188,49000,'发电量 +30%。'),
    gate:tech('快速闸门','i_gate',194,52000,'开闸少放 20% 的水，间隔缩短 30%。','turbine'),
    catch:tech('引水渠','i_canal',203,55000,'每天来水 +25%。','gate')}},
});
export const INDUSTRY={
  standard:tech('弹药标准化','i_abox',6,1350,'城防重武器耗弹 −24%，支援装箱节省零件和炮弹。'),
  series:tech('批量装配','i_vise',14,3600,'城防重武器耗弹 −33%，支援装箱省工省料。','standard'),
  haul:tech('铁路运输','rail',19,5500,'货运站沿线多带 60 千克，往返各少走一夜。'),
  fleet:tech('增挂机车','rail',41,9300,'沿线运力提高到 110 千克，调走一辆车仍能运货。','haul'),
  hoist:tech('重型起吊','g_gun203',31,6600,'城防重武器磨损 −25%，降低支援维修成本，可吊装巨炮。','series'),
  propellant:tech('火箭弹流水线','g_katyusha',32,7600,'火箭炮补给大幅节省零件、炮弹和汽油。','series'),
  aviation:tech('航空检修','g_il2',35,8200,'减少飞机维护和出动补给，可提前升空待命。','series'),
  automated:tech('自动装填','g_pzh',58,14800,'重武器耗弹 −23%，装填加快 12%，支援装箱省工省料。','hoist'),
  foundry:tech('巨炮铸造','g_karl',78,23500,'攻城炮补给减耗，能铸造列车炮弹。','automated'),
  pods:tech('整箱换装','g_bm21',95,29200,'城防重武器耗弹 −44%，大型火箭炮和高级飞机装箱节省约三分之二零件。','automated'),
  presses:tech('重型压机','g_karl',103,34000,'批量压制巨型弹体，大幅缩短工时，减少攻城炮补给用料。','foundry'),
  siding:tech('专用炮位','g_gustav',88,26500,'列车炮可以覆盖整条战线。','fleet'),
  ...LOCALS?.plans
};
// 货运干线和支线。只改变出发时的小队参数，不给已在路上的队伍追加物资。
export const FREIGHT=['rail','dock','field','depot','lab','bridge'];
// 实验室那头没有铁轨，坐到军械库下车：去的最后一夜、回的头一夜靠走。ride 是 [去程几夜, 第几夜往回走]，没坐火车是 0
export const riding=(pl,night,back,ride)=>!!ride&&!(pl==='lab'&&ride[0]>1&&night===(back?ride[1]+1:ride[0]));
// 同一件事按路走了几成算：过了军械库那一截在路上走。日志、地图上的小队照这个
export const aboard=(pl,u)=>!(pl==='lab'&&u>.785);
export const POINTS=['自动调车','营地弯道','远郊支线','专用炮位'];
