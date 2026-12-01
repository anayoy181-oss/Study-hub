import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  Globe,
  Lock,
  Mail,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { apiFetch, setToken } from '../utils/api';
import { UserProfile } from '../types';
import { playChime, playSoftClick } from '../utils/sound';
import { StudyHubLogo } from './StudyHubLogo';

/* ============================================================================
   StudyHub — Modular Landing & Authentication Interface
   Palette: Primary Indigo (#4F46E5), Accents Cyan (#06B6D4) & Emerald (#10B981)
   Modes: Alabaster Light (#F4F6FB) & Obsidian Cyber-Academy Dark (#070B14)
   ============================================================================ */

interface CourseItem {
  id: string;
  title: string;
  category: 'science' | 'languages' | 'programming';
  categoryLabel: string;
  instructor: string;
  lessonsCount: number;
  level: string;
  progress: number;
  summary: string;
  units: string[];
}

const COURSES_DATA: CourseItem[] = [
  {
    id: 'phys-rc',
    title: 'الفيزياء الحديثة والدوائر الكهربائية',
    category: 'science',
    categoryLabel: 'المواد العلمية',
    instructor: 'د. أحمد الديب',
    lessonsCount: 24,
    level: 'مستوى متقدم',
    progress: 78,
    summary: 'تغطية شاملة لقوانين كيرشوف، المكثفات RC، والحث الكهرومغناطيسي مع مسائل تدريبية محلولة بالخطوات.',
    units: ['التيار المستمر وقانون أوم', 'شحن وتفريغ المكثفات RC', 'الحث الكهرومغناطيسي والمحولات'],
  },
  {
    id: 'chem-org',
    title: 'الكيمياء التحليلية والعضوية',
    category: 'science',
    categoryLabel: 'المواد العلمية',
    instructor: 'د. هناء الزيني',
    lessonsCount: 20,
    level: 'أساسي وتطبيقي',
    progress: 64,
    summary: 'فهم المعايرة الحمضية والقاعدية، حسابات الأس الهيدروجيني، وتفاعلات الأسترة والأحماض الكربوكسيلية.',
    units: ['الاتزان الأيوني وحسابات pH', 'المعايرة ونقطة التكافؤ', 'الكحولات والأحماض والإسترات'],
  },
  {
    id: 'prog-algo',
    title: 'هياكل البيانات والخوارزميات بـ Python',
    category: 'programming',
    categoryLabel: 'البرمجة',
    instructor: 'م. طارق المنصور',
    lessonsCount: 32,
    level: 'تأسيسي إلى متقدم',
    progress: 86,
    summary: 'بناء أساس برمجي قوي عبر تحليل التعقيد الزمني Big-O، البحث الثنائي، المكدس والطابور، والأشجار.',
    units: ['التعقيد الزمني Big-O', 'خوارزميات البحث والترتيب', 'المكدس والطابور والقوائم المترابطة'],
  },
  {
    id: 'web-full',
    title: 'تطوير واجهات الويب الحديثة HTML & JS',
    category: 'programming',
    categoryLabel: 'البرمجة',
    instructor: 'م. سلمى نادر',
    lessonsCount: 28,
    level: 'تطبيق عملي',
    progress: 52,
    summary: 'تصميم واجهات سريعة الاستجابة باستخدام CSS Grid و Flexbox وبناء تطبيقات تفاعلية بـ JavaScript.',
    units: ['هيكلة HTML5 الدلالية', 'التخطيط الحديث Grid و Flexbox', 'برمجة DOM والتفاعل اللحظي'],
  },
  {
    id: 'eng-acad',
    title: 'اللغة الإنجليزية الأكاديمية والكتابة',
    category: 'languages',
    categoryLabel: 'اللغات',
    instructor: 'أ. ندى شريف',
    lessonsCount: 18,
    level: 'ثاني بكالوريا',
    progress: 71,
    summary: 'إتقان الأزمنة المعقدة، مهارات الفهم النقدي للنصوص، وكتابة المقال الأكاديمي المنظم دون أخطاء.',
    units: ['القواعد التركيبية المتقدمة', 'تحليل النصوص والاستنتاج', 'كتابة المقال والترجمة الدقيقة'],
  },
  {
    id: 'arab-rhet',
    title: 'اللغة العربية — النحو والبلاغة التطبيقية',
    category: 'languages',
    categoryLabel: 'اللغات',
    instructor: 'أ. حسام الدين',
    lessonsCount: 22,
    level: 'منهج متكامل',
    progress: 90,
    summary: 'تبسيط المشتقات والمصادر وإعراب الجمل مع تدريبات تطبيقية على النصوص الشعرية والنثرية.',
    units: ['أبنية المشتقات والمصادر', 'الأدب والنصوص المتحررة', 'البلاغة والتذوق الأدبي'],
  },
];

