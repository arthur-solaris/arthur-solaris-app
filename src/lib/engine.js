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

export const LIFE_STAGES = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絕', '胎', '養'];
// Classical starting branch of 長生 for each of the 10 stems (Yang forward, Yin backward)
const LIFE_STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];

export function getLifeStage(stemIdx, branchIdx) {
  const start = LIFE_STAGE_START[stemIdx];
  const isYang = stemIdx % 2 === 0;
  const offset = isYang
    ? ((branchIdx - start) % 12 + 12) % 12
    : ((start - branchIdx) % 12 + 12) % 12;
  return LIFE_STAGES[offset];
}

export const DAY_MASTER_PROFILES = [
  { title: '棟樑參天之木', traits: '重原則、具開創領袖氣質，適合主導長期願景與品牌定調。', blindspot: '遇壓力易硬撐不肯轉彎，需留意授權與財務彈性。', partner: '火土型執行幕僚' },
  { title: '藤蔓靈動之木', traits: '善於整合人脈與跨界合作，柔韌抗壓，懂得借力使力。', blindspot: '同時開啟過多戰線時容易猶豫分散，需聚焦主航道。', partner: '金水型紀律風控' },
  { title: '烈日照耀之火', traits: '極具舞台感染力與商業號召力，開局迅速、擅長帶動士氣。', blindspot: '決策節奏偏急，容易在細節條款與現金流預留上疏忽。', partner: '土金型穩健財務' },
  { title: '燈燭洞察之火', traits: '直覺敏銳、觀察入微，擅長精準定位利基市場與深度策劃。', blindspot: '內耗與完美主義傾向較高，重大決策宜設定明確停損點。', partner: '木土型資源後盾' },
  { title: '厚重山岳之土', traits: '信用穩健、承載力強，天然適合整合大型資源與家族企業守成。', blindspot: '面對產業劇變時轉身較慢，宜定期引入創新幕僚。', partner: '木火型市場開拓' },
  { title: '沃野包容之土', traits: '親和細膩、擅長協調多方利益與長線經營客戶關係。', blindspot: '過度顧全他人感受時易錯失果斷切割的時機。', partner: '金火型決斷推手' },
  { title: '劍戟開拓之金', traits: '果斷俐落、重效率與結果，極擅長組織整頓、談判與危機破局。', blindspot: '言語與決策偏剛直，合夥溝通時宜兼顧緩衝與信任鋪陳。', partner: '水木型柔潤公關' },
  { title: '珠玉精雕之金', traits: '重視品質、美感與專業尊嚴，擅長高毛利精品定位與精細控管。', blindspot: '對外界評價與不確定性較敏感，宜建立客觀數據儀表板。', partner: '土水型長線護盤' },
  { title: '江河奔流之水', traits: '格局宏大、思維靈活，擅長跨國貿易、資本流動與趨勢套利。', blindspot: '思路跳躍快，專案落地時須配套制度與執行監管。', partner: '土火型落地執行' },
  { title: '雨露滲透之水', traits: '心思縝密、善謀略與幕後佈局，擅長情報研判與隱形冠軍經營。', blindspot: '想得多而行動偏謹慎，關鍵窗口期需果斷出手鎖定勝局。', partner: '火木型前線先鋒' },
];

export const TEN_GOD_GUIDE = {
  '比肩': '同輩協作與自主意識抬頭，利於確立個人主導權，但合夥須防意見拉鋸與利潤分食。',
  '劫財': '市場競爭加劇、資金流動加快，利於結盟衝量，嚴禁無擔保借貸或衝動擴張。',
  '食神': '產品力、口碑與專業輸出順暢，利於深耕品牌價值、內容累積與穩健變現。',
  '傷官': '破局創新與表達張力極強，利於轉型突破與開闢新賽道，務必留意合約與合規邊界。',
  '偏財': '商業機會、副業投資與跨界套利浮現，利於資源撬動，但須嚴設風險上限。',
  '正財': '本業現金流與穩定獲利回報期，適合優化毛利、固化制度與穩健積累資產。',
  '七殺': '高壓突破與權責重組之年，危機伴隨大幅躍升契機，宜以制度與專業幕僚護航。',
  '正官': '名聲、職位、企業制度與外部背書強化，利於爭取大客戶、合規升級與團隊定編。',
  '偏印': '策略思考、跨領域學習與非傳統靈感活躍，適合研發轉型，避免過度孤立決策。',
  '正印': '貴人庇蔭、資源靠山與合約背書到位，利於融資談判、長線規劃與品牌信任累積。',
};

