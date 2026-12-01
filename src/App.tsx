import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  ClipboardCheck,
  Film,
  Flame,
  Home,
  LogOut,
  Moon,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Trees,
  User,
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
} from './types';
import { apiFetch, getAdminRestoreToken, getToken, setAdminRestoreToken, setToken } from './utils/api';
import { AvatarBadge } from './components/three/Avatar3D';
import { StudyHubLogo } from './components/StudyHubLogo';
import { StudyHubLanding } from './components/StudyHubLanding';
import { LandingAuthOnboarding } from './components/LandingAuthOnboarding';
import { StudyHubHomeView } from './components/StudyHubHomeView';
import { VideosStudioView } from './components/VideosStudioView';
import { BooksLibraryView } from './components/BooksLibraryView';
import { FocusTimerCam } from './components/FocusTimerCam';
import { ExamsHubView } from './components/ExamsHubView';
import { AccountProfileView } from './components/AccountProfileView';
import { ZikoFloatingModal } from './components/ZikoFloatingModal';
import { AdminLoginView, AdminPanel, AdminSetupView } from './components/AdminPanel';
import { AdvertiserDashboardView, ParentDashboardView, TeacherDashboardView } from './components/RoleDashboards';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { isSoundMuted, playSoftClick, toggleSoundMute } from './utils/sound';

const DEFAULT_PLATFORM: PlatformConfig = {
  site_name: 'StudyHub',
  logo_url: '/logo.jpg',
  primary_color: '#4F46E5',
  accent_color: '#06B6D4',
  success_color: '#10B981',
  danger_color: '#DC2626',
  canvas_color: '#F4F6FB',
  maintenance_mode: false,
  maintenance_message: 'المنصة في وضع الصيانة والتحديث حالياً — هنرجعلكم خلال دقايق بأقوى تجربة.',
  announcement_banner: '',
  monthly_prize_banner: '',
  apk_download_url: '',
};

type FiveTab = 'home' | 'videos' | 'books' | 'focus_plus' | 'account';

const FIVE_TABS: Array<{ id: FiveTab; label: string; icon: any }> = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'videos', label: 'فيديوهاتي', icon: Film },
  { id: 'books', label: 'كتبي', icon: BookOpen },
  { id: 'focus_plus', label: 'مذاكرة بلس', icon: Trees },
  { id: 'account', label: 'حسابي', icon: User },
];

