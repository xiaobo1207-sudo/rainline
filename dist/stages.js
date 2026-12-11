const BASE_STAGES = [
  {
    name: '雾谷前哨', zone: 'fern', sky: '#377d70', rock: ['#245152','#326c64','#5d9980'], width: 2240,
    checkpoint: 1090, boss: '苔甲哨机', pattern: 'fan', hp: 28,
    ground: [[0,540,218],[602,1040,229],[1040,1430,211],[1494,1744,224],[1744,2240,219]],
    ledges: [[264,146,173],[445,93,175],[728,95,181],[883,94,149],[1130,148,166],[1348,104,156],[1540,105,178],[1850,78,165]],
    enemies: [[285,'runner'],[409,'turret'],[682,'runner'],[817,'drone',142],[953,'turret'],[1234,'runner'],[1405,'turret'],[1596,'drone',135],[1697,'runner']],
    pods: [[532,117,'spread'],[776,137,'flame'],[966,114,'boost'],[1320,127,'rapid']]
  },
  {
    name: '溢洪水渠', zone: 'water', sky: '#285d9c', rock: ['#283957','#3c5870','#79aab8'], width: 2400,
    checkpoint: 1210, boss: '回流泵卫', pattern: 'sweep', hp: 32,
    ground: [[0,354,220],[420,733,230],[815,1056,222],[1112,1444,231],[1530,1885,212],[1885,2400,224]],
    ledges: [[255,112,169],[544,96,176],[704,122,179],[953,76,164],[1136,94,180],[1350,148,182],[1608,121,156],[1811,78,156],[1985,75,174]],
    enemies: [[298,'turret'],[501,'runner'],[720,'drone',130],[945,'turret'],[1025,'runner'],[1260,'drone',128],[1381,'runner'],[1650,'turret'],[1753,'runner'],[1884,'drone',118]],
    pods: [[760,124,'rapid'],[1510,136,'spread']]
  },
  {
    name: '树冠索道', zone: 'cable', sky: '#576d46', rock: ['#3a4641','#5b6450','#a6ae77'], width: 2310,
    checkpoint: 1165, boss: '吊索猎隼', pattern: 'dive', hp: 36,
    ground: [[0,391,211],[460,746,192],[825,1056,222],[1117,1443,208],[1511,1779,187],[1833,2310,217]],
    ledges: [[271,128,154],[378,118,147],[612,93,131],[733,110,152],[949,110,166],[1244,84,150],[1390,122,148],[1642,125,125],[1741,93,157],[1943,86,163]],
    enemies: [[255,'runner'],[493,'turret'],[665,'drone',105],[900,'runner'],[1000,'drone',119],[1295,'turret'],[1428,'runner'],[1591,'drone',110],[1726,'turret'],[1870,'runner']],
    pods: [[602,96,'spread'],[1490,97,'pierce']]
  },
  {
    name: '赤泥采掘场', zone: 'quarry', sky: '#a96145', rock: ['#543233','#805044','#be815c'], width: 2440,
    checkpoint: 1225, boss: '赤铁钻机', pattern: 'burst', hp: 41,
    ground: [[0,495,227],[566,906,208],[975,1170,230],[1170,1502,217],[1572,1910,236],[1910,2440,216]],
    ledges: [[240,117,171],[406,150,170],[624,104,151],[820,103,161],[1030,105,175],[1287,120,158],[1453,137,163],[1747,104,176],[1917,86,156]],
    enemies: [[249,'runner'],[408,'turret'],[651,'runner'],[835,'turret'],[1020,'drone',134],[1100,'runner'],[1366,'turret'],[1480,'drone',104],[1674,'runner'],[1810,'turret'],[1925,'runner']],
    pods: [[515,122,'pierce'],[1480,116,'spread']]
  },
  {
    name: '夜雨集电站', zone: 'storm', sky: '#383d7e', rock: ['#343352','#4f4d73','#898ba7'], width: 2460,
    checkpoint: 1180, boss: '雷环守卫', pattern: 'sweep', hp: 47,
    ground: [[0,385,215],[458,774,225],[850,1090,208],[1148,1470,221],[1550,1820,207],[1892,2460,220]],
    ledges: [[210,110,161],[386,137,172],[603,113,163],[737,125,161],[977,107,150],[1295,86,164],[1429,128,154],[1665,100,151],[1781,136,158],[1994,106,164]],
    enemies: [[260,'turret'],[370,'runner'],[519,'drone',133],[689,'turret'],[950,'runner'],[1024,'drone',108],[1245,'runner'],[1383,'turret'],[1600,'drone',115],[1742,'turret'],[1851,'drone',119],[1960,'runner']],
    pods: [[820,111,'rapid'],[1522,106,'pierce']]
  },
  {
    name: '潮汐洞库', zone: 'cave', sky: '#32696d', rock: ['#253e4e','#36586a','#63a8ad'], width: 2500,
    checkpoint: 1300, boss: '深仓浮标', pattern: 'dive', hp: 52,
    ground: [[0,416,206],[485,728,222],[808,1039,202],[1098,1437,225],[1501,1735,217],[1812,1980,210],[1980,2500,229]],
    ledges: [[258,107,155],[392,129,152],[611,75,168],[690,134,167],[897,120,145],[1131,105,165],[1340,128,168],[1588,77,157],[1714,115,160],[1881,104,149],[2049,106,167]],
    enemies: [[285,'runner'],[381,'turret'],[532,'drone',125],[673,'runner'],[920,'turret'],[1023,'drone',120],[1160,'runner'],[1376,'turret'],[1545,'runner'],[1704,'drone',106],[1853,'turret'],[1990,'runner']],
    pods: [[763,123,'spread'],[1775,103,'rapid']]
  },
  {
    name: '浮雾天线群', zone: 'antenna', sky: '#6a5881', rock: ['#42405a','#625671','#a799be'], width: 2540,
    checkpoint: 1280, boss: '镜阵无人机', pattern: 'fan', hp: 56,
    ground: [[0,355,225],[422,692,204],[757,980,190],[1058,1225,220],[1225,1540,211],[1612,1870,194],[1940,2540,220]],
    ledges: [[211,96,168],[319,136,161],[509,102,148],[660,125,147],[886,99,129],[1065,105,164],[1320,128,152],[1505,127,144],[1743,100,135],[1840,128,150],[2063,99,163]],
    enemies: [[249,'turret'],[406,'drone',121],[544,'runner'],[662,'turret'],[828,'drone',103],[948,'runner'],[1146,'turret'],[1303,'drone',111],[1484,'runner'],[1706,'turret'],[1814,'drone',107],[2000,'runner']],
    pods: [[725,102,'pierce'],[1551,100,'spread']]
  },
  {
    name: '中枢观测站', zone: 'core', sky: '#754752', rock: ['#423347','#644552','#a97683'], width: 2670,
    checkpoint: 1330, boss: '观测站中枢', pattern: 'core', hp: 68,
    ground: [[0,395,214],[473,723,226],[788,1054,208],[1121,1475,222],[1550,1790,203],[1853,2145,228],[2145,2670,218]],
    ledges: [[212,89,152],[365,140,161],[571,101,166],[698,130,166],[935,97,151],[1151,116,165],[1381,135,162],[1582,122,143],[1745,146,147],[1946,112,168],[2122,97,160],[2273,106,154]],
    enemies: [[250,'runner'],[369,'turret'],[544,'drone',120],[651,'runner'],[925,'turret'],[1020,'runner'],[1177,'drone',105],[1301,'turret'],[1437,'runner'],[1604,'turret'],[1770,'drone',110],[1924,'runner'],[2040,'turret'],[2112,'runner']],
    pods: [[748,117,'rapid'],[1518,113,'pierce'],[1998,107,'spread']]
  }
];