export const ELEMENT_STRATEGY = {
  wood:  { dir: '東方・東南', colors: '墨綠、松青', industries: '品牌策劃、教育顧問、醫療生技、文創與永續產業' },
  fire:  { dir: '南方',       colors: '暖紅、琥珀、紫檀', industries: '科技AI、餐飲零售、媒體行銷、能源與高能見度品牌' },
  earth: { dir: '中央・西南／東北', colors: '大地金、暖褐、米石', industries: '不動產、資產管理、建築營造、供應鏈整合與實體實業' },
  metal: { dir: '西方・西北', colors: '鉑金、銀白、香檳金', industries: '金融資本、精密製造、法務稽核、高端精品與硬體科技' },
  water: { dir: '北方',       colors: '玄墨、深藍、靛青', industries: '跨境貿易、物流航運、數據情報、旅遊服務與靈活投資' },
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

export const AUX_STAR_INFO = {
  '左輔': '吉星・平輩與團隊助力，提升組織協作與管理厚度。',
  '右弼': '吉星・幕僚與暗中貴人支援，善化解溝通摩擦。',
  '文昌': '吉星・條理文書、合約法規與專業證照優勢。',
  '文曲': '吉星・行銷美學、口才說服與跨界人緣加分。',
  '天魁': '陽貴人・明面高層提攜、機構資源與公開機會。',
  '天鉞': '陰貴人・關鍵時刻暗中引薦與轉圜退路。',
  '祿存': '財庫厚實・自帶資源緩衝，但同宮或夾宮須防保守遲疑。',
  '天馬': '動能驛馬・利跨區域拓展、海外市場與高頻商務變動。',
  '擎羊': '煞星・果斷衝鋒與競爭壓力，宜防口舌衝突與倉促簽約。',
  '陀羅': '煞星・反覆推敲與拖延考驗，需設決策死線避免內耗。',
  '火星': '煞星・突發爆發行動力，利短期破局，忌情緒化決策。',
  '鈴星': '煞星・深沉耐力與暗中壓力，適合精密籌劃並留意身心釋壓。',
  '地空': '空劫・思維跳脫框架利創意研發，理財宜防高槓桿虛耗。',
  '地劫': '空劫・波動與現金流起伏考驗，投資必備防禦安全墊。',
  '紅鸞': '吉曜・魅力公眾緣、喜慶合作與客戶好感度。',
  '天喜': '吉曜・正向人際磁場與跨界合作契機。',
};

export const SHA_STARS = new Set(['擎羊', '陀羅', '火星', '鈴星', '地空', '地劫']);
export const AUSPICIOUS_STARS = new Set(['左輔', '右弼', '文昌', '文曲', '天魁', '天鉞', '祿存', '天馬']);

// Classical 14 Main Star Brightness across 12 branches (子=0 .. 亥=11)
export const STAR_BRIGHTNESS = {
  '紫微': ['平', '廟', '廟', '旺', '得', '旺', '廟', '廟', '旺', '旺', '得', '旺'],
  '天機': ['廟', '陷', '得', '旺', '利', '平', '廟', '陷', '得', '旺', '利', '平'],
  '太陽': ['陷', '不', '旺', '廟', '旺', '旺', '廟', '得', '得', '平', '不', '陷'],
  '武曲': ['旺', '廟', '得', '利', '廟', '平', '旺', '廟', '得', '利', '廟', '平'],
  '天同': ['旺', '不', '利', '平', '平', '廟', '陷', '不', '旺', '平', '平', '廟'],
  '廉貞': ['平', '利', '廟', '平', '利', '陷', '平', '利', '廟', '平', '利', '陷'],
  '天府': ['廟', '廟', '廟', '得', '廟', '得', '旺', '廟', '得', '旺', '廟', '得'],
  '太陰': ['廟', '廟', '旺', '陷', '陷', '陷', '陷', '平', '利', '旺', '旺', '廟'],
  '貪狼': ['旺', '廟', '平', '地', '廟', '陷', '旺', '廟', '平', '地', '廟', '陷'],
  '巨門': ['旺', '不', '廟', '廟', '陷', '旺', '旺', '不', '廟', '廟', '陷', '旺'],
  '天相': ['廟', '廟', '廟', '陷', '得', '得', '廟', '得', '廟', '陷', '得', '得'],
  '天梁': ['廟', '旺', '廟', '廟', '旺', '陷', '廟', '旺', '陷', '地', '旺', '陷'],
  '七殺': ['旺', '廟', '廟', '旺', '平', '平', '旺', '廟', '廟', '旺', '平', '平'],
  '破軍': ['廟', '旺', '得', '陷', '旺', '平', '廟', '旺', '得', '陷', '旺', '平'],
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
  { name: '牡羊座', sym: '♈', el: 'fire',  mode: 'cardinal', trait: '開創直覺、搶佔先機、決策果決' },
  { name: '金牛座', sym: '♉', el: 'earth', mode: 'fixed',    trait: '資產累積、定價紀律、重視實體價值' },
  { name: '雙子座', sym: '♊', el: 'metal', mode: 'mutable',  trait: '情報敏銳、溝通轉譯、多線整合' },
  { name: '巨蟹座', sym: '♋', el: 'water', mode: 'cardinal', trait: '團隊凝聚、防禦直覺、重家族與信任' },
  { name: '獅子座', sym: '♌', el: 'fire',  mode: 'fixed',    trait: '品牌號召、領袖魅力、高格局定調' },
  { name: '處女座', sym: '♍', el: 'earth', mode: 'mutable',  trait: '流程優化、風險稽核、細節控管' },
  { name: '天秤座', sym: '♎', el: 'metal', mode: 'cardinal', trait: '合夥平衡、談判美學、雙贏策略' },
  { name: '天蠍座', sym: '♏', el: 'water', mode: 'fixed',    trait: '深層洞察、資本博弈、危機重組' },
  { name: '射手座', sym: '♐', el: 'fire',  mode: 'mutable',  trait: '跨國視野、趨勢佈局、宏觀擴張' },
  { name: '摩羯座', sym: '♑', el: 'earth', mode: 'cardinal', trait: '長期主義、組織治理、實業築底' },
  { name: '水瓶座', sym: '♒', el: 'metal', mode: 'fixed',    trait: '系統創新、前瞻科技、打破慣性' },
  { name: '雙魚座', sym: '♓', el: 'water', mode: 'mutable',  trait: '趨勢共感、品牌想像、柔性能量整合' },
];
export const ZODIAC_EL_LABEL = { fire: '火象', earth: '土象', metal: '風象', water: '水象' };
export const ZODIAC_MODE_LABEL = { cardinal: '開創', fixed: '固定', mutable: '變動' };
const SIGN_RULERS = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'pluto', 'jupiter', 'saturn', 'uranus', 'neptune'];
const SIGN_TRAD_RULERS = { 7: 'mars', 10: 'saturn', 11: 'jupiter' };
export const HOUSE_TOPICS = ['自我定位', '現金資產', '溝通情報', '根基團隊', '創意投資', '營運系統', '合夥關係', '資本共融', '海外視野', '事業聲望', '組織社群', '隱憂復盤'];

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

function describeAspect(asp) {
  const { a, b, name } = asp;
  if (name === '合相') {
    return `${a.name}與${b.name}能量高度疊加，將「${a.tag}」與「${b.tag}」捆綁運作，放大優勢也同步放大決策慣性。`;
  }
  if (name === '三分' || name === '六合') {
    return `${a.name}與${b.name}形成順暢通道，代表「${a.tag}」能自然帶動「${b.tag}」，是本盤阻力最小、槓桿最高的順風區。`;
  }
  return `${a.name}與${b.name}存在結構張力，在「${a.tag}」與「${b.tag}」之間容易出現拉扯，需要靠制度、數據或合夥分工轉化為突破動能。`;
}