export default function App() {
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
  const [isAdminSetupDone, setIsAdminSetupDone] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [impersonatorId, setImpersonatorId] = useState<number | null>(null);
  const [platform, setPlatform] = useState<PlatformConfig>(DEFAULT_PLATFORM);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [ads, setAds] = useState<AdSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<FiveTab>('home');
  const [adminViewMode, setAdminViewMode] = useState<'admin' | 'student_preview'>('admin');
  const [zikoOpen, setZikoOpen] = useState(false);
  const [examsModalOpen, setExamsModalOpen] = useState(false);
  const [zikoContextReq, setZikoContextReq] = useState<{
    title: string;
    subject: string;
    prompt: string;
  } | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);

  // Sync Dark/Light mode on <html> element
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

  const toggleTheme = () => setIsDark((prev) => !prev);

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMute();
    setMuted(nextMuted);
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
    setUser(loggedUser);
    setActiveTab('home');
    setAdminViewMode('admin');
    navigateUrl('/');
    await loadSession();
  };

  const handleImpersonateSuccess = async (targetUser: UserProfile) => {
    setUser(targetUser);
    setActiveTab('home');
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
    setAdminViewMode('admin');
    setZikoOpen(false);
    setExamsModalOpen(false);
    navigateUrl('/');
  };

  const goTab = (tab: FiveTab) => {
    playSoftClick();
    setActiveTab(tab);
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

  if (loading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F4F6FB] dark:bg-[#070B14] text-[#0F172A] dark:text-[#F8FAFC]"
        dir="rtl"
      >
        <StudyHubLogo size="lg" />
        <span className="text-sm font-bold text-[#475569] dark:text-slate-400">جاري تجهيز StudyHub...</span>
      </div>
    );
  }

  // Dedicated Admin Setup route
  if (routePath === '/admin/setup') {
    return (
      <AdminSetupView
        isSetupDone={isAdminSetupDone}
        onSuccess={(u) => {
          setIsAdminSetupDone(true);
          handleAuthenticated(u);
        }}
        onBack={() => navigateUrl('/')}
        onGoLogin={() => navigateUrl('/admin/login')}
      />
    );
  }

  // Dedicated Admin Login route
  if (routePath === '/admin/login' && (!user || (user.role !== 'admin' && user.role !== 'sub_admin'))) {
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
  const isStaff = Boolean(user && (user.role === 'admin' || user.role === 'sub_admin'));

  if (platform.maintenance_mode && !isStaff && !isImpersonating) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#070B14] flex items-center justify-center p-4" dir="rtl">
        <div className="max-w-lg w-full glass-card-3d p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#4F46E5]/10 border border-[#4F46E5]/30 text-[#4F46E5] dark:text-[#22D3EE] flex items-center justify-center">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold">وضع الصيانة مفعّل حالياً</h1>
          <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
            {platform.maintenance_message || 'نقوم بتحديث المنصة الآن لتحسين تجربتك. نعود قريباً.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {user ? (
              <button type="button" onClick={handleLogout} className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold">
                تسجيل خروج
              </button>
            ) : (
              <button type="button" onClick={() => navigateUrl('/admin/login')} className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold">
                دخول الإدارة فقط
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Public StudyHub Landing & Modal Auth
  if (!user) {
    return (
      <StudyHubLanding
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onAuthenticated={handleAuthenticated}
        onOpenAdminLogin={() => navigateUrl('/admin/login')}
        onOpenAdminSetup={() => navigateUrl('/admin/setup')}
        isAdminSetupDone={isAdminSetupDone}
      />
    );
  }

  // Post-signup onboarding for new students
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
        onOpenAdminLogin={() => navigateUrl('/admin/login')}
      />
    );
  }

  const showStudentWorkspace = user.role === 'student' || (isStaff && adminViewMode === 'student_preview');

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F4F6FB] dark:bg-[#070B14] text-[#0F172A] dark:text-[#F8FAFC] pb-20 lg:pb-8 transition-colors"
      dir="rtl"
    >
      {/* IMPERSONATION BANNER (GOD MODE) */}
      {isImpersonating && (
        <div className="bg-[#4F46E5] text-white px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 z-50">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 shrink-0" />
            <span>وضع الدخول المباشر (God Mode): أنت تتصفح المنصة الآن بحساب &quot;{user.name}&quot;</span>
          </div>
          <button
            type="button"
            onClick={handleExitImpersonation}
            className="px-3 py-1 rounded-lg bg-white text-[#0F172A] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#4F46E5]" />
            <span>العودة لحساب السوبر أدمن</span>
          </button>
        </div>
      )}

      {/* STICKY TOP GLASS HEADER */}
      <header className="sticky top-0 z-30 glass-navbar">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Zone 1: Bespoke 3D StudyHub Logo */}
          <button
            type="button"
            onClick={() => {
              playSoftClick();
              if (isStaff) setAdminViewMode('admin');
              else goTab('home');
            }}
            className="cursor-pointer shrink-0"
          >
            <StudyHubLogo size="sm" />
          </button>

          {/* Zone 2: Desktop 5-Tab Navigation Rail */}
          {showStudentWorkspace ? (
            <nav className="hidden lg:flex items-center gap-2">
              {FIVE_TABS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTab(item.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-[#4F46E5] text-white font-extrabold shadow-md'
                        : 'font-bold text-[#475569] dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="hidden sm:flex items-center gap-2 text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isStaff ? 'لوحة تحكم الإدارة (Super Admin)' : `حساب ${user.name}`}
              </span>
            </div>
          )}

          {/* Zone 3: Streak + SoundFX Mute + Theme + Exams + Admin Preview + Avatar + Logout */}
          <div className="flex items-center gap-2 shrink-0">
            {showStudentWorkspace && (
              <>
                <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F59E0B]/15 text-[#D97706] dark:text-[#F59E0B] text-xs font-extrabold tabular-nums">
                  <Flame className="w-3.5 h-3.5" />
                  {user.streak_days || 1}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    playSoftClick();
                    setExamsModalOpen(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 hover:border-[#4F46E5] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
                  <span>الاختبارات</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={muted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
              title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#10B981]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                toggleTheme();
              }}
              aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#22D3EE]" /> : <Moon className="w-4 h-4 text-[#4F46E5]" />}
            </button>

            {isStaff && (
              <button
                type="button"
                onClick={() => {
                  playSoftClick();
                  setAdminViewMode((m) => (m === 'admin' ? 'student_preview' : 'admin'));
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 hover:border-[#4F46E5] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
                <span>{adminViewMode === 'admin' ? 'معاينة طالب' : 'لوحة الأدمن'}</span>
              </button>
            )}

            <PWAInstallButton apkUrl={platform.apk_download_url || ''} compact />

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowNotifs((s) => !s)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-[#475569] dark:text-slate-300 hover:text-[#4F46E5] cursor-pointer"
                title="الإشعارات"
              >
                <Bell className="w-4 h-4" />
              </button>
              {showNotifs && (
                <div className="absolute left-0 mt-2 w-72 card-3d p-4 z-40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">الإشعارات</span>
                    <button type="button" onClick={() => setShowNotifs(false)} className="text-slate-400 cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#475569] dark:text-slate-400">لا توجد إشعارات جديدة.</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#1E293B] text-xs"
                      >
                        <p className="font-bold">{n.title}</p>
                        <p className="text-[#475569] dark:text-slate-400 mt-0.5">{n.body}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {showStudentWorkspace && (
              <button
                type="button"
                onClick={() => goTab('account')}
                className="cursor-pointer shrink-0"
                title="حسابي"
              >
                <AvatarBadge
                  avatarUrl={user.avatar_url}
                  name={user.name}
                  size={34}
                  isPremium={Boolean(user.is_premium)}
                />
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 hover:border-red-500 hover:text-red-500 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="تسجيل خروج"
            >
              <LogOut className="w-3.5 h-3.5 text-red-500" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
        {platform.announcement_banner && (
          <div className="p-3.5 rounded-2xl glass-card-3d text-xs font-extrabold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE] shrink-0" />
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

        {/* STUDENT 5-TAB WORKSPACE */}
        {showStudentWorkspace && (
          <>
            {activeTab === 'home' && (
              <StudyHubHomeView
                user={user}
                platform={platform}
                ads={ads}
                onNavigateTab={goTab}
                onOpenExamsModal={() => setExamsModalOpen(true)}
                onOpenZiko={() => setZikoOpen(true)}
              />
            )}

            {activeTab === 'videos' && (
              <VideosStudioView user={user} onUserUpdate={setUser} />
            )}

            {activeTab === 'books' && (
              <BooksLibraryView user={user} onAskZikoFromFile={handleAskZikoFromFile} />
            )}

            {activeTab === 'focus_plus' && (
              <FocusTimerCam user={user} onUserUpdate={setUser} />
            )}

            {activeTab === 'account' && (
              <AccountProfileView
                user={user}
                onUserUpdate={setUser}
                onLogout={handleLogout}
                onOpenAdmin={isStaff ? () => setAdminViewMode('admin') : undefined}
                onOpenZiko={() => setZikoOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* FLOATING 3D BOTTOM DOCK (MOBILE & TABLET — STRICT 5 TABS) */}
      {showStudentWorkspace && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-navbar border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16 px-1">
          {FIVE_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold cursor-pointer min-h-[44px] rounded-xl my-1 transition ${
                  active
                    ? 'text-[#4F46E5] dark:text-[#22D3EE] bg-[#4F46E5]/10'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* IN-APP EXAMS HUB MODAL (Launched from Home or Header) */}
      {showStudentWorkspace && examsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          onClick={() => setExamsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto card-3d p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                StudyHub · بنك الأسئلة وتحديات السرعة
              </span>
              <button
                type="button"
                onClick={() => setExamsModalOpen(false)}
                className="btn-3d btn-3d-ghost p-2"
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