const SIDE_ROUTES = {
  0: {
    length: 2130, checkpoint: 1042,
    ground: [[0,315,219],[315,514,206],[586,829,223],[829,1160,234],[1234,1508,211],[1508,1714,202],[1789,1982,219],[1982,2130,219]],
    ledges: [[182,112,171],[431,109,150],[651,105,172],[773,108,144],[961,167,181],[1082,111,155],[1294,130,158],[1495,107,147],[1614,115,142],[1861,106,167]],
    enemies: [[197,'runner'],[350,'turret'],[473,'drone',126],[647,'runner'],[749,'turret',164],[896,'runner'],[981,'drone',136],[1123,'turret'],[1355,'runner'],[1446,'turret'],[1558,'drone',113],[1676,'turret'],[1833,'runner'],[1922,'turret']],
    pods: [[419,120,'pierce'],[741,118,'spread'],[1397,120,'twin'],[1590,112,'rapid']], rails: [[1104,205,55,111,-15,4.2,0]]
  },
  3: {
    length: 2240, checkpoint: 1105,
    ground: [[0,272,216],[272,488,227],[566,865,219],[865,1165,234],[1232,1510,212],[1510,1758,218],[1835,2050,228],[2050,2240,216]],
    ledges: [[118,111,161],[333,106,171],[613,106,163],[740,108,144],[1010,106,177],[1111,124,166],[1345,125,151],[1590,106,161],[1711,128,167],[1890,125,169]],
    enemies: [[167,'runner'],[293,'turret'],[443,'drone',121],[616,'runner'],[752,'turret',134],[889,'runner'],[1020,'turret'],[1140,'drone',127],[1290,'runner'],[1380,'turret',142],[1564,'runner'],[1680,'drone',132],[1740,'turret'],[1901,'runner'],[1995,'turret']],
    pods: [[510,129,'pierce'],[782,107,'flame'],[1412,119,'spread'],[1677,121,'twin']], hazards: [[646,24,'steam',0],[717,26,'steam',1.25],[1406,29,'steam',.8],[1718,27,'steam',2.2]]
  },
  4: {
    length: 2320, checkpoint: 1215,
    ground: [[0,314,220],[314,575,215],[648,939,231],[939,1252,214],[1320,1590,222],[1590,1740,208],[1815,2098,227],[2098,2320,220]],
    ledges: [[207,130,160],[377,111,162],[531,135,164],[747,130,171],[986,99,158],[1120,104,149],[1359,120,162],[1508,112,154],[1650,109,144],[1854,135,172],[2013,105,155]],
    enemies: [[185,'turret'],[373,'runner'],[486,'drone',120],[705,'runner'],[792,'turret',162],[911,'drone',122],[1030,'runner'],[1158,'turret',140],[1373,'runner'],[1456,'drone',119],[1578,'turret'],[1721,'runner'],[1881,'turret',163],[1983,'drone',113],[2071,'turret']],
    pods: [[562,113,'rapid'],[785,126,'boost'],[1440,126,'pierce'],[1914,117,'flame']], rails: [[525,199,58,116,-18,4.7,.9],[1637,166,66,0,48,4.3,.5]],
    hazards: [[435,48,'arc',.3],[862,64,'arc',1.4],[1512,53,'arc',1.2],[1991,72,'arc',.1]]
  },
  7: {
    length: 2490, checkpoint: 1290,
    ground: [[0,305,218],[305,544,230],[620,891,213],[891,1110,228],[1185,1410,218],[1410,1708,203],[1782,2049,225],[2049,2180,216],[2249,2490,218]],
    ledges: [[166,102,162],[349,139,177],[502,133,167],[679,99,152],[817,123,148],[954,101,170],[1160,120,171],[1278,117,161],[1482,106,144],[1601,118,137],[1760,134,161],[1901,106,164],[2080,97,152],[2230,105,169]],
    enemies: [[167,'turret'],[285,'runner'],[441,'drone',129],[665,'runner'],[760,'turret',143],[856,'drone',99],[974,'turret'],[1059,'runner'],[1254,'drone',118],[1357,'turret'],[1479,'runner'],[1570,'turret',135],[1688,'drone',100],[1843,'turret'],[1940,'runner'],[2041,'turret'],[2210,'drone',115],[2320,'runner']],
    pods: [[481,126,'spread'],[757,115,'boost'],[1193,120,'rapid'],[1548,110,'flame'],[2038,126,'pierce'],[2268,121,'twin']], rails: [[1681,189,70,106,-20,5.1,.2]],
    hazards: [[759,41,'arc',.9],[1030,25,'steam',1.1],[1555,29,'steam',0],[1946,84,'arc',1.6],[2324,52,'arc',.2]]
  }
};