function calcAstro(jd, lstDeg, latDeg) {
  const T = (jd - 2451545.0) / 36525;
  const n = jd - 2451545.0;
  const sunL = sunLongitude(jd);

  const Lp = norm360(218.3164477 + 481267.88123421 * T);
  const Mp = deg2rad(norm360(134.9633964 + 477198.8675055 * T));
  const D = deg2rad(norm360(297.8501921 + 445267.1114034 * T));
  const moonL = norm360(Lp + 6.289 * Math.sin(Mp) + 1.274 * Math.sin(2 * D - Mp) + 0.658 * Math.sin(2 * D));
  // Mean Lunar North Node (☊)
  const northNodeLon = norm360(125.04452 - 1934.136261 * T);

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
  const mc = norm360((Math.atan2(Math.sin(lst), Math.cos(lst) * Math.cos(eps)) * 180) / Math.PI);
  const dsc = norm360(asc + 180);
  const ic = norm360(mc + 180);
  const ascSignIdx = Math.floor(asc / 30);
  const mcSignIdx = Math.floor(mc / 30);
  const nnSignIdx = Math.floor(northNodeLon / 30);

  const planets = PLANET_META.map((meta) => {
    const lon = raw[meta.id];
    const signIdx = Math.floor(lon / 30);
    const deg = Math.floor(lon % 30);
    const house = ((signIdx - ascSignIdx + 12) % 12) + 1;
    return { ...meta, lon, signIdx, deg, house, sign: ZODIAC[signIdx] };
  });

  // Element & Modality balance across 10 planets + ASC
  const elDist = { fire: 0, earth: 0, metal: 0, water: 0 };
  const modeDist = { cardinal: 0, fixed: 0, mutable: 0 };
  planets.forEach((p, idx) => {
    const w = idx < 2 ? 2 : idx < 5 ? 1.5 : 1; // Sun/Moon weighted higher
    elDist[p.sign.el] += w;
    modeDist[p.sign.mode] += w;
  });
  elDist[ZODIAC[ascSignIdx].el] += 1.5;
  modeDist[ZODIAC[ascSignIdx].mode] += 1.5;

  const houseRulers = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const sIdx = (ascSignIdx + idx) % 12;
    const ruler = planets.find((p) => p.id === SIGN_RULERS[sIdx]);
    const trad = SIGN_TRAD_RULERS[sIdx] ? planets.find((p) => p.id === SIGN_TRAD_RULERS[sIdx]) : null;
    return { house: h, topic: HOUSE_TOPICS[idx], sign: ZODIAC[sIdx], ruler, trad };
  });

  const aspects = [];
  const defs = [
    { ang: 0, orb: 8, name: '合相', tone: 'gold', color: '#E2C38E' },
    { ang: 60, orb: 6, name: '六合', tone: 'harmonious', color: '#7DD3A5' },
    { ang: 90, orb: 7, name: '刑相', tone: 'tense', color: '#F29C79' },
    { ang: 120, orb: 7, name: '三分', tone: 'harmonious', color: '#7DD3A5' },
    { ang: 180, orb: 8, name: '對沖', tone: 'tense', color: '#F29C79' },
  ];
  for (let i = 0; i < planets.length; i += 1) {
    for (let j = i + 1; j < planets.length; j += 1) {
      let diff = Math.abs(planets[i].lon - planets[j].lon);
      if (diff > 180) diff = 360 - diff;
      for (const d of defs) {
        if (Math.abs(diff - d.ang) <= d.orb) {
          const item = { a: planets[i], b: planets[j], ...d, diff: Math.round(diff) };
          item.insight = describeAspect(item);
          aspects.push(item);
          break;
        }
      }
    }
  }

  return {
    asc,
    mc,
    dsc,
    ic,
    ascSignIdx,
    mcSignIdx,
    mcSign: ZODIAC[mcSignIdx],
    mcDeg: Math.floor(mc % 30),
    northNode: {
      lon: northNodeLon,
      sign: ZODIAC[nnSignIdx],
      deg: Math.floor(northNodeLon % 30),
      house: ((nnSignIdx - ascSignIdx + 12) % 12) + 1,
    },
    elDist,
    modeDist,
    planets,
    aspects,
    houseRulers,
  };
}

