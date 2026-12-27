// Xinzhuang Sports Park & Surrounding Streets — Real Google Maps Orientation & Landmarks
// North (-Z): 復興路一段 | South (+Z): 公園路 | East (+X): 中華路一段 | West (-X): 和興街
window.XZ = window.XZ || {};

XZ.CONFIG = {
  // Park inner bounds
  park: {
    minX: -102,
    maxX: 102,
    minZ: -82,
    maxZ: 82,
  },
  // 4 surrounding street centerlines (road width = 18m -> halfWidth = 9m)
  roads: {
    westX: -118,   // 和興街 (West side, facing 新莊棒球場大門 & 新莊體育館)
    eastX: 118,    // 中華路一段 (East side, bustling commercial avenue toward 捷運新莊站)
    northZ: -98,   // 復興路一段 (North side, facing 棒球場 & 國民運動中心)
    southZ: 98,    // 公園路 (South side, facing 體育館、田徑場 & 景觀湖)
    width: 18,
    halfWidth: 9,
  },
  // Playable world limits (expanded so player can walk inside all 10 perimeter shops!)
  bounds: {
    minX: -151,
    maxX: 151,
    minZ: -131,
    maxZ: 131,
  },
  // Spawn at NE corner (中華路一段 × 復興路一段) aligned dead-straight West along 復興路一段 sidewalk!
  spawn: {
    x: 96,
    z: -86.2,
    yaw: Math.PI / 2, // exact 90° West (-X) parallel to 復興路一段 sidewalk
  },
  // Traffic signal cycle (seconds)
  signalCycle: {
    green: 14,
    yellow: 3,
    allRed: 1.5,
  },
  // Selectable & freely adjustable weather presets
  weatherPresets: {
    clear: {
      id: 'clear',
      name: '好天氣',
      desc: '晴朗微風',
      rain: 0.0,
      snow: 0.0,
      wind: 0.14,
      lightning: 0.0,
      fog: 0.18,
      temp: 19,
    },
    drizzle: {
      id: 'drizzle',
      name: '下小雨',
      desc: '細雨微寒',
      rain: 0.32,
      snow: 0.0,
      wind: 0.34,
      lightning: 0.0,
      fog: 0.42,
      temp: 13,
    },
    thunderstorm: {
      id: 'thunderstorm',
      name: '雷雨',
      desc: '閃電陣雨',
      rain: 0.72,
      snow: 0.0,
      wind: 0.6,
      lightning: 0.75,
      fog: 0.62,
      temp: 11,
    },
    downpour: {
      id: 'downpour',
      name: '超大豪雨',
      desc: '傾盆暴雨',
      rain: 1.0,
      snow: 0.0,
      wind: 0.7,
      lightning: 0.32,
      fog: 0.78,
      temp: 10,
    },
    snow: {
      id: 'snow',
      name: '下雪',
      desc: '霸王寒流降雪',
      rain: 0.0,
      snow: 0.88,
      wind: 0.3,
      lightning: 0.0,
      fog: 0.56,
      temp: 1,
    },
    typhoon: {
      id: 'typhoon',
      name: '颱風',
      desc: '狂風暴雨',
      rain: 1.0,
      snow: 0.0,
      wind: 1.0,
      lightning: 0.68,
      fog: 0.9,
      temp: 16,
    },
  },
  defaultWeather: 'clear',
  // 10 Discoverable Footprints (漫遊足跡) based on real Xinzhuang Sports Park landmarks & street-view spots
  discoveries: [
    {
      id: 'baseball_stadium',
      name: '新莊棒球場',
      road: '和興街 66 號 / 復興路一段',
      subtitle: '寒雨裡的藍色主場燈條與四座高聳照明塔',
      x: -64, z: -80, radius: 24,
      thought: '棒球場外沒有應援加油聲的夜晚，仰頭看著四座高聳照明塔特別安靜。',
    },
    {
      id: 'sports_center',
      name: '新莊國民運動中心',
      road: '公園路 11 號',
      subtitle: '公園路旁透出暖黃燈光的弧形綠屋頂玻璃帷幕',
      x: -58, z: 80, radius: 22,
      thought: '隔著玻璃看到裡面有人在跑步機上慢跑，公園路上的晚風吹來很舒服。',
    },
    {
      id: 'gymnasium',
      name: '新莊體育館',
      road: '中華路一段 75 號',
      subtitle: '銀灰弧形巨蛋屋頂 · 面向中華路一段廣場',
      x: 92, z: 6, radius: 24,
      thought: '體育館前寬闊的石板廣場倒映著中華路一段的紅綠燈與街景招牌。',
    },
    {
      id: 'scenic_lake',
      name: '運動公園景觀湖木橋',
      road: '公園內東南側',
      subtitle: '昏黃路燈倒映在粼粼的湖面上',
      x: 64, z: 52, radius: 20,
      thought: '站在木橋中央看著湖面微光，中華路與公園路的車聲彷彿退到了很遠的地方。',
    },
    {
      id: 'track_field',
      name: '新莊田徑場',
      road: '復興路一段 × 中華路一段',
      subtitle: '六道紅土跑道與夜間慢跑人群',
      x: 62, z: -46, radius: 24,
      thought: '標準六道紅土跑道與中央足球場，好天氣的晚上總有許多人在這裡夜跑繞圈。',
    },
    {
      id: 'zhenpin_duck',
      name: '復興路 ‧ 珍品餐飲坊 (鴨肉)',
      road: '復興路一段 97 號',
      subtitle: '棒球場對面必比登名店 ‧ 暖胃薑絲鴨肉湯與白煙',
      x: -22, z: -113, radius: 15,
      thought: '棒球場正對面的珍品鴨肉店門透出暖黃燈光，寒流來時喝一碗熱呼呼的薑絲鴨肉湯最對味。',
    },
    {
      id: 'ginger_duck',
      name: '復興路 ‧ 霸味薑母鴨',
      road: '復興路一段',
      subtitle: '寒流夜最犯規的麻油老薑蒸氣與炭火紅光',
      x: 28, z: -113, radius: 15,
      thought: '還沒走到騎樓就聞到濃郁的麻油老薑香，白煙竄進冷雨裡，讓人忍不住想外帶一碗熱湯。',
    },
    {
      id: 'zhongjiang_pancake',
      name: '中華路 ‧ 忠將蔥蔬餅 (美秀市場口)',
      road: '中華路一段 182 號',
      subtitle: '新莊在地排隊銅板小吃 ‧ 騎樓下鐵板滋滋作響',
      x: 133, z: -18, radius: 15,
      thought: '中華路一段騎樓下，煎得酥脆的蔥蔬餅飄出蛋香與高麗菜甜味，拿在手裡燙呼呼的。',
    },
    {
      id: 'yonghe_soy',
      name: '公園路 ‧ 24H 永和豆漿大王',
      road: '公園路',
      subtitle: '白煙蒸騰的蒸籠與剛起鍋的熱豆漿蛋餅',
      x: -22, z: 113, radius: 15,
      thought: '熱騰騰的豆漿握在手心，指尖終於恢復知覺了。這就是台北盆地冬夜的幸福感。',
    },
    {
      id: 'hexing_cat',
      name: '和興街躲雨的胖橘貓',
      road: '和興街',
      subtitle: '縮在騎樓機車旁取暖的蓬鬆毛球',
      x: -133, z: 12, radius: 13,
      thought: '牠把四隻腳收在肚子下面看雨，聽到腳步聲只是瞇起眼睛喵了一聲。',
    },
  ],
  // Ambient rainy-night poetic thoughts
  ambientThoughts: [
    '寒流來的晚上，超商透明傘面被東北季風吹得微微發抖，雨水順著傘骨滴在鞋尖。',
    '中華路一段的招牌光倒映在濕漉漉的機車停等區上，小黃計程車呼嘯而過濺起水花。',
    '呼出一口白氣，11 度的濕冷空氣鑽進圍巾縫隙，新莊的冬天果然還是濕冷最難熬。',
    '復興路一段上薑母鴨和狂一鍋的熱氣混進冷雨裡，整個街口都是暖呼呼的味道。',
    '走進騎樓的瞬間，雨聲立刻變成悶悶的背景音，不用撐傘的幾十公尺特別讓人安心。',
    '一輛穿著黃色輕便雨衣的機車從旁邊駛過，安全帽鏡片上大概也滿是水珠吧。',
    '299 路公車的橘色 LED 路線牌在雨霧裡特別顯眼，車窗裡坐著剛下班回家的人。',
    '新莊棒球場的四座燈柱隱沒在低垂的雨雲裡，安靜得像一座沉睡的巨獸。',
    '一個人撐著傘繞新莊運動公園慢慢走一圈，沒有目的地，其實也是一種難得的自由。',
  ],
};