function extendStage(stage, route) {
  const cut = stage.width - 400;
  const [left, , height] = stage.ground.at(-1);
  const offsetX = ([x, ...rest], offset = cut) => [x + offset, ...rest];
  const insert = (before, after = []) => [
    ...before.map(entry => entry[0] < cut ? entry : offsetX(entry, route.length)),
    ...after.map(entry => offsetX(entry))
  ].sort((a, b) => a[0] - b[0]);
  const ground=[...stage.ground.slice(0,-1),[left,cut,height],
    ...route.ground.map(([from,to,y])=>[from+cut,to+cut,y]),[cut+route.length,stage.width+route.length,height]];
  const checkpoints=[...(stage.checkpoints??[stage.checkpoint]),cut+route.checkpoint,cut+route.length-85]
    .map(x=>ground.some(([a,b])=>x>=a+12&&x<b-12)?x:(ground.find(([a])=>a>=x-12)?.[0]??cut)+22)
    .sort((a,b)=>a-b);
  return {
    ...stage, mode: 'side', width: stage.width + route.length,
    ground,checkpoints,
    ledges: insert(stage.ledges.map(([x, width, y]) => [x, x < cut ? Math.min(width, cut - x) : width, y]), route.ledges),
    enemies: insert(stage.enemies, route.enemies), pods: insert(stage.pods, route.pods),
    rails: insert(stage.rails ?? [], route.rails), hazards: insert(stage.hazards ?? [], route.hazards)
  };
}

