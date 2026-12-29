import { LunarUtil, Solar } from 'lunar-javascript';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const STEM_EL = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];
export const BRANCH_EL = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water'];
export const EL_ZH = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
export const EL_COLOR = { wood: '#7DD3A5', fire: '#F29C79', earth: '#E2C38E', metal: '#E8ECF0', water: '#8ABBE8' };

export const HIDDEN_STEMS = {
  0: [9], 1: [5, 9, 7], 2: [0, 2, 4], 3: [1], 4: [4, 1, 9], 5: [2, 6, 4],
  6: [3, 5], 7: [5, 3, 1], 8: [6, 8, 4], 9: [7], 10: [4, 7, 3], 11: [8, 0],
};

export const CITIES = {
  taipei:    { name: '台北', lon: 121.56, lat: 25.03, tz: 8 },
  taichung:  { name: '台中', lon: 120.67, lat: 24.15, tz: 8 },
  kaohsiung: { name: '高雄', lon: 120.30, lat: 22.63, tz: 8 },
  hongkong:  { name: '香港', lon: 114.17, lat: 22.32, tz: 8 },
  tokyo:     { name: '東京', lon: 139.69, lat: 35.68, tz: 9 },
  shanghai:  { name: '上海', lon: 121.47, lat: 31.23, tz: 8 },
  singapore: { name: '新加坡', lon: 103.82, lat: 1.35, tz: 8 },
};

export const ZW_PALACES = ['命宮', '父母', '福德', '田宅', '官祿', '僕役', '遷移', '疾厄', '財帛', '子女', '夫妻', '兄弟'];
export const ZW_GRID_POS = [
  { b: 5, col: 1, row: 1 }, { b: 6, col: 2, row: 1 }, { b: 7, col: 3, row: 1 }, { b: 8, col: 4, row: 1 },
  { b: 4, col: 1, row: 2 },                                                     { b: 9, col: 4, row: 2 },
  { b: 3, col: 1, row: 3 },                                                     { b: 10, col: 4, row: 3 },
  { b: 2, col: 1, row: 4 }, { b: 1, col: 2, row: 4 }, { b: 0, col: 3, row: 4 }, { b: 11, col: 4, row: 4 },
];

export const STAR_INFO = {
  '紫微': '帝座樞紐，主格局統御與資源整合，利於制定高層秩序與核心品牌定位。',
  '天機': '善變機敏，擅長策略推演、商業模式調整與科技創新佈局。',
  '太陽': '光明外顯，重視名聲與公眾信任，適合對外談判、領導與市場開拓。',
  '武曲': '財星剛毅，重效率與現金流執行力，適合財務控管與實業拓展。',
  '天同': '福德調和，注重團隊和諧與體驗價值，在服務與長期關係中累積優勢。',
  '廉貞': '秩序與突破並存，對政商規則、談判邊界與合夥條款具高度敏銳度。',
  '天府': '庫藏穩健，擅長資產守成、制度建立與風險緩衝配置。',
  '太陰': '潛藏積累，偏好長線複利、不動產配置與幕後精細規劃。',
  '貪狼': '慾望與機會之星，具強大商機嗅覺與跨界連結能力，宜控管戰線發散。',
  '巨門': '思辨與口才，擅長合約審查、研究分析、危機公關與定位論述。',
  '天相': '協調與幕僚之星，重信用與平衡，利於合夥制度與組織協作。',
  '天梁': '庇蔭與原則，重視長期合規、專業顧問與風險把關。',
  '七殺': '先鋒開創，適合從零到一的市場突圍與結構重組，忌過度孤行。',
  '破軍': '破舊立新，具顛覆式轉型動能，需搭配現金流與退出機制控險。',
};