const MINI_QUIZ = {
  question: 'في دائرة شحن مكثف (RC)، ماذا يمثل حاصل ضرب المقاومة في السعة (R × C)؟',
  options: [
    'شدة التيار العظمى في الدائرة',
    'ثابت الزمن (τ) اللازم لوصول الشحنة إلى 63% تقريباً',
    'الطاقة الكهربائية المختزنة الكلية',
  ],
  correctIndex: 1,
  explanation: 'ثابت الزمن τ = R · C يقاس بالثانية ويحدد سرعة شحن أو تفريغ المكثف في الدائرة.',
};

const SUMMARY_SNIPPETS: Record<string, { title: string; formula: string; points: string[] }> = {
  physics: {
    title: 'ملخص قانون أوم للدوائر المغلقة',
    formula: 'V_B = I · (R_eq + r)',
    points: [
      'احسب المقاومة المكافئة للدائرة الخارجية أولاً.',
      'شدة التيار الكلي تتناسب عكسياً مع المقاومة الكلية.',
      'فرق الجهد بين قطبي البطارية يقل بزيادة التيار.',
    ],
  },
  programming: {
    title: 'ملخص خوارزمية البحث الثنائي',
    formula: 'O(log₂ n) — Time Complexity',
    points: [
      'يشترط أن تكون المصفوفة مرتبة تصاعدياً أو تنازلياً.',
      'يتم تقليص نطاق البحث إلى النصف في كل خطوة.',
      'أسرع بمراحل من البحث الخطي في البيانات الكبيرة.',
    ],
  },
  chemistry: {
    title: 'ملخص نقطة التكافؤ في المعايرة',
    formula: 'Ca · Va = Cb · VbE',
    points: [
      'عند نقطة التكافؤ تتساوى كمية المادة المتفاعلة للحمض والقاعدة.',
      'يتغير لون الكاشف اللوني بدقة عند هذا الحد.',
      'يستخدم لتحديد التركيز المجهول بدقة مخبرية.',
    ],
  },
};

interface StudyHubLandingProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (user: UserProfile) => void;
  onOpenAdminLogin: () => void;
  onOpenAdminSetup: () => void;
  isAdminSetupDone: boolean;
}