const VERTICAL_ROUTES = {
  2: {
    ledges: [[270,135,166],[169,128,116],[66,125,66],[159,135,16],[261,140,-34],[319,128,-86],[225,125,-136],[119,131,-188],[41,122,-238],[139,141,-289],[253,139,-341],[326,117,-392],[228,132,-444],[128,129,-496],[42,125,-547],[143,138,-599],[257,129,-652],[318,132,-704],[228,135,-757],[120,133,-809],[48,127,-860],[153,136,-912],[258,147,-965],[325,121,-1019],[220,130,-1072],[105,140,-1124],[48,142,-1175],[145,190,-1225],[18,444,-1276]],
    checkpoints: [9,18,24], lifts: [[407,68,65,0,-119,4.9,0],[21,-354,66,0,-124,5.3,1.2],[393,-750,64,0,-112,5,.7]]
  },
  5: {
    ledges: [[71,141,166],[174,142,114],[284,145,62],[223,132,11],[109,142,-41],[33,131,-94],[127,140,-146],[241,141,-198],[325,118,-251],[223,143,-304],[111,138,-357],[33,137,-410],[141,140,-462],[255,140,-514],[333,114,-565],[239,137,-617],[125,146,-668],[32,139,-719],[130,133,-772],[243,145,-824],[328,123,-876],[237,134,-929],[125,146,-981],[32,140,-1034],[117,148,-1086],[222,138,-1138],[330,127,-1190],[221,142,-1243],[116,143,-1295],[30,137,-1346],[127,172,-1398],[18,444,-1450]],
    checkpoints: [10,20,27], lifts: [[397,-157,70,0,-122,4.7,.5],[9,-512,65,0,-110,4.3,0],[403,-779,67,0,-118,4.8,1.2],[8,-1110,67,0,-116,5.1,.6]]
  }
};