export const PALACE_TIPS = {
  '命宮': '檢視核心決策風格與風險偏好，確認今年該「攻」或「守」。',
  '官祿': '觀察事業主軸、商業模式升級與團隊領導節奏。',
  '財帛': '評估現金流結構、獲利來源與短期融資承受度。',
  '遷移': '代表外部市場、跨區域拓展、貴人與品牌能見度。',
  '僕役': '關注合夥人、關鍵主管與外部協力商的信任邊界。',
  '夫妻': '反映核心伴侶關係與重要一對一合夥之互動張力。',
  '田宅': '關乎固定資產、辦公據點、家族儲備與底氣厚度。',
  '福德': '代表精神續航力、長期價值觀與高壓決策下的穩定度。',
  '父母': '對應法規監管、長輩／機構資源與合約背書。',
  '兄弟': '反映流動資金備用池與同輩協作資源。',
  '子女': '象徵新產品線、孵化專案、投資標的與世代傳承。',
  '疾厄': '提醒身心承載極限與組織潛在隱患，避免透支。',
};

export const SI_HUA_TABLE = {
  0: { '廉貞': '祿', '破軍': '權', '武曲': '科', '太陽': '忌' },
  1: { '天機': '祿', '天梁': '權', '紫微': '科', '太陰': '忌' },
  2: { '天同': '祿', '天機': '權', '文昌': '科', '廉貞': '忌' },
  3: { '太陰': '祿', '天同': '權', '天機': '科', '巨門': '忌' },
  4: { '貪狼': '祿', '太陰': '權', '右弼': '科', '天機': '忌' },
  5: { '武曲': '祿', '貪狼': '權', '天梁': '科', '文曲': '忌' },
  6: { '太陽': '祿', '武曲': '權', '太陰': '科', '天同': '忌' },
  7: { '巨門': '祿', '太陽': '權', '文曲': '科', '文昌': '忌' },
  8: { '天梁': '祿', '紫微': '權', '左輔': '科', '武曲': '忌' },
  9: { '破軍': '祿', '巨門': '權', '太陰': '科', '貪狼': '忌' },
};
export const SI_HUA_CLASS = { '祿': 'sh-lu', '權': 'sh-quan', '科': 'sh-ke', '忌': 'sh-ji' };
export const SI_HUA_MEANING = {
  '祿': '機會、資源與現金流順行處',
  '權': '掌控力、決策魄力與壓力承載點',
  '科': '貴人、聲譽、專業背書與緩衝力',
  '忌': '執念、變數、合約或資金風險警示',
};

export const ZODIAC = [
  { name: '牡羊座', sym: '♈', el: 'fire' },
  { name: '金牛座', sym: '♉', el: 'earth' },
  { name: '雙子座', sym: '♊', el: 'metal' },
  { name: '巨蟹座', sym: '♋', el: 'water' },
  { name: '獅子座', sym: '♌', el: 'fire' },
  { name: '處女座', sym: '♍', el: 'earth' },
  { name: '天秤座', sym: '♎', el: 'metal' },
  { name: '天蠍座', sym: '♏', el: 'water' },
  { name: '射手座', sym: '♐', el: 'fire' },
  { name: '摩羯座', sym: '♑', el: 'earth' },
  { name: '水瓶座', sym: '♒', el: 'metal' },
  { name: '雙魚座', sym: '♓', el: 'water' },
];
export const ZODIAC_EL_LABEL = { fire: '火象', earth: '土象', metal: '風象', water: '水象' };
const SIGN_RULERS = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'pluto', 'jupiter', 'saturn', 'uranus', 'neptune'];
const SIGN_TRAD_RULERS = { 7: 'mars', 10: 'saturn', 11: 'jupiter' };
const HOUSE_TOPICS = ['自我定位', '現金資產', '溝通情報', '根基團隊', '創意投資', '營運系統', '合夥關係', '資本共融', '海外視野', '事業聲望', '組織社群', '隱憂復盤'];

