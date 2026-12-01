import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileText,
  Globe,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiFetch, setToken } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { TrackId, UserProfile } from '../types';
import { FIXED_SUBJECT_NAMES, TRACK_LIST, getTrackConfig } from '../constants/tracks';
import { RichMessageRenderer } from './RichMessageRenderer';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingAuthOnboardingProps {
  initialMode: 'landing' | 'auth' | 'onboarding';
  isDark?: boolean;
  onToggleTheme?: () => void;
  isAdminSetupDone: boolean;
  apkUrl?: string;
  currentUser?: UserProfile | null;
  onAuthenticated: (user: UserProfile) => void;
  onOnboardingComplete: (user: UserProfile) => void;
  onOpenAdminSetup: () => void;
  onOpenAdminLogin: () => void;
}

const DEMO_CHAT_PROMPTS: Record<string, string> = {
  ohm: `في الدائرة المغلقة، القوة الدافعة الكهربائية تساوي مجموع فروق الجهد:

$$V_B = I(R_{eq} + r)$$

| الكمية | الرمز | وحدة القياس |
| :--- | :--- | :--- |
| شدة التيار | $I$ | الأمبير ($\\text{A}$) |
| المقاومة الكلية | $R_{eq}$ | الأوم ($\\Omega$) |

:::steps
عنوان: خطوات الحل في مسائل أوم للدوائر المغلقة
1. احسب المقاومة المكافئة $R_{eq}$ للدائرة الخارجية (توالي وتوازي).
2. طبّق $I = \\frac{V_B}{R_{eq} + r}$ لإيجاد التيار الكلي.
3. أوجد جهد البطارية $V = V_B - I\\cdot r$.
:::`,
  quiz: `هذا سؤال مستويات عليا مباشر من **بنك الـ 2,040+ سؤال** في الفيزياء:

:::quiz
{"question":"سلكان من النحاس لهما نفس الطول، ونصف قطر الأول ضعف نصف قطر الثاني. فإن نسبة مقاومة الأول إلى مقاومة الثاني ($R_1 / R_2$) تساوي:","options":["1 : 4","4 : 1","1 : 2","2 : 1"],"correctIndex":0,"explanation":"بما أن $R = \\rho_e \\frac{L}{\\pi r^2}$ والطول والنوع ثابتان، فإن المقاومة تتناسب عكسياً مع مربع نصف القطر: $R_1/R_2 = (r_2/r_1)^2 = (1/2)^2 = 1/4$."}
:::`,
  summary: `### ملخص سريع — الكيمياء العضوية (تفاعل الأسترة)
تفاعل حمض كربوكسيلي مع كحول في وجود حمض كبريتيك مركز ($H_2SO_4$) يمنع التفاعل العكسي:

$$R-COOH + R'-OH \\rightleftharpoons R-COOR' + H_2O$$

- **المجموعة الوظيفية للإستر:** $-COO-$
- **لزيادة المردود:** إزالة الماء أو استخدام أحد المتفاعلين بوفرة.`,
};

