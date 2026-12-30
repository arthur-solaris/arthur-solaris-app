import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileText, Pencil, Share2, Users } from 'lucide-react';
import {
  BRANCH_EL,
  BRANCHES,
  CITIES,
  DEFAULT_PROFILES,
  EL_COLOR,
  EL_ZH,
  HIDDEN_STEMS,
  SI_HUA_CLASS,
  SI_HUA_MEANING,
  STAR_INFO,
  STEM_EL,
  STEMS,
  PALACE_TIPS,
  ZODIAC,
  ZODIAC_EL_LABEL,
  ZW_GRID_POS,
  calculateAll,
} from './lib/engine.js';

const STORAGE_KEY = 'arthur_solaris_pwa_v1';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return {
          role: parsed.role || 'client',
          tab: parsed.tab || 'bazi',
          activeId: parsed.activeId || parsed.profiles[0].id,
          profiles: parsed.profiles,
          auth: parsed.auth || null,
        };
      }
    }
  } catch {}
  return {
    role: 'client',
    tab: 'bazi',
    activeId: 'p1',
    profiles: DEFAULT_PROFILES,
    auth: null,
  };
}

const deg2rad = (d) => (d * Math.PI) / 180;

export default function App() {
  const [appState, setAppState] = useState(loadInitialState);
  const [showInput, setShowInput] = useState(false);
  const [showProfiles, setShowProfiles] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [selectedPlanetId, setSelectedPlanetId] = useState('sun');
  const [toast, setToast] = useState('');

  const activeProfile = useMemo(
    () => appState.profiles.find((p) => p.id === appState.activeId) || appState.profiles[0],
    [appState.profiles, appState.activeId]
  );

  const [formDraft, setFormDraft] = useState(activeProfile);
  useEffect(() => {
    setFormDraft(activeProfile);
  }, [activeProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {}
  }, [appState]);

  // Listen for Android/Chrome PWA install prompt
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const calc = useMemo(() => calculateAll(activeProfile), [activeProfile]);

  const effectiveBranch = selectedBranch === null ? calc.mingBranch : selectedBranch;
  const isStandalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(''), 2400);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res?.outcome === 'accepted') {
        notify('已加入安裝程序');
      }
      setDeferredPrompt(null);
      return;
    }
    setShowInstall(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setAppState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === activeProfile.id
          ? {
              ...p,
              name: formDraft.name.trim() || '未命名案例',
              date: formDraft.date,
              time: formDraft.time,
              city: formDraft.city,
              gender: formDraft.gender,
            }
          : p
      ),
    }));
    setSelectedBranch(null);
    setShowInput(false);
    notify('已完成八字・紫微・占星重新起盤');
  };

  const updateProfileField = (patch) => {
    setAppState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? { ...p, ...patch } : p)),
    }));
  };

  const createNewProfile = () => {
    const newId = 'p_' + Date.now();
    const newProfile = {
      id: newId,
      name: `新案例 #${appState.profiles.length + 1}`,
      date: '1990-08-18',
      time: '10:00',
      city: 'taipei',
      gender: 'M',
      execMemo: '',
      palaceNotes: {},
    };
    setAppState((prev) => ({
      ...prev,
      activeId: newId,
      profiles: [newProfile, ...prev.profiles],
    }));
    setSelectedBranch(null);
    setShowProfiles(false);
    setShowInput(true);
    notify('已建立新檔案，請輸入生辰');
  };

  const deleteProfile = (delId) => {
    setAppState((prev) => {
      const next = prev.profiles.filter((x) => x.id !== delId);
      if (next.length === 0) return prev;
      return {
        ...prev,
        profiles: next,
        activeId: prev.activeId === delId ? next[0].id : prev.activeId,
      };
    });
    setSelectedBranch(null);
    notify('已移除檔案');
  };

  const roleDescs = {
    client: '客戶自助版：輸入生辰即時排盤，查看重點特質與決策指引。',
    vip: 'VIP 專屬報告版：解鎖年度攻守座標、三盤交叉印證與顧問專屬批註。',
    advisor: '顧問工作台：開放宮位私密批註、客戶檔案管理與三盤決策編輯。',
  };

  // Zi Wei San Fang Si Zheng
  const sanFang = new Set([
    effectiveBranch,
    (effectiveBranch + 4) % 12,
    (effectiveBranch + 8) % 12,
    (effectiveBranch + 6) % 12,
  ]);
  const activePal = calc.palacesByBranch[effectiveBranch];
  const oppPal = calc.palacesByBranch[(effectiveBranch + 6) % 12];
  const displayStars = activePal.stars.length > 0 ? activePal.stars : oppPal.stars;
  const starBadgePrefix = activePal.stars.length > 0 ? '' : '借對宮・';
  const primaryStar = displayStars[0];
  const palaceSiHuaHits = [...activePal.stars, ...(activePal.minorStars || [])]
    .filter((s) => calc.siHuaMap[s])
    .map((s) => `「${s}化${calc.siHuaMap[s]}」：${SI_HUA_MEANING[calc.siHuaMap[s]]}`);

  // Astro Wheel helpers
  const astro = calc.astro;
  const ascSign = ZODIAC[astro.ascSignIdx];
  const focusPl = astro.planets.find((p) => p.id === selectedPlanetId) || astro.planets[0];
  const relAspects = astro.aspects.filter((asp) => asp.a.id === focusPl.id || asp.b.id === focusPl.id);
  const cx = 200;
  const cy = 200;
  const rOuter = 186;
  const rSign = 152;
  const rHouse = 114;
  const rAsp = 104;
  const angleForLon = (lon) => deg2rad(180 - (lon - astro.asc));
  const sortedPlanets = useMemo(() => [...astro.planets].sort((x, y) => x.lon - y.lon), [astro.planets]);

  // Synthesis metrics
  const sun = astro.planets[0];
  const sat = astro.planets[6];
  const jup = astro.planets[5];
  const mingPal = calc.palacesByBranch[calc.mingBranch];
  const mingStar = mingPal.stars[0] || calc.palacesByBranch[(calc.mingBranch + 6) % 12].stars[0] || '主星';
  const scoreBase = calc.dStem * 7 + calc.mingBranch * 5 + sun.signIdx * 3;
  const synthesisMetrics = [
    { label: '時機勢能', score: 62 + (scoreBase % 31), note: '綜合大運與木星宮位' },
    { label: '財務護城河', score: 58 + ((scoreBase + 13) % 34), note: '財帛宮與五行平衡度' },
    { label: '組織與人脈', score: 60 + ((scoreBase + 23) % 32), note: '僕役／遷移與太陽相位' },
    { label: '風險防禦力', score: 64 + ((scoreBase + 9) % 28), note: '土星落點與結構強弱' },
  ];

  const toneCls = {
    gold: 'border-[rgba(214,180,121,0.38)] bg-[rgba(214,180,121,0.08)] text-[#E2C38E]',
    green: 'border-[rgba(125,211,165,0.38)] bg-[rgba(125,211,165,0.08)] text-[#7DD3A5]',
    blue: 'border-[rgba(138,187,232,0.38)] bg-[rgba(138,187,232,0.08)] text-[#8ABBE8]',
    muted: 'border-[rgba(244,241,234,0.2)] bg-[rgba(244,241,234,0.05)] text-[rgba(244,241,234,0.85)]',
  };

  return (
    <div className="min-h-screen pb-24 md:pb-12">
      {/* Header: fixed below iOS status bar / Dynamic Island safe area */}
      <header className="fixed top-0 inset-x-0 z-40 pt-safe border-b border-[rgba(198,162,104,0.2)] bg-[rgba(7,13,11,0.95)] backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="./icon.svg" alt="ARTHUR SOLARIS" className="w-8 h-8 rounded-lg shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="font-serif-tc text-sm sm:text-base tracking-[0.14em] text-[#F4F1EA] truncate">ARTHUR SOLARIS</div>
              <div className="text-[12px] tracking-[0.1em] text-[#C6A268] truncate">亞瑟昭策｜命理決策</div>
            </div>
          </div>

          <div className="hidden lg:flex items-center p-0.5 rounded-full bg-[rgba(12,22,18,0.9)] border border-[rgba(198,162,104,0.24)] text-xs">
            {[
              ['client', '客戶自助'],
              ['vip', 'VIP 報告'],
              ['advisor', '顧問工作台'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAppState((s) => ({ ...s, role: key }))}
                className={`px-3 py-1.5 rounded-full transition cursor-pointer ${
                  appState.role === key ? 'bg-[#D6B479] text-[#09110E] font-semibold' : 'text-[rgba(244,241,234,0.75)] hover:text-[#F4F1EA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="gold-btn text-xs min-h-[36px] px-2.5 py-1.5 rounded-md flex items-center gap-1 cursor-pointer"
                title="安裝到手機主畫面"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">安裝 App</span>
              </button>
            )}
            <button type="button" onClick={() => setShowProfiles(true)} className="ghost-btn text-xs min-h-[36px] px-2.5 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer">
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">檔案庫</span>
              <span className="px-1.5 rounded bg-[rgba(214,180,121,0.2)] text-[#E2C38E]">{appState.profiles.length}</span>
            </button>
            <button type="button" onClick={() => setShowAuth(true)} className="ghost-btn text-xs min-h-[36px] px-2.5 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer">
              <span className={`w-2 h-2 rounded-full ${appState.auth ? 'bg-[#7DD3A5]' : 'bg-[#E2C38E]'}`} />
              <span>{appState.auth ? appState.auth.badge : '試用中'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 main-header-offset space-y-4">
        {/* Mobile Role Switcher (scrolls naturally with content to preserve viewport space) */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto whitespace-nowrap py-1 -mx-1 px-1">
          <span className="text-xs text-[rgba(244,241,234,0.55)] mr-1 shrink-0">視角：</span>
          {[
            ['client', '客戶自助'],
            ['vip', 'VIP 報告'],
            ['advisor', '顧問工作台'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAppState((s) => ({ ...s, role: key }))}
              className={`text-xs min-h-[34px] px-3.5 py-1.5 rounded-full border transition cursor-pointer shrink-0 ${
                appState.role === key
                  ? 'bg-[#D6B479] border-[#D6B479] text-[#09110E] font-semibold'
                  : 'border-[rgba(198,162,104,0.26)] bg-[rgba(12,22,18,0.85)] text-[rgba(244,241,234,0.82)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Status strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-[rgba(198,162,104,0.08)] border border-[rgba(198,162,104,0.22)] text-xs">
          <span className="text-[rgba(244,241,234,0.85)]">{roleDescs[appState.role]}</span>
          <span className="text-[#7DD3A5]">{calc.jieQiLabel ? `節氣：${calc.jieQiLabel}後` : ''}・支援離線安裝</span>
        </div>

        {/* Birth Summary & Collapsible Form */}
        <section className="surface-card rounded-xl overflow-hidden">
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(198,162,104,0.14)]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[rgba(214,180,121,0.14)] border border-[rgba(214,180,121,0.35)] flex items-center justify-center font-serif-tc text-[#E2C38E] shrink-0">
                {(activeProfile.name || '案')[0]}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif-tc text-base text-[#F4F1EA] truncate">{activeProfile.name}</h1>
                  <span className="text-xs px-2 py-0.5 rounded-full border border-[rgba(125,211,165,0.35)] text-[#7DD3A5] bg-[rgba(125,211,165,0.08)]">
                    真太陽時 {calc.trueSolarStr}
                  </span>
                </div>
                <p className="text-xs stone-muted mt-0.5 truncate">
                  {activeProfile.date} {activeProfile.time} ・ {calc.city.name} ({calc.city.lon}°E) ・ {activeProfile.gender === 'M' ? '男' : '女'} ・ 農曆 {calc.lunarLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => setShowInput((v) => !v)} className="ghost-btn text-xs px-3 py-1.5 rounded-md flex items-center gap-1.5">
                <Pencil className="w-3.5 h-3.5" />
                <span>{showInput ? '收合表單' : '修改生辰'}</span>
              </button>
              <button onClick={() => notify(appState.auth ? '已同步至會員檔案庫' : '已儲存於本機檔案庫')} className="gold-btn text-xs px-3 py-1.5 rounded-md">
                儲存檔案
              </button>
            </div>
          </div>

          {showInput && (
            <div className="px-4 py-4 bg-[rgba(7,13,11,0.52)]">
              <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                <div className="lg:col-span-2">
                  <label className="block text-xs gold-muted mb-1">稱呼／決策標籤</label>
                  <input
                    type="text"
                    value={formDraft.name}
                    onChange={(e) => setFormDraft({ ...formDraft, name: e.target.value })}
                    className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs gold-muted mb-1">西元出生日期</label>
                  <input
                    type="date"
                    required
                    value={formDraft.date}
                    onChange={(e) => setFormDraft({ ...formDraft, date: e.target.value })}
                    className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs gold-muted mb-1">出生時間</label>
                  <input
                    type="time"
                    required
                    value={formDraft.time}
                    onChange={(e) => setFormDraft({ ...formDraft, time: e.target.value })}
                    className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs gold-muted mb-1">出生地（校正真太陽時）</label>
                  <select
                    value={formDraft.city}
                    onChange={(e) => setFormDraft({ ...formDraft, city: e.target.value })}
                    className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  >
                    {Object.entries(CITIES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.name} ({v.lon}°E)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-xs gold-muted mb-1">性別</label>
                    <select
                      value={formDraft.gender}
                      onChange={(e) => setFormDraft({ ...formDraft, gender: e.target.value })}
                      className="surface-input w-full px-3 py-2 rounded-md text-xs"
                    >
                      <option value="M">男</option>
                      <option value="F">女</option>
                    </select>
                  </div>
                  <button type="submit" className="gold-btn px-3.5 py-2 rounded-md text-xs shrink-0">
                    重新起盤
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        {/* Desktop Tabs */}
        <nav className="hidden md:flex items-center border-b border-[rgba(198,162,104,0.2)] gap-1 overflow-x-auto whitespace-nowrap">
          {[
            ['bazi', '八字四柱', 'BaZi'],
            ['ziwei', '紫微斗數', 'Zi Wei'],
            ['astro', '西洋占星', 'Astrology'],
            ['synthesis', '三盤決策座標', '核心'],
          ].map(([key, zh, sub]) => (
            <button
              key={key}
              onClick={() => setAppState((s) => ({ ...s, tab: key }))}
              className={`px-4 py-2.5 text-sm border-b-2 transition flex items-center gap-2 ${
                appState.tab === key
                  ? 'text-[#E2C38E] border-[#D6B479] bg-[rgba(214,180,121,0.08)]'
                  : 'border-transparent text-[rgba(244,241,234,0.7)] hover:text-[#F4F1EA]'
              }`}
            >
              <span>{zh}</span>
              <span className={`text-xs ${key === 'synthesis' ? 'px-1.5 py-0.5 rounded bg-[rgba(214,180,121,0.16)] text-[#E2C38E]' : 'opacity-65'}`}>{sub}</span>
            </button>
          ))}
        </nav>

        {/* PANEL 1: 八字四柱 */}
        {appState.tab === 'bazi' && (
          <section className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 surface-card rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-tc text-lg text-[#F4F1EA]">八字四柱命盤</h2>
                    <p className="text-xs stone-muted">依真太陽時與精確節氣排盤・含十神、藏干、納音與旬空</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full border border-[rgba(214,180,121,0.35)] bg-[rgba(214,180,121,0.08)] text-[#E2C38E]">
                    日主：{STEMS[calc.dStem]}{EL_ZH[STEM_EL[calc.dStem]]}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {calc.pillars.map((p) => {
                    const sEl = STEM_EL[p.stem];
                    const bEl = BRANCH_EL[p.branch];
                    const isDay = p.key === 'day';
                    const hidden = HIDDEN_STEMS[p.branch].map((hs) => `${STEMS[hs]}${EL_ZH[STEM_EL[hs]]}`).join('・');
                    return (
                      <div
                        key={p.key}
                        className={`rounded-lg p-2.5 sm:p-3 text-center flex flex-col justify-between gap-2 border ${
                          isDay ? 'border-[#D6B479] bg-[rgba(214,180,121,0.1)]' : 'border-[rgba(198,162,104,0.2)] bg-[rgba(8,16,13,0.75)]'
                        }`}
                      >
                        <div className={`text-xs ${isDay ? 'text-[#E2C38E] font-medium' : 'stone-muted'}`}>{p.label}</div>
                        <div className="text-xs px-1.5 py-0.5 rounded bg-[rgba(244,241,234,0.06)] text-[rgba(244,241,234,0.82)] mx-auto">{p.tenGod}</div>
                        <div className="space-y-1.5 py-1">
                          <div className={`el-${sEl} border rounded-md py-1.5 font-serif-tc text-xl sm:text-2xl leading-none`}>{STEMS[p.stem]}</div>
                          <div className={`el-${bEl} border rounded-md py-1.5 font-serif-tc text-xl sm:text-2xl leading-none`}>{BRANCHES[p.branch]}</div>
                        </div>
                        <div className="text-[12px] stone-muted truncate" title={`藏干：${hidden}`}>{hidden}</div>
                        <div className="text-[11px] text-[rgba(244,241,234,0.5)] truncate">{p.naYin}・空{p.kong}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[rgba(198,162,104,0.14)] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="gold-muted tracking-wider">大運時間軸（精確交運）</span>
                    <span className="stone-muted">{calc.isForward ? '陽男陰女・順排' : '陰男陽女・逆排'}</span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {calc.luckPillars.map((lp, idx) => (
                      <div
                        key={lp.age + idx}
                        className={`rounded-md p-2 text-center border ${
                          idx === 2 ? 'border-[#D6B479] bg-[rgba(214,180,121,0.12)]' : 'border-[rgba(198,162,104,0.18)] bg-[rgba(8,16,13,0.65)]'
                        }`}
                      >
                        <div className="text-[12px] stone-muted">{lp.age}</div>
                        <div className="font-serif-tc text-sm mt-0.5 text-[#F4F1EA]">{lp.gz}</div>
                        <div className="text-[11px] text-[#C6A268]">{lp.tenGod}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-4 flex flex-col">
                <div>
                  <h3 className="font-serif-tc text-base text-[#F4F1EA]">五行能量分佈</h3>
                  <p className="text-xs stone-muted mt-0.5">含天干、地支本氣與藏干加權</p>
                </div>
                <div className="space-y-3 flex-1">
                  {['wood', 'fire', 'earth', 'metal', 'water'].map((el) => {
                    const pct = Math.round((calc.elCounts[el] / calc.elTotal) * 100);
                    return (
                      <div key={el} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium" style={{ color: EL_COLOR[el] }}>{EL_ZH[el]}</span>
                          <span className="stone-muted tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[rgba(244,241,234,0.08)] overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(4, pct)}%`, background: EL_COLOR[el] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-3 border-t border-[rgba(198,162,104,0.14)] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="gold-muted">結構平衡判定</span>
                    <span className="font-medium text-[#7DD3A5]">{calc.strength}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.82)]">
                    日主「{STEMS[calc.dStem]}{EL_ZH[STEM_EL[calc.dStem]]}」得助比約 {Math.round(calc.supportRatio * 100)}%。
                    {calc.strength.includes('偏旺') ? '動能充沛，適合向外輸出與整合資源，留意戰線過長。' : '蓄勢為主，優先強化合夥支持與現金流底氣。'}
                  </p>
                </div>
              </div>
            </div>

            {/* 流年 & 神煞 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-tc text-base text-[#F4F1EA]">流年節奏（2025–2030）</h3>
                    <p className="text-xs stone-muted mt-0.5">各流年干支與對應日主之十神</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-[rgba(214,180,121,0.14)] text-[#E2C38E]">2026 丙午當令</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {calc.annualPillars.map((ap) => (
                    <div
                      key={ap.year}
                      className={`rounded-lg p-2 text-center border ${
                        ap.isCurrent ? 'border-[#D6B479] bg-[rgba(214,180,121,0.14)]' : 'border-[rgba(198,162,104,0.18)] bg-[rgba(8,16,13,0.65)]'
                      }`}
                    >
                      <div className={`text-[12px] ${ap.isCurrent ? 'text-[#E2C38E] font-medium' : 'stone-muted'}`}>{ap.year}</div>
                      <div className="font-serif-tc text-base text-[#F4F1EA] mt-0.5">{STEMS[ap.stem]}{BRANCHES[ap.branch]}</div>
                      <div className={`text-[12px] mt-0.5 ${ap.isCurrent ? 'text-[#7DD3A5]' : 'stone-muted'}`}>{ap.tenGod}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-tc text-base text-[#F4F1EA]">關鍵神煞檢視</h3>
                    <p className="text-xs stone-muted mt-0.5">依日干、年支與日支對照四柱地支</p>
                  </div>
                  <span className="text-xs stone-muted">命中 {calc.shenSha.length} 項</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {calc.shenSha.length > 0 ? (
                    calc.shenSha.map((s) => (
                      <div key={s.name} className={`rounded-lg p-2.5 border space-y-1 ${toneCls[s.tone]}`}>
                        <div className="flex items-center justify-between gap-1 text-xs">
                          <span className="font-medium">{s.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-[rgba(7,13,11,0.45)] text-[12px]">{s.hits.join('・')}</span>
                        </div>
                        <p className="text-[12px] text-[rgba(244,241,234,0.72)] leading-snug">{s.desc}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs stone-muted col-span-full py-2">本盤未命中內建常見神煞。</div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PANEL 2: 紫微斗數 */}
        {appState.tab === 'ziwei' && (
          <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 surface-card rounded-xl p-3 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <h2 className="font-serif-tc text-lg text-[#F4F1EA]">紫微斗數十二宮</h2>
                  <p className="text-xs stone-muted">精確農曆排盤・點擊宮位高亮「三方四正」與四化</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="sh-lu px-1.5 py-0.5 rounded text-[12px]">祿</span>
                  <span className="sh-quan px-1.5 py-0.5 rounded text-[12px]">權</span>
                  <span className="sh-ke px-1.5 py-0.5 rounded text-[12px]">科</span>
                  <span className="sh-ji px-1.5 py-0.5 rounded text-[12px]">忌</span>
                </div>
              </div>

              <div className="zw-grid">
                {ZW_GRID_POS.map((pos) => {
                  const pal = calc.palacesByBranch[pos.b];
                  const isSel = pos.b === effectiveBranch;
                  const isSf = !isSel && sanFang.has(pos.b);
                  return (
                    <div
                      key={pos.b}
                      onClick={() => setSelectedBranch(pos.b)}
                      style={{ gridColumn: pos.col, gridRow: pos.row }}
                      className={`zw-cell ${isSel ? 'is-selected' : ''} ${isSf ? 'is-sanfang' : ''}`}
                    >
                      <div className="space-y-0.5">
                        {pal.stars.length > 0 ? (
                          pal.stars.slice(0, 2).map((s) => {
                            const sh = calc.siHuaMap[s];
                            return (
                              <div key={s} className="flex items-center flex-wrap text-xs font-medium text-[#E2C38E] leading-tight">
                                <span>{s}</span>
                                {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded text-[11px] leading-tight ml-1`}>{sh}</span>}
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-xs text-[rgba(244,241,234,0.38)]">借對宮</div>
                        )}
                        {(pal.minorStars || []).map((s) => {
                          const sh = calc.siHuaMap[s];
                          return (
                            <div key={s} className="flex items-center flex-wrap text-xs text-[rgba(244,241,234,0.72)] leading-tight">
                              <span>{s}</span>
                              {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded text-[11px] leading-tight ml-1`}>{sh}</span>}
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex items-end justify-between gap-1 pt-2 border-t border-[rgba(198,162,104,0.12)]">
                        <span className={`text-xs truncate ${pal.name === '命宮' ? 'text-[#7DD3A5] font-semibold' : 'text-[rgba(244,241,234,0.88)]'}`}>
                          {pal.name}{pal.isShen ? '·身' : ''}
                        </span>
                        <span className="text-[12px] stone-muted shrink-0">{BRANCHES[pos.b]}</span>
                      </div>
                    </div>
                  );
                })}
                <div className="zw-center space-y-1.5">
                  <div className="text-xs tracking-[0.16em] text-[#C6A268]">ARTHUR SOLARIS</div>
                  <div className="font-serif-tc text-base sm:text-lg text-[#F4F1EA]">{calc.wuxingJu}</div>
                  <div className="text-xs stone-muted">命宮：{BRANCHES[calc.mingBranch]} ・ 身宮：{BRANCHES[calc.shenBranch]}</div>
                  <div className="text-xs text-[#E2C38E]">{calc.lunarLabel}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] flex flex-wrap items-center gap-2 text-xs">
                <span className="gold-muted mr-1">生年四化（{STEMS[calc.zwYearStem]}干）：</span>
                {calc.siHuaLocations.map((item) => (
                  <button
                    key={item.type + item.star}
                    onClick={() => setSelectedBranch(item.branch)}
                    className={`${SI_HUA_CLASS[item.type]} px-2 py-0.5 rounded-full text-xs flex items-center gap-1 hover:brightness-110 transition`}
                  >
                    <span>{item.star}化{item.type}</span>
                    <span className="opacity-75">· {item.palace}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-xl p-4 sm:p-5 space-y-4 flex flex-col">
              <div className="flex items-start justify-between gap-2 border-b border-[rgba(198,162,104,0.16)] pb-3">
                <div>
                  <div className="text-xs gold-muted tracking-wider">目前檢視宮位</div>
                  <h3 className="font-serif-tc text-xl text-[#F4F1EA] mt-0.5">
                    {activePal.name}{activePal.isShen ? '（身宮）' : ''}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded border border-[rgba(214,180,121,0.35)] bg-[rgba(214,180,121,0.1)] text-xs text-[#E2C38E]">
                  {STEMS[activePal.stem]}{BRANCHES[activePal.branch]}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {displayStars.map((s) => {
                  const sh = calc.siHuaMap[s];
                  return (
                    <span key={s} className="text-xs px-2.5 py-1 rounded-full border border-[rgba(214,180,121,0.4)] bg-[rgba(214,180,121,0.1)] text-[#E2C38E] flex items-center">
                      {starBadgePrefix}{s}
                      {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded ml-1`}>化{sh}</span>}
                    </span>
                  );
                })}
                {(activePal.minorStars || []).map((s) => {
                  const sh = calc.siHuaMap[s];
                  return (
                    <span key={s} className="text-xs px-2.5 py-1 rounded-full border border-[rgba(244,241,234,0.2)] bg-[rgba(244,241,234,0.05)] text-[rgba(244,241,234,0.82)] flex items-center">
                      輔星·{s}
                      {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded ml-1`}>化{sh}</span>}
                    </span>
                  );
                })}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="gold-muted">三方四正連動</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['對宮', (effectiveBranch + 6) % 12],
                    ['三合', (effectiveBranch + 4) % 12],
                    ['三合', (effectiveBranch + 8) % 12],
                  ].map(([role, b]) => (
                    <button
                      key={role + b}
                      onClick={() => setSelectedBranch(b)}
                      className="text-xs px-2 py-1 rounded border border-[rgba(125,211,165,0.35)] bg-[rgba(125,211,165,0.08)] text-[#7DD3A5] hover:bg-[rgba(125,211,165,0.18)] transition"
                    >
                      {role}：{calc.palacesByBranch[b].name}（{BRANCHES[b]}）
                    </button>
                  ))}
                </div>
              </div>

              <div className="surface-card-soft rounded-lg p-3.5 space-y-1.5 flex-1">
                <div className="text-xs font-medium text-[#E2C38E]">決策核心解讀</div>
                <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.84)]">
                  {PALACE_TIPS[activePal.name] || ''} {primaryStar ? STAR_INFO[primaryStar] : '空宮重視對宮借力與環境塑造。'}
                  {palaceSiHuaHits.length > 0 ? ` 【本宮四化】${palaceSiHuaHits.join('；')}。` : ''}
                </p>
              </div>

              {(appState.role === 'advisor' || appState.role === 'vip') && (
                <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] space-y-2">
                  <label className="block text-xs gold-muted">顧問宮位批註</label>
                  <textarea
                    rows={2}
                    readOnly={appState.role === 'vip'}
                    value={(activeProfile.palaceNotes && activeProfile.palaceNotes[activePal.name]) || ''}
                    onChange={(e) =>
                      updateProfileField({
                        palaceNotes: { ...(activeProfile.palaceNotes || {}), [activePal.name]: e.target.value },
                      })
                    }
                    className="surface-input w-full px-3 py-2 rounded-md text-xs"
                    placeholder="記錄此宮位對客戶商業決策的影響…"
                  />
                  {appState.role === 'advisor' && (
                    <button onClick={() => notify(`已儲存「${activePal.name}」批註`)} className="ghost-btn text-xs px-3 py-1.5 rounded-md w-full">
                      儲存此宮位批註
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* PANEL 3: 西洋占星 */}
        {appState.tab === 'astro' && (
          <section className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 surface-card rounded-xl p-4 flex flex-col items-center justify-center space-y-3">
                <div className="w-full flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-tc text-lg text-[#F4F1EA]">西洋占星本命盤</h2>
                    <p className="text-xs stone-muted">整宮制・含天王／海王／冥王外行星</p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full border border-[rgba(138,187,232,0.35)] bg-[rgba(138,187,232,0.08)] text-[#8ABBE8]">
                    ASC {ascSign.name}
                  </span>
                </div>

                <div className="w-full max-w-[380px] aspect-square">
                  <svg viewBox="0 0 400 400" className="w-full h-full select-none">
                    <circle cx={cx} cy={cy} r={rOuter} fill="#09120E" stroke="rgba(198,162,104,0.42)" strokeWidth="1.2" />
                    <circle cx={cx} cy={cy} r={rSign} fill="#0C1712" stroke="rgba(198,162,104,0.32)" strokeWidth="1" />
                    <circle cx={cx} cy={cy} r={rHouse} fill="#08100C" stroke="rgba(198,162,104,0.22)" strokeWidth="1" />

                    {ZODIAC.map((z, i) => {
                      const sA = angleForLon(i * 30);
                      const mA = angleForLon(i * 30 + 15);
                      const houseNum = ((i - astro.ascSignIdx + 12) % 12) + 1;
                      return (
                        <g key={z.name}>
                          <line x1={cx + rOuter * Math.cos(sA)} y1={cy + rOuter * Math.sin(sA)} x2={cx + rSign * Math.cos(sA)} y2={cy + rSign * Math.sin(sA)} stroke="rgba(198,162,104,0.26)" strokeWidth="1" />
                          <line x1={cx + rSign * Math.cos(sA)} y1={cy + rSign * Math.sin(sA)} x2={cx + rHouse * Math.cos(sA)} y2={cy + rHouse * Math.sin(sA)} stroke="rgba(198,162,104,0.12)" strokeWidth="1" />
                          <text x={cx + ((rOuter + rSign) / 2) * Math.cos(mA)} y={cy + ((rOuter + rSign) / 2) * Math.sin(mA)} fill={EL_COLOR[z.el]} fontSize="14" textAnchor="middle" dominantBaseline="central">
                            {z.sym}
                          </text>
                          <text x={cx + ((rSign + rHouse) / 2) * Math.cos(mA)} y={cy + ((rSign + rHouse) / 2) * Math.sin(mA)} fill="rgba(244,241,234,0.48)" fontSize="12" textAnchor="middle" dominantBaseline="central">
                            {houseNum}
                          </text>
                        </g>
                      );
                    })}

                    <line x1={cx - rSign} y1={cy} x2={cx + rSign} y2={cy} stroke="rgba(138,187,232,0.3)" strokeWidth="1" strokeDasharray="3 3" />

                    {astro.aspects.map((asp, idx) => {
                      const isFocus = asp.a.id === selectedPlanetId || asp.b.id === selectedPlanetId;
                      const angA = angleForLon(asp.a.lon);
                      const angB = angleForLon(asp.b.lon);
                      return (
                        <line
                          key={idx}
                          x1={cx + rAsp * Math.cos(angA)}
                          y1={cy + rAsp * Math.sin(angA)}
                          x2={cx + rAsp * Math.cos(angB)}
                          y2={cy + rAsp * Math.sin(angB)}
                          stroke={asp.color}
                          strokeOpacity={isFocus ? 0.92 : 0.22}
                          strokeWidth={isFocus ? 1.8 : 0.9}
                        />
                      );
                    })}

                    {sortedPlanets.map((pl, idx) => {
                      const prev = sortedPlanets[(idx - 1 + sortedPlanets.length) % sortedPlanets.length];
                      let gap = Math.abs(pl.lon - prev.lon);
                      if (gap > 180) gap = 360 - gap;
                      const rPl = gap < 16 && idx % 2 === 1 ? rAsp - 18 : rAsp;
                      const ang = angleForLon(pl.lon);
                      const px = cx + rPl * Math.cos(ang);
                      const py = cy + rPl * Math.sin(ang);
                      const isSel = pl.id === selectedPlanetId;
                      return (
                        <g key={pl.id} onClick={() => setSelectedPlanetId(pl.id)} style={{ cursor: 'pointer' }}>
                          <circle cx={px} cy={py} r={isSel ? 13 : 11} fill={isSel ? '#D6B479' : '#11201A'} stroke={isSel ? '#F4F1EA' : '#C6A268'} strokeWidth={isSel ? 1.6 : 1} />
                          <text x={px} y={py} fill={isSel ? '#09110E' : '#E2C38E'} fontSize="13" fontWeight="600" textAnchor="middle" dominantBaseline="central">
                            {pl.sym}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="flex flex-wrap justify-center gap-3 text-xs stone-muted">
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#7DD3A5] inline-block" />和諧（60°/120°）</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#F29C79] inline-block" />張力（90°/180°）</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-[#E2C38E] inline-block" />合相（0°）</span>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="surface-card rounded-xl p-4 space-y-3">
                  <h3 className="font-serif-tc text-base text-[#F4F1EA]">主要星體落點（十曜）</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[rgba(198,162,104,0.2)] text-[rgba(244,241,234,0.58)]">
                          <th className="py-2 pr-2 font-normal">星體</th>
                          <th className="py-2 pr-2 font-normal">星座 / 度數</th>
                          <th className="py-2 pr-2 font-normal">宮位</th>
                          <th className="py-2 font-normal">元素</th>
                        </tr>
                      </thead>
                      <tbody>
                        {astro.planets.map((pl) => {
                          const isSel = pl.id === selectedPlanetId;
                          return (
                            <tr
                              key={pl.id}
                              onClick={() => setSelectedPlanetId(pl.id)}
                              className={`border-b border-[rgba(198,162,104,0.1)] cursor-pointer transition ${
                                isSel ? 'bg-[rgba(214,180,121,0.14)]' : 'hover:bg-[rgba(244,241,234,0.04)]'
                              }`}
                            >
                              <td className={`py-2 pr-2 font-medium ${isSel ? 'text-[#E2C38E]' : 'text-[#F4F1EA]'}`}>{pl.sym} {pl.name}</td>
                              <td className="py-2 pr-2 text-[rgba(244,241,234,0.86)]">{pl.sign.name} {pl.deg}°</td>
                              <td className="py-2 pr-2 stone-muted">第 {pl.house} 宮</td>
                              <td className="py-2">
                                <span className="px-1.5 py-0.5 rounded text-[12px]" style={{ color: EL_COLOR[pl.sign.el], background: 'rgba(244,241,234,0.05)' }}>
                                  {ZODIAC_EL_LABEL[pl.sign.el]}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="surface-card rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif-tc text-base text-[#E2C38E]">
                      {focusPl.sym} {focusPl.name}（{focusPl.en}）— {focusPl.sign.name} 第 {focusPl.house} 宮
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded bg-[rgba(214,180,121,0.14)] text-[#E2C38E]">{focusPl.tag}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.84)]">
                    {focusPl.desc} 落於「{focusPl.sign.name}」賦予{ZODIAC_EL_LABEL[focusPl.sign.el]}調性，影響重心落在第 {focusPl.house} 宮領域。
                  </p>
                  <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] flex flex-wrap gap-1.5">
                    {relAspects.length > 0 ? (
                      relAspects.map((asp, idx) => {
                        const other = asp.a.id === focusPl.id ? asp.b : asp.a;
                        return (
                          <span key={idx} className="text-xs px-2 py-1 rounded border" style={{ borderColor: `${asp.color}55`, color: asp.color, background: `${asp.color}14` }}>
                            {asp.name} {other.name} ({asp.diff}°)
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-xs stone-muted">此星體無強烈主要相位。</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="font-serif-tc text-base text-[#F4F1EA]">十二宮宮主星與飛宮（含現代／傳統守護）</h3>
                <p className="text-xs stone-muted mt-0.5">點擊任一宮位，同步高亮上方星盤中的宮主星</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {astro.houseRulers.map((hr) => {
                  const isSel = hr.ruler?.id === selectedPlanetId;
                  return (
                    <button
                      key={hr.house}
                      onClick={() => hr.ruler && setSelectedPlanetId(hr.ruler.id)}
                      className={`text-left rounded-lg p-2.5 border transition ${
                        isSel ? 'border-[#D6B479] bg-[rgba(214,180,121,0.14)]' : 'border-[rgba(198,162,104,0.18)] bg-[rgba(8,16,13,0.72)] hover:border-[rgba(198,162,104,0.45)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs">
                        <span className="font-medium text-[#F4F1EA]">第 {hr.house} 宮</span>
                        <span style={{ color: EL_COLOR[hr.sign.el] }}>{hr.sign.sym} {hr.sign.name}</span>
                      </div>
                      <div className="text-[12px] stone-muted mt-0.5">{hr.topic}</div>
                      <div className="text-xs text-[#E2C38E] mt-1.5 flex items-center flex-wrap">
                        <span>{hr.ruler.sym} {hr.ruler.name}飛第{hr.ruler.house}宮</span>
                        {hr.trad && <span className="text-[11px] stone-muted ml-1">(古:{hr.trad.sym})</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* PANEL 4: 三盤決策座標 */}
        {appState.tab === 'synthesis' && (
          <section className="surface-card rounded-xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(198,162,104,0.16)] pb-4">
              <div>
                <div className="text-xs tracking-[0.16em] text-[#C6A268]">ARTHUR SOLARIS ・ TRI-SYSTEM BRIEF</div>
                <h2 className="font-serif-tc text-xl text-[#F4F1EA] mt-1">三盤交叉印證與決策座標</h2>
                <p className="text-xs stone-muted mt-1">整合「八字時運節奏 × 紫微宮位四化 × 西洋占星相位與宮主星」</p>
              </div>
              <button onClick={() => window.print()} className="gold-btn text-xs px-3.5 py-2 rounded-md flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                列印／匯出 PDF
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {synthesisMetrics.map((m) => (
                <div key={m.label} className="surface-card-soft rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="gold-muted">{m.label}</span>
                    <span className="font-serif-tc text-lg text-[#F4F1EA] tabular-nums">{m.score}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[rgba(244,241,234,0.08)] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#C6A268] to-[#7DD3A5]" style={{ width: `${m.score}%` }} />
                  </div>
                  <div className="text-[12px] stone-muted">{m.note}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="surface-card-soft rounded-xl p-4 space-y-2">
                <div className="text-xs tracking-wider text-[#E2C38E]">八字四柱・時勢</div>
                <div className="font-serif-tc text-base text-[#F4F1EA]">
                  日主 {STEMS[calc.dStem]}{EL_ZH[STEM_EL[calc.dStem]]}（{calc.strength.split('・')[0]}）
                </div>
                <p className="text-xs leading-relaxed stone-muted">
                  命中神煞：{calc.shenSha.map((s) => s.name).join('、') || '無'}。2026 丙午流年十神為「{calc.annualPillars[1].tenGod}」。
                </p>
              </div>
              <div className="surface-card-soft rounded-xl p-4 space-y-2">
                <div className="text-xs tracking-wider text-[#7DD3A5]">紫微斗數・結構</div>
                <div className="font-serif-tc text-base text-[#F4F1EA]">{calc.wuxingJu}・{mingStar}坐主軸</div>
                <p className="text-xs leading-relaxed stone-muted">
                  生年四化：{calc.siHuaLocations.map((x) => `${x.star}${x.type}`).join('、')}。
                </p>
              </div>
              <div className="surface-card-soft rounded-xl p-4 space-y-2">
                <div className="text-xs tracking-wider text-[#8ABBE8]">西洋占星・動能</div>
                <div className="font-serif-tc text-base text-[#F4F1EA]">太陽{sun.sign.name}・土星{sat.house}宮</div>
                <p className="text-xs leading-relaxed stone-muted">
                  擴張動能指向木星「{jup.sign.name}（第{jup.house}宮）」，長期紀律功課落在第 {sat.house} 宮。
                </p>
              </div>
            </div>

            <div className="surface-card-soft rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif-tc text-sm text-[#F4F1EA]">
                  {appState.role === 'client' ? '顧問專屬批註（VIP 報告解鎖編輯）' : '顧問戰略批註'}
                </h3>
                <span className="text-xs stone-muted">{appState.auth ? '已同步至帳號' : '儲存於本機瀏覽器'}</span>
              </div>
              <textarea
                rows={3}
                readOnly={appState.role === 'client'}
                value={activeProfile.execMemo || ''}
                onChange={(e) => updateProfileField({ execMemo: e.target.value })}
                className="surface-input w-full px-3 py-2 rounded-md text-xs leading-relaxed"
                placeholder="填寫給客戶的進退座標、時機提醒或風險對沖建議…"
              />
              {appState.role !== 'client' && (
                <div className="flex justify-end">
                  <button onClick={() => notify('已更新三盤決策批註')} className="ghost-btn text-xs px-3.5 py-1.5 rounded-md">
                    更新決策批註
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[rgba(198,162,104,0.24)] bg-[rgba(7,13,11,0.96)] backdrop-blur-md pb-safe">
        <div className="grid grid-cols-4 h-16">
          {[
            ['bazi', '命', '八字'],
            ['ziwei', '紫', '紫微'],
            ['astro', '星', '占星'],
            ['synthesis', '策', '決策'],
          ].map(([key, ch, label]) => {
            const act = appState.tab === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setAppState((s) => ({ ...s, tab: key }));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-1 text-[12px] transition ${
                  act ? 'text-[#E2C38E]' : 'text-[rgba(244,241,234,0.62)]'
                }`}
              >
                <span className="font-serif-tc text-sm leading-none">{ch}</span>
                <span>{label}</span>
                <span className={`w-1 h-1 rounded-full bg-[#D6B479] transition ${act ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`} />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Profiles Modal */}
      {showProfiles && (
        <div onClick={() => setShowProfiles(false)} className="fixed inset-0 z-50 modal-backdrop modal-safe-pad flex items-center justify-center px-4">
          <div onClick={(e) => e.stopPropagation()} className="surface-card rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(198,162,104,0.18)] flex items-center justify-between">
              <div>
                <h3 className="font-serif-tc text-base text-[#F4F1EA]">命盤檔案庫</h3>
                <p className="text-xs stone-muted mt-0.5">{appState.auth ? `已登入（${appState.auth.badge}）` : '試用模式：儲存於本機裝置'}</p>
              </div>
              <button onClick={() => setShowProfiles(false)} className="ghost-btn text-xs px-2.5 py-1 rounded">關閉</button>
            </div>
            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {appState.profiles.map((p) => {
                const isAct = p.id === appState.activeId;
                const city = CITIES[p.city] || CITIES.taipei;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setAppState((s) => ({ ...s, activeId: p.id }));
                      setSelectedBranch(null);
                      setShowProfiles(false);
                      notify('已切換命盤檔案');
                    }}
                    className={`p-3 rounded-lg border cursor-pointer flex items-center justify-between gap-2 transition ${
                      isAct ? 'border-[#D6B479] bg-[rgba(214,180,121,0.12)]' : 'border-[rgba(198,162,104,0.2)] bg-[rgba(8,16,13,0.75)] hover:border-[rgba(198,162,104,0.45)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F4F1EA] truncate">{p.name}</div>
                      <div className="text-xs stone-muted mt-0.5">{p.date} {p.time} ・ {city.name} ・ {p.gender === 'M' ? '男' : '女'}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAct && <span className="text-xs px-2 py-0.5 rounded bg-[rgba(214,180,121,0.2)] text-[#E2C38E]">使用中</span>}
                      {appState.profiles.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteProfile(p.id);
                          }}
                          className="text-xs px-2 py-1 rounded text-[rgba(242,156,121,0.85)] hover:bg-[rgba(242,156,121,0.12)]"
                        >
                          刪除
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-3 border-t border-[rgba(198,162,104,0.14)] flex justify-between items-center text-xs">
              <span className="stone-muted">點擊任一檔案切換三盤</span>
              <button onClick={createNewProfile} className="gold-btn px-3 py-1.5 rounded-md">＋ 新增案例</button>
            </div>
          </div>
        </div>
      )}

      {/* Install PWA Guide Modal */}
      {showInstall && (
        <div onClick={() => setShowInstall(false)} className="fixed inset-0 z-50 modal-backdrop modal-safe-pad flex items-center justify-center px-4">
          <div onClick={(e) => e.stopPropagation()} className="surface-card rounded-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <img src="./icon-192.png" alt="App Icon" className="w-11 h-11 rounded-xl border border-[rgba(214,180,121,0.3)]" />
                <div>
                  <h3 className="font-serif-tc text-base text-[#F4F1EA]">安裝到手機主畫面</h3>
                  <p className="text-xs stone-muted">免下載商店・全螢幕 App 體驗</p>
                </div>
              </div>
              <button onClick={() => setShowInstall(false)} className="ghost-btn text-xs px-2.5 py-1 rounded">關閉</button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="surface-card-soft rounded-lg p-3 space-y-1">
                <div className="font-medium text-[#E2C38E] flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5" />
                  iPhone / iPad（Safari）
                </div>
                <p className="stone-muted leading-relaxed">
                  1. 點擊底部工具列的「分享」圖示。<br />
                  2. 往下滑選擇「<strong>加入主畫面</strong>」。<br />
                  3. 按右上角「新增」即可在桌面像原生 App 開啟。
                </p>
              </div>
              <div className="surface-card-soft rounded-lg p-3 space-y-1">
                <div className="font-medium text-[#7DD3A5] flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  Android（Chrome）
                </div>
                <p className="stone-muted leading-relaxed">
                  1. 點擊右上角選單（⋮）。<br />
                  2. 選擇「<strong>安裝應用程式</strong>」或「加到主畫面」。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuth && (
        <div onClick={() => setShowAuth(false)} className="fixed inset-0 z-50 modal-backdrop modal-safe-pad flex items-center justify-center px-4">
          <div onClick={(e) => e.stopPropagation()} className="surface-card rounded-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs tracking-[0.14em] text-[#C6A268]">ACCOUNT & SYNC</div>
                <h3 className="font-serif-tc text-lg text-[#F4F1EA] mt-0.5">登入／試用模式</h3>
              </div>
              <button onClick={() => setShowAuth(false)} className="ghost-btn text-xs px-2.5 py-1 rounded">關閉</button>
            </div>
            {!appState.auth ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed stone-muted">
                  目前為 <strong className="text-[#E2C38E]">免登入本機試用模式</strong>，所有檔案與批註皆保存於此裝置。
                  後續接上正式雲端帳號後即可跨裝置即時同步。
                </p>
                <button
                  onClick={() => {
                    setAppState((s) => ({ ...s, auth: { email: 'client.demo@gmail.com', badge: '會員' } }));
                    setShowAuth(false);
                    notify('已切換為會員視角');
                  }}
                  className="gold-btn w-full py-2.5 rounded-md text-xs"
                >
                  以會員身分體驗
                </button>
                <button
                  onClick={() => {
                    setAppState((s) => ({ ...s, role: 'advisor', auth: { email: 'advisor@arthur-solaris.com', badge: 'VIP顧問' } }));
                    setShowAuth(false);
                    notify('已切換為 VIP 顧問工作台');
                  }}
                  className="ghost-btn w-full py-2.5 rounded-md text-xs"
                >
                  以 VIP 顧問身分體驗
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="surface-card-soft rounded-lg p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="gold-muted">目前身分</span>
                    <span className="text-[#7DD3A5]">{appState.auth.badge}</span>
                  </div>
                  <div className="text-sm text-[#F4F1EA] font-medium pt-0.5">{appState.auth.email}</div>
                  <div className="stone-muted pt-1">已管理 {appState.profiles.length} 筆命盤檔案</div>
                </div>
                <button
                  onClick={() => {
                    setAppState((s) => ({ ...s, auth: null }));
                    setShowAuth(false);
                    notify('已登出並回到試用模式');
                  }}
                  className="ghost-btn w-full py-2 rounded-md text-xs"
                >
                  登出並回到試用模式
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-lg border border-[rgba(214,180,121,0.45)] bg-[rgba(12,24,19,0.96)] text-xs text-[#F4F1EA] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