function verticalStage(stage, route) {
  return {
    ...stage, mode: 'vertical', width: 480, ground: [[0,480,218]], ledges: route.ledges,
    summit: route.ledges.at(-1)[2], checkpoints: route.checkpoints.map(index => {
      const [x, width, y] = route.ledges[index];
      return { x: x + width / 2, y };
    }), rails: route.lifts, hazards: [],
    enemies: route.ledges.slice(0, -2).flatMap(([x,width,y], i) => {
      if (i % 4 === 2) return [[x + width - 22,'turret',y - 9]];
      if (i % 4 === 0) return [[x + width / 2,'drone',y - 38]];
      return [];
    }),
    pods: route.ledges.flatMap(([x,width,y], i) => i % 5 === 3 ? [[x + width / 2,y - 35,['spread','flame','boost','rapid','twin','pierce'][Math.floor(i / 5)]]] : [])
  };
}

const REDO_ROOMS = {
  1: [
    { cores: [[0,'mid',4]], guards: [[-1.8,'mid'],[1.65,'mid']], pattern: 'fan' },
    { cores: [[-1.25,'mid',5]], guards: [[1.7,'mid',1]], pattern: 'fan', supply: [1,'rapid'] },
    { cores: [[.4,'low',5]], guards: [[-1.7,'mid',1],[1.7,'mid',1]], pattern: 'fan' },
    { cores: [[.2,'mid',5]], guards: [[-.62,'high',1]], pattern: 'low', supply: [-1,'flame'] },
    { cores: [[-.25,'mid',10]], guards: [[-1.8,'mid',1],[1.7,'mid',1],[.75,'high',1]], pattern: 'cross' },
    { cores: [[-.75,'mid',5],[-1.6,'low',3],[0,'low',3],[1.45,'low',3],[-.7,'high',1,0,'sensor'],[.65,'high',1,0,'sensor'],[-1.8,'mid',1,0,'sensor'],[.7,'mid',1,0,'sensor']], guards: [[-1.75,'high',1],[1.6,'mid',1]], pattern: 'terminal' }
  ],
  3: [
    { cores: [[.25,'mid',5,4]], guards: [[-1.6,'mid',1],[1.75,'mid',1]], pattern: 'mirror' },
    { cores: [[-1.8,'low',3],[-.65,'low',3],[.65,'low',3],[1.8,'low',3]], guards: [], pattern: 'cross' },
    { cores: [[-1.25,'low',4],[1.35,'low',4]], guards: [[.35,'mid',1]], pattern: 'low' },
    { cores: [[-.75,'low',5]], guards: [[1.45,'low',1]], pattern: 'mirror', supply: [-1,'shield'] },
    { cores: [[-1.7,'mid',4,3],[1.7,'mid',4]], guards: [[.15,'mid',1]], pattern: 'cross', supply: [1,'boost'] },
    { cores: [[-.45,'mid',6]], guards: [[1.65,'mid']], pattern: 'low', supply: [-.8,'spread'] },
    { cores: [[.35,'high',5,2]], guards: [[.35,'low',1]], pattern: 'mirror' },
    { cores: [[-.3,'mid',10,4]], guards: [[-1.7,'mid',1],[1.7,'mid',1]], pattern: 'cross' },
    { cores: [[-1.6,'low',4],[.15,'low',5],[1.7,'low',4]], guards: [[.6,'high',1]], pattern: 'terminal' }
  ]
};