export const PLANET_META = [
  { id: 'sun',     name: '太陽', en: 'Sun',     sym: '☉', tag: '核心驅動力', desc: '代表個人意志、品牌主軸與高階決策的榮譽感所在。' },
  { id: 'moon',    name: '月亮', en: 'Moon',    sym: '☽', tag: '內在安全感', desc: '反映情緒穩定度、直覺判斷與面對虧損時的防禦反應。' },
  { id: 'mercury', name: '水星', en: 'Mercury', sym: '☿', tag: '思維與談判', desc: '影響商業情報蒐集、契約溝通與快速迭代的節奏。' },
  { id: 'venus',   name: '金星', en: 'Venus',   sym: '♀', tag: '價值與人脈', desc: '關乎定價美學、客戶吸引與雙贏合作關係的潤滑度。' },
  { id: 'mars',    name: '火星', en: 'Mars',    sym: '♂', tag: '行動與執行', desc: '展現搶攻市場的爆發力、競爭策略與衝突處理方式。' },
  { id: 'jupiter', name: '木星', en: 'Jupiter', sym: '♃', tag: '擴張與機遇', desc: '指出資源放大最快、最適合順勢佈局的領域與視野。' },
  { id: 'saturn',  name: '土星', en: 'Saturn',  sym: '♄', tag: '結構與風控', desc: '標示必須長期深耕、建立護城河與嚴守紀律的功課。' },
  { id: 'uranus',  name: '天王星', en: 'Uranus',  sym: '♅', tag: '顛覆與創新', desc: '象徵破局點、科技躍遷與不可預測的外部突發變數。' },
  { id: 'neptune', name: '海王星', en: 'Neptune', sym: '♆', tag: '願景與盲點', desc: '關乎品牌想像力與趨勢直覺，也提醒防範資訊模糊與過度理想化。' },
  { id: 'pluto',   name: '冥王星', en: 'Pluto',   sym: '♇', tag: '轉化與權力', desc: '揭示深層資本重組、權力博弈與置之死地而後生的蛻變領域。' },
];

export const DEFAULT_PROFILES = [
  {
    id: 'p1',
    name: '林先生｜企業主擴張決策',
    date: '1988-06-15',
    time: '09:30',
    city: 'taipei',
    gender: 'M',
    execMemo: '上半年宜先固化核心現金流與主管激勵機制，待秋季資源位階明朗後再啟動第二市場擴張。',
    palaceNotes: { '官祿': '適合由單點爆款轉向雙引擎穩定營收模型。' },
  },
  {
    id: 'p2',
    name: '陳女士｜創辦人合夥評估',
    date: '1992-11-08',
    time: '14:15',
    city: 'taichung',
    gender: 'F',
    execMemo: '合夥條款務必白紙黑字明訂退出機制與股權兌現時程，避免以信任取代制度。',
    palaceNotes: {},
  },
  {
    id: 'p3',
    name: '張先生｜家族傳承資產佈局',
    date: '1983-02-22',
    time: '21:40',
    city: 'kaohsiung',
    gender: 'M',
    execMemo: '資產配置採「防禦流動性 40% × 實體抗通膨 40% × 新興成長 20%」，分三季逐步完成交棒。',
    palaceNotes: {},
  },
];

// Helpers
const norm360 = (deg) => ((deg % 360) + 360) % 360;
const deg2rad = (d) => (d * Math.PI) / 180;
const stemIdxOf = (ch) => STEMS.indexOf(ch);
const branchIdxOf = (ch) => BRANCHES.indexOf(ch);

function toJulianDay(y, m, d, hourUTC) {
  let yy = y;
  let mm = m;
  if (mm <= 2) { yy -= 1; mm += 12; }
  const A = Math.floor(yy / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm + 1)) + d + hourUTC / 24 + B - 1524.5;
}