// Dynamic street name resolver based on REAL Xinzhuang Sports Park orientation
XZ.getLocationLabel = function (x, z, inShelter, shelterLabel) {
  const r = XZ.CONFIG.roads;
  const p = XZ.CONFIG.park;

  // If player is inside a walk-in shop or inside the baseball stadium, display it directly!
  if (shelterLabel && shelterLabel.indexOf('店內') !== -1) {
    return shelterLabel;
  }
  const bdx = x - (-66);
  const bdz = z - (-50);
  if (bdx * bdx + bdz * bdz < 28.2 * 28.2) {
    return '新莊棒球場內 · 夜間棒球賽';
  }

  // Inside park landmarks (aligned with Google Maps street sides!)
  if (x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ) {
    if (x < -30 && z < -18) return '新莊棒球場周邊廣場';
    if (x >= 32 && z < -18) return '新莊田徑場';
    if (x < -46 && z >= -18 && z < 28) return '運動公園 · 戶外網球場';
    if (x >= 38 && z >= -18 && z < 28) return '新莊體育館前廣場';
    if (x < -28 && z >= 28) return '新莊國民運動中心前 (公園路側)';
    if (x >= -28 && x < 34 && z >= 34) return '運動公園 · 戶外籃球場 (公園路側)';
    if (x >= 34 && z >= 28) return '運動公園 · 景觀湖木棧道';
    return '新莊運動公園 · 陽光草坪';
  }

  // Intersections
  const nearW = Math.abs(x - r.westX) < 22;
  const nearE = Math.abs(x - r.eastX) < 22;
  const nearN = Math.abs(z - r.northZ) < 22;
  const nearS = Math.abs(z - r.southZ) < 22;

  if (nearE && nearN) return '中華路一段 × 復興路一段口';
  if (nearE && nearS) return '中華路一段 × 公園路口';
  if (nearW && nearN) return '和興街 × 復興路一段口';
  if (nearW && nearS) return '和興街 × 公園路口';

  const suffix = inShelter ? ' (騎樓下)' : '';
  if (x >= p.maxX) return '中華路一段' + suffix;
  if (x <= p.minX) return '和興街' + suffix;
  if (z <= p.minZ) return '復興路一段' + suffix;
  if (z >= p.maxZ) return '公園路' + suffix;
  return '新莊運動公園周邊';
};