const SNOW_EXPANSE = {
  length: 1270, checkpoint: 615,
  ground: [[0,295,220],[352,595,205],[654,950,218],[950,1270,220]],
  ledges: [[185,114,167],[280,107,157],[482,114,150],[587,100,150],[740,113,167],[1040,110,163]],
  enemies: [[156,'gunner'],[249,'grenadier'],[445,'gunner'],[556,'diver',187],[711,'grenadier'],[885,'gunner'],[1060,'gunner']],
  pods: [[715,116,'clear'],[715,149,'boost'],[715,182,'spread']]
};

const HANGAR_ROUTE = {
  length: 1830, checkpoint: 825,
  ground: [[0,295,220],[295,632,224],[700,982,221],[982,1272,212],[1344,1589,225],[1589,1830,220]],
  ledges: [[102,194,164],[278,193,158],[525,170,157],[673,140,166],[871,169,155],[1001,150,147],[1201,131,158],[1326,140,160],[1495,190,169]],
  enemies: [[235,'gunner'],[419,'runner'],[608,'turret',147],[730,'runner'],[968,'gunner'],[1171,'runner'],[1498,'turret'],[1690,'gunner']],
  pods: [[306,125,'flame'],[759,123,'shield']],
  rails: [[738,205,62,169,0,4.8,0,'cart'],[880,205,61,-117,0,4.8,.4,'cart']]
};

const HIVE_ROUTE = {
  length: 1450,checkpoint:745,
  ground:[[0,273,218],[273,539,226],[600,819,212],[819,1020,230],[1096,1330,214],[1330,1450,218]],
  ledges:[[96,108,174],[222,131,162],[387,113,173],[503,119,170],[673,122,161],[771,108,146],[910,131,173],[1114,106,163],[1278,114,159]],
  enemies:[[166,'runner'],[306,'drone',141],[451,'runner'],[655,'drone',142],[766,'runner'],[930,'runner'],[1160,'drone',133],[1279,'runner']],
  pods:[]
};

function waterfallStage(base) {
  const first = VERTICAL_ROUTES[2].ledges.slice(0,-1);
  const tail = [[232,133,-1276],[325,119,-1328],[243,133,-1381],[135,129,-1433],[49,119,-1485],
    [136,151,-1538],[253,138,-1592],[320,137,-1642],[219,141,-1695],[118,135,-1747],[22,437,-1799]];
  const trail = [...first, ...tail].map(([x,w,y],i) => i === 15 ? [40,404,y] : [x,w,y]);
  const pockets = trail.flatMap(([x,w,y],i)=>i%2===1&&i<trail.length-2 ? [[x>180?35:333,74,y+16]]:[]);
  const stage = verticalStage(base, {ledges: trail, checkpoints:[9,18,27,34],
    lifts:[[84,-372,57,130,0,4.2,0],[207,-685,59,139,0,4.8,1.1],[65,-1184,56,163,0,5,.4]]});
  return {...stage, name:'雾瀑升井', boss:'岩礁守望阵', encounter:'idol', ledges:[...trail,...pockets],
    rockfalls:[[95,-465],[365,-875],[280,-1288],[123,-1574]],
    enemies:[...stage.enemies,[161,'diver',195],[275,'roller',trail[15][2]-8],[112,'roller',trail[15][2]-8]],
    pods:[[291,130,'flame',true],[140,-248,'pierce',true],[162,-635,'boost'],[332,-634,'shield'],[241,-1000,'spread'],[184,-1765,'rapid',true]]};
}

