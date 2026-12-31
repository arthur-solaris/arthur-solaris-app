import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Download, FileText, Lock, LogOut, Pencil, ShieldCheck, Sparkles, Users } from 'lucide-react';
import {
  AUSPICIOUS_STARS,
  AUX_STAR_INFO,
  BRANCH_EL,
  BRANCHES,
  CITIES,
  DEFAULT_PROFILES,
  EL_COLOR,
  EL_ZH,
  ELEMENT_STRATEGY,
  HOUSE_TOPICS,
  PALACE_TIPS,
  SHA_STARS,
  SI_HUA_CLASS,
  SI_HUA_MEANING,
  STAR_BRIGHTNESS,
  STAR_INFO,
  STEM_EL,
  STEMS,
  ZODIAC,
  ZODIAC_EL_LABEL,
  ZODIAC_MODE_LABEL,
  ZW_GRID_POS,
  calculateAll,
  getFlyingSiHua,
} from './lib/engine.js';
import {
  auth,
  collection,
  db,
  doc,
  getDoc,
  isPrincipalUser,
  onAuthStateChanged,
  onSnapshot,
  parseProfilesFromCloud,
  sanitizeProfilesForCloud,
  serverTimestamp,
  setDoc,
  signInWithGoogle,
  signOutUser,
  updateDoc,
} from './lib/firebase.js';

const LEGACY_STORAGE_KEY = 'arthur_solaris_pwa_v1';
const GUEST_STORAGE_KEY = 'arthur_solaris_guest_v2';

const GUEST_DEFAULT_PROFILE = {
  id: 'guest_sample',
  name: '試用範例命盤（點「修改生辰」輸入您的資料）',
  date: '1988-06-15',
  time: '09:30',
  city: 'taipei',
  gender: 'M',
  execMemo: '',
  palaceNotes: {},
};

function makeFreshGuestState(tab = 'bazi') {
  return {
    role: 'client',
    tab,
    activeId: GUEST_DEFAULT_PROFILE.id,
    profiles: [{ ...GUEST_DEFAULT_PROFILE, palaceNotes: {} }],
  };
}

function loadInitialGuestState() {
  try {
    // Purge legacy unisolated cache so previous logged-in personal charts never leak when logged out
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return {
          role: 'client',
          tab: parsed.tab || 'bazi',
          activeId: parsed.activeId || parsed.profiles[0].id,
          profiles: parsed.profiles,
        };
      }
    }
  } catch {}
  return makeFreshGuestState();
}

const deg2rad = (d) => (d * Math.PI) / 180;