export const LandingAuthOnboarding: React.FC<LandingAuthOnboardingProps> = ({
  initialMode,
  isAdminSetupDone,
  apkUrl = '',
  currentUser,
  onAuthenticated,
  onOnboardingComplete,
  onOpenAdminSetup,
  onOpenAdminLogin,
}) => {
  const [inviteCode, setInviteCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const match = window.location.pathname.match(/^\/invite\/([A-Za-z0-9_-]+)/i);
    return match ? match[1].toUpperCase() : '';
  });
  const [viewMode, setViewMode] = useState<'landing' | 'auth' | 'onboarding'>(() => {
    if (initialMode === 'landing' && typeof window !== 'undefined' && /^\/invite\/[A-Za-z0-9_-]+/i.test(window.location.pathname)) {
      return 'auth';
    }
    return initialMode;
  });
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot' | 'parent'>(() => {
    if (typeof window !== 'undefined' && /^\/invite\/[A-Za-z0-9_-]+/i.test(window.location.pathname)) {
      return 'register';
    }
    return 'login';
  });
  const [demoPreviewKey, setDemoPreviewKey] = useState<'ohm' | 'quiz' | 'summary'>('quiz');

  // Auth states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');

  const [parentPhone, setParentPhone] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentFullName, setStudentFullName] = useState('');
  const [studentPassword, setStudentPassword] = useState('');

  // Onboarding states
  const [onboardStep, setOnboardStep] = useState<1 | 2>(1);
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>(
    (currentUser?.track && TRACK_LIST.some((t) => t.id === currentUser.track) ? currentUser.track : 'engineering') as TrackId
  );
  const activeTrackCfg = getTrackConfig(selectedTrackId);
  const [selectedElective, setSelectedElective] = useState<string>(
    currentUser?.elective_subject &&
      activeTrackCfg.electiveOptions.some((e) => e.name === currentUser.elective_subject)
      ? currentUser.elective_subject
      : activeTrackCfg.electiveOptions[0].name
  );
  const [studyLanguage, setStudyLanguage] = useState<'arabic' | 'english'>(
    currentUser?.study_language === 'english' ? 'english' : 'arabic'
  );
  const [showBilingualTerms, setShowBilingualTerms] = useState<boolean>(
    currentUser?.show_bilingual_terms !== 0
  );

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'OAUTH_AUTH_SUCCESS' && event.data.token && event.data.user) {
        setToken(event.data.token);
        playChime(false);
        onAuthenticated(event.data.user);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onAuthenticated]);

  const handleSelectTrack = (trackId: TrackId) => {
    playSoftClick();
    setSelectedTrackId(trackId);
    const cfg = getTrackConfig(trackId);
    setSelectedElective(cfg.electiveOptions[0].name);
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login-email', {
        method: 'POST',
        body: JSON.stringify({ identifier: loginIdentifier.trim(), password: loginPassword }),
      });
      setToken(res.token);
      playChime(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (phone: string) => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login-email', {
        method: 'POST',
        body: JSON.stringify({ identifier: phone, password: '123456' }),
      });
      setToken(res.token);
      playChime(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر الدخول للحساب التجريبي');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/register-email', {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim() || undefined,
          password: regPassword,
          referralCode: inviteCode.trim() || undefined,
        }),
      });
      setToken(res.token);
      playChime(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر إنشاء الحساب');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/google/url');
      if (res?.url) {
        window.open(res.url, 'yalla_google_oauth', 'width=520,height=640');
      }
    } catch (err: any) {
      setError(err.message || 'الدخول بجوجل غير مفعّل حالياً — سجل بالبريد أو الهاتف.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (forgotStep === 'request') {
        const res = await apiFetch('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: forgotEmail.trim() }),
        });
        setForgotStep('reset');
        setNotice(`${res.message}${res.devCode ? ` (كود الاستعادة: ${res.devCode})` : ''}`);
      } else {
        const res = await apiFetch('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email: forgotEmail.trim(),
            code: forgotCode.trim(),
            newPassword: forgotNewPassword,
          }),
        });
        setNotice(res.message);
        setAuthTab('login');
        setForgotStep('request');
        setLoginIdentifier(forgotEmail.trim());
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleParentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login-parent', {
        method: 'POST',
        body: JSON.stringify({
          parentPhone: parentPhone.trim(),
          studentPhone: studentPhone.trim(),
          studentFullName: studentFullName.trim(),
          studentPassword,
        }),
      });
      setToken(res.token);
      playChime(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOnboarding = async () => {
    if (!selectedElective) {
      setError('اختر المادة الاختيارية لشعبتك للمتابعة');
      return;
    }
    setError('');
    setLoading(true);
    const finalFourSubjects = [...FIXED_SUBJECT_NAMES, selectedElective];
    try {
      const res = await apiFetch('/student/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          education_stage: 'thanawiya',
          grade_major: activeTrackCfg.nameAr,
          track: activeTrackCfg.id,
          subjects: finalFourSubjects,
          study_language: studyLanguage,
          show_bilingual_terms: showBilingualTerms,
        }),
      });
      playChime(true);
      onOnboardingComplete(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر حفظ تفضيلات الدراسة');
    } finally {
      setLoading(false);
    }
  };

  // ======================== 2-STEP ONBOARDING WIZARD ========================
  if (viewMode === 'onboarding') {
    return (
      <div className="min-h-screen bg-[#F4F5F7] text-[#1A1A1A] flex flex-col justify-center py-8 px-4" dir="rtl">
        <div className="max-w-3xl w-full mx-auto rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.06)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-[#E60000] flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-[#1A1A1A]">
                  أهلاً بك يا {currentUser?.name?.split(' ')[0] || 'بطل'} — تجهيز مسار تانية بكالوريا
                </h1>
                <p className="text-xs text-[#666666]">
                  الخطوة {onboardStep} من 2 · 4 مواد فقط (3 مواد ثابتة + 1 اختيارية) حسب نظام 2026 / 2027
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-[#CC0000]">
                {error}
              </div>
            )}

            {onboardStep === 1 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1A1A1A]">
                    1. اختر شعبتك في الصف الثاني بكالوريا
                  </h2>
                  <p className="text-xs text-[#666666] mt-1">
                    بناءً على شعبتك ستظهر المواد الـ 3 الثابتة تلقائياً + مادتان اختياريتان تختار منهما واحدة فقط.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {TRACK_LIST.map((tr) => {
                    const active = selectedTrackId === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => handleSelectTrack(tr.id)}
                        className={`text-right p-4 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'border-[#E60000] bg-red-50'
                            : 'border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-sm font-extrabold text-[#1A1A1A] block">
                              {tr.nameAr}
                            </span>
                            <span className="text-[11px] font-semibold text-[#E60000]" dir="ltr">
                              {tr.nameEn}
                            </span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              active ? 'bg-[#E60000] text-white' : 'border border-[#E5E7EB] bg-white'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                          </span>
                        </div>
                        <p className="text-xs text-[#666666] mt-2 leading-relaxed">{tr.description}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setOnboardStep(2)}
                    className="px-6 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer"
                  >
                    <span>التالي: موادك الـ 4 ولغة الدراسة</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  <h2 className="text-sm font-extrabold text-[#1A1A1A]">
                    2. المواد الأساسية الثابتة (تظهر تلقائياً لجميع الشعب)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activeTrackCfg.fixedSubjects.map((fs) => (
                      <div
                        key={fs.id}
                        className="px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold flex items-center justify-between text-[#007A00]"
                      >
                        <span>{fs.name}</span>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-sm font-extrabold text-[#1A1A1A]">
                    3. اختر مادتك الاختيارية (1 من 2 لشعبة {activeTrackCfg.shortLabel})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeTrackCfg.electiveOptions.map((opt) => {
                      const picked = selectedElective === opt.name;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSoftClick();
                            setSelectedElective(opt.name);
                          }}
                          className={`text-right p-4 rounded-xl border transition cursor-pointer ${
                            picked
                              ? 'border-[#E60000] bg-red-50 text-[#B80000]'
                              : 'border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold">{opt.name}</span>
                            {picked && <CheckCircle2 className="w-4 h-4 text-[#E60000] shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[#666666] mt-1">{opt.unitTitle}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#E60000]" />
                    <h3 className="text-xs font-extrabold text-[#1A1A1A]">
                      4. لغة دراسة المواد العلمية والتخصصية
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStudyLanguage('arabic')}
                      className={`p-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        studyLanguage === 'arabic'
                          ? 'border-[#E60000] bg-red-50 text-[#E60000]'
                          : 'border-[#E5E7EB] bg-white text-[#1A1A1A]'
                      }`}
                    >
                      منهج عربي (AR)
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyLanguage('english')}
                      className={`p-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                        studyLanguage === 'english'
                          ? 'border-[#E60000] bg-red-50 text-[#E60000]'
                          : 'border-[#E5E7EB] bg-white text-[#1A1A1A]'
                      }`}
                    >
                      مدارس لغات (EN)
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-[#1A1A1A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBilingualTerms}
                      onChange={(e) => setShowBilingualTerms(e.target.checked)}
                    />
                    <span>إظهار المصطلحات العلمية بالإنجليزية والعربية معاً في الشرح</span>
                  </label>

                  <p className="text-[11px] font-semibold text-[#666666]">
                    ملاحظة: مادتا التاريخ واللغة العربية تدرّسان بالعربية 100% في جميع المسارات.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={() => setOnboardStep(1)}
                    className="px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>تعديل الشعبة</span>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCompleteOnboarding}
                    className="px-6 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{loading ? 'جاري التجهيز...' : 'اعتماد المواد الـ 4 والبدء'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ======================== SPLIT-SCREEN AUTH VIEW ========================
  if (viewMode === 'auth') {
    return (
      <div className="min-h-screen bg-[#F4F5F7] text-[#1A1A1A] grid grid-cols-1 lg:grid-cols-12" dir="rtl">
        <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 bg-white border-l border-[#E5E7EB]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMode('landing')}
              className="flex items-center gap-2.5 text-sm font-extrabold text-[#1A1A1A] cursor-pointer"
            >
              <img src="/logo.jpg" alt="يلا نذاكر" className="w-9 h-9 rounded-xl object-cover border border-[#E5E7EB]" />
              <span>يلا نذاكر</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('landing')}
              className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A] hover:border-[#E60000] cursor-pointer"
            >
              العودة للرئيسية
            </button>
          </div>

          <div className="max-w-md w-full mx-auto my-8 space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1A1A1A]">
                {authTab === 'login' && 'تسجيل الدخول إلى منصتك'}
                {authTab === 'register' && 'إنشاء حساب طالب جديد'}
                {authTab === 'forgot' && 'استعادة كلمة المرور'}
                {authTab === 'parent' && 'بوابة متابعة ولي الأمر'}
              </h1>
              <p className="text-xs text-[#666666] mt-1">
                المعلم الذكي زيكو · بنك +2,040 سؤال مجاب · متابعة لحظية
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-[11px] font-bold">
              {[
                { id: 'login', label: 'دخول' },
                { id: 'register', label: 'حساب جديد' },
                { id: 'forgot', label: 'نسيت الرقم' },
                { id: 'parent', label: 'ولي أمر' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setAuthTab(t.id as any);
                  }}
                  className={`py-2 rounded-lg transition cursor-pointer ${
                    authTab === t.id
                      ? 'bg-[#E60000] text-white'
                      : 'text-[#666666] hover:text-[#1A1A1A]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#CC0000]">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-[#007A00]">
                {notice}
              </div>
            )}

            {(authTab === 'login' || authTab === 'register') && (
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000] text-xs font-bold text-[#1A1A1A] flex items-center justify-center gap-2.5 transition cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-white text-[#1A1A1A] font-bold text-[11px] flex items-center justify-center border border-[#E5E7EB]">
                  G
                </span>
                <span>المتابعة باستخدام جوجل (Google)</span>
              </button>
            )}

            {authTab === 'login' && (
              <form onSubmit={handleEmailLogin} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">البريد الإلكتروني أو رقم الموبايل</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#666666] absolute right-3 top-3" />
                    <input
                      type="text"
                      required
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="name@example.com أو 01012345678"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] pr-9 pl-3 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#E60000]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1A1A1A] mb-1.5">كلمة المرور</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#666666] absolute right-3 top-3" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] pr-9 pl-9 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#E60000]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      className="absolute left-3 top-3 text-[#666666] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] disabled:opacity-60 text-white text-sm font-bold transition cursor-pointer"
                >
                  {loading ? 'جاري تسجيل الدخول...' : 'دخول إلى المنصة'}
                </button>

                <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                  <p className="text-[11px] font-semibold text-[#666666]">
                    دخول تجريبي سريع (كلمة المرور 123456):
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickDemoLogin('01012345678')}
                      className="py-2 px-3 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000] text-xs font-bold text-[#1A1A1A] text-right cursor-pointer"
                    >
                      طالب: يوسف أشرف
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDemoLogin('01066666666')}
                      className="py-2 px-3 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000] text-xs font-bold text-[#1A1A1A] text-right cursor-pointer"
                    >
                      مدرس: أ. كريم محمود
                    </button>
                  </div>
                </div>
              </form>
            )}

            {authTab === 'register' && (
              <form onSubmit={handleEmailRegister} className="space-y-3">
                {inviteCode && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#007A00] flex items-center justify-between">
                    <span>تم تفعيل كود دعوة صديقك ({inviteCode})</span>
                    <button type="button" onClick={() => setInviteCode('')} className="text-[11px] underline cursor-pointer">
                      إلغاء
                    </button>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold mb-1">الاسم الكامل</label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="مثال: أحمد محمد علي"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold mb-1">رقم الموبايل (اختياري)</label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="010xxxxxxxx"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">كود دعوة (اختياري)</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="YN12345"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-[#E60000]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">كلمة المرور (6 أحرف فأكثر)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] disabled:opacity-60 text-white text-sm font-bold transition cursor-pointer"
                >
                  {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب والبدء'}
                </button>
              </form>
            )}

            {authTab === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1">البريد الإلكتروني المسجل</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                  />
                </div>
                {forgotStep === 'reset' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold mb-1">كود الاستعادة</label>
                      <input
                        type="text"
                        required
                        value={forgotCode}
                        onChange={(e) => setForgotCode(e.target.value)}
                        placeholder="أدخل الكود المكون من 6 أرقام"
                        className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">كلمة المرور الجديدة</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E60000]"
                      />
                    </div>
                  </>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-sm font-bold transition cursor-pointer"
                >
                  {forgotStep === 'request' ? 'إرسال كود الاستعادة' : 'تأكيد كلمة المرور الجديدة'}
                </button>
              </form>
            )}

            {authTab === 'parent' && (
              <form onSubmit={handleParentLogin} className="space-y-3">
                <input
                  type="tel"
                  required
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="رقم موبايل ولي الأمر (010...)"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-xs"
                />
                <input
                  type="tel"
                  required
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="رقم موبايل الطالب"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  required
                  value={studentFullName}
                  onChange={(e) => setStudentFullName(e.target.value)}
                  placeholder="اسم الطالب الكامل"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-xs"
                />
                <input
                  type="password"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="كلمة مرور الطالب"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] px-3.5 py-2.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold cursor-pointer"
                >
                  متابعة تقرير الطالب
                </button>
              </form>
            )}
          </div>

          {/* ADMIN & MANAGEMENT PORTAL */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#E5E7EB] text-xs">
            <span className="font-bold text-[#666666]">دخول الإدارة والسوبر أدمن:</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAdminLogin}
                className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000] text-[#1A1A1A] font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#E60000]" />
                <span>بوابة الأدمن</span>
              </button>
              {!isAdminSetupDone && (
                <button
                  type="button"
                  onClick={onOpenAdminSetup}
                  className="px-3 py-1.5 rounded-lg bg-[#1A1A1A] text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#E60000]" />
                  <span>إعداد السوبر أدمن</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="hidden lg:flex lg:col-span-6 flex-col justify-center p-10 bg-[#F4F5F7]">
          <div className="max-w-lg mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E60000]">
              <Sparkles className="w-4 h-4" />
              <span>نظام المذاكرة الذكي للبكالوريا المصرية</span>
            </div>
            <h2 className="text-3xl font-extrabold text-[#1A1A1A] leading-snug">
              كل موادك، ملازمك الـ PDF، وبنك +2,040 سؤال في مكان واحد
            </h2>
            <p className="text-sm text-[#666666] leading-relaxed">
              اسأل زيكو في أي مادة من مواد تانية بكالوريا، صوّر مسائل الواجب أو إجابتك لتصحيحها خطوة بخطوة، وتابع تقدمك في المذاكرة مع مزرعة تركيز بلس.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                <Database className="w-5 h-5 text-[#E60000] mb-2" />
                <p className="text-sm font-extrabold tabular-nums text-[#1A1A1A]">+2,040 سؤال مجاب</p>
                <p className="text-xs text-[#666666] mt-1">مصنفة حسب الشعبة والوحدة والمنهج الرسمي</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                <FileText className="w-5 h-5 text-[#E60000] mb-2" />
                <p className="text-sm font-extrabold text-[#1A1A1A]">قراءة الكتب والـ PDF</p>
                <p className="text-xs text-[#666666] mt-1">ارفع أي ملخص أو صورة ليتم شرحها فوراً</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ======================== CLEAN LANDING PAGE ========================
  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#1A1A1A] flex flex-col" dir="rtl">
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 font-extrabold text-lg whitespace-nowrap shrink-0">
            <img src="/logo.jpg" alt="يلا نذاكر" className="w-9 h-9 rounded-xl object-cover border border-[#E5E7EB]" />
            <span>يلا نذاكر</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-[#666666]">
            <a href="#features" className="hover:text-[#E60000] transition whitespace-nowrap">المميزات</a>
            <a href="#bank" className="hover:text-[#E60000] transition whitespace-nowrap">بنك الـ 2,000+ سؤال</a>
            <a href="#tracks" className="hover:text-[#E60000] transition whitespace-nowrap">شُعب البكالوريا</a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton apkUrl={apkUrl} compact />
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000] text-xs font-bold text-[#1A1A1A] cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E60000]" />
              <span>دخول الأدمن</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setViewMode('auth');
              }}
              className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#1A1A1A] hover:border-[#E60000] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setViewMode('auth');
              }}
              className="px-4 py-2 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              ابدأ مجاناً
            </button>
          </div>
        </div>
      </header>

      <section id="top" className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-12 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E60000]">
            <Sparkles className="w-4 h-4" />
            <span>منصة تانية بكالوريا المصرية 2026 / 2027</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.25] tracking-tight text-[#1A1A1A]">
            ذاكر للبكالوريا بذكاء.. كأنك بتكلم{' '}
            <span className="text-[#E60000]">أشطر مدرس</span> على واتساب
          </h1>

          <p className="text-sm sm:text-base text-[#666666] leading-relaxed max-w-xl">
            منصة تعليمية حديثة لطلاب تانية بكالوريا في مصر تجمع الذكاء الاصطناعي زيكو، بنك +2,040 سؤال محلول، تحديات الـ 60 ثانية، ومزرعة تركيز بلس في واجهة واحدة منظمة.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setViewMode('auth');
              }}
              className="px-6 py-3 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <span>ابدأ المذاكرة مجاناً</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('01012345678')}
              disabled={loading}
              className="px-5 py-3 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#E60000] text-sm font-bold text-[#1A1A1A] inline-flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 text-[#E60000]" />
              <span>{loading ? 'جاري الدخول...' : 'دخول تجريبي كطالب'}</span>
            </button>
            <PWAInstallButton apkUrl={apkUrl} />
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center gap-5 text-xs text-[#666666]">
            <span className="tabular-nums font-bold">4 شُعب متخصصة للبكالوريا</span>
            <span>·</span>
            <span className="tabular-nums font-bold">+2,040 سؤال مجاب بالتفصيل</span>
            <span>·</span>
            <span className="font-bold">دعم المعادلات الرياضية والصور والـ PDF</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.06)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5E7EB] bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#E60000] text-white font-extrabold text-sm flex items-center justify-center">
                  ز
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#1A1A1A]">زيكو — المعلم الذكي الشامل</p>
                  <p className="text-[11px] font-semibold text-[#009900]">متصل الآن · منهج تانية بكالوريا</p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#E60000]">معاينة تفاعلية</span>
            </div>

            <div className="p-4 space-y-3 bg-[#F4F5F7] max-h-[420px] overflow-y-auto">
              <div className="flex justify-start">
                <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#FEF2F2] border border-red-200 text-[#1A1A1A] px-3.5 py-2.5 text-xs leading-relaxed font-semibold">
                  {demoPreviewKey === 'ohm' && 'اشرحلي قانون أوم للدوائر المغلقة بالجدول والخطوات لو سمحت'}
                  {demoPreviewKey === 'quiz' && 'هاتلي سؤال مستويات عليا في الفيزياء من بنك الـ 2,000+ سؤال واختبرني فيه'}
                  {demoPreviewKey === 'summary' && 'لخّصلي تفاعل الأسترة في الكيمياء العضوية في سطور بسيطة'}
                </div>
              </div>

              <div className="flex justify-end">
                <div className="w-full rounded-2xl rounded-tl-sm border border-[#E5E7EB] bg-white p-3.5 shadow-xs">
                  <RichMessageRenderer content={DEMO_CHAT_PROMPTS[demoPreviewKey]} demoMode />
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-[#E5E7EB] bg-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'quiz', label: 'اختبار تفاعلي' },
                  { id: 'ohm', label: 'معادلات + جدول' },
                  { id: 'summary', label: 'ملخص كيمياء' },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setDemoPreviewKey(chip.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      demoPreviewKey === chip.id
                        ? 'border-[#E60000] bg-red-50 text-[#E60000]'
                        : 'border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setViewMode('auth');
                }}
                className="w-8 h-8 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white flex items-center justify-center cursor-pointer"
                title="ابدأ محادثتك الحقيقية"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-[#E5E7EB] bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold text-[#1A1A1A]">بيئة مذاكرة متكاملة مصممة للتركيز والنتيجة</h2>
            <p className="text-sm text-[#666666] mt-1.5">
              كل أداة في المنصة مبنية لتختصر وقت الفهم والمراجعة قبل الامتحان
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: MessageSquare,
                title: 'زيكو AI في محادثة واحدة شاملة',
                desc: 'اسأل زيكو في جميع المواد، ارفع صوراً لتصحيح إجابتك، وحل مسائل الكتب في لحظات.',
              },
              {
                icon: Database,
                title: 'بنك أسئلة يتخطى +2,040 سؤال',
                desc: 'أسئلة مصنفة حسب الشعبة والوحدة مع الحل النموذجي الكامل والقوانين المستخدمة.',
              },
              {
                icon: FileText,
                title: 'تحليل ملفات الـ PDF والملخصات',
                desc: 'ارفع ملازمك أو افتح ملفات المكتبة المجانية مع زيكو للشرح والتلخيص الفوري.',
              },
              {
                icon: Layers,
                title: 'امتحانك من أخطائك',
                desc: 'أي خطأ تحفظه المنصة في خزنة مخصصة حتى تجيب عليه مرتين متتاليتين بشكل صحيح.',
              },
              {
                icon: Camera,
                title: 'تركيز بلس ومزرعتك الواقعية 3D',
                desc: 'جلسات مذاكرة ساعتين بالكاميرا أو 5 ساعات لتنمية أشجار مزرعتك ورفع ترتيبك.',
              },
              {
                icon: Users,
                title: 'لوحة شرف الجمهورية وتحدي 60 ثانية',
                desc: 'نافس زملاءك في نفس الشعبة وتابع ترتيبك القومي يومياً.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl border border-[#E5E7EB] bg-[#F4F5F7] space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-[#E60000] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1A1A1A]">{item.title}</h3>
                  <p className="text-xs text-[#666666] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="tracks" className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-14 space-y-8">
        <div id="bank" className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1A1A1A]">شُعب تانية بكالوريا المصرية</h2>
            <p className="text-sm text-[#666666] mt-1">
              اختر مسارك عند التسجيل ليتم ضبط جميع المواد الـ 4 وبنك الأسئلة تلقائياً
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              setViewMode('auth');
            }}
            className="px-4 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>استكشف بنك الـ 2,040+ سؤال الآن</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'طب وعلوم حياة', sub: 'الفيزياء، الرياضيات، والمواد الأساسية', count: '540+ سؤال تخصصي' },
            { title: 'هندسة وعلوم حاسب', sub: 'البرمجة والخوارزميات، الكيمياء، والمواد الأساسية', count: '540+ سؤال تخصصي' },
            { title: 'الأعمال والاقتصاد', sub: 'الاقتصاد، الإحصاء، والمواد الأساسية', count: '480+ سؤال تخصصي' },
            { title: 'الآداب والفنون', sub: 'علم النفس، اللغة الثانية، التاريخ، والأدب', count: '480+ سؤال تخصصي' },
          ].map((tr, i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <BookOpen className="w-5 h-5 text-[#E60000]" />
                <h3 className="text-sm font-extrabold text-[#1A1A1A] pt-1">{tr.title}</h3>
                <p className="text-xs text-[#666666] leading-relaxed">{tr.sub}</p>
              </div>
              <div className="pt-3 border-t border-[#E5E7EB] text-xs font-bold text-[#E60000] tabular-nums">
                {tr.count}
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-[#E5E7EB] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#666666]">
          <div className="flex items-center gap-2 font-bold text-[#1A1A1A]">
            <UserCheck className="w-4 h-4 text-[#E60000]" />
            <span>منصة يلا نذاكر — بيئة المذاكرة الذكية لطلاب تانية بكالوريا</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="hover:text-[#E60000] font-bold cursor-pointer inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E60000]" />
              <span>بوابة الإدارة (الأدمن)</span>
            </button>
            {!isAdminSetupDone && (
              <button
                type="button"
                onClick={onOpenAdminSetup}
                className="hover:text-[#E60000] font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#E60000]" />
                <span>إعداد السوبر أدمن</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