export const StudyHubLanding: React.FC<StudyHubLandingProps> = ({
  isDark,
  onToggleTheme,
  onAuthenticated,
  onOpenAdminLogin,
  onOpenAdminSetup,
  isAdminSetupDone,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);

  // Mobile Menu & Modal States
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);

  // Courses Filter State
  const [courseFilter, setCourseFilter] = useState<'all' | 'science' | 'languages' | 'programming'>('all');
  const [courseSearch, setCourseSearch] = useState('');

  // Interactive Bento States (Schedule, Mini Quiz, Smart Summary)
  const [scheduleItems, setScheduleItems] = useState([
    { id: 1, title: 'مراجعة دوائر التيار والمكثفات', time: '05:00 م', done: true },
    { id: 2, title: 'حل 15 مسألة خوارزميات Python', time: '06:30 م', done: true },
    { id: 3, title: 'تلخيص قواعد اللغة الإنجليزية', time: '08:00 م', done: false },
  ]);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [summaryTab, setSummaryTab] = useState<'physics' | 'programming' | 'chemistry'>('physics');
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Auth Form States
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Intersection Observer for subtle scroll-reveal animations
  useEffect(() => {
    const container = rootRef.current;
    if (!container) return;
    const targets = container.querySelectorAll('.sh-reveal');
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // OAuth popup listener
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data.token && event.data.user) {
        setToken(event.data.token);
        playChime(false);
        setAuthModalOpen(false);
        onAuthenticated(event.data.user);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onAuthenticated]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return COURSES_DATA.filter((course) => {
      const matchesCategory = courseFilter === 'all' || course.category === courseFilter;
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q) ||
        course.categoryLabel.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [courseFilter, courseSearch]);

  const scheduleProgress = Math.round(
    (scheduleItems.filter((item) => item.done).length / scheduleItems.length) * 100
  );

  const openAuthModal = (mode: 'login' | 'register' = 'login') => {
    playSoftClick();
    setAuthMode(mode);
    setError('');
    setNotice('');
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login-email', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      setToken(res.token);
      playChime(false);
      setAuthModalOpen(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر تسجيل الدخول، تأكد من البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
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
        }),
      });
      setToken(res.token);
      playChime(false);
      setAuthModalOpen(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر إنشاء الحساب');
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
          body: JSON.stringify({ identifier: forgotIdentifier.trim() }),
        });
        setForgotStep('reset');
        setNotice(`تم إرسال كود الاسترجاع (${res.whatsappDemoCode || '123456'}) بنجاح.`);
      } else {
        await apiFetch('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            phone: forgotIdentifier.trim(),
            otpCode: forgotCode.trim(),
            newPassword: forgotNewPassword,
          }),
        });
        setNotice('تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول الآن.');
        setAuthMode('login');
        setForgotStep('request');
      }
    } catch (err: any) {
      setError(err.message || 'تعذر تنفيذ طلب استعادة كلمة المرور');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoStudentLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/login-email', {
        method: 'POST',
        body: JSON.stringify({ identifier: '01012345678', password: '123456' }),
      });
      setToken(res.token);
      playChime(false);
      setAuthModalOpen(false);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'تعذر الدخول للحساب التجريبي');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/google/url');
      if (res?.url) {
        window.open(res.url, 'studyhub_google_oauth', 'width=520,height=640');
      }
    } catch (err: any) {
      setError(err.message || 'تسجيل Google غير متاح حالياً — استخدم البريد أو رقم الهاتف.');
    } finally {
      setLoading(false);
    }
  };

  const scrollToSection = (id: string) => {
    playSoftClick();
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      ref={rootRef}
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] relative overflow-x-hidden transition-colors duration-200"
    >
      {/* Subtle Ambient Background Mesh */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 right-[-10%] w-[520px] h-[520px] rounded-full bg-[#4F46E5]/10 dark:bg-[#4F46E5]/20 blur-3xl" />
        <div className="absolute top-[30%] -left-32 w-[420px] h-[420px] rounded-full bg-[#06B6D4]/10 dark:bg-[#06B6D4]/15 blur-3xl" />
      </div>

      {/* =====================================================================
          SECTION 1: STICKY GLASS NAVBAR
          ===================================================================== */}
      <header className="sticky top-0 z-40 glass-navbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Mark & Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="focus-visible:outline-2 focus-visible:outline-[#4F46E5] rounded-xl"
          >
            <StudyHubLogo size="md" />
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569] dark:text-slate-300">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('hero');
              }}
              className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#4F46E5]"
            >
              الرئيسية
            </a>
            <a
              href="#courses"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('courses');
              }}
              className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#4F46E5]"
            >
              المسارات
            </a>
            <a
              href="#tools"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('tools');
              }}
              className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#4F46E5]"
            >
              أدوات المذاكرة
            </a>
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onOpenAdminLogin();
              }}
              className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#4F46E5] cursor-pointer"
            >
              لوحة الإدارة
            </button>
          </nav>

          {/* Zone 3: Theme Switcher + Primary Login CTA + Mobile Hamburger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onToggleTheme();
              }}
              aria-label={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              title={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 text-[#0F172A] dark:text-slate-100 hover:border-[#4F46E5] flex items-center justify-center transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#06B6D4]" /> : <Moon className="w-4 h-4 text-[#4F46E5]" />}
            </button>

            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-xl sh-btn-primary text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              تسجيل الدخول
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                setMobileMenuOpen((prev) => !prev);
              }}
              aria-label="فتح القائمة"
              className="md:hidden w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/70 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Responsive Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-bold">
              <button
                type="button"
                onClick={() => scrollToSection('hero')}
                className="text-right px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                الرئيسية
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('courses')}
                className="text-right px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                المسارات والمواد
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('tools')}
                className="text-right px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                أدوات المذاكرة
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdminLogin();
                }}
                className="text-right px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-[#4F46E5] dark:text-[#22D3EE] cursor-pointer"
              >
                دخول لوحة الإدارة
              </button>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="flex-1 py-2.5 rounded-xl sh-btn-primary text-xs font-bold cursor-pointer"
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                حساب جديد
              </button>
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          SECTION 2: HERO SECTION WITH PURE CSS/SVG DASHBOARD ILLUSTRATION
          ===================================================================== */}
      <main className="relative z-10">
        <section id="hero" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy & Dual CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-sm font-extrabold text-[#4F46E5] dark:text-[#22D3EE] tracking-wide">
                StudyHub — منصة التعلم والتركيز الذكي
              </p>

              <h1
                className="font-display font-extrabold leading-[1.2] text-[#0F172A] dark:text-white"
                style={{ fontSize: 'clamp(2.1rem, 4vw, 3.4rem)', textWrap: 'balance' }}
              >
                تعلّم بتركيز أعلى، ونظّم مسارك الدراسي بذكاء مع{' '}
                <span className="bg-gradient-to-l from-[#4F46E5] via-[#06B6D4] to-[#10B981] bg-clip-text text-transparent">
                  StudyHub
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#475569] dark:text-slate-300 leading-relaxed max-w-xl">
                منصة StudyHub تجمع بين الشروحات المرئية، والكتب والملخصات، وجلسات المذاكرة بالكاميرا الذكية،
                وواحة الإنجاز ثلاثية الأبعاد، والمساعد الذكي زيكو في تجربة واحدة متكاملة.
              </p>

              {/* Dual Action Buttons + Instant Student Quick Entry */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="btn-3d btn-3d-primary px-6 py-3.5 text-sm font-extrabold flex items-center gap-2 whitespace-nowrap"
                >
                  <span>ابدأ المذاكرة الآن</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleDemoStudentLogin}
                  disabled={loading}
                  className="btn-3d btn-3d-emerald px-5 py-3.5 text-sm font-extrabold whitespace-nowrap"
                >
                  {loading ? 'جاري الدخول...' : 'دخول سريع كطالب'}
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('courses')}
                  className="btn-3d btn-3d-ghost px-5 py-3.5 text-sm font-extrabold whitespace-nowrap"
                >
                  استكشف المسارات
                </button>
              </div>

              {/* Clean Quantitative Metadata (Zero Pills) */}
              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#475569] dark:text-slate-400 tabular-nums">
                <span className="font-bold text-[#0F172A] dark:text-slate-200">+2,040 سؤال محلول</span>
                <span aria-hidden="true">·</span>
                <span>144 درس مرئي ومكتوب</span>
                <span aria-hidden="true">·</span>
                <span>متابعة لحظية للتقدم</span>
              </div>
            </div>

            {/* Abstract Modern Study Dashboard Illustration (Pure CSS + Inline SVG) */}
            <div className="lg:col-span-6">
              <div className="glass-card p-5 sm:p-7 rounded-[24px] relative overflow-hidden">
                {/* Decorative top accent line */}
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-l from-[#4F46E5] via-[#06B6D4] to-[#10B981]" />

                {/* Illustration Header */}
                <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200/70 dark:border-slate-700/70">
                  <div>
                    <p className="text-xs text-[#475569] dark:text-slate-400">لوحة الإنجاز الأسبوعية</p>
                    <h2 className="font-display font-bold text-base sm:text-lg text-[#0F172A] dark:text-white mt-0.5">
                      مؤشر التركيز وإتمام المسارات
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-[#10B981] tabular-nums">
                    +18% تحسن هذا الأسبوع
                  </span>
                </div>

                {/* Inner CSS + SVG Visual Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 pt-5 items-center">
                  {/* Circular Progress SVG Ring */}
                  <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60">
                    <svg viewBox="0 0 120 120" className="w-28 h-28" aria-label="نسبة إنجاز الخطة الأسبوعية 84%">
                      <defs>
                        <linearGradient id="sh_ring_grad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#06B6D4" />
                          <stop offset="100%" stopColor="#10B981" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="10"
                        className="text-slate-200 dark:text-slate-700"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke="url(#sh_ring_grad)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray="301.6"
                        strokeDashoffset="48"
                        transform="rotate(-90 60 60)"
                      />
                      <text
                        x="60"
                        y="58"
                        textAnchor="middle"
                        className="fill-[#0F172A] dark:fill-white font-display font-extrabold text-xl"
                      >
                        84%
                      </text>
                      <text
                        x="60"
                        y="75"
                        textAnchor="middle"
                        className="fill-[#475569] dark:fill-slate-400 text-[10px] font-bold"
                      >
                        إتمام الخطة
                      </text>
                    </svg>
                    <p className="text-xs font-bold text-[#0F172A] dark:text-slate-200 mt-2 tabular-nums">
                      14.5 ساعة تركيز مسجلة
                    </p>
                  </div>

                  {/* Pure SVG Bar Chart & Subject Progress Lines */}
                  <div className="sm:col-span-7 space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/60">
                      <div className="flex items-center justify-between text-xs mb-3">
                        <span className="font-bold text-[#0F172A] dark:text-slate-200">ساعات المذاكرة اليومية</span>
                        <span className="text-[#4F46E5] dark:text-[#22D3EE] font-bold tabular-nums">السبت — الجمعة</span>
                      </div>
                      <svg viewBox="0 0 260 88" className="w-full h-22 overflow-visible" aria-hidden="true">
                        <defs>
                          <linearGradient id="sh_bar_grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4F46E5" />
                            <stop offset="100%" stopColor="#06B6D4" />
                          </linearGradient>
                        </defs>
                        {[
                          { x: 10, h: 42, label: 'س' },
                          { x: 46, h: 58, label: 'ح' },
                          { x: 82, h: 48, label: 'ن' },
                          { x: 118, h: 72, label: 'ث' },
                          { x: 154, h: 62, label: 'ر' },
                          { x: 190, h: 80, label: 'خ' },
                          { x: 226, h: 54, label: 'ج' },
                        ].map((bar) => (
                          <g key={bar.label}>
                            <rect
                              x={bar.x}
                              y={82 - bar.h}
                              width="22"
                              height={bar.h}
                              rx="6"
                              fill="url(#sh_bar_grad)"
                              opacity={bar.h >= 70 ? 1 : 0.78}
                            />
                          </g>
                        ))}
                      </svg>
                    </div>

                    {/* Clean Horizontal Metric Progress */}
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-bold">المواد العلمية</span>
                          <span className="tabular-nums text-[#475569] dark:text-slate-400">78%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full w-[78%] rounded-full bg-gradient-to-l from-[#4F46E5] to-[#06B6D4]" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-bold">البرمجة والخوارزميات</span>
                          <span className="tabular-nums text-[#475569] dark:text-slate-400">86%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className="h-full w-[86%] rounded-full bg-[#10B981]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            SECTION 3: INTERACTIVE COURSES / SUBJECTS GRID
            ===================================================================== */}
        <section id="courses" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sh-reveal">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">
                01. المسارات والمواد الدراسية
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">
                استكشف المسارات التعليمية التفاعلية
              </h2>
            </div>

            {/* Filter Segmented Control + Quick Search */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="تصفية المسارات"
                className="flex flex-wrap items-center gap-1 p-1.5 rounded-2xl glass-card"
              >
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'science', label: 'المواد العلمية' },
                  { id: 'languages', label: 'اللغات' },
                  { id: 'programming', label: 'البرمجة' },
                ].map((tab) => {
                  const active = courseFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        playSoftClick();
                        setCourseFilter(tab.id as any);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-[#4F46E5] text-white shadow-sm'
                          : 'text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="ابحث عن مادة أو مدرس..."
                className="px-4 py-2.5 rounded-2xl glass-card text-xs text-[#0F172A] dark:text-white placeholder:text-slate-400 outline-none focus:border-[#4F46E5] w-full sm:w-52"
              />
            </div>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="glass-card p-10 text-center space-y-3">
              <p className="text-sm font-bold text-[#475569] dark:text-slate-300">
                لا توجد مسارات مطابقة لبحثك الحالي.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCourseFilter('all');
                  setCourseSearch('');
                }}
                className="px-4 py-2 rounded-xl sh-btn-primary text-xs font-bold cursor-pointer"
              >
                عرض جميع المسارات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => {
                const CategoryIcon =
                  course.category === 'science'
                    ? FlaskConical
                    : course.category === 'programming'
                    ? Code2
                    : Globe;

                return (
                  <article
                    key={course.id}
                    className="glass-card p-6 flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#4F46E5]/10 dark:bg-[#4F46E5]/20 text-[#4F46E5] dark:text-[#22D3EE] flex items-center justify-center shrink-0">
                          <CategoryIcon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">
                          {course.categoryLabel}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-extrabold text-[#0F172A] dark:text-white leading-snug">
                        {course.title}
                      </h3>

                      {/* Clean unboxed metadata (Zero-Pill Rule) */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                        <span className="font-bold text-[#0F172A] dark:text-slate-200">{course.instructor}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.lessonsCount} درس</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.level}</span>
                      </div>

                      <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed line-clamp-2">
                        {course.summary}
                      </p>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-[#475569] dark:text-slate-400">معدل الإنجاز في المسار</span>
                          <span className="font-bold text-[#10B981] tabular-nums">{course.progress}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-[#10B981] to-[#06B6D4]"
                            style={{ width: `${course.progress}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playSoftClick();
                          setSelectedCourse(course);
                        }}
                        className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-[#4F46E5] text-[#0F172A] hover:text-white dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-[#4F46E5] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>معاينة المنهج والبدء</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* =====================================================================
            SECTION 4: STUDY TOOLS / FEATURES BENTO GRID
            ===================================================================== */}
        <section id="tools" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sh-reveal">
          <div className="space-y-2 mb-8">
            <p className="text-xs font-bold text-[#10B981]">
              02. أدوات المذاكرة الذكية
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white">
              أدوات عملية تختصر وقت المذاكرة وتضاعف الفهم
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bento Card 1 (col-span-7): Interactive Study Schedule */}
            <div className="lg:col-span-7 glass-card p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#4F46E5]/10 dark:bg-[#4F46E5]/20 text-[#4F46E5] dark:text-[#22D3EE] flex items-center justify-center">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#0F172A] dark:text-white">
                      جداول مذاكرة تفاعلية
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      جرّب تحديد مهامك اليومية وشاهد تقدمك الفوري
                    </p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-[#10B981] tabular-nums">
                  {scheduleProgress}% مكتمل
                </span>
              </div>

              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                  style={{ width: `${scheduleProgress}%` }}
                />
              </div>

              <div className="space-y-2.5">
                {scheduleItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setScheduleItems((prev) =>
                        prev.map((row) => (row.id === item.id ? { ...row, done: !row.done } : row))
                      );
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      item.done
                        ? 'bg-[#10B981]/10 border-[#10B981]/30'
                        : 'bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 hover:border-[#4F46E5]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                          item.done
                            ? 'bg-[#10B981] border-[#10B981] text-white'
                            : 'border-slate-400 dark:border-slate-500'
                        }`}
                      >
                        {item.done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          item.done ? 'line-through text-[#475569] dark:text-slate-400' : ''
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <span className="text-xs text-[#475569] dark:text-slate-400 tabular-nums shrink-0">
                      {item.time}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bento Card 2 (col-span-5): Interactive Practice Quiz */}
            <div className="lg:col-span-5 glass-card p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#06B6D4]/15 text-[#0891B2] dark:text-[#22D3EE] flex items-center justify-center">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[#0F172A] dark:text-white">
                    اختبارات تفاعلية فورية
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    تصحيح لحظي مع تفسير الإجابة الصحيحة
                  </p>
                </div>
              </div>

              <p className="text-sm font-bold text-[#0F172A] dark:text-slate-100 leading-relaxed">
                {MINI_QUIZ.question}
              </p>

              <div className="space-y-2">
                {MINI_QUIZ.options.map((opt, idx) => {
                  const chosen = quizChoice === idx;
                  const isCorrect = idx === MINI_QUIZ.correctIndex;
                  let cls =
                    'bg-white/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 hover:border-[#4F46E5]';
                  if (quizChoice !== null) {
                    if (isCorrect) {
                      cls = 'bg-[#10B981]/15 border-[#10B981] text-[#065F46] dark:text-[#6EE7B7]';
                    } else if (chosen) {
                      cls = 'bg-red-500/10 border-red-500 text-red-700 dark:text-red-300';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        playSoftClick();
                        setQuizChoice(idx);
                      }}
                      className={`w-full p-3 rounded-xl border text-right text-xs font-bold transition-colors cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {quizChoice !== null && (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                  {quizChoice === MINI_QUIZ.correctIndex ? '✓ إجابة دقيقة: ' : 'توضيح: '}
                  {MINI_QUIZ.explanation}
                </div>
              )}
            </div>

            {/* Bento Card 3 (col-span-5): Smart Summaries */}
            <div className="lg:col-span-5 glass-card p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#0F172A] dark:text-white">
                      ملخصات ذكية
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-slate-400">
                      أهم القوانين والأفكار في ثوانٍ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const active = SUMMARY_SNIPPETS[summaryTab];
                    navigator.clipboard?.writeText(`${active.title}\n${active.formula}\n- ${active.points.join('\n- ')}`);
                    setCopiedSummary(true);
                    setTimeout(() => setCopiedSummary(false), 1800);
                  }}
                  className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE] hover:underline cursor-pointer"
                >
                  {copiedSummary ? 'تم النسخ ✓' : 'نسخ الملخص'}
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/70">
                {[
                  { id: 'physics', label: 'الفيزياء' },
                  { id: 'programming', label: 'البرمجة' },
                  { id: 'chemistry', label: 'الكيمياء' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSummaryTab(t.id as any)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      summaryTab === t.id
                        ? 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white shadow-sm'
                        : 'text-[#475569] dark:text-slate-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                <h4 className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
                  {SUMMARY_SNIPPETS[summaryTab].title}
                </h4>
                <p
                  dir="ltr"
                  className="px-3 py-2 rounded-xl bg-[#0F172A] text-[#22D3EE] font-mono-nums text-xs text-center font-semibold"
                >
                  {SUMMARY_SNIPPETS[summaryTab].formula}
                </p>
                <ul className="space-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                  {SUMMARY_SNIPPETS[summaryTab].points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bento Card 4 (col-span-7): Full Platform Ecosystem CTA */}
            <div className="lg:col-span-7 glass-card p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
              <div className="space-y-3 max-w-xl">
                <p className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">
                  منظومة StudyHub الكاملة للطالب
                </p>
                <h3 className="font-display text-2xl font-extrabold text-[#0F172A] dark:text-white leading-snug">
                  افتح مساحة العمل الكاملة: المساعد الذكي زيكو، جلسات التركيز، وبنك الأسئلة
                </h3>
                <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                  بمجرد تسجيل دخولك إلى StudyHub، تحصل على غرف شرح تفاعلية، تصحيح واجبات بالصور،
                  نظام مذاكرة بلس، ومنافسات أوائل الجمهورية في بيئة منظمة ومتزامنة على الويب والموبايل.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="btn-3d btn-3d-emerald px-6 py-3 text-xs sm:text-sm font-extrabold"
                >
                  أنشئ حسابك المجاني الآن
                </button>
                <button
                  type="button"
                  onClick={handleDemoStudentLogin}
                  disabled={loading}
                  className="btn-3d btn-3d-ghost px-5 py-3 text-xs sm:text-sm font-extrabold"
                >
                  {loading ? 'جاري الفتح...' : 'دخول تجريبي سريع كطالب'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          SECTION 6: CLEAN FOOTER
          ===================================================================== */}
      <footer className="relative z-10 border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 space-y-3">
              <StudyHubLogo size="sm" />
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-400 leading-relaxed max-w-sm">
                منصة تعليمية عربية حديثة تجمع بين المحتوى المنظم وأدوات المذاكرة الذكية لمساعدة
                الطلاب على تحقيق أعلى الدرجات بثبات وتركيز.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-xs sm:text-sm">
              <p className="font-display font-bold text-[#0F172A] dark:text-white">روابط سريعة</p>
              <div className="grid grid-cols-2 gap-2 text-[#475569] dark:text-slate-400">
                <a
                  href="#hero"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('hero');
                  }}
                  className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE]"
                >
                  الرئيسية
                </a>
                <a
                  href="#courses"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('courses');
                  }}
                  className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE]"
                >
                  المسارات الدراسية
                </a>
                <a
                  href="#tools"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('tools');
                  }}
                  className="hover:text-[#4F46E5] dark:hover:text-[#22D3EE]"
                >
                  أدوات المذاكرة
                </a>
                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="text-right hover:text-[#4F46E5] dark:hover:text-[#22D3EE] cursor-pointer"
                >
                  لوحة تحكم الإدارة
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="font-display font-bold text-xs sm:text-sm text-[#0F172A] dark:text-white">
                تواصل معنا
              </p>
              <div className="flex items-center gap-3">
                {[
                  {
                    label: 'GitHub',
                    path: 'M12 2C6.48 2 2 6.59 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49v-1.71c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.38 9.38 0 0112 6.94c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.26 10.26 0 0022 12.25C22 6.59 17.52 2 12 2z',
                  },
                  {
                    label: 'X',
                    path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
                  },
                  {
                    label: 'YouTube',
                    path: 'M21.58 7.19a2.75 2.75 0 00-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49a2.75 2.75 0 00-1.94 1.95C2 8.91 2 12.5 2 12.5s0 3.59.42 5.31a2.75 2.75 0 001.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 001.94-1.95C22 16.09 22 12.5 22 12.5s0-3.59-.42-5.31zM10 15.5v-6l5.2 3-5.2 3z',
                  },
                ].map((icon) => (
                  <button
                    key={icon.label}
                    type="button"
                    onClick={() => openAuthModal('register')}
                    aria-label={icon.label}
                    className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-[#475569] dark:text-slate-300 hover:text-[#4F46E5] dark:hover:text-[#22D3EE] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                      <path d={icon.path} />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-slate-400">
            <span>© {new Date().getFullYear()} StudyHub. جميع الحقوق محفوظة.</span>
            <span>مصمم بتركيز على وضوح التجربة التعليمية العربية.</span>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          COURSE PREVIEW DRAWER / MODAL
          ===================================================================== */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCourse(null)}
        >
          <div
            className="max-w-lg w-full glass-card bg-white/95 dark:bg-slate-900/95 p-6 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">
                  {selectedCourse.categoryLabel} · {selectedCourse.lessonsCount} درس
                </p>
                <h3 className="font-display text-xl font-extrabold mt-1">{selectedCourse.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
              {selectedCourse.summary}
            </p>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#0F172A] dark:text-slate-200">وحدات المسار:</p>
              {selectedCourse.units.map((u, idx) => (
                <div
                  key={u}
                  className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold flex items-center gap-2.5"
                >
                  <span className="text-[#4F46E5] dark:text-[#22D3EE] tabular-nums">0{idx + 1}.</span>
                  <span>{u}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCourse(null);
                  openAuthModal('register');
                }}
                className="flex-1 py-3 rounded-xl sh-btn-primary text-xs font-bold cursor-pointer"
              >
                ابدأ هذا المسار الآن
              </button>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SECTION 5: INTERACTIVE LOGIN / SIGNUP MODAL
          ===================================================================== */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="max-w-md w-full glass-card bg-white/95 dark:bg-slate-900/95 p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-white">
                  {authMode === 'login'
                    ? 'تسجيل الدخول إلى StudyHub'
                    : authMode === 'register'
                    ? 'إنشاء حساب طالب جديد'
                    : 'استعادة كلمة المرور'}
                </h2>
                <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
                  StudyHub — مساحة المذاكرة والتركيز المتكاملة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="إغلاق نافذة الدخول"
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Auth Mode Switcher Tabs */}
            {authMode !== 'forgot' && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    authMode === 'login'
                      ? 'bg-white dark:bg-slate-900 text-[#4F46E5] dark:text-[#22D3EE] shadow-sm'
                      : 'text-[#475569] dark:text-slate-400'
                  }`}
                >
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    authMode === 'register'
                      ? 'bg-white dark:bg-slate-900 text-[#4F46E5] dark:text-[#22D3EE] shadow-sm'
                      : 'text-[#475569] dark:text-slate-400'
                  }`}
                >
                  إنشاء حساب جديد
                </button>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-600 dark:text-red-300">
                {error}
              </div>
            )}
            {notice && (
              <div className="p-3 rounded-xl bg-[#10B981]/10 border border-[#10B981]/30 text-xs font-bold text-[#059669] dark:text-[#6EE7B7]">
                {notice}
              </div>
            )}

            {/* LOGIN FORM */}
            {authMode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="رقم الهاتف أو البريد الإلكتروني"
                    className="w-full pr-10 pl-3.5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-[#4F46E5]"
                  />
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="كلمة المرور"
                    className="w-full pr-10 pl-10 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-[#4F46E5]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute left-3.5 top-3.5 text-slate-400 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="text-[#4F46E5] dark:text-[#22D3EE] font-bold hover:underline cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoStudentLogin}
                    className="text-[#10B981] font-bold hover:underline cursor-pointer"
                  >
                    دخول بحساب طالب تجريبي
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl sh-btn-primary text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'جاري تسجيل الدخول...' : 'دخول إلى منصة StudyHub'}
                </button>
              </form>
            )}

            {/* REGISTER FORM */}
            {authMode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="الاسم الكامل"
                    className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-[#4F46E5]"
                  />
                </div>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="01xxxxxxxxx (اختياري)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm tabular-nums outline-none focus:border-[#4F46E5]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="كلمة مرور (6 أحرف على الأقل)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-[#4F46E5]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl sh-btn-emerald text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب والبدء'}
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {authMode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="رقم الهاتف أو البريد المسجل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none focus:border-[#4F46E5]"
                />
                {forgotStep === 'reset' && (
                  <>
                    <input
                      type="text"
                      required
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value)}
                      placeholder="كود التحقق"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm tabular-nums"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder="كلمة المرور الجديدة"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                    />
                  </>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-xl sh-btn-primary text-xs font-bold cursor-pointer"
                  >
                    {forgotStep === 'request' ? 'إرسال كود الاسترجاع' : 'تأكيد كلمة المرور'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                  >
                    رجوع
                  </button>
                </div>
              </form>
            )}

            {/* OAuth + Direct Admin Access */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#4F46E5] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Globe className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE]" />
                <span>المتابعة بحساب Google</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalOpen(false);
                    onOpenAdminLogin();
                  }}
                  className="inline-flex items-center gap-1.5 font-bold text-[#4F46E5] dark:text-[#22D3EE] hover:underline cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>دخول لوحة الإدارة (Admin)</span>
                </button>
                {!isAdminSetupDone && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalOpen(false);
                      onOpenAdminSetup();
                    }}
                    className="text-[#475569] dark:text-slate-400 hover:underline cursor-pointer"
                  >
                    إعداد الأدمن
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
