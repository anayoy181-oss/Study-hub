import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Film,
  Flame,
  Home,
  Layers,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Trees,
  Type,
  User,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  AdSettings,
  LibraryPostItem,
  PlatformConfig,
  QuestionBankItem,
  UserProfile,
  VideoSummaryItem,
} from './types';
import { apiFetch, getAdminRestoreToken, getToken, setAdminRestoreToken, setToken } from './utils/api';
import { AvatarBadge } from './components/three/Avatar3D';
import { StudyHubLogo } from './components/StudyHubLogo';
import { StudyHubLanding } from './components/StudyHubLanding';
import { LandingAuthOnboarding } from './components/LandingAuthOnboarding';
import { MainWorkspaceTab, StudyHubHomeView } from './components/StudyHubHomeView';
import { HomeworkSolverView } from './components/HomeworkSolverView';
import { VideosStudioView } from './components/VideosStudioView';
import { BooksLibraryView } from './components/BooksLibraryView';
import { FocusTimerCam } from './components/FocusTimerCam';
import { FlashcardsView } from './components/FlashcardsView';
import { WorkspacePlannerView } from './components/WorkspacePlannerView';
import { CommunityView } from './components/CommunityView';
import { ExamsHubView } from './components/ExamsHubView';
import { AccountProfileView } from './components/AccountProfileView';
import { ZikoFloatingModal } from './components/ZikoFloatingModal';
import { AdminLoginView, AdminPanel, AdminSetupView } from './components/AdminPanel';
import { AdvertiserDashboardView, ParentDashboardView, TeacherDashboardView } from './components/RoleDashboards';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ToastProvider, useToast } from './components/ToastProvider';
import { isSoundMuted, playSoftClick, toggleSoundMute } from './utils/sound';

const DEFAULT_PLATFORM: PlatformConfig = {
  site_name: 'StudyHub',
  logo_url: '/logo.jpg',
  primary_color: '#6D28D9',
  accent_color: '#A3E635',
  success_color: '#10B981',
  danger_color: '#DC2626',
  canvas_color: '#F8F7FF',
  maintenance_mode: false,
  maintenance_message: 'المنصة في وضع الصيانة والتحديث حالياً — هنرجعلكم خلال دقايق بأقوى تجربة.',
  announcement_banner: '',
  monthly_prize_banner: '',
  apk_download_url: '',
};

const NAV_TABS: Array<{ id: MainWorkspaceTab; label: string; icon: any; shortDesc: string }> = [
  { id: 'home', label: 'الرئيسية', icon: Home, shortDesc: 'لوحة يومك وأهم أهدافك' },
  { id: 'ai_solver', label: 'حل الواجب OCR', icon: Brain, shortDesc: 'صوّر مسألتك أو حوّل درسك' },
  { id: 'videos', label: 'فيديوهاتي والمحاكاة', icon: Film, shortDesc: 'شروحات ومختبر فيزياء وكيمياء' },
  { id: 'books', label: 'مكتبتي والملخصات', icon: BookOpen, shortDesc: 'كتب PDF، استماع صوتي، ودمج صور' },
  { id: 'exams', label: 'الاختبارات والبنك', icon: ClipboardCheck, shortDesc: 'بنك +2000 سؤال وامتحان محاكي' },
  { id: 'focus_plus', label: 'مذاكرة بلس', icon: Trees, shortDesc: 'البومودورو، الفلاش كاردز، والجدول' },
  { id: 'community', label: 'المجتمع والترتيب', icon: Users, shortDesc: 'أسئلة الطلاب، كاهوت، والدوري' },
  { id: 'account', label: 'حسابي و VIP', icon: User, shortDesc: 'الشارات، الأمان، والتخصيص' },
];