export default function App() {
  const [appState, setAppState] = useState(loadInitialGuestState);
  const [fbUser, setFbUser] = useState(null);
  const [memberDoc, setMemberDoc] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  // Advisor-only member directory
  const [allMembers, setAllMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [togglingUid, setTogglingUid] = useState(null);

  // UI modal & interactive selection states
  const [showInput, setShowInput] = useState(false);
  const [showProfiles, setShowProfiles] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [selectedPlanetId, setSelectedPlanetId] = useState('sun');
  const [selectedLuckIdx, setSelectedLuckIdx] = useState(null);
  const [selectedAnnualYear, setSelectedAnnualYear] = useState(2026);
  const [nameDraft, setNameDraft] = useState('');
  const [toast, setToast] = useState('');

  const skipNextCloudPushRef = useRef(false);
  const latestStateRef = useRef(appState);
  latestStateRef.current = appState;

  const isAdvisor = isPrincipalUser(fbUser);
  const memberTier = memberDoc?.tier === 'vip' ? 'vip' : 'member';
  const hasVipAccess = isAdvisor || (Boolean(fbUser) && memberTier === 'vip');
  const isVipLocked = appState.role === 'vip' && !hasVipAccess;

  const activeProfile = useMemo(
    () => appState.profiles.find((p) => p.id === appState.activeId) || appState.profiles[0],
    [appState.profiles, appState.activeId]
  );

  const [formDraft, setFormDraft] = useState(activeProfile);
  useEffect(() => {
    setFormDraft(activeProfile);
    setSelectedBranch(null);
    setSelectedLuckIdx(null);
  }, [activeProfile]);

  // Persist to guest localStorage ONLY while unauthenticated (never leak signed-in cloud profiles!)
  useEffect(() => {
    if (!authReady || fbUser) return;
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify({
        tab: appState.tab,
        activeId: appState.activeId,
        profiles: appState.profiles,
      }));
    } catch {}
  }, [authReady, fbUser, appState.tab, appState.activeId, appState.profiles]);

  // Enforce role access whenever auth/tier changes
  useEffect(() => {
    if (appState.role === 'advisor' && !isAdvisor) {
      setAppState((s) => ({ ...s, role: 'client' }));
    }
  }, [appState.role, isAdvisor]);

  // Firebase Auth & Firestore /appUsers/{uid} realtime sync
  useEffect(() => {
    let unsubUser = null;
    let unsubMembers = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubUser) { unsubUser(); unsubUser = null; }
      if (unsubMembers) { unsubMembers(); unsubMembers = null; }
      setAllMembers([]);
      setCloudSynced(false);

      if (!user || !user.emailVerified) {
        setFbUser(null);
        setMemberDoc(null);
        setAuthReady(true);
        return;
      }

      setFbUser(user);
      setAuthReady(true);
      const userRef = doc(db, 'appUsers', user.uid);

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const cur = latestStateRef.current;
          const { profilesJson, profileCount } = sanitizeProfilesForCloud(cur.profiles);
          const initDisplayName = (user.displayName || (user.email || '會員').split('@')[0]).trim().slice(0, 100) || '會員';
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: initDisplayName,
            tier: 'member',
            activeProfileId: String(cur.activeId || 'p1').slice(0, 64),
            profilesJson,
            profileCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('AppUser init warning:', err);
      }

      unsubUser = onSnapshot(
        userRef,
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data();
          setMemberDoc(data);
          setNameDraft(data.displayName || '');
          const cloudProfiles = parseProfilesFromCloud(data.profilesJson);
          if (cloudProfiles) {
            const cur = latestStateRef.current;
            const curJson = JSON.stringify(cur.profiles);
            const nextJson = JSON.stringify(cloudProfiles);
            if (curJson !== nextJson || (data.activeProfileId && data.activeProfileId !== cur.activeId)) {
              skipNextCloudPushRef.current = true;
              setAppState((prev) => ({
                ...prev,
                profiles: cloudProfiles,
                activeId: cloudProfiles.some((p) => p.id === data.activeProfileId)
                  ? data.activeProfileId
                  : cloudProfiles[0].id,
              }));
            }
          }
          setCloudSynced(true);
        },
        (err) => {
          console.warn('AppUser snapshot warning:', err);
        }
      );

      // Principal Admin ONLY: subscribe to all App members for VIP management
      if (isPrincipalUser(user)) {
        unsubMembers = onSnapshot(
          collection(db, 'appUsers'),
          (snap) => {
            const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            rows.sort((a, b) => {
              const ta = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
              const tb = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
              return tb - ta;
            });
            setAllMembers(rows);
          },
          (err) => {
            console.warn('Members list warning:', err);
          }
        );
      }
    });

    return () => {
      unsubAuth();
      if (unsubUser) unsubUser();
      if (unsubMembers) unsubMembers();
    };
  }, []);

  // Debounced cloud sync whenever signed-in member updates profiles or activeId
  useEffect(() => {
    if (!fbUser || !fbUser.emailVerified || !memberDoc) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const { profilesJson, profileCount } = sanitizeProfilesForCloud(appState.profiles);
        if (
          profilesJson === memberDoc.profilesJson &&
          String(appState.activeId || '') === String(memberDoc.activeProfileId || '')
        ) {
          return;
        }
        await updateDoc(doc(db, 'appUsers', fbUser.uid), {
          activeProfileId: String(appState.activeId || 'p1').slice(0, 64),
          profilesJson,
          profileCount,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Cloud profile sync skipped:', err);
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [appState.profiles, appState.activeId, fbUser, memberDoc]);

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
  const activeLuckIdx = selectedLuckIdx !== null
    ? selectedLuckIdx
    : Math.max(0, calc.luckPillars.findIndex((lp) => lp.isCurrent));
  const activeLuck = calc.luckPillars[activeLuckIdx] || calc.luckPillars[0];
  const activeAnnual = calc.annualPillars.find((ap) => ap.year === selectedAnnualYear) || calc.annualPillars[1];

  const isStandalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(''), 2600);
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      const user = await signInWithGoogle();
      setShowAuth(false);
      if (isPrincipalUser(user)) {
        notify(`主理人 ${user.displayName || 'Arthur'} 登入成功，已解鎖顧問工作台`);
      } else {
        notify(`歡迎 ${user.displayName || user.email}，命盤檔案已開啟雲端同步`);
      }
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/popup-blocked') {
        notify('登入視窗被瀏覽器封鎖，請允許彈出視窗或改用 Safari 開啟');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        notify('Google 登入未完成，請稍後再試');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      try {
        localStorage.removeItem(GUEST_STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {}
      setAppState((s) => makeFreshGuestState(s.tab));
      setShowAuth(false);
      setShowProfiles(false);
      setShowInput(false);
      notify('已登出並清除畫面個人檔案，切換回自助試用模式');
    } catch {
      notify('登出失敗，請稍後再試');
    }
  };

  const handleSaveDisplayName = async () => {
    if (!fbUser || !nameDraft.trim()) return;
    try {
      await updateDoc(doc(db, 'appUsers', fbUser.uid), {
        displayName: nameDraft.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      });
      notify('已更新會員顯示名稱');
    } catch {
      notify('更新失敗，請稍後再試');
    }
  };

  const handleToggleMemberVip = async (member) => {
    if (!isAdvisor || !member?.id) return;
    const nextTier = member.tier === 'vip' ? 'member' : 'vip';
    setTogglingUid(member.id);
    try {
      await updateDoc(doc(db, 'appUsers', member.id), {
        tier: nextTier,
        updatedAt: serverTimestamp(),
      });
      notify(`已將 ${member.displayName || member.email} 切換為「${nextTier === 'vip' ? 'VIP 會員' : '一般會員'}」`);
    } catch {
      notify('權限更新失敗，請確認網路與主理人身分');
    } finally {
      setTogglingUid(null);
    }
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res?.outcome === 'accepted') notify('已加入安裝程序');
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
              name: (formDraft.name || '').trim() || '未命名命盤',
              date: formDraft.date || '1988-06-15',
              time: formDraft.time || '09:30',
              city: formDraft.city || 'taipei',
              gender: formDraft.gender || 'M',
            }
          : p
      ),
    }));
    setSelectedBranch(null);
    setSelectedLuckIdx(null);
    setShowInput(false);
    notify('已依真太陽時重新排盤');
  };

  const handleSaveAsNew = () => {
    if (appState.profiles.length >= 30) {
      notify('檔案庫上限為 30 筆，請先刪除舊檔案');
      return;
    }
    const newId = `p_${Date.now()}`;
    const newProfile = {
      id: newId,
      name: (formDraft.name || '').trim() || `新命盤 ${appState.profiles.length + 1}`,
      date: formDraft.date || '1988-06-15',
      time: formDraft.time || '09:30',
      city: formDraft.city || 'taipei',
      gender: formDraft.gender || 'M',
      execMemo: '',
      palaceNotes: {},
    };
    setAppState((prev) => ({
      ...prev,
      activeId: newId,
      profiles: [newProfile, ...prev.profiles],
    }));
    setShowInput(false);
    notify(fbUser ? '已儲存新檔案並同步至雲端' : '已儲存為新檔案（本機）');
  };

  const handleDeleteProfile = (id) => {
    if (appState.profiles.length <= 1) {
      notify('至少需保留一筆命盤檔案');
      return;
    }
    setAppState((prev) => {
      const next = prev.profiles.filter((p) => p.id !== id);
      return {
        ...prev,
        profiles: next,
        activeId: prev.activeId === id ? next[0].id : prev.activeId,
      };
    });
    notify('已移除該命盤檔案');
  };

  const updateProfileField = (patch) => {
    setAppState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? { ...p, ...patch } : p)),
    }));
  };

  const roleDescs = {
    client: fbUser
      ? `會員「${memberDoc?.displayName || fbUser.displayName || '您好'}」：已開啟跨裝置雲端同步，自由排盤與檢視深度解析。`
      : '客戶自助試用：免登入即可即時排盤；登入 Google 帳號可跨裝置雲端同步檔案庫。',
    vip: 'VIP 專屬報告：解鎖三盤深度交叉診斷、年度 Q1–Q4 行動路線圖、顧問批註與 PDF 匯出。',
    advisor: '主理人顧問工作台：檢視並編輯全盤批註、管理全站註冊會員與一鍵開通 VIP 權限。',
  };

  const availableRoles = isAdvisor
    ? [['client', '客戶自助'], ['vip', 'VIP 報告'], ['advisor', '顧問工作台']]
    : [['client', '客戶自助'], ['vip', 'VIP 報告']];

  const authBadgeText = !authReady
    ? '載入中'
    : !fbUser
      ? 'Google 登入'
      : isAdvisor
        ? '主理人'
        : memberTier === 'vip'
          ? 'VIP 會員'
          : (memberDoc?.displayName || fbUser.displayName || '會員').slice(0, 6);

  // Zi Wei derived
  const sanFang = new Set([
    effectiveBranch,
    (effectiveBranch + 6) % 12,
    (effectiveBranch + 4) % 12,
    (effectiveBranch + 8) % 12,
  ]);
  const activePal = calc.palacesByBranch[effectiveBranch];
  const oppPal = calc.palacesByBranch[(effectiveBranch + 6) % 12];
  const displayStars = activePal.stars.length > 0 ? activePal.stars : oppPal.stars;
  const starBadgePrefix = activePal.stars.length > 0 ? '' : '借對宮·';
  const primaryStar = displayStars[0];
  const palaceSiHuaHits = [...activePal.stars, ...(activePal.minorStars || [])]
    .filter((s) => calc.siHuaMap[s])
    .map((s) => `${s}化${calc.siHuaMap[s]}（${SI_HUA_MEANING[calc.siHuaMap[s]]}）`);
  const flyingSiHua = useMemo(
    () => getFlyingSiHua(activePal.stem, calc.palacesByBranch, activePal.branch),
    [activePal.stem, activePal.branch, calc.palacesByBranch]
  );

  // Astrology derived
  const astro = calc.astro;
  const ascSign = ZODIAC[astro.ascSignIdx];
  const sun = astro.planets.find((p) => p.id === 'sun');
  const moon = astro.planets.find((p) => p.id === 'moon');
  const jup = astro.planets.find((p) => p.id === 'jupiter');
  const sat = astro.planets.find((p) => p.id === 'saturn');
  const focusPl = astro.planets.find((p) => p.id === selectedPlanetId) || astro.planets[0];
  const relAspects = astro.aspects.filter((a) => a.a.id === focusPl.id || a.b.id === focusPl.id);
  const cx = 200;
  const cy = 200;
  const rOuter = 186;
  const rSign = 152;
  const rHouse = 122;
  const rAsp = 98;
  const angleForLon = (lon) => deg2rad(180 - (lon - astro.asc));
  const sortedPlanets = [...astro.planets].sort((a, b) => a.lon - b.lon);
  const elDistTotal = Object.values(astro.elDist).reduce((a, b) => a + b, 0) || 1;
  const modeDistTotal = Object.values(astro.modeDist).reduce((a, b) => a + b, 0) || 1;

  // Filtered advisor member list
  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return allMembers;
    return allMembers.filter((m) =>
      `${m.displayName || ''} ${m.email || ''} ${m.tier || ''}`.toLowerCase().includes(q)
    );
  }, [allMembers, memberSearch]);

  const toneCls = {
    gold: 'border-[rgba(214,180,121,0.38)] bg-[rgba(214,180,121,0.08)] text-[#E2C38E]',
    green: 'border-[rgba(125,211,165,0.38)] bg-[rgba(125,211,165,0.08)] text-[#7DD3A5]',
    blue: 'border-[rgba(138,187,232,0.38)] bg-[rgba(138,187,232,0.08)] text-[#8ABBE8]',
    fire: 'border-[rgba(242,156,121,0.38)] bg-[rgba(242,156,121,0.08)] text-[#F29C79]',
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
            {availableRoles.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAppState((s) => ({ ...s, role: key }))}
                className={`px-3 py-1.5 rounded-full transition cursor-pointer flex items-center gap-1 ${
                  appState.role === key ? 'bg-[#D6B479] text-[#09110E] font-semibold' : 'text-[rgba(244,241,234,0.75)] hover:text-[#F4F1EA]'
                }`}
              >
                {key === 'vip' && !hasVipAccess && <Lock className="w-3 h-3 opacity-75" />}
                <span>{label}</span>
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
              <span className={`w-2 h-2 rounded-full ${fbUser ? 'bg-[#7DD3A5]' : 'bg-[#E2C38E]'}`} />
              <span>{authBadgeText}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 main-header-offset space-y-4">
        {/* Mobile Role Switcher */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto whitespace-nowrap py-1 -mx-1 px-1">
          <span className="text-xs text-[rgba(244,241,234,0.55)] mr-1 shrink-0">視角：</span>
          {availableRoles.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAppState((s) => ({ ...s, role: key }))}
              className={`text-xs min-h-[34px] px-3.5 py-1.5 rounded-full border transition cursor-pointer shrink-0 flex items-center gap-1 ${
                appState.role === key
                  ? 'bg-[#D6B479] border-[#D6B479] text-[#09110E] font-semibold'
                  : 'border-[rgba(198,162,104,0.26)] bg-[rgba(12,22,18,0.85)] text-[rgba(244,241,234,0.82)]'
              }`}
            >
              {key === 'vip' && !hasVipAccess && <Lock className="w-3 h-3 opacity-75" />}
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Status strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-[rgba(198,162,104,0.08)] border border-[rgba(198,162,104,0.22)] text-xs">
          <span className="text-[rgba(244,241,234,0.85)]">{roleDescs[appState.role]}</span>
          <span className="text-[#7DD3A5]">
            {calc.jieQiLabel ? `節氣：${calc.jieQiLabel}後` : ''}・{cloudSynced ? '雲端已同步' : '本機離線可用'}
          </span>
        </div>

        {/* VIP Lock Notice when non-VIP views VIP mode */}
        {appState.role === 'vip' && !hasVipAccess && (
          <section className="surface-card rounded-xl p-5 border-[#D6B479]/45 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#E2C38E] tracking-wider">
                  <Crown className="w-4 h-4" />
                  <span>VIP MEMBER ACCESS</span>
                </div>
                <h2 className="font-serif-tc text-lg text-[#F4F1EA]">VIP 報告權限尚未開通</h2>
                <p className="text-xs leading-relaxed stone-muted">
                  「VIP 報告」包含三盤深度戰略路線圖（Q1–Q4）、顧問專屬宮位批註與完整 PDF 匯出，僅供已審核開通之 VIP 會員使用。
                  {fbUser
                    ? ` 您目前以「${fbUser.email}」登入（一般會員）；若已完成委任，請告知主理人 Arthur 為您一鍵開通。`
                    : ' 若您已是 VIP 會員，請先登入您的 Google 帳號驗證權限。'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {!fbUser && (
                <button type="button" onClick={handleGoogleSignIn} disabled={authBusy} className="gold-btn text-xs px-4 py-2 rounded-md cursor-pointer">
                  {authBusy ? '登入中…' : 'Google 登入驗證會員資格'}
                </button>
              )}
              <a
                href="https://arthur-solaris.com/#application"
                target="_blank"
                rel="noopener noreferrer"
                className="ghost-btn text-xs px-4 py-2 rounded-md inline-flex items-center gap-1"
              >
                前往官網預約諮詢／開通 VIP
              </a>
              <button type="button" onClick={() => setAppState((s) => ({ ...s, role: 'client' }))} className="text-xs px-3 py-2 stone-muted hover:text-[#F4F1EA] cursor-pointer">
                返回客戶自助排盤
              </button>
            </div>
          </section>
        )}

        {/* ADVISOR ONLY: Member & VIP Entitlement Management Console */}
        {isAdvisor && appState.role === 'advisor' && (
          <section className="surface-card rounded-xl p-4 sm:p-5 space-y-3 border-[#7DD3A5]/35">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#7DD3A5] tracking-wider">
                  <ShieldCheck className="w-4 h-4" />
                  <span>PRINCIPAL MEMBER CONSOLE</span>
                </div>
                <h2 className="font-serif-tc text-base sm:text-lg text-[#F4F1EA] mt-0.5">
                  註冊會員管理與 VIP 權限開關（共 {allMembers.length} 位｜VIP {allMembers.filter((m) => m.tier === 'vip').length} 位）
                </h2>
              </div>
              <input
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="搜尋會員姓名或 Email…"
                className="surface-input text-xs px-3 py-1.5 rounded-md w-full sm:w-56"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {filteredMembers.length > 0 ? (
                filteredMembers.map((m) => {
                  const isVip = m.tier === 'vip';
                  const isSelfAdmin = (m.email || '').toLowerCase() === 'arthur@arthur-solaris.com';
                  return (
                    <div key={m.id} className="surface-card-soft rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#F4F1EA] truncate">{m.displayName || '未命名會員'}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[11px] ${
                            isSelfAdmin
                              ? 'bg-[rgba(125,211,165,0.16)] text-[#7DD3A5]'
                              : isVip
                                ? 'bg-[rgba(214,180,121,0.2)] text-[#E2C38E]'
                                : 'bg-[rgba(244,241,234,0.08)] text-[rgba(244,241,234,0.7)]'
                          }`}>
                            {isSelfAdmin ? '主理人' : isVip ? 'VIP 會員' : '一般會員'}
                          </span>
                        </div>
                        <div className="stone-muted text-[11px] mt-0.5 truncate">
                          {m.email} ・ 檔案庫 {m.profileCount ?? 0} 筆
                        </div>
                      </div>
                      {!isSelfAdmin && (
                        <button
                          type="button"
                          disabled={togglingUid === m.id}
                          onClick={() => handleToggleMemberVip(m)}
                          className={`text-xs px-3 py-1.5 rounded-md cursor-pointer transition ${
                            isVip ? 'ghost-btn' : 'gold-btn'
                          }`}
                        >
                          {togglingUid === m.id ? '更新中…' : isVip ? '降為一般會員' : '開通 VIP'}
                        </button>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-xs stone-muted py-2">目前尚無符合條件的註冊會員。</p>
              )}
            </div>
          </section>
        )}

        {/* Birth Summary, Tabs & Chart Panels (hidden when VIP view is locked) */}
        {!isVipLocked && (
          <>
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
                  <span className="text-xs px-2 py-0.5 rounded-full border border-[rgba(214,180,121,0.3)] text-[#E2C38E] bg-[rgba(214,180,121,0.08)]">
                    虛歲 {calc.currentAge} 歲
                  </span>
                </div>
                <p className="text-xs stone-muted mt-0.5 truncate">
                  {activeProfile.date} {activeProfile.time} ・ {calc.city.name} ({calc.city.lon}°E) ・ {activeProfile.gender === 'M' ? '男' : '女'} ・ 農曆 {calc.lunarLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setShowInput((v) => !v)} className="ghost-btn text-xs px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer">
                <Pencil className="w-3.5 h-3.5" />
                {showInput ? '收合生辰' : '修改生辰'}
              </button>
              <button type="button" onClick={handleSaveAsNew} className="gold-btn text-xs px-3 py-1.5 rounded-md cursor-pointer">
                儲存新檔
              </button>
            </div>
          </div>

          {showInput && (
            <form onSubmit={handleFormSubmit} className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs bg-[rgba(6,12,10,0.6)]">
              <label className="lg:col-span-2 space-y-1">
                <span className="stone-muted block">命盤名稱／稱呼</span>
                <input
                  value={formDraft.name}
                  onChange={(e) => setFormDraft((d) => ({ ...d, name: e.target.value }))}
                  className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  placeholder="例如：王董｜合夥評估"
                />
              </label>
              <label className="space-y-1">
                <span className="stone-muted block">國曆出生日期</span>
                <input
                  type="date"
                  value={formDraft.date}
                  onChange={(e) => setFormDraft((d) => ({ ...d, date: e.target.value }))}
                  className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  required
                />
              </label>
              <label className="space-y-1">
                <span className="stone-muted block">出生時間</span>
                <input
                  type="time"
                  value={formDraft.time}
                  onChange={(e) => setFormDraft((d) => ({ ...d, time: e.target.value }))}
                  className="surface-input w-full px-3 py-2 rounded-md text-xs"
                  required
                />
              </label>
              <label className="space-y-1">
                <span className="stone-muted block">出生城市（真太陽時）</span>
                <select
                  value={formDraft.city}
                  onChange={(e) => setFormDraft((d) => ({ ...d, city: e.target.value }))}
                  className="surface-input w-full px-3 py-2 rounded-md text-xs"
                >
                  {Object.entries(CITIES).map(([k, c]) => (
                    <option key={k} value={k}>{c.name} ({c.lon}°E)</option>
                  ))}
                </select>
              </label>
              <div className="space-y-1">
                <span className="stone-muted block">性別</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[['M', '男'], ['F', '女']].map(([val, label]) => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setFormDraft((d) => ({ ...d, gender: val }))}
                      className={`py-2 rounded-md border text-xs transition cursor-pointer ${
                        formDraft.gender === val ? 'bg-[#D6B479] border-[#D6B479] text-[#09110E] font-semibold' : 'border-[rgba(198,162,104,0.28)] text-[rgba(244,241,234,0.8)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-6 flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowInput(false)} className="ghost-btn px-4 py-2 rounded-md cursor-pointer">取消</button>
                <button type="submit" className="gold-btn px-5 py-2 rounded-md cursor-pointer">套用並排盤</button>
              </div>
            </form>
          )}
        </section>

        {/* Desktop Tabs */}
        <nav className="hidden md:flex items-center border-b border-[rgba(198,162,104,0.2)] gap-1 overflow-x-auto whitespace-nowrap">
          {[
            ['bazi', '八字四柱', '格局・喜用・沖合'],
            ['ziwei', '紫微斗數', '30星・大限・飛化'],
            ['astro', '西洋占星', '四軸・相位・宮主'],
            ['synthesis', '三盤決策座標', '深度簡報'],
          ].map(([key, zh, sub]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAppState((s) => ({ ...s, tab: key }))}
              className={`px-4 py-2.5 text-sm border-b-2 transition flex items-center gap-2 cursor-pointer ${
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

        {/* =======================================================
            PANEL 1: 八字四柱（完整藏干十神・十二長生・喜用神・刑沖合害・互動大運流年）
            ======================================================= */}
        {appState.tab === 'bazi' && (
          <section className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 surface-card rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-tc text-lg text-[#F4F1EA]">八字四柱全盤</h2>
                    <p className="text-xs stone-muted">真太陽時＋精確節氣・含完整藏干十神、十二長生（星運／自坐）、納音與旬空</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="px-2.5 py-1 rounded-full border border-[rgba(214,180,121,0.35)] bg-[rgba(214,180,121,0.08)] text-[#E2C38E]">
                      日主：{STEMS[calc.dStem]}{EL_ZH[STEM_EL[calc.dStem]]}
                    </span>
                    <span className="px-2.5 py-1 rounded-full border border-[rgba(125,211,165,0.35)] bg-[rgba(125,211,165,0.08)] text-[#7DD3A5]">
                      {calc.patternName}
                    </span>
                  </div>
                </div>

                {/* 4 Pillars Grid (zero truncation on hidden stems!) */}
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {calc.pillars.map((p) => {
                    const sEl = STEM_EL[p.stem];
                    const bEl = BRANCH_EL[p.branch];
                    const isDay = p.key === 'day';
                    return (
                      <div
                        key={p.key}
                        className={`rounded-lg p-2 sm:p-3 text-center flex flex-col justify-between gap-2 border ${
                          isDay ? 'border-[#D6B479] bg-[rgba(214,180,121,0.1)]' : 'border-[rgba(198,162,104,0.2)] bg-[rgba(8,16,13,0.75)]'
                        }`}
                      >
                        <div className={`text-xs ${isDay ? 'text-[#E2C38E] font-medium' : 'stone-muted'}`}>{p.label}</div>
                        <div className="text-xs px-1.5 py-0.5 rounded bg-[rgba(244,241,234,0.07)] text-[rgba(244,241,234,0.88)] mx-auto">{p.tenGod}</div>
                        <div className="space-y-1.5 py-0.5">
                          <div className={`el-${sEl} border rounded-md py-1.5 font-serif-tc text-xl sm:text-2xl leading-none`}>{STEMS[p.stem]}</div>
                          <div className={`el-${bEl} border rounded-md py-1.5 font-serif-tc text-xl sm:text-2xl leading-none`}>{BRANCHES[p.branch]}</div>
                        </div>

                        {/* Complete Hidden Stems + Ten Gods */}
                        <div className="space-y-0.5 pt-1 border-t border-[rgba(198,162,104,0.14)] text-[11px] leading-tight">
                          {p.hidden.map((h) => (
                            <div key={h.stem} className="flex items-center justify-center gap-1">
                              <span style={{ color: EL_COLOR[h.el] }}>{h.char}</span>
                              <span className="stone-muted">{h.tenGod}</span>
                            </div>
                          ))}
                        </div>

                        {/* 十二長生 + 納音 + 空亡 */}
                        <div className="pt-1 border-t border-[rgba(198,162,104,0.12)] space-y-0.5 text-[11px]">
                          <div className="text-[#E2C38E]">星運：{p.lifeStage}</div>
                          <div className="text-[rgba(244,241,234,0.58)] truncate">{p.naYin}・空{p.kong}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Day Master Archetype Card */}
                <div className="surface-card-soft rounded-lg p-3.5 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-serif-tc text-sm text-[#E2C38E]">
                      日主原型：{STEMS[calc.dStem]}{EL_ZH[STEM_EL[calc.dStem]]} — {calc.dmProfile.title}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[rgba(125,211,165,0.12)] text-[#7DD3A5]">
                      {calc.isInSeason ? '月令得令' : '月令休囚'}・得助比 {Math.round(calc.supportRatio * 100)}%
                    </span>
                  </div>
                  <p className="text-[rgba(244,241,234,0.86)] leading-relaxed">{calc.dmProfile.traits}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[12px]">
                    <div className="rounded bg-[rgba(242,156,121,0.08)] border border-[rgba(242,156,121,0.25)] px-2.5 py-1.5 text-[rgba(244,241,234,0.82)]">
                      <span className="text-[#F29C79] font-medium">決策盲點：</span>{calc.dmProfile.blindspot}
                    </div>
                    <div className="rounded bg-[rgba(125,211,165,0.08)] border border-[rgba(125,211,165,0.25)] px-2.5 py-1.5 text-[rgba(244,241,234,0.82)]">
                      <span className="text-[#7DD3A5] font-medium">互補合夥：</span>{calc.dmProfile.partner}
                    </div>
                  </div>
                </div>

                {/* Interactive DaYun (大運) with True Current Age Highlight + Live Detail Box */}
                <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="gold-muted tracking-wider">大運時間軸（點擊查看該步十年運策略）</span>
                    <span className="stone-muted">{calc.isForward ? '陽男陰女・順排' : '陰男陽女・逆排'}</span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {calc.luckPillars.map((lp, idx) => {
                      const isSel = idx === activeLuckIdx;
                      return (
                        <button
                          type="button"
                          key={lp.age + idx}
                          onClick={() => setSelectedLuckIdx(idx)}
                          className={`rounded-md p-2 text-center border transition cursor-pointer ${
                            isSel
                              ? 'border-[#D6B479] bg-[rgba(214,180,121,0.18)]'
                              : lp.isCurrent
                                ? 'border-[#7DD3A5]/60 bg-[rgba(125,211,165,0.08)]'
                                : 'border-[rgba(198,162,104,0.18)] bg-[rgba(8,16,13,0.65)] hover:border-[rgba(198,162,104,0.45)]'
                          }`}
                        >
                          <div className="text-[11px] stone-muted flex items-center justify-center gap-0.5">
                            <span>{lp.age}</span>
                            {lp.isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-[#7DD3A5]" title="目前大運" />}
                          </div>
                          <div className="font-serif-tc text-sm mt-0.5 text-[#F4F1EA]">{lp.gz}</div>
                          <div className="text-[11px] text-[#C6A268]">{lp.tenGod}</div>
                        </button>
                      );
                    })}
                  </div>
                  {activeLuck && (
                    <div className="surface-card-soft rounded-lg p-3 text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#E2C38E]">
                          {activeLuck.gz} 大運（{activeLuck.age} 起・{activeLuck.yearSpan}）{activeLuck.isCurrent ? ' · 目前當運' : ''}
                        </span>
                        <span className="text-[11px] stone-muted">十神：{activeLuck.tenGod} ｜ 星運：{activeLuck.lifeStage}</span>
                      </div>
                      <p className="text-[rgba(244,241,234,0.84)] leading-relaxed">{activeLuck.summary}</p>
                      {activeLuck.interactions.length > 0 && (
                        <p className="text-[#8ABBE8] text-[12px]">原局引動：{activeLuck.interactions.join('；')}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Five Elements + 喜用神／忌神／開運方位賽道 */}
              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-4 flex flex-col">
                <div>
                  <h3 className="font-serif-tc text-base text-[#F4F1EA]">五行能量與喜用神</h3>
                  <p className="text-xs stone-muted mt-0.5">含月令加重、天干地支與藏干權重</p>
                </div>
                <div className="space-y-2.5">
                  {['wood', 'fire', 'earth', 'metal', 'water'].map((el) => {
                    const pct = Math.round((calc.elCounts[el] / calc.elTotal) * 100);
                    const isFav = calc.favorableEls.includes(el);
                    const isUnfav = calc.unfavorableEl === el;
                    return (
                      <div key={el} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium flex items-center gap-1.5" style={{ color: EL_COLOR[el] }}>
                            <span>{EL_ZH[el]}</span>
                            {isFav && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[rgba(125,211,165,0.16)] text-[#7DD3A5]">喜用</span>}
                            {isUnfav && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[rgba(242,156,121,0.16)] text-[#F29C79]">宜節制</span>}
                          </span>
                          <span className="stone-muted tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[rgba(244,241,234,0.08)] overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(4, pct)}%`, background: EL_COLOR[el] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-[rgba(198,162,104,0.16)] space-y-2.5 text-xs flex-1">
                  <div className="flex items-center justify-between">
                    <span className="gold-muted">身強弱判定</span>
                    <span className="font-medium text-[#7DD3A5]">{calc.strength}</span>
                  </div>
                  <div className="surface-card-soft rounded-lg p-3 space-y-2">
                    <div className="text-[#E2C38E] font-medium">
                      首要喜用：{calc.favorableEls.map((e) => EL_ZH[e]).join('、')} ｜ 宜控忌神：{EL_ZH[calc.unfavorableEl]}
                    </div>
                    <div className="space-y-1 text-[12px] text-[rgba(244,241,234,0.82)] leading-relaxed">
                      <div><span className="gold-muted">有利方位：</span>{ELEMENT_STRATEGY[calc.favorableEls[0]].dir}</div>
                      <div><span className="gold-muted">開運色系：</span>{ELEMENT_STRATEGY[calc.favorableEls[0]].colors}</div>
                      <div><span className="gold-muted">適配賽道：</span>{ELEMENT_STRATEGY[calc.favorableEls[0]].industries}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 原局刑沖合害 + 互動流年 + 神煞 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-tc text-base text-[#F4F1EA]">原局刑沖合害</h3>
                    <p className="text-xs stone-muted mt-0.5">四柱地支結構互動偵測</p>
                  </div>
                  <span className="text-xs stone-muted">{calc.branchRelations.length} 組</span>
                </div>
                <div className="space-y-2">
                  {calc.branchRelations.length > 0 ? (
                    calc.branchRelations.map((r, idx) => (
                      <div key={idx} className={`rounded-lg p-2.5 border space-y-1 ${toneCls[r.tone]}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{r.name}</span>
                          <span className="text-[11px] opacity-80">{r.pair}</span>
                        </div>
                        <p className="text-[12px] text-[rgba(244,241,234,0.78)] leading-snug">{r.desc}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs stone-muted py-2">四柱地支結構平穩，無顯著刑沖合害，遇大運流年引動時變化較明確。</p>
                  )}
                </div>
              </div>

              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-tc text-base text-[#F4F1EA]">流年節奏（2025–2030）</h3>
                    <p className="text-xs stone-muted mt-0.5">點擊年份檢視該年十神與沖合策略</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-[rgba(214,180,121,0.14)] text-[#E2C38E]">2026 丙午</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {calc.annualPillars.map((ap) => {
                    const isSel = ap.year === selectedAnnualYear;
                    return (
                      <button
                        type="button"
                        key={ap.year}
                        onClick={() => setSelectedAnnualYear(ap.year)}
                        className={`rounded-lg p-2 text-center border transition cursor-pointer ${
                          isSel
                            ? 'border-[#D6B479] bg-[rgba(214,180,121,0.18)]'
                            : ap.isCurrent
                              ? 'border-[#7DD3A5]/60 bg-[rgba(125,211,165,0.08)]'
                              : 'border-[rgba(198,162,104,0.18)] bg-[rgba(8,16,13,0.65)] hover:border-[rgba(198,162,104,0.45)]'
                        }`}
                      >
                        <div className={`text-[12px] ${isSel ? 'text-[#E2C38E] font-medium' : 'stone-muted'}`}>{ap.year}</div>
                        <div className="font-serif-tc text-base text-[#F4F1EA] mt-0.5">{ap.gz}</div>
                        <div className={`text-[11px] mt-0.5 ${ap.elFav ? 'text-[#7DD3A5]' : 'stone-muted'}`}>{ap.tenGod}</div>
                      </button>
                    );
                  })}
                </div>
                {activeAnnual && (
                  <div className="surface-card-soft rounded-lg p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[#E2C38E] font-medium">
                      <span>{activeAnnual.year} {activeAnnual.gz}年（{activeAnnual.tenGod}）</span>
                      <span className="text-[11px] stone-muted">星運：{activeAnnual.lifeStage}</span>
                    </div>
                    <p className="text-[rgba(244,241,234,0.82)] leading-relaxed">{activeAnnual.summary}</p>
                    {activeAnnual.interactions.length > 0 && (
                      <p className="text-[#8ABBE8] text-[12px]">流年引動：{activeAnnual.interactions.join('；')}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-tc text-base text-[#F4F1EA]">關鍵神煞檢視</h3>
                    <p className="text-xs stone-muted mt-0.5">日干與年／日支三合對應</p>
                  </div>
                  <span className="text-xs stone-muted">命中 {calc.shenSha.length} 項</span>
                </div>
                <div className="space-y-2">
                  {calc.shenSha.length > 0 ? (
                    calc.shenSha.map((s) => (
                      <div key={s.name} className={`rounded-lg p-2.5 border space-y-1 ${toneCls[s.tone]}`}>
                        <div className="flex items-center justify-between gap-1 text-xs">
                          <span className="font-medium">{s.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-[rgba(7,13,11,0.45)] text-[11px]">{s.hits.join('・')}</span>
                        </div>
                        <p className="text-[12px] text-[rgba(244,241,234,0.76)] leading-snug">{s.desc}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs stone-muted py-2">本盤未命中內建常見神煞。</div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* =======================================================
            PANEL 2: 紫微斗數（32星・廟旺亮度・12宮大限・飛宮四化・格局辨識）
            ======================================================= */}
        {appState.tab === 'ziwei' && (
          <section className="space-y-4">
            {/* Detected Zi Wei Patterns Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {calc.zwPatterns.map((pat) => (
                <div key={pat.name} className={`rounded-xl p-3 border space-y-1 ${toneCls[pat.tone]}`}>
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{pat.name}</span>
                  </div>
                  <p className="text-[12px] text-[rgba(244,241,234,0.78)] leading-snug">{pat.desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <div className="xl:col-span-2 surface-card rounded-xl p-3 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div>
                    <h2 className="font-serif-tc text-lg text-[#F4F1EA]">紫微斗數完整命盤（30 核心星曜）</h2>
                    <p className="text-xs stone-muted">含 14 主星廟旺、六吉六煞、祿馬紅鸞、12 宮大限與飛宮四化</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="sh-lu px-1.5 py-0.5 rounded text-[11px]">祿</span>
                    <span className="sh-quan px-1.5 py-0.5 rounded text-[11px]">權</span>
                    <span className="sh-ke px-1.5 py-0.5 rounded text-[11px]">科</span>
                    <span className="sh-ji px-1.5 py-0.5 rounded text-[11px]">忌</span>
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
                              const bright = STAR_BRIGHTNESS[s]?.[pos.b];
                              return (
                                <div key={s} className="flex items-center flex-wrap text-xs font-medium text-[#E2C38E] leading-tight">
                                  <span>{s}</span>
                                  {bright && <span className="text-[10px] opacity-65 ml-0.5">{bright}</span>}
                                  {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded text-[10px] leading-tight ml-0.5`}>{sh}</span>}
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-[11px] text-[rgba(244,241,234,0.38)]">借對宮</div>
                          )}
                          <div className="flex flex-wrap gap-x-1 gap-y-0.5 pt-0.5">
                            {(pal.minorStars || []).map((s) => {
                              const sh = calc.siHuaMap[s];
                              const isSha = SHA_STARS.has(s);
                              const isAusp = AUSPICIOUS_STARS.has(s);
                              return (
                                <span
                                  key={s}
                                  className={`text-[10px] leading-tight inline-flex items-center ${
                                    isSha ? 'text-[#F29C79]' : isAusp ? 'text-[#7DD3A5]' : 'text-[rgba(244,241,234,0.68)]'
                                  }`}
                                >
                                  {s}
                                  {sh && <span className={`${SI_HUA_CLASS[sh]} px-0.5 rounded text-[9px] ml-0.5`}>{sh}</span>}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <div className="pt-1.5 border-t border-[rgba(198,162,104,0.12)] space-y-0.5">
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span className={pal.isCurrentDaXian ? 'text-[#7DD3A5] font-semibold' : 'stone-muted'}>
                              {pal.daXianLabel}{pal.isCurrentDaXian ? '·限' : ''}
                            </span>
                            <span className="stone-muted shrink-0">{STEMS[pal.stem]}{BRANCHES[pos.b]}</span>
                          </div>
                          <div className={`text-xs truncate ${pal.name === '命宮' ? 'text-[#7DD3A5] font-semibold' : 'text-[rgba(244,241,234,0.9)]'}`}>
                            {pal.name}{pal.isShen ? '·身' : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="zw-center space-y-1.5">
                    <div className="text-xs tracking-[0.16em] text-[#C6A268]">ARTHUR SOLARIS</div>
                    <div className="font-serif-tc text-base sm:text-lg text-[#F4F1EA]">{calc.wuxingJu}</div>
                    <div className="text-xs stone-muted">命：{BRANCHES[calc.mingBranch]} ・ 身：{BRANCHES[calc.shenBranch]}</div>
                    <div className="text-xs text-[#E2C38E]">{calc.lunarLabel}</div>
                    <div className="text-[11px] text-[#7DD3A5]">虛歲 {calc.currentAge} 歲・{calc.zwForward ? '順行大限' : '逆行大限'}</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] flex flex-wrap items-center gap-2 text-xs">
                  <span className="gold-muted mr-1">生年四化（{STEMS[calc.zwYearStem]}干）：</span>
                  {calc.siHuaLocations.map((item) => (
                    <button
                      type="button"
                      key={item.type + item.star}
                      onClick={() => setSelectedBranch(item.branch)}
                      className={`${SI_HUA_CLASS[item.type]} px-2 py-0.5 rounded-full text-xs flex items-center gap-1 hover:brightness-110 transition cursor-pointer`}
                    >
                      <span>{item.star}化{item.type}</span>
                      <span className="opacity-75">· {item.palace}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Palace Detail + Flying Si Hua + Aux Star Meanings */}
              <div className="surface-card rounded-xl p-4 sm:p-5 space-y-4 flex flex-col">
                <div className="flex items-start justify-between gap-2 border-b border-[rgba(198,162,104,0.16)] pb-3">
                  <div>
                    <div className="text-xs gold-muted tracking-wider">
                      目前檢視宮位 ・ 大限 {activePal.daXianLabel} 歲{activePal.isCurrentDaXian ? '（本限）' : ''}
                    </div>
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
                    const bright = STAR_BRIGHTNESS[s]?.[activePal.stars.length > 0 ? activePal.branch : oppPal.branch];
                    return (
                      <span key={s} className="text-xs px-2.5 py-1 rounded-full border border-[rgba(214,180,121,0.4)] bg-[rgba(214,180,121,0.1)] text-[#E2C38E] flex items-center">
                        {starBadgePrefix}{s}{bright ? `(${bright})` : ''}
                        {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded ml-1`}>化{sh}</span>}
                      </span>
                    );
                  })}
                  {(activePal.minorStars || []).map((s) => {
                    const sh = calc.siHuaMap[s];
                    const isSha = SHA_STARS.has(s);
                    return (
                      <span
                        key={s}
                        className={`text-xs px-2.5 py-1 rounded-full border flex items-center ${
                          isSha
                            ? 'border-[rgba(242,156,121,0.4)] bg-[rgba(242,156,121,0.1)] text-[#F29C79]'
                            : 'border-[rgba(125,211,165,0.3)] bg-[rgba(125,211,165,0.08)] text-[#7DD3A5]'
                        }`}
                      >
                        {s}
                        {sh && <span className={`${SI_HUA_CLASS[sh]} px-1 rounded ml-1`}>化{sh}</span>}
                      </span>
                    );
                  })}
                </div>

                {/* Flying Si Hua (宮干飛星四化) */}
                <div className="surface-card-soft rounded-lg p-3 space-y-2 text-xs">
                  <div className="gold-muted font-medium">
                    飛宮四化（{activePal.name}「{STEMS[activePal.stem]}」干飛出）
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {flyingSiHua.map((f) => (
                      <button
                        type="button"
                        key={f.type}
                        onClick={() => setSelectedBranch(f.targetBranch)}
                        className="text-left rounded px-2 py-1.5 bg-[rgba(7,13,11,0.55)] border border-[rgba(198,162,104,0.16)] hover:border-[#D6B479] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-1">
                          <span className={`${SI_HUA_CLASS[f.type]} px-1 rounded text-[10px]`}>化{f.type}</span>
                          <span className="text-[#F4F1EA]">{f.star}</span>
                        </div>
                        <div className="text-[11px] stone-muted mt-0.5">
                          {f.isSelf ? `自化${f.type}（本宮）` : `入${f.targetPalace}`}
                          {f.clashPalace && !f.isSelf ? `・沖${f.clashPalace}` : ''}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Core Interpretation + Aux Star Breakdown */}
                <div className="surface-card-soft rounded-lg p-3.5 space-y-2 flex-1 text-xs">
                  <div className="font-medium text-[#E2C38E]">主星與輔星決策解讀</div>
                  <p className="leading-relaxed text-[rgba(244,241,234,0.86)]">
                    {PALACE_TIPS[activePal.name] || ''} {primaryStar ? STAR_INFO[primaryStar] : '空宮重視對宮借力與環境塑造。'}
                    {palaceSiHuaHits.length > 0 ? ` 【生年四化】${palaceSiHuaHits.join('；')}。` : ''}
                  </p>
                  {activePal.minorStars.length > 0 && (
                    <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] space-y-1">
                      {activePal.minorStars.map((ms) => (
                        <div key={ms} className="text-[12px] text-[rgba(244,241,234,0.78)] leading-snug">
                          <span className={SHA_STARS.has(ms) ? 'text-[#F29C79] font-medium' : 'text-[#7DD3A5] font-medium'}>{ms}：</span>
                          {AUX_STAR_INFO[ms] || '輔佐星曜。'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Triad Links */}
                <div className="space-y-1.5 text-xs">
                  <div className="gold-muted">三方四正連動</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ['對宮', (effectiveBranch + 6) % 12],
                      ['三合', (effectiveBranch + 4) % 12],
                      ['三合', (effectiveBranch + 8) % 12],
                    ].map(([role, b]) => (
                      <button
                        type="button"
                        key={role + b}
                        onClick={() => setSelectedBranch(b)}
                        className="text-xs px-2 py-1 rounded border border-[rgba(125,211,165,0.35)] bg-[rgba(125,211,165,0.08)] text-[#7DD3A5] hover:bg-[rgba(125,211,165,0.18)] transition cursor-pointer"
                      >
                        {role}：{calc.palacesByBranch[b].name}（{BRANCHES[b]}）
                      </button>
                    ))}
                  </div>
                </div>

                {(isAdvisor || (appState.role === 'vip' && hasVipAccess)) && (
                  <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] space-y-2">
                    <label className="block text-xs gold-muted">顧問宮位批註</label>
                    <textarea
                      rows={2}
                      readOnly={!isAdvisor}
                      value={(activeProfile.palaceNotes && activeProfile.palaceNotes[activePal.name]) || ''}
                      onChange={(e) =>
                        updateProfileField({
                          palaceNotes: { ...(activeProfile.palaceNotes || {}), [activePal.name]: e.target.value },
                        })
                      }
                      className="surface-input w-full px-3 py-2 rounded-md text-xs"
                      placeholder="記錄此宮位對客戶商業決策的影響…"
                    />
                    {isAdvisor && (
                      <button type="button" onClick={() => notify(`已儲存「${activePal.name}」批註`)} className="ghost-btn text-xs px-3 py-1.5 rounded-md w-full cursor-pointer">
                        儲存此宮位批註
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* =======================================================
            PANEL 3: 西洋占星（四軸 ASC/MC・北交點・元素模式・相位商業解讀）
            ======================================================= */}
        {appState.tab === 'astro' && (
          <section className="space-y-4">
            {/* Big Three + MC + North Node Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: '太陽 Sun（外在使命）', val: `${sun.sign.sym} ${sun.sign.name} 第${sun.house}宮`, desc: sun.sign.trait, tone: 'text-[#E2C38E]' },
                { label: '月亮 Moon（情緒安全感）', val: `${moon.sign.sym} ${moon.sign.name} 第${moon.house}宮`, desc: moon.sign.trait, tone: 'text-[#7DD3A5]' },
                { label: '上升 ASC × 天頂 MC', val: `${ascSign.sym} ${ascSign.name} ／ MC ${astro.mcSign.name}`, desc: `談判氣場偏向「${ascSign.trait.split('、')[0]}」，事業最高聲望指向「${astro.mcSign.trait.split('、')[0]}」`, tone: 'text-[#8ABBE8]' },
              ].map((card) => (
                <div key={card.label} className="surface-card rounded-xl p-3.5 space-y-1 text-xs">
                  <div className="stone-muted">{card.label}</div>
                  <div className={`font-serif-tc text-base ${card.tone}`}>{card.val}</div>
                  <p className="text-[12px] text-[rgba(244,241,234,0.78)] leading-snug">{card.desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 surface-card rounded-xl p-4 flex flex-col items-center justify-center space-y-3">
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-tc text-lg text-[#F4F1EA]">西洋占星本命星盤</h2>
                    <p className="text-xs stone-muted">整宮制・含十曜、四軸（ASC/MC）與北交點 ☊</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="px-2 py-0.5 rounded-full border border-[rgba(138,187,232,0.35)] bg-[rgba(138,187,232,0.08)] text-[#8ABBE8]">
                      ASC {ascSign.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full border border-[rgba(214,180,121,0.35)] bg-[rgba(214,180,121,0.08)] text-[#E2C38E]">
                      ☊ {astro.northNode.sign.name} {astro.northNode.house}宮
                    </span>
                  </div>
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

                    {/* ASC-DSC Axis & MC-IC Axis */}
                    <line x1={cx - rSign} y1={cy} x2={cx + rSign} y2={cy} stroke="rgba(138,187,232,0.38)" strokeWidth="1" strokeDasharray="3 3" />
                    {(() => {
                      const mcA = angleForLon(astro.mc);
                      const icA = angleForLon(astro.ic);
                      const nnA = angleForLon(astro.northNode.lon);
                      return (
                        <g>
                          <line x1={cx + rSign * Math.cos(mcA)} y1={cy + rSign * Math.sin(mcA)} x2={cx + rSign * Math.cos(icA)} y2={cy + rSign * Math.sin(icA)} stroke="rgba(214,180,121,0.35)" strokeWidth="1" strokeDasharray="3 3" />
                          <text x={cx + (rSign - 10) * Math.cos(mcA)} y={cy + (rSign - 10) * Math.sin(mcA)} fill="#E2C38E" fontSize="10" textAnchor="middle" dominantBaseline="central">MC</text>
                          <text x={cx + (rHouse - 10) * Math.cos(nnA)} y={cy + (rHouse - 10) * Math.sin(nnA)} fill="#7DD3A5" fontSize="11" textAnchor="middle" dominantBaseline="central">☊</text>
                        </g>
                      );
                    })()}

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

                {/* Element & Modality Distribution */}
                <div className="w-full pt-2 border-t border-[rgba(198,162,104,0.14)] grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="gold-muted text-[11px]">四元素分佈</div>
                    {['fire', 'earth', 'metal', 'water'].map((el) => {
                      const pct = Math.round((astro.elDist[el] / elDistTotal) * 100);
                      return (
                        <div key={el} className="flex items-center gap-2">
                          <span className="w-8 shrink-0" style={{ color: EL_COLOR[el] }}>{ZODIAC_EL_LABEL[el]}</span>
                          <div className="flex-1 h-1.5 rounded-full bg-[rgba(244,241,234,0.08)] overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${Math.max(4, pct)}%`, background: EL_COLOR[el] }} />
                          </div>
                          <span className="w-7 text-right stone-muted tabular-nums">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="space-y-1.5">
                    <div className="gold-muted text-[11px]">三模式節奏</div>
                    {['cardinal', 'fixed', 'mutable'].map((md) => {
                      const pct = Math.round((astro.modeDist[md] / modeDistTotal) * 100);
                      return (
                        <div key={md} className="flex items-center gap-2">
                          <span className="w-8 shrink-0 text-[rgba(244,241,234,0.8)]">{ZODIAC_MODE_LABEL[md]}</span>
                          <div className="flex-1 h-1.5 rounded-full bg-[rgba(244,241,234,0.08)] overflow-hidden">
                            <div className="h-full rounded-full bg-[#C6A268]" style={{ width: `${Math.max(4, pct)}%` }} />
                          </div>
                          <span className="w-7 text-right stone-muted tabular-nums">{pct}%</span>
                        </div>
                      );
                    })}
                    <div className="text-[11px] stone-muted pt-0.5">北交點：{astro.northNode.sign.name}第{astro.northNode.house}宮（{HOUSE_TOPICS[astro.northNode.house - 1]}）</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="surface-card rounded-xl p-4 space-y-3">
                  <h3 className="font-serif-tc text-base text-[#F4F1EA]">主要星體落點（點擊看相位深度解讀）</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[rgba(198,162,104,0.2)] text-[rgba(244,241,234,0.58)]">
                          <th className="py-2 pr-2 font-normal">星體</th>
                          <th className="py-2 pr-2 font-normal">星座 / 度數</th>
                          <th className="py-2 pr-2 font-normal">宮位主題</th>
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
                              <td className="py-2 pr-2 stone-muted">第{pl.house}宮・{HOUSE_TOPICS[pl.house - 1]}</td>
                              <td className="py-2">
                                <span className="px-1.5 py-0.5 rounded text-[11px]" style={{ color: EL_COLOR[pl.sign.el], background: 'rgba(244,241,234,0.05)' }}>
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

                {/* Planet + Aspect Plain-Language Insights */}
                <div className="surface-card rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif-tc text-base text-[#E2C38E]">
                      {focusPl.sym} {focusPl.name} — {focusPl.sign.name} 第 {focusPl.house} 宮（{HOUSE_TOPICS[focusPl.house - 1]}）
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded bg-[rgba(214,180,121,0.14)] text-[#E2C38E]">{focusPl.tag}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.85)]">
                    {focusPl.desc} 落入「{focusPl.sign.name}」展現「{focusPl.sign.trait}」特質，將能量聚焦於第 {focusPl.house} 宮「{HOUSE_TOPICS[focusPl.house - 1]}」領域。
                  </p>
                  <div className="pt-2 border-t border-[rgba(198,162,104,0.14)] space-y-2">
                    <div className="text-xs gold-muted">關聯相位白話解讀（{relAspects.length} 組）</div>
                    {relAspects.length > 0 ? (
                      relAspects.map((asp, idx) => {
                        const other = asp.a.id === focusPl.id ? asp.b : asp.a;
                        return (
                          <div key={idx} className="rounded-lg p-2.5 border text-xs space-y-1" style={{ borderColor: `${asp.color}44`, background: `${asp.color}0E` }}>
                            <div className="font-medium" style={{ color: asp.color }}>
                              {focusPl.name} {asp.name} {other.name}（{asp.diff}°）
                            </div>
                            <p className="text-[12px] text-[rgba(244,241,234,0.82)] leading-snug">{asp.insight}</p>
                          </div>
                        );
                      })
                    ) : (
                      <span className="text-xs stone-muted">此星體無強烈主要相位，能量展現偏向獨立自主。</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="font-serif-tc text-base text-[#F4F1EA]">十二宮宮主星與飛宮（含現代／傳統守護）</h3>
                <p className="text-xs stone-muted mt-0.5">點擊任一宮位，同步高亮上方星盤中的宮主星與相位</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {astro.houseRulers.map((hr) => {
                  const isSel = hr.ruler?.id === selectedPlanetId;
                  return (
                    <button
                      type="button"
                      key={hr.house}
                      onClick={() => hr.ruler && setSelectedPlanetId(hr.ruler.id)}
                      className={`text-left rounded-lg p-2.5 border transition cursor-pointer ${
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

        {/* =======================================================
            PANEL 4: 三盤決策座標（真實交叉演算法 + VIP 行動路線圖）
            ======================================================= */}
        {appState.tab === 'synthesis' && (
          <section className="surface-card rounded-xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(198,162,104,0.16)] pb-4">
              <div>
                <div className="text-xs tracking-[0.16em] text-[#C6A268]">ARTHUR SOLARIS ・ TRI-SYSTEM STRATEGIC BRIEF</div>
                <h2 className="font-serif-tc text-xl text-[#F4F1EA] mt-1">三盤交叉印證與決策座標</h2>
                <p className="text-xs stone-muted mt-1">真實交叉計算「八字喜用＆大運 × 紫微星系＆四化 × 占星相位＆宮主星」</p>
              </div>
              {hasVipAccess && (
                <button type="button" onClick={() => window.print()} className="gold-btn text-xs px-3.5 py-2 rounded-md flex items-center gap-1.5 cursor-pointer">
                  <FileText className="w-3.5 h-3.5" />
                  列印／匯出 PDF
                </button>
              )}
            </div>

            {/* 4 Genuine Cross-System Scores */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {calc.synthesisMetrics.map((m) => (
                <div key={m.label} className="surface-card-soft rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="gold-muted">{m.label}</span>
                    <span className="font-serif-tc text-lg text-[#F4F1EA] tabular-nums">{m.score}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[rgba(244,241,234,0.08)] overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#C6A268] to-[#7DD3A5]" style={{ width: `${m.score}%` }} />
                  </div>
                  <div className="text-[11px] stone-muted">{m.note}</div>
                </div>
              ))}
            </div>

            {/* 3 Deep Cross-System Diagnostic Pillars */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="surface-card-soft rounded-xl p-4 space-y-2">
                <div className="text-xs tracking-wider text-[#E2C38E] font-medium">01｜天賦定位與商業角色</div>
                <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.85)]">{calc.synthesisReport.rolePositioning}</p>
              </div>
              <div className="surface-card-soft rounded-xl p-4 space-y-2">
                <div className="text-xs tracking-wider text-[#7DD3A5] font-medium">02｜2026 流年進退節奏</div>
                <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.85)]">{calc.synthesisReport.timingStrategy}</p>
              </div>
              <div className="surface-card-soft rounded-xl p-4 space-y-2">
                <div className="text-xs tracking-wider text-[#F29C79] font-medium">03｜風險盲點與合夥防線</div>
                <p className="text-xs leading-relaxed text-[rgba(244,241,234,0.85)]">{calc.synthesisReport.riskDefense}</p>
              </div>
            </div>

            {/* VIP Exclusive Q1–Q4 Action Roadmap */}
            <div className="surface-card-soft rounded-xl p-4 space-y-3 border border-[rgba(214,180,121,0.28)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#E2C38E]" />
                  <h3 className="font-serif-tc text-sm text-[#F4F1EA]">VIP 專屬｜2026 四季行動路線圖（Q1–Q4）</h3>
                </div>
                <span className="text-xs text-[#E2C38E]">{hasVipAccess ? '已解鎖' : 'VIP 會員限定'}</span>
              </div>

              {hasVipAccess ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {calc.synthesisReport.vipRoadmap.map((step) => (
                    <div key={step.q} className="rounded-lg p-3 bg-[rgba(7,13,11,0.65)] border border-[rgba(198,162,104,0.2)] space-y-1.5">
                      <div className="text-xs font-semibold text-[#E2C38E]">{step.q}</div>
                      <p className="text-[12px] text-[rgba(244,241,234,0.82)] leading-relaxed">{step.focus}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg p-4 bg-[rgba(7,13,11,0.6)] border border-dashed border-[rgba(198,162,104,0.3)] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="stone-muted">
                    開通 VIP 會員後可檢視完整四季時機部署、奇門盤局切入建議與主理人一對一批註。
                  </span>
                  <div className="flex gap-2">
                    {!fbUser && (
                      <button type="button" onClick={handleGoogleSignIn} className="gold-btn px-3 py-1.5 rounded-md cursor-pointer">
                        Google 登入驗證
                      </button>
                    )}
                    <a
                      href="https://arthur-solaris.com/#application"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ghost-btn px-3 py-1.5 rounded-md"
                    >
                      申請 VIP 諮詢
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Advisor Memo (Editable only by Principal, Visible to VIP & Principal) */}
            {(isAdvisor || hasVipAccess) && (
              <div className="surface-card-soft rounded-xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif-tc text-sm text-[#F4F1EA]">
                    {isAdvisor ? '主理人戰略批註（自動雲端同步）' : '顧問專屬批註'}
                  </h3>
                  <span className="text-xs stone-muted">{cloudSynced ? '已同步至雲端' : '本機保存'}</span>
                </div>
                <textarea
                  rows={3}
                  readOnly={!isAdvisor}
                  value={activeProfile.execMemo || ''}
                  onChange={(e) => updateProfileField({ execMemo: e.target.value })}
                  className="surface-input w-full px-3 py-2 rounded-md text-xs leading-relaxed"
                  placeholder="填寫給客戶的進退座標、時機提醒或風險對沖建議…"
                />
                {isAdvisor && (
                  <div className="flex justify-end">
                    <button type="button" onClick={() => notify('已更新三盤決策批註')} className="ghost-btn text-xs px-3.5 py-1.5 rounded-md cursor-pointer">
                      儲存決策批註
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
          </>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      {!isVipLocked && (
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
                type="button"
                key={key}
                onClick={() => {
                  setAppState((s) => ({ ...s, tab: key }));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-0.5 text-xs transition cursor-pointer ${
                  act ? 'text-[#E2C38E]' : 'text-[rgba(244,241,234,0.55)]'
                }`}
              >
                <span className="font-serif-tc text-base leading-none">{ch}</span>
                <span>{label}</span>
                {act && <span className="w-1 h-1 rounded-full bg-[#D6B479]" />}
              </button>
            );
          })}
        </div>
      </nav>
      )}

      {/* Profiles Modal */}
      {showProfiles && (
        <div onClick={() => setShowProfiles(false)} className="fixed inset-0 z-50 modal-backdrop modal-safe-pad flex items-center justify-center px-4">
          <div onClick={(e) => e.stopPropagation()} className="surface-card rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[rgba(198,162,104,0.18)] flex items-center justify-between">
              <div>
                <h3 className="font-serif-tc text-lg text-[#F4F1EA]">命盤檔案庫（{appState.profiles.length} / 30）</h3>
                <p className="text-xs stone-muted mt-0.5">
                  {fbUser ? `已綁定 ${fbUser.email} 雲端跨裝置同步` : '目前存於本機，登入 Google 即可跨裝置同步'}
                </p>
              </div>
              <button type="button" onClick={() => setShowProfiles(false)} className="ghost-btn text-xs px-2.5 py-1 rounded cursor-pointer">關閉</button>
            </div>
            <div className="p-4 space-y-2.5 overflow-y-auto">
              {appState.profiles.map((p) => {
                const isAct = p.id === activeProfile.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-lg p-3 border flex items-center justify-between gap-2 ${
                      isAct ? 'border-[#D6B479] bg-[rgba(214,180,121,0.12)]' : 'border-[rgba(198,162,104,0.2)] bg-[rgba(8,16,13,0.75)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setAppState((s) => ({ ...s, activeId: p.id }));
                        setShowProfiles(false);
                        notify(`已切換至「${p.name}」`);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="font-medium text-sm text-[#F4F1EA] truncate">{p.name}</div>
                      <div className="text-xs stone-muted mt-0.5">
                        {p.date} {p.time} ・ {(CITIES[p.city] || CITIES.taipei).name} ・ {p.gender === 'M' ? '男' : '女'}
                      </div>
                    </button>
                    <button type="button" onClick={() => handleDeleteProfile(p.id)} className="text-xs px-2 py-1 rounded border border-[rgba(242,156,121,0.3)] text-[#F29C79] hover:bg-[rgba(242,156,121,0.12)] cursor-pointer">
                      刪除
                    </button>
                  </div>
                );
              })}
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
                <img src="./icon.svg" alt="" className="w-10 h-10 rounded-lg" />
                <div>
                  <div className="text-xs tracking-[0.14em] text-[#C6A268]">INSTALL APP</div>
                  <h3 className="font-serif-tc text-lg text-[#F4F1EA]">安裝至手機主畫面</h3>
                </div>
              </div>
              <button type="button" onClick={() => setShowInstall(false)} className="ghost-btn text-xs px-2.5 py-1 rounded cursor-pointer">關閉</button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="surface-card-soft rounded-lg p-3 space-y-1">
                <div className="font-medium text-[#E2C38E]">iPhone / iPad（Safari）</div>
                <p className="stone-muted leading-relaxed">
                  1. 點擊底部工具列的「<strong>分享</strong>」圖示。<br />
                  2. 往下滑選擇「<strong>加入主畫面</strong>」→ 點右上角「新增」。
                </p>
              </div>
              <div className="surface-card-soft rounded-lg p-3 space-y-1">
                <div className="font-medium text-[#7DD3A5]">Android（Chrome）</div>
                <p className="stone-muted leading-relaxed">
                  1. 點擊右上角選單（⋮）。<br />
                  2. 選擇「<strong>安裝應用程式</strong>」或「加到主畫面」。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real Firebase Google Auth & Member Profile Modal */}
      {showAuth && (
        <div onClick={() => setShowAuth(false)} className="fixed inset-0 z-50 modal-backdrop modal-safe-pad flex items-center justify-center px-4">
          <div onClick={(e) => e.stopPropagation()} className="surface-card rounded-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs tracking-[0.14em] text-[#C6A268]">MEMBER ACCOUNT</div>
                <h3 className="font-serif-tc text-lg text-[#F4F1EA] mt-0.5">
                  {fbUser ? '會員帳號與雲端同步' : 'Google 會員登入'}
                </h3>
              </div>
              <button type="button" onClick={() => setShowAuth(false)} className="ghost-btn text-xs px-2.5 py-1 rounded cursor-pointer">關閉</button>
            </div>

            {!fbUser ? (
              <div className="space-y-3.5">
                <p className="text-xs leading-relaxed stone-muted">
                  目前為 <strong className="text-[#E2C38E]">客戶自助試用模式</strong>（資料暫存於本機）。
                  使用 Google 帳號登入後會自動帶入您的姓名與信箱，立即啟用：
                </p>
                <ul className="text-xs space-y-1.5 text-[rgba(244,241,234,0.82)] pl-1">
                  <li>・ 命盤檔案庫自動跨裝置雲端同步（手機／平板／電腦）</li>
                  <li>・ 驗證 VIP 會員資格並解鎖四季路線圖與顧問批註</li>
                  <li>・ 主理人帳號自動啟用「顧問工作台」與會員權限管理</li>
                </ul>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleSignIn}
                  className="gold-btn w-full py-2.5 rounded-md text-xs cursor-pointer"
                >
                  {authBusy ? '正在連結 Google 帳號…' : '使用 Google 帳號登入／加入會員'}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="surface-card-soft rounded-lg p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="gold-muted">會員身分</span>
                    <span className={isAdvisor || memberTier === 'vip' ? 'text-[#E2C38E] font-medium' : 'text-[#7DD3A5]'}>
                      {isAdvisor ? '主理人顧問（最高權限）' : memberTier === 'vip' ? 'VIP 會員' : '一般會員'}
                    </span>
                  </div>
                  <div className="text-sm text-[#F4F1EA] font-medium pt-0.5">{fbUser.email}</div>
                  <div className="stone-muted">已雲端同步 {appState.profiles.length} 筆命盤檔案</div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <label className="block stone-muted">顯示姓名（預設由 Google 帳號帶入，可修改）</label>
                  <div className="flex gap-2">
                    <input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      maxLength={100}
                      className="surface-input flex-1 px-3 py-2 rounded-md text-xs"
                      placeholder="輸入稱呼"
                    />
                    <button type="button" onClick={handleSaveDisplayName} className="ghost-btn px-3 py-2 rounded-md text-xs cursor-pointer">
                      儲存
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="ghost-btn w-full py-2 rounded-md text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  登出並回到自助試用模式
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