const jungle = extendStage(BASE_STAGES[0], SIDE_ROUTES[0]);
const snow = extendStage(extendStage(BASE_STAGES[4], SIDE_ROUTES[4]), SNOW_EXPANSE);
const snowTanks=[[snow.width-1920,'tank'],[snow.width-770,'tank']];
const heat = extendStage(BASE_STAGES[5], SIDE_ROUTES[3]);
const hangar = extendStage(BASE_STAGES[6], HANGAR_ROUTE);
const hive = extendStage(BASE_STAGES[7], HIVE_ROUTE);
const STAGES = [
  {...jungle, boss:'潮门炮垒', encounter:'rampart', swim:true, bridges:[[540,602,219],[1430,1494,216]],
    enemies:[...jungle.enemies,[490,'sniper'],[920,'sniper'],[568,'diver',235],[1464,'diver',235]],
    pods:[[258,191,'rapid',true],[418,152,'boost'],[532,130,'spread'],[692,213,'flame',true],[1144,222,'spread',true],
      ...jungle.pods.filter(([x])=>x>1250),[jungle.width-762,167,'pierce'],[jungle.width-714,175,'boost']]},
  {...BASE_STAGES[1], mode:'corridor', rooms:REDO_ROOMS[1], boss:'回流焰环', encounter:'rings'},
  waterfallStage(BASE_STAGES[2]),
  {...BASE_STAGES[3], name:'镜网机房', mode:'corridor', rooms:REDO_ROOMS[3], boss:'镜核双生', encounter:'mirrors'},
  {...snow, name:'霜岭列线', zone:'snow', sky:'#728da9', rock:['#374e64','#547186','#b4dde4'], boss:'霜羽巡航舰', encounter:'carrier',
    challenges:snowTanks, hazards:[],
    enemies:snow.enemies.filter(([x])=>snowTanks.every(([tank])=>x<tank-92||x>tank+46))
      .map(([x,type,y],i)=>[x,type==='runner'?['grenadier','gunner','snowhide'][i%3]:type,y])},
  {...heat, name:'熔压管廊', zone:'heat', sky:'#a55d48', rock:['#543233','#805044','#be815c'], boss:'熔炉重装步机', encounter:'discs',
    hazards:[[451,32,'flameDown',0],[918,91,'flameSide',1.1],[1180,31,'flameDown',.6],[1314,30,'flameUp',1.5],[1434,28,'flameDown',2.1],
      [2255,112,'flameSide',.3],[2590,32,'flameDown',.8],[2730,27,'flameUp',1.6],[2852,26,'flameDown',2.2],
      [3490,30,'flameDown',1.9],[3660,105,'flameSide',1.1],[heat.width-530,31,'flameDown',.4]],
    enemies:heat.enemies.map(([x,type,y],i)=>[x,type==='runner'&&i%2===0?'gunner':type,y]),
    pods:[[561,179,'rapid',true],[1256,180,'shield',true],[2094,171,'pierce',true],[3350,120,'spread']]},
  {...hangar, name:'折轨机库', zone:'hangar', sky:'#4e536c', rock:['#383e52','#535c73','#a9a6b5'], boss:'出口联锁墙', encounter:'switch',
    hazards:[...Array.from({length:4},(_,i)=>[520+i*42,20,'fork',i*.43]),...Array.from({length:4},(_,i)=>[1240+i*43,20,'fork',.55+i*.42]),
      ...Array.from({length:6},(_,i)=>[3005+i*38,18,'fork',i*.39])],
    obstacles:[[1380,'spike'],[1505,'spike'],[2490,'spike'],[3100,'spike'],[3368,'spike']]},
  {...hive, name:'菌巢深核', zone:'brood', sky:'#78485b', boss:'共生巢心', encounter:'heart', hazards:[],
    challenges:[[1134,'maw']], obstacles:[[1570,'nest'],[1710,'nest'],[1950,'nest'],[2270,'nest'],[2330,'nest'],[2560,'nest'],[2665,'nest'],[2980,'nest'],[3070,'nest'],[3260,'nest'],[3424,'nest'],[3570,'nest']],
    enemies:hive.enemies.filter(([x])=>x>1400).map(([x,type,y])=>[x,type==='runner'?'crawler':type==='drone'?'floater':type,y]).concat([[405,'floater',161],[659,'floater',130],[835,'crawler']]),
    pods:[[242,151,'rapid'],[242,113,'shield'],[2510,133,'spread'],[3405,120,'twin']]}
];