const TOUR_STEPS = [
  {
    title: 'أهلاً بك في StudyHub — رفيقك للتفوق في تانية بكالوريا',
    desc: 'منصة مصرية ذكية مصممة لتجمع كل أدوات المذاكرة في مكان واحد بدون تشتت.',
    tab: 'home' as MainWorkspaceTab,
  },
  {
    title: '1. حل الواجب واستوديو الدروس (OCR)',
    desc: 'ارفع صورة المسألة أو صفحة الكتاب وهيتم استخراج النص، شرح الخطوات في 7 بوكسات، وتوليد قصة واختبار وفلاش كاردز تلقائياً.',
    tab: 'ai_solver' as MainWorkspaceTab,
  },
  {
    title: '2. مكتبة الكتب وأدوات الصوت و PDF',
    desc: 'ابحث بصوتك في الملخصات، اسمع الدرس بصوت عربي واضح، أو اجمع صور واجبك في ملف واحد للطباعة.',
    tab: 'books' as MainWorkspaceTab,
  },
  {
    title: '3. امتحانات شاملة وبنك +2,040 سؤال',
    desc: 'اتدرب على امتحانات بمؤقت وتحديد الأسئلة للمراجعة وتوقع نتيجتك الفوري، أو نافس صحابك في تحدي 60 ثانية.',
    tab: 'exams' as MainWorkspaceTab,
  },
  {
    title: '4. مذاكرة بلس، فلاش كاردز 3D، ودفتر الملاحظات',
    desc: 'حافظ على تركيزك ببومودورو الغابة 3D، راجع ببطاقات تقلب ثلاثية الأبعاد، ونظم جدولك الأسبوعي.',
    tab: 'focus_plus' as MainWorkspaceTab,
  },
];