export function getTenGod(dmIdx, stemIdx) {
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

// Detect Earthly Branch Interactions (六合 / 六沖 / 三合 / 相刑 / 六害)
const SIX_COMBINE = [
  [0, 1, '子丑合土'], [2, 11, '寅亥合木'], [3, 10, '卯戌合火'],
  [4, 9, '辰酉合金'], [5, 8, '巳申合水'], [6, 7, '午未合土'],
];
const SIX_CLASH = [
  [0, 6, '子午沖'], [1, 7, '丑未沖'], [2, 8, '寅申沖'],
  [3, 9, '卯酉沖'], [4, 10, '辰戌沖'], [5, 11, '巳亥沖'],
];
const SIX_HARM = [
  [0, 7, '子未害'], [1, 6, '丑午害'], [2, 5, '寅巳害'],
  [3, 4, '卯辰害'], [8, 11, '申亥害'], [9, 10, '酉戌害'],
];
const THREE_HARMONY = [
  { set: [8, 0, 4], name: '申子辰三合水局' },
  { set: [11, 3, 7], name: '亥卯未三合木局' },
  { set: [2, 6, 10], name: '寅午戌三合火局' },
  { set: [5, 9, 1], name: '巳酉丑三合金局' },
];

function detectBranchRelations(pillars) {
  const rels = [];
  const seen = new Set();
  const addRel = (key, item) => {
    if (!seen.has(key)) {
      seen.add(key);
      rels.push(item);
    }
  };

  for (let i = 0; i < pillars.length; i += 1) {
    for (let j = i + 1; j < pillars.length; j += 1) {
      const a = pillars[i].branch;
      const b = pillars[j].branch;
      const pairLabel = `${pillars[i].label}×${pillars[j].label}`;

      for (const [x, y, name] of SIX_COMBINE) {
        if ((a === x && b === y) || (a === y && b === x)) {
          addRel(`comb-${x}-${y}-${i}-${j}`, {
            type: '六合', tone: 'green', name, pair: pairLabel,
            desc: '能量聚合協調，利於結盟、資源互補與穩定合作。',
          });
        }
      }
      for (const [x, y, name] of SIX_CLASH) {
        if ((a === x && b === y) || (a === y && b === x)) {
          addRel(`clash-${x}-${y}-${i}-${j}`, {
            type: '六沖', tone: 'fire', name, pair: pairLabel,
            desc: '變動張力較強，利於主動破局轉型，須防突發變數與情緒決策。',
          });
        }
      }
      for (const [x, y, name] of SIX_HARM) {
        if ((a === x && b === y) || (a === y && b === x)) {
          addRel(`harm-${x}-${y}-${i}-${j}`, {
            type: '相害', tone: 'muted', name, pair: pairLabel,
            desc: '潛在溝通摩擦或隱性損耗，合夥與重要契約須明訂權責邊界。',
          });
        }
      }
      if ((a === 0 && b === 3) || (a === 3 && b === 0)) {
        addRel(`pun-zm-${i}-${j}`, {
          type: '相刑', tone: 'fire', name: '子卯無禮之刑', pair: pairLabel,
          desc: '細節與人情界線考驗，避免因熟人情面省略書面條款。',
        });
      }
      if (a === b && [4, 6, 9, 11].includes(a)) {
        addRel(`self-${a}-${i}-${j}`, {
          type: '自刑', tone: 'muted', name: `${BRANCHES[a]}${BRANCHES[a]}自刑`, pair: pairLabel,
          desc: '容易自我設限或反覆糾結，關鍵決策宜借助外部數據客觀校準。',
        });
      }
    }
  }

  const branchSet = new Set(pillars.map((p) => p.branch));
  for (const th of THREE_HARMONY) {
    const hits = th.set.filter((b) => branchSet.has(b));
    if (hits.length === 3) {
      addRel(`3h-${th.name}`, {
        type: '三合', tone: 'gold', name: th.name, pair: '原局成局',
        desc: '強大五行聚合氣勢，資源向心力高，善用主軸方向可放大槓桿。',
      });
    } else if (hits.length === 2 && hits.includes(th.set[1])) {
      addRel(`2h-${th.name}`, {
        type: '半合', tone: 'green', name: `${hits.map((b) => BRANCHES[b]).join('')}半合`, pair: '原局暗拱',
        desc: '具備成局潛力，逢大運或流年補齊第三支時將迎來顯著加速期。',
      });
    }
  }

  if (branchSet.has(2) && branchSet.has(5) && branchSet.has(8)) {
    addRel('pun-3-yss', {
      type: '三刑', tone: 'fire', name: '寅巳申三刑', pair: '原局三刑',
      desc: '高張力與高野心並存，易在大破大立中開局，務必控管合規與身心負荷。',
    });
  }
  if (branchSet.has(1) && branchSet.has(10) && branchSet.has(7)) {
    addRel('pun-3-cxw', {
      type: '三刑', tone: 'fire', name: '丑戌未三刑', pair: '原局三刑',
      desc: '土庫刑開利資產重整，但亦伴隨壓力與競爭，宜採分階段穩健推進。',
    });
  }

  return rels;
}

// Check interaction between a luck/annual branch and natal pillars
function describeBranchInteraction(targetBranch, natalPillars) {
  const notes = [];
  for (const p of natalPillars) {
    const b = p.branch;
    for (const [x, y, name] of SIX_CLASH) {
      if ((targetBranch === x && b === y) || (targetBranch === y && b === x)) {
        notes.push(`與${p.label}「${name}」（變動與破局窗口）`);
      }
    }
    for (const [x, y, name] of SIX_COMBINE) {
      if ((targetBranch === x && b === y) || (targetBranch === y && b === x)) {
        notes.push(`與${p.label}「${name}」（合作與整合契機）`);
      }
    }
  }
  return notes.slice(0, 2);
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

function calcZiWeiBranch(juNum, lunarDay) {
  const rem = lunarDay % juNum;
  let q = Math.floor(lunarDay / juNum);
  if (rem === 0) return (2 + q - 1) % 12;
  const add = juNum - rem;
  q = Math.floor((lunarDay + add) / juNum);
  const base = (2 + q - 1) % 12;
  return add % 2 === 1 ? ((base - add) % 12 + 12) % 12 : (base + add) % 12;
}

// Classical Auxiliary Stars Lookup Tables
const TIANKUI_BRANCH = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3]; // 甲戊庚牛(丑1) 乙己鼠(子0) 丙丁豬(亥11) 辛馬(午6) 壬癸兔(卯3)
const TIANYUE_BRANCH = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5];   // 甲戊庚羊(未7) 乙己猴(申8) 丙丁雞(酉9) 辛虎(寅2) 壬癸蛇(巳5)
const LUCUN_BRANCH   = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];  // 甲寅乙卯丙戊巳丁己午庚申辛酉壬亥癸子

function calcHuoLingBranches(yearBranch, hourBranch) {
  // Classical 火星/鈴星 start branch by 年支三合
  const group = yearBranch % 4; // 0:申子辰(8,0,4), 2:寅午戌(2,6,10), 1:巳酉丑(5,9,1), 3:亥卯未(11,3,7)
  let huoStart = 2;
  let lingStart = 10;
  if (group === 2) { huoStart = 1; lingStart = 3; }       // 寅午戌: 火丑 鈴卯
  else if (group === 0) { huoStart = 2; lingStart = 10; } // 申子辰: 火寅 鈴戌
  else if (group === 1) { huoStart = 3; lingStart = 10; } // 巳酉丑: 火卯 鈴戌
  else { huoStart = 9; lingStart = 10; }                  // 亥卯未: 火酉 鈴戌
  return {
    huo: (huoStart + hourBranch) % 12,
    ling: (lingStart + hourBranch) % 12,
  };
}