function sunLongitude(jd) {
  const n = jd - 2451545.0;
  const L = norm360(280.460 + 0.9856474 * n);
  const g = deg2rad(norm360(357.528 + 0.9856003 * n));
  return norm360(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
}

function calcAstro(jd, lstDeg, latDeg) {
  const T = (jd - 2451545.0) / 36525;
  const n = jd - 2451545.0;
  const sunL = sunLongitude(jd);

  const Lp = norm360(218.3164477 + 481267.88123421 * T);
  const Mp = deg2rad(norm360(134.9633964 + 477198.8675055 * T));
  const D = deg2rad(norm360(297.8501921 + 445267.1114034 * T));
  const moonL = norm360(Lp + 6.289 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.658 * Math.sin(2 * D));

  const helio = (L0, rate) => norm360(L0 + rate * n);
  const earthL = norm360(sunL + 180);
  const geo = (planetL, rPlanet) => {
    const xe = Math.cos(deg2rad(earthL));
    const ye = Math.sin(deg2rad(earthL));
    const xp = rPlanet * Math.cos(deg2rad(planetL));
    const yp = rPlanet * Math.sin(deg2rad(planetL));
    return norm360((Math.atan2(yp - ye, xp - xe) * 180) / Math.PI);
  };

  const raw = {
    sun: sunL,
    moon: moonL,
    mercury: geo(helio(252.25, 4.09233445), 0.387),
    venus: geo(helio(181.98, 1.60213034), 0.723),
    mars: geo(helio(355.43, 0.52403295), 1.524),
    jupiter: geo(helio(34.35, 0.08309121), 5.203),
    saturn: geo(helio(50.08, 0.03345965), 9.537),
    uranus: geo(helio(314.05, 0.01172834), 19.191),
    neptune: geo(helio(304.35, 0.00598103), 30.069),
    pluto: geo(helio(238.96, 0.00397468), 39.482),
  };

  const eps = deg2rad(23.4393);
  const lst = deg2rad(lstDeg);
  const lat = deg2rad(latDeg);
  const asc = norm360((Math.atan2(Math.cos(lst), -Math.sin(lst) * Math.cos(eps) - Math.tan(lat) * Math.sin(eps)) * 180) / Math.PI);
  const ascSignIdx = Math.floor(asc / 30);

  const planets = PLANET_META.map((meta) => {
    const lon = raw[meta.id];
    const signIdx = Math.floor(lon / 30);
    const deg = Math.floor(lon % 30);
    const house = ((signIdx - ascSignIdx + 12) % 12) + 1;
    return { ...meta, lon, signIdx, deg, house, sign: ZODIAC[signIdx] };
  });

  const houseRulers = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const sIdx = (ascSignIdx + idx) % 12;
    const ruler = planets.find((p) => p.id === SIGN_RULERS[sIdx]);
    const trad = SIGN_TRAD_RULERS[sIdx] ? planets.find((p) => p.id === SIGN_TRAD_RULERS[sIdx]) : null;
    return { house: h, topic: HOUSE_TOPICS[idx], sign: ZODIAC[sIdx], ruler, trad };
  });

  const aspects = [];
  const defs = [
    { ang: 0, orb: 8, name: '合相', color: '#E2C38E' },
    { ang: 60, orb: 6, name: '六合', color: '#7DD3A5' },
    { ang: 90, orb: 7, name: '刑相', color: '#F29C79' },
    { ang: 120, orb: 7, name: '三分', color: '#7DD3A5' },
    { ang: 180, orb: 8, name: '對沖', color: '#F29C79' },
  ];
  for (let i = 0; i < planets.length; i += 1) {
    for (let j = i + 1; j < planets.length; j += 1) {
      let diff = Math.abs(planets[i].lon - planets[j].lon);
      if (diff > 180) diff = 360 - diff;
      for (const d of defs) {
        if (Math.abs(diff - d.ang) <= d.orb) {
          aspects.push({ a: planets[i], b: planets[j], ...d, diff: Math.round(diff) });
          break;
        }
      }
    }
  }
  return { asc, ascSignIdx, planets, aspects, houseRulers };
}

function getTenGod(dmIdx, stemIdx) {
  const dmEl = Math.floor(dmIdx / 2);
  const stEl = Math.floor(stemIdx / 2);
  const samePol = (dmIdx % 2) === (stemIdx % 2);
  const rel = (stEl - dmEl + 5) % 5;
  if (rel === 0) return samePol ? '比肩' : '劫財';
  if (rel === 1) return samePol ? '食神' : '傷官';
  if (rel === 2) return samePol ? '偏財' : '正財';
  if (rel === 3) return samePol ? '七殺' : '正官';
  return samePol ? '偏印' : '正印';
}

// Zi Wei Five-Element Bureau (五行局) from Ming Palace NaYin
const NAYIN_JU = {
  '金': { name: '金四局', num: 4 },
  '木': { name: '木三局', num: 3 },
  '水': { name: '水二局', num: 2 },
  '火': { name: '火六局', num: 6 },
  '土': { name: '土五局', num: 5 },
};
function getJuFromStemBranch(stem, branch) {
  const gz = STEMS[stem] + BRANCHES[branch];
  const naYin = LunarUtil.NAYIN[gz] || '';
  const elChar = naYin.slice(-1);
  return NAYIN_JU[elChar] || NAYIN_JU['土'];
}