function AppShell() {
  const { showToast } = useToast();
  const [routePath, setRoutePath] = useState<string>(() => window.location.pathname);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('studyhub_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const s = Number(localStorage.getItem('studyhub_font_scale'));
      return s === 0.92 || s === 1 || s === 1.1 ? s : 1;
    } catch {
      return 1;
    }
  });
  const [isAdminSetupDone, setIsAdminSetupDone] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [impersonatorId, setImpersonatorId] = useState<number | null>(null);
  const [platform, setPlatform] = useState<PlatformConfig>(DEFAULT_PLATFORM);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [readNotifIds, setReadNotifIds] = useState<number[]>([]);
  const [notifFilterUnread, setNotifFilterUnread] = useState(false);
  const [ads, setAds] = useState<AdSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<MainWorkspaceTab>('home');
  const [historyStack, setHistoryStack] = useState<MainWorkspaceTab[]>([]);
  const [focusSubTab, setFocusSubTab] = useState<'timer' | 'flashcards' | 'planner'>('timer');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [tourStepIdx, setTourStepIdx] = useState<number | null>(null);

  const [adminViewMode, setAdminViewMode] = useState<'admin' | 'student_preview'>('admin');
  const [zikoOpen, setZikoOpen] = useState(false);
  const [examsModalOpen, setExamsModalOpen] = useState(false);
  const [zikoContextReq, setZikoContextReq] = useState<{
    title: string;
    subject: string;
    prompt: string;
  } | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);

  // Global Cmd/Ctrl+K Search Modal
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdBooks, setCmdBooks] = useState<LibraryPostItem[]>([]);
  const [cmdVideos, setCmdVideos] = useState<VideoSummaryItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      try {
        localStorage.setItem('studyhub_theme', 'dark');
      } catch {
        // ignore
      }
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('studyhub_theme', 'light');
      } catch {
        // ignore
      }
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sh-font-scale', String(fontScale));
    try {
      localStorage.setItem('studyhub_font_scale', String(fontScale));
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setShowNotifs(false);
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!cmdOpen || cmdBooks.length > 0) return;
    Promise.all([
      apiFetch('/library/posts').catch(() => ({ posts: [] })),
      apiFetch('/videos/summaries').catch(() => ({ videos: [] })),
    ]).then(([b, v]) => {
      setCmdBooks(b.posts || []);
      setCmdVideos(v.videos || []);
    });
  }, [cmdOpen, cmdBooks.length]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  const cycleFontScale = () => {
    playSoftClick();
    const next = fontScale === 1 ? 1.1 : fontScale === 1.1 ? 0.92 : 1;
    setFontScale(next);
    showToast(next === 1.1 ? 'تكبير الخط (A+)' : next === 0.92 ? 'تصغير الخط (A-)' : 'حجم الخط الافتراضي (A)', 'info');
  };

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMute();
    setMuted(nextMuted);
    showToast(nextMuted ? 'تم كتم المؤثرات الصوتية' : 'تم تفعيل المؤثرات الصوتية', 'info');
  };

  const navigateUrl = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoutePath(path);
  };

  useEffect(() => {
    const onPop = () => setRoutePath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handlePlatformUpdated = (nextPlatform: PlatformConfig) => {
    const merged = { ...DEFAULT_PLATFORM, ...nextPlatform };
    if (merged.site_name.includes('ستادي هب') || merged.site_name.includes('يلا نذاكر')) {
      merged.site_name = 'StudyHub';
    }
    setPlatform(merged);
  };

  const loadSession = async () => {
    try {
      const [setupRes, platRes] = await Promise.all([
        apiFetch('/admin/setup-status').catch(() => null),
        apiFetch('/platform/config').catch(() => null),
      ]);
      if (setupRes) setIsAdminSetupDone(Boolean(setupRes.isSetupDone));
      if (platRes?.platform) {
        handlePlatformUpdated(platRes.platform);
      }
    } catch {
      // ignore
    }

    if (!getToken()) {
      setImpersonatorId(null);
      setLoading(false);
      return;
    }

    try {
      const me = await apiFetch('/me');
      setUser(me.user);
      setImpersonatorId(me.impersonatorId || null);
      setNotifications(me.notifications || []);
      setAds(me.ads || null);
      if (me.platform) handlePlatformUpdated(me.platform);
    } catch {
      setToken(null);
      setAdminRestoreToken(null);
      setImpersonatorId(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const handleAuthenticated = async (loggedUser: UserProfile) => {
    const staff = loggedUser.role === 'admin' || loggedUser.role === 'sub_admin';
    setUser(loggedUser);
    setActiveTab('home');
    setHistoryStack([]);
    setAdminViewMode('admin');
    navigateUrl(staff ? '/admin' : '/');
    await loadSession();
  };

  const handleImpersonateSuccess = async (targetUser: UserProfile) => {
    setUser(targetUser);
    setActiveTab('home');
    setHistoryStack([]);
    navigateUrl('/');
    await loadSession();
  };

  const handleExitImpersonation = async () => {
    playSoftClick();
    const restore = getAdminRestoreToken();
    if (restore) {
      setToken(restore);
      setAdminRestoreToken(null);
      setImpersonatorId(null);
      setActiveTab('home');
      setHistoryStack([]);
      setAdminViewMode('admin');
      await loadSession();
    } else {
      handleLogout();
    }
  };

  const handleLogout = () => {
    playSoftClick();
    setToken(null);
    setAdminRestoreToken(null);
    setImpersonatorId(null);
    setUser(null);
    setActiveTab('home');
    setHistoryStack([]);
    setAdminViewMode('admin');
    setZikoOpen(false);
    setExamsModalOpen(false);
    setMobileMoreOpen(false);
    navigateUrl('/');
  };

  const goTab = (tab: MainWorkspaceTab) => {
    playSoftClick();
    if (tab !== activeTab) {
      setHistoryStack((prev) => [...prev.slice(-10), activeTab]);
      setActiveTab(tab);
    }
    setMobileMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBack = () => {
    playSoftClick();
    if (historyStack.length > 0) {
      const prev = historyStack[historyStack.length - 1];
      setHistoryStack((s) => s.slice(0, -1));
      setActiveTab(prev);
    } else if (activeTab !== 'home') {
      setActiveTab('home');
    }
  };

  const handleAskZikoFromFile = (post: LibraryPostItem) => {
    playSoftClick();
    setZikoContextReq({
      title: post.title,
      subject: post.subject,
      prompt: `اشرح لي أهم نقط وملخص وقوانين ملف "${post.title}" (${post.subject}) واستخرج لي 3 أسئلة امتحان متوقعة منه${
        post.content_preview || post.description ? `:\n\n${post.content_preview || post.description}` : ''
      }`,
    });
    setZikoOpen(true);
  };

  const handleAskZikoFromQuestion = (q: QuestionBankItem) => {
    playSoftClick();
    setZikoContextReq({
      title: q.unit_name,
      subject: q.subject_id,
      prompt: `اشرح لي فكرة هذا السؤال خطوة بخطوة مع القانون المستخدم (${q.subject_id} — ${q.unit_name}):\n\n${q.question_text}`,
    });
    setExamsModalOpen(false);
    setZikoOpen(true);
  };

  const unreadNotifCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;
  const visibleNotifs = notifFilterUnread
    ? notifications.filter((n) => !readNotifIds.includes(n.id))
    : notifications;

  const cmdMatches = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const tabs = NAV_TABS.filter(
      (t) => !q || t.label.toLowerCase().includes(q) || t.shortDesc.toLowerCase().includes(q)
    );
    const books = cmdBooks
      .filter((b) => !q || b.title.toLowerCase().includes(q) || b.subject.toLowerCase().includes(q))
      .slice(0, 4);
    const videos = cmdVideos
      .filter((v) => !q || v.title.toLowerCase().includes(q) || v.subject.toLowerCase().includes(q))
      .slice(0, 4);
    return { tabs, books, videos };
  }, [cmdQuery, cmdBooks, cmdVideos]);

  if (loading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F8F7FF] dark:bg-[#0F0F1A] text-[#1A1625] dark:text-[#F5F3FF]"
        dir="rtl"
      >
        <StudyHubLogo size="lg" />
        <span className="text-sm font-bold text-[#5B5475] dark:text-[#A9A2C8]">جاري تجهيز StudyHub...</span>
      </div>
    );
  }

  const normalizedRoute = routePath.replace(/\/+$/, '') || '/';
  const isStaff = Boolean(user && (user.role === 'admin' || user.role === 'sub_admin'));

  if (normalizedRoute === '/admin/setup') {
    return (
      <AdminSetupView
        isSetupDone={isAdminSetupDone}
        onSuccess={(u) => {
          setIsAdminSetupDone(true);
          handleAuthenticated(u);
        }}
        onBack={() => navigateUrl('/')}
        onGoLogin={() => navigateUrl('/admin')}
      />
    );
  }

  if ((normalizedRoute === '/admin' || normalizedRoute === '/admin/login') && !isStaff) {
    return (
      <AdminLoginView
        isSetupDone={isAdminSetupDone}
        onSuccess={handleAuthenticated}
        onBack={() => navigateUrl('/')}
        onGoSetup={() => navigateUrl('/admin/setup')}
      />
    );
  }

  const isImpersonating = Boolean(impersonatorId || getAdminRestoreToken());

  if (platform.maintenance_mode && !isStaff && !isImpersonating) {
    return (
      <div className="min-h-screen bg-[#F8F7FF] dark:bg-[#0F0F1A] flex items-center justify-center p-4" dir="rtl">
        <div className="max-w-lg w-full sh-card p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#6D28D9]/15 border border-[#6D28D9]/30 text-[#6D28D9] dark:text-[#A3E635] flex items-center justify-center">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">وضع الصيانة مفعّل حالياً</h1>
          <p className="text-sm text-[var(--sh-muted)] leading-relaxed">
            {platform.maintenance_message || 'نقوم بتحديث المنصة الآن لتحسين تجربتك. نعود قريباً.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {user ? (
              <button type="button" onClick={handleLogout} className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold">
                تسجيل خروج
              </button>
            ) : (
              <button type="button" onClick={() => navigateUrl('/admin')} className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold">
                دخول الإدارة فقط
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <StudyHubLanding
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onAuthenticated={handleAuthenticated}
        onOpenAdminLogin={() => navigateUrl('/admin')}
        onOpenAdminSetup={() => navigateUrl('/admin/setup')}
        isAdminSetupDone={isAdminSetupDone}
      />
    );
  }

  if (user.role === 'student' && user.onboarding_completed === 0) {
    return (
      <LandingAuthOnboarding
        initialMode="onboarding"
        isDark={isDark}
        onToggleTheme={toggleTheme}
        isAdminSetupDone={isAdminSetupDone}
        apkUrl={platform.apk_download_url || ''}
        currentUser={user}
        onAuthenticated={handleAuthenticated}
        onOnboardingComplete={(updatedUser) => {
          setUser(updatedUser);
          setActiveTab('home');
          loadSession();
        }}
        onOpenAdminSetup={() => navigateUrl('/admin/setup')}
        onOpenAdminLogin={() => navigateUrl('/admin')}
      />
    );
  }

  const showStudentWorkspace = user.role === 'student' || (isStaff && adminViewMode === 'student_preview');
  const activeTabMeta = NAV_TABS.find((t) => t.id === activeTab) || NAV_TABS[0];

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F8F7FF] dark:bg-[#0F0F1A] text-[#1A1625] dark:text-[#F5F3FF] pb-20 lg:pb-8 transition-colors"
      dir="rtl"
    >
      {/* IMPERSONATION BANNER (GOD MODE) */}
      {isImpersonating && (
        <div className="bg-[#6D28D9] text-[#F5F3FF] px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 z-50">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 shrink-0 text-[#A3E635]" />
            <span>وضع الدخول المباشر (God Mode): أنت تتصفح المنصة الآن بحساب &quot;{user.name}&quot;</span>
          </div>
          <button
            type="button"
            onClick={handleExitImpersonation}
            className="btn-icon-sm px-3 py-1 rounded-lg bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>العودة لحساب السوبر أدمن</span>
          </button>
        </div>
      )}

      {/* STICKY COMPACT HEADER */}
      <header className="sticky top-0 z-30 glass-navbar">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          {/* Right Zone: Back + Logo + Breadcrumb */}
          <div className="flex items-center gap-2 min-w-0">
            {showStudentWorkspace && (historyStack.length > 0 || activeTab !== 'home') && (
              <button
                type="button"
                onClick={handleGoBack}
                className="btn-icon-sm p-2 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] hover:border-[#6D28D9] cursor-pointer"
                title="رجوع للخلف"
                aria-label="رجوع"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                if (isStaff) setAdminViewMode('admin');
                else goTab('home');
              }}
              className="btn-icon-sm cursor-pointer shrink-0"
            >
              <StudyHubLogo size="sm" />
            </button>

            {showStudentWorkspace && (
              <div className="hidden md:flex items-center gap-1.5 text-xs font-bold text-[var(--sh-muted)] pr-2 border-r border-[var(--sh-border)]">
                <button type="button" onClick={() => goTab('home')} className="btn-icon-sm hover:text-[#6D28D9] cursor-pointer">
                  الرئيسية
                </button>
                {activeTab !== 'home' && (
                  <>
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{activeTabMeta.label}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Center Quick Search (Cmd/Ctrl+K) */}
          {showStudentWorkspace ? (
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center justify-between gap-3 px-3.5 py-1.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] hover:border-[#6D28D9] text-xs text-[var(--sh-muted)] min-w-[210px] lg:min-w-[270px] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>ابحث في الكتب والدروس...</span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-[10px] font-mono">
                ⌘K
              </kbd>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2 text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
              <ShieldCheck className="w-4 h-4" />
              <span>{isStaff ? 'لوحة تحكم الإدارة (Super Admin)' : `حساب ${user.name}`}</span>
            </div>
          )}

          {/* Left Zone: Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {showStudentWorkspace && (
              <>
                <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F59E0B]/15 text-[#D97706] dark:text-[#F59E0B] text-xs font-extrabold tabular-nums">
                  <Flame className="w-3.5 h-3.5" />
                  {user.streak_days || 1}
                </span>

                <button
                  type="button"
                  onClick={() => goTab('ai_solver')}
                  className="hidden md:inline-flex btn-icon-sm items-center gap-1 px-3 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-xs font-extrabold cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>حل واجب</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={cycleFontScale}
              aria-label="تغيير حجم الخط"
              title="حجم الخط (A-/A/A+)"
              className="hidden sm:inline-flex btn-icon-sm p-2 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] cursor-pointer"
            >
              <Type className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={muted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
              title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="btn-icon-sm p-2 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[var(--sh-muted)]" /> : <Volume2 className="w-4 h-4 text-[#10B981]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                toggleTheme();
              }}
              aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
              className="btn-icon-sm p-2 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#A3E635]" /> : <Moon className="w-4 h-4 text-[#6D28D9]" />}
            </button>

            {isStaff && (
              <button
                type="button"
                onClick={() => {
                  playSoftClick();
                  setAdminViewMode((m) => (m === 'admin' ? 'student_preview' : 'admin'));
                }}
                className="btn-icon-sm px-2.5 py-1.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] hover:border-[#6D28D9] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>{adminViewMode === 'admin' ? 'معاينة طالب' : 'لوحة الأدمن'}</span>
              </button>
            )}

            <PWAInstallButton apkUrl={platform.apk_download_url || ''} compact />

            {/* Notifications Center */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowNotifs((s) => !s)}
                className="btn-icon-sm relative p-2 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] text-[var(--sh-muted)] hover:text-[#6D28D9] cursor-pointer"
                title="الإشعارات"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-[#DC2626] text-white text-[9px] font-extrabold flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
              {showNotifs && (
                <div className="absolute left-0 mt-2 w-80 sh-card p-4 z-40 space-y-3 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">مركز الإشعارات ({unreadNotifCount})</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setNotifFilterUnread((v) => !v)}
                        className={`btn-icon-sm px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                          notifFilterUnread ? 'bg-[#6D28D9] text-white' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                        }`}
                      >
                        غير مقروء
                      </button>
                      <button
                        type="button"
                        onClick={() => setReadNotifIds(notifications.map((n) => n.id))}
                        className="btn-icon-sm p-1 text-[#10B981] cursor-pointer"
                        title="تحديد الكل كمقروء"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifications([])}
                        className="btn-icon-sm p-1 text-[#DC2626] cursor-pointer"
                        title="مسح الكل"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => setShowNotifs(false)} className="btn-icon-sm text-[var(--sh-muted)] cursor-pointer">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {visibleNotifs.length === 0 ? (
                    <p className="text-xs text-[var(--sh-muted)] text-center py-3">لا توجد إشعارات جديدة.</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {visibleNotifs.slice(0, 6).map((n) => {
                        const isRead = readNotifIds.includes(n.id);
                        return (
                          <div
                            key={n.id}
                            onClick={() => setReadNotifIds((ids) => (ids.includes(n.id) ? ids : [...ids, n.id]))}
                            className={`p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                              isRead
                                ? 'border-[var(--sh-border)] bg-[var(--sh-elevated)] opacity-75'
                                : 'border-[#6D28D9]/40 bg-[#6D28D9]/10'
                            }`}
                          >
                            <p className="font-bold">{n.title}</p>
                            <p className="text-[var(--sh-muted)] mt-0.5">{n.body}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {showStudentWorkspace && (
              <button type="button" onClick={() => goTab('account')} className="btn-icon-sm cursor-pointer shrink-0" title="حسابي">
                <AvatarBadge avatarUrl={user.avatar_url} name={user.name} size={32} isPremium={Boolean(user.is_premium)} />
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="btn-icon-sm px-2.5 py-1.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] hover:border-[#DC2626] hover:text-[#DC2626] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              title="تسجيل خروج"
            >
              <LogOut className="w-3.5 h-3.5 text-[#DC2626]" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* BODY LAYOUT: DESKTOP SIDEBAR + MAIN 1200PX CONTAINER */}
      <div className="flex-1 flex w-full max-w-[1440px] mx-auto">
        {showStudentWorkspace && (
          <aside
            className={`hidden lg:flex flex-col shrink-0 border-l border-[var(--sh-border)] bg-[var(--sh-surface-solid)] transition-all duration-200 ${
              sidebarCollapsed ? 'w-[76px] p-2.5' : 'w-64 p-4'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              {!sidebarCollapsed && (
                <span className="text-[11px] font-extrabold text-[var(--sh-muted)]">أقسام StudyHub</span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-elevated)] text-[var(--sh-muted)] hover:text-[#6D28D9] cursor-pointer"
                title={sidebarCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
              >
                {sidebarCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>

            <nav className="space-y-1.5 flex-1">
              {NAV_TABS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTab(item.id)}
                    title={item.label}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? 'bg-[#6D28D9] text-[#F5F3FF] shadow-md'
                        : 'text-[var(--sh-muted)] hover:bg-[var(--sh-elevated)] hover:text-[var(--sh-text)]'
                    } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#A3E635]' : ''}`} />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </nav>

            {/* Quick Tour & Ziko Triggers in Sidebar */}
            <div className="pt-3 border-t border-[var(--sh-border)] space-y-2">
              <button
                type="button"
                onClick={() => setTourStepIdx(0)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold text-[#6D28D9] dark:text-[#A3E635] cursor-pointer ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                }`}
                title="دليل المنصة التفاعلي"
              >
                <Compass className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>دليل المنصة (جولة)</span>}
              </button>
            </div>
          </aside>
        )}

        <main className="flex-1 min-w-0 sh-container py-5 space-y-6">
          {platform.announcement_banner && (
            <div className="p-3.5 rounded-2xl sh-card border-[#A3E635]/40 text-xs font-extrabold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635] shrink-0" />
              <span>{platform.announcement_banner}</span>
            </div>
          )}

          {/* ADMIN GOD MODE PANEL */}
          {isStaff && adminViewMode === 'admin' && (
            <AdminPanel
              platform={platform}
              onAdsUpdated={(nextAds) => setAds(nextAds)}
              onPlatformUpdated={handlePlatformUpdated}
              onImpersonate={handleImpersonateSuccess}
            />
          )}

          {/* NON-STUDENT ROLE DASHBOARDS */}
          {user.role === 'teacher' && <TeacherDashboardView user={user} />}
          {user.role === 'parent' && <ParentDashboardView />}
          {user.role === 'advertiser' && <AdvertiserDashboardView ads={ads} />}

          {/* STUDENT FULL 8-SECTION WORKSPACE */}
          {showStudentWorkspace && (
            <>
              {activeTab === 'home' && (
                <StudyHubHomeView
                  user={user}
                  platform={platform}
                  ads={ads}
                  onNavigateTab={goTab}
                  onOpenExamsModal={() => goTab('exams')}
                  onOpenZiko={() => setZikoOpen(true)}
                />
              )}

              {activeTab === 'ai_solver' && (
                <HomeworkSolverView user={user} onUserUpdate={setUser} />
              )}

              {activeTab === 'videos' && (
                <VideosStudioView user={user} onUserUpdate={setUser} />
              )}

              {activeTab === 'books' && (
                <BooksLibraryView user={user} onAskZikoFromFile={handleAskZikoFromFile} />
              )}

              {activeTab === 'exams' && (
                <ExamsHubView
                  user={user}
                  ads={ads}
                  onUserUpdate={setUser}
                  onOpenVip={() => goTab('account')}
                  onAskZikoQuestion={handleAskZikoFromQuestion}
                />
              )}

              {activeTab === 'focus_plus' && (
                <div className="space-y-5">
                  <div className="sh-card p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 'timer', label: 'التركيز والغابة 3D', icon: Trees },
                        { id: 'flashcards', label: 'فلاش كاردز 3D', icon: Layers },
                        { id: 'planner', label: 'دفتر الملاحظات والجدول', icon: NotebookPen },
                      ].map((st) => {
                        const Icon = st.icon;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              playSoftClick();
                              setFocusSubTab(st.id as any);
                            }}
                            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                              focusSubTab === st.id
                                ? 'bg-[#6D28D9] text-[#F5F3FF]'
                                : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {focusSubTab === 'timer' && <FocusTimerCam user={user} onUserUpdate={setUser} />}
                  {focusSubTab === 'flashcards' && <FlashcardsView user={user} onUserUpdate={setUser} />}
                  {focusSubTab === 'planner' && <WorkspacePlannerView user={user} onUserUpdate={setUser} />}
                </div>
              )}

              {activeTab === 'community' && (
                <CommunityView user={user} onUserUpdate={setUser} />
              )}

              {activeTab === 'account' && (
                <AccountProfileView
                  user={user}
                  onUserUpdate={setUser}
                  onLogout={handleLogout}
                  onOpenAdmin={isStaff ? () => setAdminViewMode('admin') : undefined}
                  onOpenZiko={() => setZikoOpen(true)}
                  isDark={isDark}
                  onToggleTheme={toggleTheme}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION (4 PRIMARY + MORE DRAWER) */}
      {showStudentWorkspace && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-navbar border-t border-[var(--sh-border)] grid grid-cols-5 h-16 px-1">
          {[
            { id: 'home' as MainWorkspaceTab, label: 'الرئيسية', icon: Home },
            { id: 'ai_solver' as MainWorkspaceTab, label: 'حل الواجب', icon: Brain },
            { id: 'videos' as MainWorkspaceTab, label: 'فيديوهاتي', icon: Film },
            { id: 'books' as MainWorkspaceTab, label: 'كتبي', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTab(item.id)}
                className={`btn-icon-sm flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold cursor-pointer rounded-xl my-1 transition ${
                  active
                    ? 'text-[#6D28D9] dark:text-[#A3E635] bg-[#6D28D9]/10'
                    : 'text-[var(--sh-muted)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            className={`btn-icon-sm flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold cursor-pointer rounded-xl my-1 transition ${
              ['exams', 'focus_plus', 'community', 'account'].includes(activeTab)
                ? 'text-[#6D28D9] dark:text-[#A3E635] bg-[#6D28D9]/10'
                : 'text-[var(--sh-muted)]'
            }`}
          >
            <Menu className="w-4 h-4" />
            <span>المزيد</span>
          </button>
        </nav>
      )}

      {/* MOBILE MORE DRAWER */}
      {showStudentWorkspace && mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl sh-card p-5 space-y-4 max-h-[80vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold">أقسام StudyHub الكاملة</span>
              <button type="button" onClick={() => setMobileMoreOpen(false)} className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-elevated)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_TABS.filter((t) => ['exams', 'focus_plus', 'community', 'account'].includes(t.id)).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => goTab(t.id)}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center gap-2.5 text-xs font-extrabold text-right"
                  >
                    <Icon className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635] shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setCmdOpen(true);
                }}
                className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center gap-2.5 text-xs font-extrabold"
              >
                <Search className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>بحث سريع</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setTourStepIdx(0);
                }}
                className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center gap-2.5 text-xs font-extrabold"
              >
                <Compass className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>دليل المنصة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL CTRL+K SEARCH MODAL */}
      {showStudentWorkspace && cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-start justify-center pt-16 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="max-w-xl w-full sh-card p-4 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-[var(--sh-border)] pb-3">
              <Search className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="اكتب اسم درس، كتاب PDF، فيديو، أو قسم..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button type="button" onClick={() => setCmdOpen(false)} className="btn-icon-sm text-[var(--sh-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-4 text-xs">
              <div>
                <p className="text-[11px] font-extrabold text-[var(--sh-muted)] mb-1.5">الأقسام</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {cmdMatches.tabs.map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          goTab(t.id);
                          setCmdOpen(false);
                        }}
                        className="p-2.5 rounded-xl bg-[var(--sh-elevated)] hover:border-[#6D28D9] border border-transparent flex items-center gap-2 text-right cursor-pointer"
                      >
                        <Icon className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                        <div>
                          <p className="font-extrabold">{t.label}</p>
                          <p className="text-[10px] text-[var(--sh-muted)]">{t.shortDesc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {cmdMatches.books.length > 0 && (
                <div>
                  <p className="text-[11px] font-extrabold text-[var(--sh-muted)] mb-1.5">الكتب والملخصات</p>
                  <div className="space-y-1.5">
                    {cmdMatches.books.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          goTab('books');
                          setCmdOpen(false);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[var(--sh-elevated)] flex items-center justify-between text-right cursor-pointer"
                      >
                        <span className="font-bold truncate">{b.title}</span>
                        <span className="text-[10px] text-[#6D28D9] dark:text-[#A3E635] shrink-0">{b.subject}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {cmdMatches.videos.length > 0 && (
                <div>
                  <p className="text-[11px] font-extrabold text-[var(--sh-muted)] mb-1.5">الفيديوهات</p>
                  <div className="space-y-1.5">
                    {cmdMatches.videos.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          goTab('videos');
                          setCmdOpen(false);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[var(--sh-elevated)] flex items-center justify-between text-right cursor-pointer"
                      >
                        <span className="font-bold truncate">{v.title}</span>
                        <span className="text-[10px] text-[#10B981] shrink-0">{v.subject}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5-STEP NON-BLOCKING GUIDED TOUR MODAL */}
      {showStudentWorkspace && tourStepIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTourStepIdx(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="max-w-md w-full sh-card p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold">
                خطوة {tourStepIdx + 1} من {TOUR_STEPS.length}
              </span>
              <button type="button" onClick={() => setTourStepIdx(null)} className="btn-icon-sm text-[var(--sh-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-lg font-extrabold">{TOUR_STEPS[tourStepIdx].title}</h3>
            <p className="text-xs text-[var(--sh-muted)] leading-relaxed">{TOUR_STEPS[tourStepIdx].desc}</p>
            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  goTab(TOUR_STEPS[tourStepIdx].tab);
                  setTourStepIdx(null);
                }}
                className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-bold"
              >
                جرّب القسم الآن
              </button>
              <div className="flex gap-2">
                {tourStepIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setTourStepIdx((i) => (i !== null ? i - 1 : 0))}
                    className="btn-3d btn-3d-ghost px-3 py-2 text-xs font-bold"
                  >
                    السابق
                  </button>
                )}
                {tourStepIdx + 1 < TOUR_STEPS.length ? (
                  <button
                    type="button"
                    onClick={() => setTourStepIdx((i) => (i !== null ? i + 1 : 0))}
                    className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1"
                  >
                    <span>التالي</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTourStepIdx(null)}
                    className="btn-3d btn-3d-lime px-4 py-2 text-xs font-extrabold"
                  >
                    فهمت، يلا نبدأ!
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IN-APP EXAMS HUB MODAL */}
      {showStudentWorkspace && examsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          onClick={() => setExamsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto sh-card p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                StudyHub · بنك الأسئلة وتحديات السرعة
              </span>
              <button
                type="button"
                onClick={() => setExamsModalOpen(false)}
                className="btn-icon-sm p-2 rounded-xl bg-[var(--sh-elevated)]"
                aria-label="إغلاق الاختبارات"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ExamsHubView
              user={user}
              ads={ads}
              onUserUpdate={setUser}
              onOpenVip={() => {
                setExamsModalOpen(false);
                goTab('account');
              }}
              onAskZikoQuestion={handleAskZikoFromQuestion}
            />
          </div>
        </div>
      )}

      {/* FLOATING GEMINI-STYLE ZIKO AI STUDIO */}
      {showStudentWorkspace && (
        <ZikoFloatingModal
          user={user}
          isOpen={zikoOpen}
          onOpen={() => setZikoOpen(true)}
          onClose={() => setZikoOpen(false)}
          onUserUpdate={setUser}
          initialContextRequest={zikoContextReq}
          onConsumeContextRequest={() => setZikoContextReq(null)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