function detectZiWeiPatterns(palacesByBranch, mingBranch, siHuaMap) {
  const patterns = [];
  const ming = palacesByBranch[mingBranch];
  const opp = palacesByBranch[(mingBranch + 6) % 12];
  const tri1 = palacesByBranch[(mingBranch + 4) % 12];
  const tri2 = palacesByBranch[(mingBranch + 8) % 12];
  const sanFangStars = new Set([
    ...ming.stars, ...opp.stars, ...tri1.stars, ...tri2.stars,
    ...ming.minorStars, ...opp.minorStars, ...tri1.minorStars, ...tri2.minorStars,
  ]);

  if (ming.stars.length === 0) {
    patterns.push({ name: '命無正曜（借星格）', tone: 'blue', desc: '命宮空宮借對宮遷移主星，環境適應力與可塑性極高，選對賽道與圈層勝過單打獨鬥。' });
  }
  if (sanFangStars.has('七殺') && sanFangStars.has('破軍') && sanFangStars.has('貪狼')) {
    patterns.push({ name: '殺破狼開創格', tone: 'gold', desc: '具強烈開拓與變革基因，適合在變動市場中搶佔先機、主導轉型與高成長事業。' });
  }
  if (sanFangStars.has('天機') && sanFangStars.has('太陰') && sanFangStars.has('天同') && sanFangStars.has('天梁')) {
    patterns.push({ name: '機月同梁格', tone: 'green', desc: '重策略規劃、制度營運與專業深度，擅長在大型組織、顧問或高信任體系中累積長線優勢。' });
  }
  if (ming.stars.includes('紫微') && ming.stars.includes('天府')) {
    patterns.push({ name: '紫府同宮格', tone: 'gold', desc: '帝星與財庫同坐，格局厚實、資源整合度高，兼具統御視野與守成底氣。' });
  }
  if (sanFangStars.has('天府') && sanFangStars.has('天相')) {
    patterns.push({ name: '府相朝垣格', tone: 'green', desc: '重信用、制度與資源調度，利於穩定現金流、企業治理與長線合夥。' });
  }
  if (sanFangStars.has('太陽') && sanFangStars.has('太陰')) {
    patterns.push({ name: '日月並明／會照', tone: 'blue', desc: '兼具對外公關能見度（太陽）與幕後財務精算（太陰），動靜平衡。' });
  }
  if (sanFangStars.has('祿存') && sanFangStars.has('天馬')) {
    patterns.push({ name: '祿馬交馳', tone: 'gold', desc: '動中生財之象，極利跨境商務、異地拓展與靈活資源變現。' });
  }
  if ((sanFangStars.has('左輔') && sanFangStars.has('右弼')) || (sanFangStars.has('天魁') && sanFangStars.has('天鉞'))) {
    patterns.push({ name: '貴人輔弼拱照', tone: 'green', desc: '三方四正得吉星輔佐，關鍵決策常獲高層提攜或優質合夥團隊補位。' });
  }
  const hasLuInTriad = [...sanFangStars].some((s) => siHuaMap[s] === '祿');
  if (hasLuInTriad && sanFangStars.has('祿存')) {
    patterns.push({ name: '雙祿交流', tone: 'gold', desc: '生年化祿與祿存會照三方，資源與財氣流轉順暢，適合擴大高毛利主業。' });
  }
  if (patterns.length === 0) {
    patterns.push({ name: '主星穩健平衡局', tone: 'muted', desc: '三方星曜分佈均勻，宜依大限四化流向順勢佈局，穩紮穩打建立護城河。' });
  }
  return patterns.slice(0, 4);
}