// Standard 紫微星安星法 from 局數 (2,3,4,5,6) and 農曆日 (1..30)
function calcZiWeiBranch(juNum, lunarDay) {
  let rem = lunarDay % juNum;
  let q = Math.floor(lunarDay / juNum);
  if (rem === 0) {
    return (2 + q - 1) % 12;
  }
  const add = juNum - rem;
  q = Math.floor((lunarDay + add) / juNum);
  const base = (2 + q - 1) % 12;
  return add % 2 === 1 ? ((base - add) % 12 + 12) % 12 : (base + add) % 12;
}

export function calculateAll(profile) {
  const city = CITIES[profile.city] || CITIES.taipei;
  const [yy, mm, dd] = profile.date.split('-').map(Number);
  const [hh, mi] = profile.time.split(':').map(Number);

  // True Solar Time offset
  const lonOffsetMin = Math.round((city.lon - city.tz * 15) * 4);
  const localClock = new Date(yy, mm - 1, dd, hh, mi, 0);
  const trueClock = new Date(localClock.getTime() + lonOffsetMin * 60000);
  const tY = trueClock.getFullYear();
  const tM = trueClock.getMonth() + 1;
  const tD = trueClock.getDate();
  const tH = trueClock.getHours();
  const tMin = trueClock.getMinutes();
  const trueSolarStr = `${String(tH).padStart(2, '0')}:${String(tMin).padStart(2, '0')}`;

  // Precision calendar & BaZi using lunar-javascript
  const solar = Solar.fromYmdHms(tY, tM, tD, tH, tMin, 0);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();

  const pillars = [
    { key: 'year',  label: '年柱', gz: ec.getYear(),  naYin: ec.getYearNaYin(),  kong: ec.getYearXunKong() },
    { key: 'month', label: '月柱', gz: ec.getMonth(), naYin: ec.getMonthNaYin(), kong: ec.getMonthXunKong() },
    { key: 'day',   label: '日柱', gz: ec.getDay(),   naYin: ec.getDayNaYin(),   kong: ec.getDayXunKong() },
    { key: 'hour',  label: '時柱', gz: ec.getTime(),  naYin: ec.getTimeNaYin(),  kong: ec.getTimeXunKong() },
  ].map((p) => ({
    ...p,
    stem: stemIdxOf(p.gz[0]),
    branch: branchIdxOf(p.gz[1]),
  }));

  const dStem = pillars[2].stem;
  const yStem = pillars[0].stem;
  const yBranch = pillars[0].branch;
  const mBranch = pillars[1].branch;
  const dBranch = pillars[2].branch;
  const hBranch = pillars[3].branch;
  pillars.forEach((p) => {
    p.tenGod = p.key === 'day' ? '日主' : getTenGod(dStem, p.stem);
  });

  // Five elements weighted count
  const elCounts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  pillars.forEach((p) => {
    elCounts[STEM_EL[p.stem]] += 1.2;
    elCounts[BRANCH_EL[p.branch]] += 1.0;
    HIDDEN_STEMS[p.branch].forEach((hs, idx) => {
      elCounts[STEM_EL[hs]] += idx === 0 ? 0.45 : 0.25;
    });
  });
  const elTotal = Object.values(elCounts).reduce((a, b) => a + b, 0);

  // Precision DaYun (大運) from lunar-javascript
  const yun = ec.getYun(profile.gender === 'M' ? 1 : 0);
  const daYunRaw = yun.getDaYun().slice(1, 9);
  const luckPillars = daYunRaw.map((dy) => ({
    age: `${dy.getStartAge()}歲`,
    yearSpan: `${dy.getStartYear()}-${dy.getEndYear()}`,
    gz: dy.getGanZhi(),
    tenGod: getTenGod(dStem, stemIdxOf(dy.getGanZhi()[0])),
  }));
  const isForward = yun.isForward();

  // Annual Pillars (流年 2025–2030)
  const currentYear = 2026;
  const annualPillars = [2025, 2026, 2027, 2028, 2029, 2030].map((yr) => {
    const s = ((yr - 4) % 10 + 10) % 10;
    const b = ((yr - 4) % 12 + 12) % 12;
    return { year: yr, stem: s, branch: b, tenGod: getTenGod(dStem, s), isCurrent: yr === currentYear };
  });

  // Shen Sha (關鍵神煞)
  const branchMap = [
    { key: '年支', b: yBranch }, { key: '月支', b: mBranch },
    { key: '日支', b: dBranch }, { key: '時支', b: hBranch },
  ];
  const matchHits = (targets) => branchMap.filter((x) => targets.includes(x.b)).map((x) => x.key);
  const tianyiMap = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 8: [3, 5], 9: [3, 5], 7: [2, 6] };
  const wenchangMap = { 0: 5, 1: 6, 2: 8, 4: 8, 3: 9, 5: 9, 6: 11, 7: 0, 8: 2, 9: 3 };
  const luMap = { 0: 2, 1: 3, 2: 5, 4: 5, 3: 6, 5: 6, 6: 8, 7: 9, 8: 11, 9: 0 };
  const triadFor = (b) => (b % 4 === 0 ? 0 : b % 4 === 2 ? 2 : b % 4 === 1 ? 1 : 3);
  const yimaTarget = { 0: 2, 2: 8, 1: 11, 3: 5 };
  const taohuaTarget = { 0: 9, 2: 3, 1: 6, 3: 0 };
  const huagaiTarget = { 0: 4, 2: 10, 1: 1, 3: 7 };
  const jiangxingTarget = { 0: 0, 2: 6, 1: 9, 3: 3 };
  const triadY = triadFor(yBranch);
  const triadD = triadFor(dBranch);

  const shenSha = [
    { name: '天乙貴人', tone: 'gold', desc: '逢凶化吉、高層提攜與關鍵人脈援手。', hits: matchHits(tianyiMap[dStem]) },
    { name: '文昌貴人', tone: 'blue', desc: '利於策略論述、合約審查、品牌定位與專業口碑。', hits: matchHits([wenchangMap[dStem]]) },
    { name: '祿神', tone: 'green', desc: '穩定正財與自我掌控力，利深耕專業現金流。', hits: matchHits([luMap[dStem]]) },
    { name: '驛馬', tone: 'blue', desc: '跨區拓展、出差合作、海外市場與變動契機。', hits: matchHits([yimaTarget[triadY], yimaTarget[triadD]]) },
    { name: '桃花咸池', tone: 'gold', desc: '公眾吸引力、品牌聲量與異業人緣（留意界線）。', hits: matchHits([taohuaTarget[triadY], taohuaTarget[triadD]]) },
    { name: '將星', tone: 'green', desc: '統御號召與組織決斷氣場，利主導關鍵專案。', hits: matchHits([jiangxingTarget[triadY], jiangxingTarget[triadD]]) },
    { name: '華蓋', tone: 'muted', desc: '獨立思考、深度研究與哲學直覺，利幕僚與顧問角色。', hits: matchHits([huagaiTarget[triadY], huagaiTarget[triadD]]) },
  ].filter((s) => s.hits.length > 0);

  // Exact Lunar Date for Zi Wei Dou Shu (including leap month awareness)
  const rawLunarMonth = lunar.getMonth();
  const isLeapMonth = rawLunarMonth < 0;
  const lunarMonthAbs = Math.abs(rawLunarMonth);
  const lunarDay = lunar.getDay();
  const lunarLabel = `${lunar.getYearInGanZhi()}年 ${isLeapMonth ? '閏' : ''}${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
  const jieQiLabel = lunar.getPrevJieQi(false)?.getName() || '';

  // Zi Wei uses 農曆正月初一 year stem/branch for 宮干 and 生年四化
  const zwYearGZ = lunar.getYearInGanZhi();
  const zwYearStem = stemIdxOf(zwYearGZ[0]);
  const zwYearBranch = branchIdxOf(zwYearGZ[1]);

  // Zi Wei 命宮/身宮 (用農曆月 + 時支)
  const mingBranch = ((2 + (lunarMonthAbs - 1) - hBranch) % 12 + 12) % 12;
  const shenBranch = ((2 + (lunarMonthAbs - 1) + hBranch) % 12 + 12) % 12;
  // 五虎遁推宮干
  const yinStemStart = ((zwYearStem % 5) * 2 + 2) % 10;
  const mingStem = (yinStemStart + ((mingBranch - 2 + 12) % 12)) % 10;
  const juObj = getJuFromStemBranch(mingStem, mingBranch);
  const zwStart = calcZiWeiBranch(juObj.num, lunarDay);
  const tianfuStart = ((4 - zwStart) % 12 + 12) % 12;

  const mainStarsByBranch = {};
  const minorStarsByBranch = {};
  for (let b = 0; b < 12; b += 1) { mainStarsByBranch[b] = []; minorStarsByBranch[b] = []; }
  const place = (b, name) => mainStarsByBranch[(b % 12 + 12) % 12].push(name);
  const placeMinor = (b, name) => minorStarsByBranch[(b % 12 + 12) % 12].push(name);

  place(zwStart, '紫微'); place(zwStart - 1, '天機'); place(zwStart - 3, '太陽');
  place(zwStart - 4, '武曲'); place(zwStart - 5, '天同'); place(zwStart - 8, '廉貞');
  place(tianfuStart, '天府'); place(tianfuStart + 1, '太陰'); place(tianfuStart + 2, '貪狼');
  place(tianfuStart + 3, '巨門'); place(tianfuStart + 4, '天相'); place(tianfuStart + 5, '天梁');
  place(tianfuStart + 6, '七殺'); place(tianfuStart + 10, '破軍');

  placeMinor(4 + (lunarMonthAbs - 1), '左輔');
  placeMinor(10 - (lunarMonthAbs - 1), '右弼');
  placeMinor(10 - hBranch, '文昌');
  placeMinor(4 + hBranch, '文曲');

  const siHuaMap = SI_HUA_TABLE[zwYearStem] || {};
  const siHuaLocations = [];
  const palacesByBranch = {};
  for (let b = 0; b < 12; b += 1) {
    // ZW_PALACES is clockwise (命宮→父母→福德→...→兄弟), so offset = b - mingBranch
    const pIdx = ((b - mingBranch) % 12 + 12) % 12;
    const pStem = (yinStemStart + ((b - 2 + 12) % 12)) % 10;
    const pName = ZW_PALACES[pIdx];
    [...mainStarsByBranch[b], ...minorStarsByBranch[b]].forEach((st) => {
      if (siHuaMap[st]) siHuaLocations.push({ star: st, type: siHuaMap[st], palace: pName, branch: b });
    });
    palacesByBranch[b] = {
      branch: b,
      stem: pStem,
      name: pName,
      isShen: b === shenBranch,
      stars: mainStarsByBranch[b],
      minorStars: minorStarsByBranch[b],
    };
  }
  const shOrder = { '祿': 0, '權': 1, '科': 2, '忌': 3 };
  siHuaLocations.sort((a, b) => shOrder[a.type] - shOrder[b.type]);

  // Western Astrology
  const utcHour = hh + mi / 60 - city.tz;
  const jd = toJulianDay(yy, mm, dd, utcHour);
  const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0));
  const lstDeg = norm360(gmst + city.lon);
  const astro = calcAstro(jd, lstDeg, city.lat);

  const dmEl = STEM_EL[dStem];
  const supportEl = { wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal' }[dmEl];
  const supportRatio = (elCounts[dmEl] + elCounts[supportEl]) / elTotal;
  const strength = supportRatio >= 0.46 ? '偏旺・宜洩秀' : (supportRatio <= 0.32 ? '偏弱・宜生扶' : '中和・順勢而行');

  return {
    city,
    trueSolarStr,
    lonOffsetMin,
    lunarLabel,
    jieQiLabel,
    isLeapMonth,
    pillars,
    dStem,
    yStem,
    yBranch,
    zwYearStem,
    zwYearBranch,
    elCounts,
    elTotal,
    strength,
    supportRatio,
    isForward,
    luckPillars,
    annualPillars,
    shenSha,
    mingBranch,
    shenBranch,
    wuxingJu: juObj.name,
    palacesByBranch,
    siHuaMap,
    siHuaLocations,
    astro,
  };
}