export function getFlyingSiHua(palaceStem, palacesByBranch, sourceBranch) {
  const table = SI_HUA_TABLE[palaceStem] || {};
  const result = [];
  const typesOrder = ['祿', '權', '科', '忌'];
  for (const type of typesOrder) {
    const star = Object.keys(table).find((k) => table[k] === type);
    if (!star) continue;
    let targetPal = null;
    for (let b = 0; b < 12; b += 1) {
      const p = palacesByBranch[b];
      if (p.stars.includes(star) || p.minorStars.includes(star)) {
        targetPal = p;
        break;
      }
    }
    if (!targetPal) continue;
    const isSelf = targetPal.branch === sourceBranch;
    const oppPal = palacesByBranch[(targetPal.branch + 6) % 12];
    result.push({
      type,
      star,
      targetPalace: targetPal.name,
      targetBranch: targetPal.branch,
      isSelf,
      clashPalace: type === '忌' ? oppPal.name : null,
    });
  }
  return result;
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

  const rawPillars = [
    { key: 'year',  label: '年柱', gz: ec.getYear(),  naYin: ec.getYearNaYin(),  kong: ec.getYearXunKong() },
    { key: 'month', label: '月柱', gz: ec.getMonth(), naYin: ec.getMonthNaYin(), kong: ec.getMonthXunKong() },
    { key: 'day',   label: '日柱', gz: ec.getDay(),   naYin: ec.getDayNaYin(),   kong: ec.getDayXunKong() },
    { key: 'hour',  label: '時柱', gz: ec.getTime(),  naYin: ec.getTimeNaYin(),  kong: ec.getTimeXunKong() },
  ].map((p) => ({
    ...p,
    stem: stemIdxOf(p.gz[0]),
    branch: branchIdxOf(p.gz[1]),
  }));

  const dStem = rawPillars[2].stem;
  const yStem = rawPillars[0].stem;
  const yBranch = rawPillars[0].branch;
  const mBranch = rawPillars[1].branch;
  const dBranch = rawPillars[2].branch;
  const hBranch = rawPillars[3].branch;

  const pillars = rawPillars.map((p) => ({
    ...p,
    tenGod: p.key === 'day' ? '日主' : getTenGod(dStem, p.stem),
    hidden: HIDDEN_STEMS[p.branch].map((hs) => ({
      stem: hs,
      char: STEMS[hs],
      el: STEM_EL[hs],
      tenGod: getTenGod(dStem, hs),
    })),
    lifeStage: getLifeStage(dStem, p.branch),
    selfStage: getLifeStage(p.stem, p.branch),
  }));

  // Five elements weighted count (month branch holds stronger seasonal weight)
  const elCounts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  pillars.forEach((p, idx) => {
    const branchWeight = idx === 1 ? 1.8 : 1.0;
    elCounts[STEM_EL[p.stem]] += 1.2;
    elCounts[BRANCH_EL[p.branch]] += branchWeight;
    HIDDEN_STEMS[p.branch].forEach((hs, hIdx) => {
      elCounts[STEM_EL[hs]] += hIdx === 0 ? 0.5 : 0.25;
    });
  });
  const elTotal = Object.values(elCounts).reduce((a, b) => a + b, 0);

  // Day Master strength, pattern, and Favorable / Unfavorable elements (喜用神 / 忌神)
  const dmEl = STEM_EL[dStem];
  const EL_CYCLE = ['wood', 'fire', 'earth', 'metal', 'water'];
  const dmElIdx = EL_CYCLE.indexOf(dmEl);
  const supportEl = EL_CYCLE[(dmElIdx + 4) % 5]; // 生我 (印)
  const outputEl  = EL_CYCLE[(dmElIdx + 1) % 5]; // 我生 (食傷)
  const wealthEl  = EL_CYCLE[(dmElIdx + 2) % 5]; // 我剋 (財)
  const officerEl = EL_CYCLE[(dmElIdx + 3) % 5]; // 剋我 (官殺)

  const monthMainEl = BRANCH_EL[mBranch];
  const isInSeason = monthMainEl === dmEl || monthMainEl === supportEl;
  const supportRatio = (elCounts[dmEl] + elCounts[supportEl]) / elTotal;
  const isStrong = supportRatio >= 0.46;
  const isWeak = supportRatio <= 0.34;
  const strength = isStrong ? '偏旺・宜洩秀制衡' : (isWeak ? '偏弱・宜印比生扶' : '中和・順勢調候');

  // Dominant pattern from month branch main hidden stem
  const monthMainStem = HIDDEN_STEMS[mBranch][0];
  const monthMainGod = getTenGod(dStem, monthMainStem);
  const patternName = ['比肩', '劫財'].includes(monthMainGod)
    ? (monthMainGod === '比肩' ? '建祿格' : '羊刃／月劫格')
    : `${monthMainGod}格`;

  // Favorable (喜用神) & Unfavorable (忌神)
  let favorableEls;
  let unfavorableEl;
  if (isStrong) {
    favorableEls = [outputEl, wealthEl];
    unfavorableEl = supportEl;
  } else if (isWeak) {
    favorableEls = [supportEl, dmEl];
    unfavorableEl = officerEl;
  } else {
    // Balanced: favor the weaker of wealth/output to circulate energy
    const sortedEls = [...EL_CYCLE].sort((a, b) => elCounts[a] - elCounts[b]);
    favorableEls = [sortedEls[0], sortedEls[1]];
    unfavorableEl = sortedEls[4];
  }

  const branchRelations = detectBranchRelations(pillars);

  // Precision DaYun (大運) from lunar-javascript + exact current age highlight
  const currentYear = 2026;
  const currentAge = Math.max(1, currentYear - yy + 1); // 虛歲 for classical DaYun / DaXian
  const yun = ec.getYun(profile.gender === 'M' ? 1 : 0);
  const daYunRaw = yun.getDaYun().slice(1, 9);
  const luckPillars = daYunRaw.map((dy) => {
    const startAge = dy.getStartAge();
    const endAge = dy.getEndAge();
    const gz = dy.getGanZhi();
    const sIdx = stemIdxOf(gz[0]);
    const bIdx = branchIdxOf(gz[1]);
    const tenGod = getTenGod(dStem, sIdx);
    const isCurrent = currentYear >= dy.getStartYear() && currentYear <= dy.getEndYear();
    const interactions = describeBranchInteraction(bIdx, pillars);
    const elFav = favorableEls.includes(STEM_EL[sIdx]) || favorableEls.includes(BRANCH_EL[bIdx]);
    return {
      age: `${startAge}歲`,
      startAge,
      endAge,
      yearSpan: `${dy.getStartYear()}–${dy.getEndYear()}`,
      gz,
      stem: sIdx,
      branch: bIdx,
      tenGod,
      lifeStage: getLifeStage(dStem, bIdx),
      isCurrent,
      elFav,
      interactions,
      summary: `${TEN_GOD_GUIDE[tenGod] || ''}${elFav ? '（此運五行契合喜用神，順勢放大勝率高）' : '（宜控管節奏、強化風險邊界）'}`,
    };
  });
  const isForward = yun.isForward();

  // Annual Pillars (流年 2025–2030) with rich interpretation
  const annualPillars = [2025, 2026, 2027, 2028, 2029, 2030].map((yr) => {
    const s = ((yr - 4) % 10 + 10) % 10;
    const b = ((yr - 4) % 12 + 12) % 12;
    const tenGod = getTenGod(dStem, s);
    const interactions = describeBranchInteraction(b, pillars);
    const elFav = favorableEls.includes(STEM_EL[s]) || favorableEls.includes(BRANCH_EL[b]);
    return {
      year: yr,
      stem: s,
      branch: b,
      gz: `${STEMS[s]}${BRANCHES[b]}`,
      tenGod,
      lifeStage: getLifeStage(dStem, b),
      isCurrent: yr === currentYear,
      elFav,
      interactions,
      summary: `${TEN_GOD_GUIDE[tenGod] || ''}${elFav ? ' 流年五行助力喜用，利積極推進。' : ' 流年宜先穩基本盤再擇機進攻。'}`,
    };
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

  // Exact Lunar Date for Zi Wei Dou Shu
  const rawLunarMonth = lunar.getMonth();
  const isLeapMonth = rawLunarMonth < 0;
  const lunarMonthAbs = Math.abs(rawLunarMonth);
  const lunarDay = lunar.getDay();
  const lunarLabel = `${lunar.getYearInGanZhi()}年 ${isLeapMonth ? '閏' : ''}${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
  const jieQiLabel = lunar.getPrevJieQi(false)?.getName() || '';

  const zwYearGZ = lunar.getYearInGanZhi();
  const zwYearStem = stemIdxOf(zwYearGZ[0]);
  const zwYearBranch = branchIdxOf(zwYearGZ[1]);

  // 命宮 / 身宮 / 五行局
  const mingBranch = ((2 + (lunarMonthAbs - 1) - hBranch) % 12 + 12) % 12;
  const shenBranch = ((2 + (lunarMonthAbs - 1) + hBranch) % 12 + 12) % 12;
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

  // 14 Main Stars
  place(zwStart, '紫微'); place(zwStart - 1, '天機'); place(zwStart - 3, '太陽');
  place(zwStart - 4, '武曲'); place(zwStart - 5, '天同'); place(zwStart - 8, '廉貞');
  place(tianfuStart, '天府'); place(tianfuStart + 1, '太陰'); place(tianfuStart + 2, '貪狼');
  place(tianfuStart + 3, '巨門'); place(tianfuStart + 4, '天相'); place(tianfuStart + 5, '天梁');
  place(tianfuStart + 6, '七殺'); place(tianfuStart + 10, '破軍');

  // 6 Auspicious + 祿存/天馬 + 6 Sha + 紅鸞/天喜 (18 auxiliary stars -> 32 total!)
  placeMinor(4 + (lunarMonthAbs - 1), '左輔');
  placeMinor(10 - (lunarMonthAbs - 1), '右弼');
  placeMinor(10 - hBranch, '文昌');
  placeMinor(4 + hBranch, '文曲');
  placeMinor(TIANKUI_BRANCH[zwYearStem], '天魁');
  placeMinor(TIANYUE_BRANCH[zwYearStem], '天鉞');
  const luCunB = LUCUN_BRANCH[zwYearStem];
  placeMinor(luCunB, '祿存');
  placeMinor(luCunB + 1, '擎羊');
  placeMinor(luCunB - 1, '陀羅');
  const { huo, ling } = calcHuoLingBranches(zwYearBranch, hBranch);
  placeMinor(huo, '火星');
  placeMinor(ling, '鈴星');
  placeMinor(11 - hBranch, '地空');
  placeMinor(11 + hBranch, '地劫');
  placeMinor(yimaTarget[triadFor(zwYearBranch)], '天馬');
  const hongLuanB = ((3 - zwYearBranch) % 12 + 12) % 12;
  placeMinor(hongLuanB, '紅鸞');
  placeMinor(hongLuanB + 6, '天喜');

  // DaXian (大限) direction: Yang Male / Yin Female clockwise (+1), Yin Male / Yang Female counter-clockwise (-1)
  const zwForward = (zwYearStem % 2 === 0 && profile.gender === 'M') || (zwYearStem % 2 === 1 && profile.gender === 'F');

  const siHuaMap = SI_HUA_TABLE[zwYearStem] || {};
  const siHuaLocations = [];
  const palacesByBranch = {};
  for (let b = 0; b < 12; b += 1) {
    const pIdx = ((b - mingBranch) % 12 + 12) % 12;
    const pStem = (yinStemStart + ((b - 2 + 12) % 12)) % 10;
    const pName = ZW_PALACES[pIdx];
    const stepFromMing = zwForward ? pIdx : ((12 - pIdx) % 12);
    const daXianStart = juObj.num + stepFromMing * 10;
    const daXianEnd = daXianStart + 9;
    const isCurrentDaXian = currentAge >= daXianStart && currentAge <= daXianEnd;

    [...mainStarsByBranch[b], ...minorStarsByBranch[b]].forEach((st) => {
      if (siHuaMap[st]) siHuaLocations.push({ star: st, type: siHuaMap[st], palace: pName, branch: b });
    });
    palacesByBranch[b] = {
      branch: b,
      stem: pStem,
      name: pName,
      isShen: b === shenBranch,
      daXianStart,
      daXianEnd,
      daXianLabel: `${daXianStart}–${daXianEnd}`,
      isCurrentDaXian,
      stars: mainStarsByBranch[b],
      minorStars: minorStarsByBranch[b],
    };
  }
  const shOrder = { '祿': 0, '權': 1, '科': 2, '忌': 3 };
  siHuaLocations.sort((a, b) => shOrder[a.type] - shOrder[b.type]);
  const zwPatterns = detectZiWeiPatterns(palacesByBranch, mingBranch, siHuaMap);

  // Western Astrology
  const utcHour = hh + mi / 60 - city.tz;
  const jd = toJulianDay(yy, mm, dd, utcHour);
  const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0));
  const lstDeg = norm360(gmst + city.lon);
  const astro = calcAstro(jd, lstDeg, city.lat);

  // Genuine Cross-System Strategic Synthesis Scoring (no modulo hacks!)
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));
  const curDaYun = luckPillars.find((lp) => lp.isCurrent) || luckPillars[2] || luckPillars[0];
  const curAnnual = annualPillars.find((ap) => ap.isCurrent) || annualPillars[1];
  const mingPal = palacesByBranch[mingBranch];
  const guanPal = Object.values(palacesByBranch).find((p) => p.name === '官祿') || mingPal;
  const caiPal  = Object.values(palacesByBranch).find((p) => p.name === '財帛') || mingPal;
  const puyiPal = Object.values(palacesByBranch).find((p) => p.name === '僕役') || mingPal;

  const harmoniousAspCount = astro.aspects.filter((a) => a.tone === 'harmonious').length;
  const tenseAspCount = astro.aspects.filter((a) => a.tone === 'tense').length;
  const clashCount = branchRelations.filter((r) => r.type === '六沖' || r.type === '三刑').length;
  const combineCount = branchRelations.filter((r) => r.type === '六合' || r.type === '三合' || r.type === '半合').length;
  const luInWealthOrCareer = siHuaLocations.some((s) => s.type === '祿' && ['命宮', '官祿', '財帛', '遷移'].includes(s.palace));
  const jiInRiskPalace = siHuaLocations.some((s) => s.type === '忌' && ['財帛', '僕役', '夫妻', '官祿'].includes(s.palace));

  const momentumScore = clamp(
    62 + (curDaYun?.elFav ? 12 : 0) + (curAnnual?.elFav ? 10 : -3) + (isInSeason ? 5 : 0) + Math.min(8, harmoniousAspCount * 1.5),
    48, 96
  );
  const wealthScore = clamp(
    60 + (luInWealthOrCareer ? 14 : 4) + (caiPal.minorStars.includes('祿存') ? 10 : 0) + (shenSha.some((s) => s.name === '祿神') ? 6 : 0) - (jiInRiskPalace ? 6 : 0),
    46, 95
  );
  const allianceScore = clamp(
    60 + combineCount * 6 + (shenSha.some((s) => s.name === '天乙貴人') ? 10 : 0) + (puyiPal.minorStars.some((s) => AUSPICIOUS_STARS.has(s)) ? 8 : 0) - (puyiPal.minorStars.some((s) => SHA_STARS.has(s)) ? 7 : 0),
    45, 95
  );
  const defenseScore = clamp(
    74 - clashCount * 6 - Math.min(14, tenseAspCount * 2) + (isStrong || !isWeak ? 6 : -3) + (mingPal.stars.some((s) => ['天府', '天相', '天梁'].includes(s)) ? 8 : 0),
    45, 94
  );

  const synthesisMetrics = [
    { label: '時勢擴張動能', score: momentumScore, note: `大運 ${curDaYun?.gz || ''} × 2026 ${curAnnual?.tenGod || ''}` },
    { label: '現金流與財庫', score: wealthScore,   note: `財帛宮 × 生年四化 × 祿神結構` },
    { label: '組織與貴人局', score: allianceScore, note: `原局合局(${combineCount}) × 僕役宮星系` },
    { label: '風險防禦韌性', score: defenseScore,  note: `沖刑(${clashCount}) × 占星硬相位(${tenseAspCount})` },
  ];

  const sun = astro.planets.find((p) => p.id === 'sun');
  const moon = astro.planets.find((p) => p.id === 'moon');
  const jup = astro.planets.find((p) => p.id === 'jupiter');
  const sat = astro.planets.find((p) => p.id === 'saturn');
  const dmProfile = DAY_MASTER_PROFILES[dStem];
  const mingDisplayStar = mingPal.stars.length ? mingPal.stars.join('・') : `借對宮(${palacesByBranch[(mingBranch + 6) % 12].stars.join('・') || '空宮'})`;
  const jiLoc = siHuaLocations.find((s) => s.type === '忌');

  const synthesisReport = {
    rolePositioning: `八字日主「${STEMS[dStem]}${EL_ZH[dmEl]}」屬${dmProfile.title}（${patternName}），紫微命宮主軸為「${mingDisplayStar}」（${zwPatterns[0].name}），占星太陽落${sun.sign.name}第${sun.house}宮、天頂 MC 在${astro.mcSign.name}。三盤交叉顯示：您最容易建立護城河的位置是「${ELEMENT_STRATEGY[favorableEls[0]].industries.split('、').slice(0, 2).join('、')}」，並善用${sun.sign.trait.split('、')[0]}建立品牌權威。`,
    timingStrategy: `目前虛歲 ${currentAge} 歲，正行「${curDaYun?.gz || ''}」大運（${curDaYun?.yearSpan || ''}，${curDaYun?.tenGod || ''}），搭配 2026 丙午流年十神「${curAnnual?.tenGod || ''}」與占星木星第 ${jup.house} 宮（${HOUSE_TOPICS[jup.house - 1]}）。建議策略：${momentumScore >= 75 ? '屬於「主動佈局、精準進攻」窗口，可將資源聚焦於高確定性主軸。' : '屬於「先築底、再擇時切入」節奏，優先優化毛利與關鍵團隊配置。'}`,
    riskDefense: `八字宜防過度「${EL_ZH[unfavorableEl]}」氣失衡${clashCount > 0 ? `，原局帶 ${clashCount} 組沖刑張力` : ''}；紫微生年化忌落「${jiLoc ? `${jiLoc.palace}（${jiLoc.star}化忌）` : '無'}」，占星土星坐第 ${sat.house} 宮（${HOUSE_TOPICS[sat.house - 1]}）。務必在此領域採用「書面制度＋分階段停損」取代口頭信任，並優先補強「${dmProfile.partner}」角色。`,
    vipRoadmap: [
      { q: 'Q1 盤點與校準', focus: `以喜用五行「${favorableEls.map((e) => EL_ZH[e]).join('、')}」校準年度資源配置，針對紫微${jiLoc?.palace || '財帛'}風險點建立合約與現金流防火牆。` },
      { q: 'Q2 合作與人脈', focus: `啟動占星木星第 ${jup.house} 宮（${HOUSE_TOPICS[jup.house - 1]}）與${shenSha[0]?.name || '貴人'}位能，篩選${dmProfile.partner}型關鍵夥伴。` },
      { q: 'Q3 進攻與驗證', focus: `順應 2026 丙午「${curAnnual?.tenGod || ''}」動能，在${ELEMENT_STRATEGY[favorableEls[0]].dir}方位或相關市場展開小步快跑驗證。` },
      { q: 'Q4 復盤與定局', focus: `依土星第 ${sat.house} 宮紀律進行年度資產結算與結構優化，為明年「${annualPillars[2]?.gz || ''}（${annualPillars[2]?.tenGod || ''}）」提前卡位。` },
    ],
  };

  return {
    city,
    trueSolarStr,
    lonOffsetMin,
    lunarLabel,
    jieQiLabel,
    isLeapMonth,
    currentAge,
    pillars,
    dStem,
    yStem,
    yBranch,
    zwYearStem,
    zwYearBranch,
    dmProfile,
    patternName,
    isInSeason,
    favorableEls,
    unfavorableEl,
    branchRelations,
    elCounts,
    elTotal,
    strength,
    supportRatio,
    isForward,
    luckPillars,
    curDaYun,
    annualPillars,
    shenSha,
    mingBranch,
    shenBranch,
    wuxingJu: juObj.name,
    zwForward,
    palacesByBranch,
    siHuaMap,
    siHuaLocations,
    zwPatterns,
    astro,
    synthesisMetrics,
    synthesisReport,
  };
}
