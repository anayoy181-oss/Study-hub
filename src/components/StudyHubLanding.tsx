import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Code2,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  Globe,
  HelpCircle,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { apiFetch, setToken } from '../utils/api';
import { TrackId, UserProfile } from '../types';
import { TRACK_LIST, getTrackConfig } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { playChime, playSoftClick } from '../utils/sound';
import { StudyHubLogo } from './StudyHubLogo';
import { useToast } from './ToastProvider';

/* ============================================================================
   StudyHub — Landing Page, Live 30s Preview & Enterprise Egyptian RTL Auth
   Brand: StudyHub (English Only) | Palette: #6D28D9 + #A3E635 | #F8F7FF / #0F0F1A
   ============================================================================ */

interface CourseItem {
  id: string;
  title: string;
  subjectKey: string;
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
    subjectKey: 'الفيزياء',
    category: 'science',
    categoryLabel: 'الفيزياء',
    instructor: 'د. أحمد الديب',
    lessonsCount: 24,
    level: 'تانية بكالوريا',
    progress: 78,
    summary: 'تغطية شاملة لقوانين كيرشوف، شحن وتفريغ المكثف RC، والحث الكهرومغناطيسي بمسائل محلولة بالخطوات.',
    units: ['التيار المستمر وقانون أوم', 'شحن وتفريغ المكثفات RC', 'الحث الكهرومغناطيسي والمحولات'],
  },
  {
    id: 'chem-org',
    title: 'الكيمياء التحليلية والعضوية',
    subjectKey: 'الكيمياء',
    category: 'science',
    categoryLabel: 'الكيمياء',
    instructor: 'د. هناء الزيني',
    lessonsCount: 20,
    level: 'أساسي وتطبيقي',
    progress: 64,
    summary: 'فهم المعايرة الحمضية والقاعدية، حسابات pH، وتفاعلات الأسترة والأحماض الكربوكسيلية.',
    units: ['الاتزان الأيوني وحسابات pH', 'المعايرة ونقطة التكافؤ', 'الكحولات والأحماض والإسترات'],
  },
  {
    id: 'prog-algo',
    title: 'هياكل البيانات والخوارزميات بـ Python',
    subjectKey: 'البرمجة',
    category: 'programming',
    categoryLabel: 'البرمجة',
    instructor: 'م. طارق المنصور',
    lessonsCount: 32,
    level: 'تأسيسي إلى متقدم',
    progress: 86,
    summary: 'بناء أساس برمجي قوي عبر تحليل التعقيد الزمني Big-O، البحث الثنائي، المكدس والطابور.',
    units: ['التعقيد الزمني Big-O', 'خوارزميات البحث والترتيب', 'المكدس والطابور والقوائم المترابطة'],
  },
  {
    id: 'math-calc',
    title: 'التفاضل والتكامل والهندسة الفراغية',
    subjectKey: 'الرياضيات',
    category: 'science',
    categoryLabel: 'الرياضيات',
    instructor: 'أ. كريم العدل',
    lessonsCount: 28,
    level: 'متفوقين',
    progress: 72,
    summary: 'تدريب متدرج على النهايات، المشتقات، التكامل المحدد، وتطبيقات القيم العظمى والصغرى.',
    units: ['النهايات والاتصال', 'الاشتقاق وتطبيقاته', 'التكامل المحدد وحساب المساحات'],
  },
  {
    id: 'eng-acad',
    title: 'اللغة الإنجليزية الأكاديمية والمقال',
    subjectKey: 'اللغة الإنجليزية',
    category: 'languages',
    categoryLabel: 'اللغة الإنجليزية',
    instructor: 'أ. ندى شريف',
    lessonsCount: 18,
    level: 'ثاني بكالوريا',
    progress: 71,
    summary: 'إتقان الأزمنة، مهارات الفهم النقدي للنصوص، وكتابة المقال الأكاديمي المنظم دون أخطاء.',
    units: ['القواعد التركيبية المتقدمة', 'تحليل النصوص والاستنتاج', 'كتابة المقال والترجمة الدقيقة'],
  },
  {
    id: 'arab-rhet',
    title: 'اللغة العربية — النحو والبلاغة التطبيقية',
    subjectKey: 'اللغة العربية',
    category: 'languages',
    categoryLabel: 'اللغة العربية',
    instructor: 'أ. حسام الدين',
    lessonsCount: 22,
    level: 'منهج متكامل',
    progress: 90,
    summary: 'تبسيط المشتقات والمصادر وإعراب الجمل مع تدريبات تطبيقية على النصوص والمدارس الشعرية.',
    units: ['أبنية المشتقات والمصادر', 'الأدب والنصوص المتحررة', 'البلاغة والتذوق الأدبي'],
  },
];

const TESTIMONIALS = [
  {
    name: 'يوسف محمد محمود',
    governorate: 'القاهرة · شعبة هندسة',
    quote: 'مؤشر التركيز وبنك الأسئلة خلّاني أخلص مراجعة الفيزيا والبرمجة في أسبوعين من غير توتر.',
    rating: 5,
  },
  {
    name: 'مريم طارق حسن',
    governorate: 'الإسكندرية · شعبة طب',
    quote: 'ميزة "مش فاهم — اشرح أسهل" وحل المسائل بالصورة بتوفر عليا ساعات كل يوم!',
    rating: 5,
  },
  {
    name: 'أحمد خالد علي',
    governorate: 'الدقهلية · شعبة أعمال',
    quote: 'الفلاش كاردز بتقليب 3D وتحديات الـ 60 ثانية خلّت المذاكرة ممتعة مع أصحابي في المدرسة.',
    rating: 5,
  },
];

const FAQS = [
  {
    q: 'هل المنصة مناسبة لجميع شعب الصف الثاني بكالوريا والثانوية؟',
    a: 'نعم! StudyHub يدعم الشعب الأربع (الطب وعلوم الحياة، الهندسة والبرمجة، الأعمال، الآداب والفنون) لمدارس العربي واللغات.',
  },
  {
    q: 'إزاي بيشتغل حل الواجبات بالذكاء الاصطناعي؟',
    a: 'ارفع صورة المسألة أو اكتبها وهتطلع لك الإجابة في 7 خطوات ثابتة: المعطيات، القانون، الحل المرقم، الناتج، الخطأ الشائع، مثال مصري، واختبار فهم.',
  },
  {
    q: 'هل في حساب مجاني ولا لازم اشتراك؟',
    a: 'التسجيل والوصول للمكتبة والفيديوهات والتركيز وبنك الأسئلة مجاني تماماً، مع خطة VIP اختيارية لمميزات إضافية.',
  },
  {
    q: 'هل بياناتي وأرقام أولياء الأمور آمنة؟',
    a: 'كل الحسابات محمية بتشفير JWT وصلاحيات تسجيل خروج من جميع الأجهزة في أي لحظة.',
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
  const { showToast } = useToast();
  const rootRef = useRef<HTMLDivElement>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp' | 'parent'>('password');
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [infoModal, setInfoModal] = useState<'about' | 'contact' | 'privacy' | 'terms' | null>(null);

  const [courseFilter, setCourseFilter] = useState<'all' | 'science' | 'languages' | 'programming'>('all');
  const [courseSearch, setCourseSearch] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [livePreviewStep, setLivePreviewStep] = useState(0);

  // Interactive Bento States
  const [scheduleItems, setScheduleItems] = useState([
    { id: 1, title: 'مراجعة دوائر التيار والمكثفات', time: '05:00 م', done: true },
    { id: 2, title: 'حل 15 مسألة خوارزميات Python', time: '06:30 م', done: true },
    { id: 3, title: 'تلخيص قواعد اللغة الإنجليزية', time: '08:00 م', done: false },
  ]);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  // Auth Form States
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSentCode, setOtpSentCode] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);

  // Parent login fields
  const [parentPhoneLogin, setParentPhoneLogin] = useState('');
  const [studentPhoneLogin, setStudentPhoneLogin] = useState('');
  const [studentFullNameLogin, setStudentFullNameLogin] = useState('');
  const [studentPasswordLogin, setStudentPasswordLogin] = useState('');

  // Full 4-part Signup state
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regParentPhone, setRegParentPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regTrack, setRegTrack] = useState<TrackId>('engineering');
  const [regElective, setRegElective] = useState(getTrackConfig('engineering').electiveOptions[0].name);
  const [regGov, setRegGov] = useState('القاهرة');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPass, setRegConfirmPass] = useState('');

  // Forgot password
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');

  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactMsg, setContactMsg] = useState('');

  // OTP countdown timer
  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setTimeout(() => setOtpTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [otpTimer]);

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

  const regNameWords = regName.trim().split(/\s+/).filter(Boolean);
  const isRegNameValid = regNameWords.length >= 4;
  const isRegPhoneValid = /^01[0125][0-9]{8}$/.test(regPhone.trim());
  const isRegParentValid = /^01[0125][0-9]{8}$/.test(regParentPhone.trim()) && regParentPhone.trim() !== regPhone.trim();
  const isRegEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim());
  const isRegPassValid = regPassword.length >= 6 && regPassword === regConfirmPass;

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

  const handleSendOtp = async () => {
    setError('');
    setNotice('');
    if (!/^01[0125][0-9]{8}$/.test(otpPhone.trim())) {
      setError('أدخل رقم موبايل مصري صحيح (01xxxxxxxxx)');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: otpPhone.trim(), purpose: 'login' }),
      });
      setOtpTimer(60);
      setOtpSentCode(res.whatsappDemoCode || '');
      setNotice(`تم إرسال كود OTP على الموبايل (الكود التجريبي: ${res.whatsappDemoCode})`);
      showToast('تم إرسال كود التحقق بنجاح', 'success');
    } catch (err: any) {
      setError(err.message || 'تعذر إرسال كود OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (loginMethod === 'otp') {
        const res = await apiFetch('/auth/otp-login', {
          method: 'POST',
          body: JSON.stringify({ phone: otpPhone.trim(), code: otpCode.trim() }),
        });
        setToken(res.token);
        playChime(false);
        setAuthModalOpen(false);
        onAuthenticated(res.user);
      } else if (loginMethod === 'parent') {
        const res = await apiFetch('/auth/login-parent', {
          method: 'POST',
          body: JSON.stringify({
            parentPhone: parentPhoneLogin.trim(),
            studentPhone: studentPhoneLogin.trim(),
            studentFullName: studentFullNameLogin.trim(),
            studentPassword: studentPasswordLogin,
          }),
        });
        setToken(res.token);
        playChime(false);
        setAuthModalOpen(false);
        onAuthenticated(res.user);
      } else {
        const res = await apiFetch('/auth/login-email', {
          method: 'POST',
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        });
        setToken(res.token);
        playChime(false);
        setAuthModalOpen(false);
        onAuthenticated(res.user);
      }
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
    if (!isRegNameValid) {
      setError('كمل اسمك رباعي يا بطل (4 كلمات على الأقل)');
      return;
    }
    if (!isRegPhoneValid) {
      setError('رقم موبايل الطالب لازم يبدأ بـ 01 ويكون 11 رقم');
      return;
    }
    if (!isRegParentValid) {
      setError('رقم ولي الأمر لازم يكون 11 رقم صحيح ومختلف عن رقمك');
      return;
    }
    if (!isRegEmailValid) {
      setError('أدخل بريد إلكتروني صحيح');
      return;
    }
    if (!isRegPassValid) {
      setError('كلمة المرور 6 أحرف على الأقل ولازم تطابق التأكيد');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/auth/register-student', {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          phone: regPhone.trim(),
          parentPhone: regParentPhone.trim(),
          email: regEmail.trim(),
          password: regPassword,
          confirmPassword: regConfirmPass,
          governorate: regGov,
          track: regTrack,
          electiveSubject: regElective,
        }),
      });
      setToken(res.token);
      playChime(true);
      setAuthModalOpen(false);
      showToast('أهلاً بك في StudyHub! تم إنشاء حسابك بنجاح', 'xp', 50);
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
      setError(err.message || 'تسجيل Google غير متاح حالياً — استخدم الهاتف أو البريد.');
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
      className="min-h-screen bg-[#F8F7FF] dark:bg-[#0F0F1A] text-[#1A1625] dark:text-[#F5F3FF] relative overflow-x-hidden transition-colors duration-200"
    >
      {/* Subtle Violet & Lime Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 right-[-10%] w-[520px] h-[520px] rounded-full bg-[#6D28D9]/12 dark:bg-[#6D28D9]/22 blur-3xl" />
        <div className="absolute top-[30%] -left-32 w-[420px] h-[420px] rounded-full bg-[#A3E635]/12 dark:bg-[#A3E635]/10 blur-3xl" />
      </div>

      {/* SECTION 1: STICKY GLASS NAVBAR */}
      <header className="sticky top-0 z-40 glass-navbar">
        <div className="sh-container h-16 flex items-center justify-between gap-4">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="rounded-xl shrink-0"
          >
            <StudyHubLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[var(--sh-muted)]">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('hero');
              }}
              className="hover:text-[#6D28D9] dark:hover:text-[#A3E635] transition-colors whitespace-nowrap"
            >
              الرئيسية
            </a>
            <a
              href="#courses"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('courses');
              }}
              className="hover:text-[#6D28D9] dark:hover:text-[#A3E635] transition-colors whitespace-nowrap"
            >
              المسارات
            </a>
            <a
              href="#tools"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('tools');
              }}
              className="hover:text-[#6D28D9] dark:hover:text-[#A3E635] transition-colors whitespace-nowrap"
            >
              أدوات المذاكرة
            </a>
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('faq');
              }}
              className="hover:text-[#6D28D9] dark:hover:text-[#A3E635] transition-colors whitespace-nowrap"
            >
              الأسئلة الشائعة
            </a>
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onOpenAdminLogin();
              }}
              className="hover:text-[#6D28D9] dark:hover:text-[#A3E635] transition-colors whitespace-nowrap cursor-pointer"
            >
              لوحة الإدارة
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onToggleTheme();
              }}
              aria-label={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              className="btn-icon-sm w-10 h-10 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] flex items-center justify-center cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#A3E635]" /> : <Moon className="w-4 h-4 text-[#6D28D9]" />}
            </button>

            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-xl btn-3d btn-3d-primary text-xs sm:text-sm font-bold whitespace-nowrap"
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
              className="md:hidden btn-icon-sm w-10 h-10 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-surface-solid)] flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--sh-border)] bg-[var(--sh-surface-solid)] px-4 py-4 space-y-2">
            <button type="button" onClick={() => scrollToSection('hero')} className="w-full text-right px-3 py-2.5 rounded-xl font-bold text-sm">
              الرئيسية
            </button>
            <button type="button" onClick={() => scrollToSection('courses')} className="w-full text-right px-3 py-2.5 rounded-xl font-bold text-sm">
              المسارات والمواد
            </button>
            <button type="button" onClick={() => scrollToSection('tools')} className="w-full text-right px-3 py-2.5 rounded-xl font-bold text-sm">
              أدوات المذاكرة
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdminLogin();
              }}
              className="w-full text-right px-3 py-2.5 rounded-xl font-bold text-sm text-[#6D28D9] dark:text-[#A3E635]"
            >
              دخول لوحة الإدارة
            </button>
            <div className="pt-2 flex gap-2">
              <button type="button" onClick={() => openAuthModal('login')} className="flex-1 btn-3d btn-3d-primary text-xs font-bold">
                تسجيل الدخول
              </button>
              <button type="button" onClick={() => openAuthModal('register')} className="flex-1 btn-3d btn-3d-lime text-xs font-extrabold">
                حساب جديد
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* SECTION 2: HERO + LIVE 30-SEC INTERACTIVE PREVIEW */}
        <section id="hero" className="sh-container pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#6D28D9]/10 dark:bg-[#8B5CF6]/20 border border-[#6D28D9]/25 text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>StudyHub — منصة طلاب مصر وتانية بكالوريا 2026/2027</span>
              </div>

              <h1
                className="font-display font-extrabold leading-[1.22]"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)' }}
              >
                ذاكر بذكاء وأمان، واضمن أعلى مجموع مع{' '}
                <span className="bg-gradient-to-l from-[#6D28D9] via-[#8B5CF6] to-[#A3E635] bg-clip-text text-transparent">
                  StudyHub
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[var(--sh-muted)] leading-relaxed max-w-xl">
                حل مسائل المنهج بالصورة في 7 خطوات ثابتة، ملخصات PDF وأدوات OCR، فلاش كاردز 3D، محاكاة فيزياء وكيمياء، وبنك أسئلة +2,040 سؤال متكامل.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="btn-3d btn-3d-primary px-6 py-3 text-sm font-extrabold flex items-center gap-2"
                >
                  <span>ابدأ مجاناً دلوقتي</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleDemoStudentLogin}
                  disabled={loading}
                  className="btn-3d btn-3d-lime px-5 py-3 text-sm font-extrabold"
                >
                  {loading ? 'جاري الفتح...' : 'دخول تجريبي سريع كطالب'}
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('courses')}
                  className="btn-3d btn-3d-ghost px-5 py-3 text-sm font-bold"
                >
                  استكشف المواد
                </button>
              </div>

              {/* Trust Stats Strip */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                {[
                  { val: '+100,000', label: 'طالب وطالبة في مصر' },
                  { val: '+2,040', label: 'سؤال محلول بالدليل' },
                  { val: '4.9 ★', label: 'تقييم الطلاب' },
                ].map((s) => (
                  <div key={s.label} className="sh-card p-3 text-center">
                    <p className="font-mono-nums text-base sm:text-lg font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                      {s.val}
                    </p>
                    <p className="text-[11px] font-bold text-[var(--sh-muted)]">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive 30-Second Live Preview */}
            <div className="lg:col-span-6">
              <div className="sh-card p-5 sm:p-6 space-y-4 relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-l from-[#6D28D9] to-[#A3E635]" />
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--sh-border)]">
                  <div>
                    <p className="text-[11px] font-bold text-[#6D28D9] dark:text-[#A3E635]">
                      معاينة حية في 30 ثانية — قبل التسجيل
                    </p>
                    <h2 className="font-display text-base sm:text-lg font-extrabold">
                      جرّب حل مسألة فيزياء بنظام الـ 7 خطوات
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setLivePreviewStep((prev) => (prev + 1) % 3);
                    }}
                    className="btn-3d btn-3d-lime px-3 py-1.5 text-xs font-extrabold"
                  >
                    {livePreviewStep === 0 ? 'حل المسألة' : livePreviewStep === 1 ? 'شاهد الخطأ الشائع' : 'إعادة'}
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs space-y-2">
                  <p className="font-extrabold text-[#2563EB] dark:text-blue-400">
                    السؤال (فيزياء — دوائر RC):
                  </p>
                  <p className="font-bold leading-relaxed">
                    مكثف سعته C = 100 μF موصل بمقاومة R = 50 kΩ ومصدر جهده E = 12 V. احسب ثابت الزمن τ وشحنة المكثف عند t = τ؟
                  </p>
                </div>

                {livePreviewStep >= 1 ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25">
                      <p className="font-extrabold text-blue-700 dark:text-blue-300">1. المعطيات والقانون:</p>
                      <p className="font-mono-nums mt-0.5">τ = R × C = (50×10³) × (100×10⁻⁶) = 5 ثواني</p>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                      <p className="font-extrabold text-emerald-700 dark:text-emerald-300">2. الناتج النهائي:</p>
                      <p className="font-bold mt-0.5">عند t = τ يصل الجهد لـ 63% أي 7.56 فولت والشحنة 0.756 mC ✅</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-[var(--sh-border)] text-center text-xs text-[var(--sh-muted)]">
                    اضغط «حل المسألة» عشان تشوف طريقة الشرح المصرية في StudyHub فوراً!
                  </div>
                )}

                {livePreviewStep === 2 && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs">
                    <p className="font-extrabold text-red-600 dark:text-red-300">تنبيه الخطأ الشائع:</p>
                    <p className="mt-0.5">كتير من الطلاب بينسوا تحويل الـ μF إلى فاراد (× 10⁻⁶) والـ kΩ إلى أوم (× 10³)!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: SUBJECTS & TRACKS WITH FIXED COLORS */}
        <section id="courses" className="sh-container py-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                01. مسارات تانية بكالوريا والمواد بألوان ثابتة
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
                اختر مادتك وابدأ المذاكرة فوراً
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl sh-card">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'science', label: 'المواد العلمية' },
                  { id: 'languages', label: 'اللغات' },
                  { id: 'programming', label: 'البرمجة' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setCourseFilter(tab.id as any);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      courseFilter === tab.id
                        ? 'bg-[#6D28D9] text-[#F5F3FF]'
                        : 'text-[var(--sh-muted)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="ابحث عن مادة أو مدرس..."
                className="px-4 py-2.5 rounded-2xl sh-card text-xs outline-none focus:border-[#6D28D9] w-full sm:w-52"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCourses.map((course) => {
              const theme = getSubjectTheme(course.subjectKey);
              const Icon = theme.icon;
              return (
                <article
                  key={course.id}
                  className="sh-card sh-card-hover p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${theme.gradient} text-white flex items-center justify-center`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold ${theme.badgeClass}`}>
                        {course.categoryLabel}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-extrabold">{course.title}</h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sh-muted)]">
                      <span className="font-bold text-[var(--sh-text)]">{course.instructor}</span>
                      <span>·</span>
                      <span>{course.lessonsCount} درس</span>
                      <span>·</span>
                      <span>{course.level}</span>
                    </div>
                    <p className="text-xs text-[var(--sh-muted)] leading-relaxed">{course.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setSelectedCourse(course);
                    }}
                    className="w-full py-2.5 rounded-xl btn-3d btn-3d-ghost text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <span>معاينة المنهج</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: INTERACTIVE TOOLS + COMPARISON + TESTIMONIALS */}
        <section id="tools" className="sh-container py-12 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 sh-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold">جدول مذاكرة تفاعلي</h3>
                <span className="text-xs font-extrabold text-[#10B981]">{scheduleProgress}% مكتمل</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--sh-elevated)] overflow-hidden">
                <div className="h-full bg-[#A3E635] transition-all" style={{ width: `${scheduleProgress}%` }} />
              </div>
              <div className="space-y-2">
                {scheduleItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setScheduleItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, done: !r.done } : r)));
                    }}
                    className={`w-full p-3 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer transition ${
                      item.done
                        ? 'bg-[#10B981]/10 border-[#10B981]/30'
                        : 'bg-[var(--sh-elevated)] border-[var(--sh-border)]'
                    }`}
                  >
                    <span className={`text-xs font-bold ${item.done ? 'line-through text-[var(--sh-muted)]' : ''}`}>
                      {item.title}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--sh-muted)]">{item.time}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 sh-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
                <h3 className="font-display text-lg font-extrabold">اختبار سريع وتصحيح فوري</h3>
              </div>
              <p className="text-xs sm:text-sm font-bold">{MINI_QUIZ.question}</p>
              <div className="space-y-2">
                {MINI_QUIZ.options.map((opt, idx) => {
                  const chosen = quizChoice === idx;
                  const isCorrect = idx === MINI_QUIZ.correctIndex;
                  let cls = 'bg-[var(--sh-elevated)] border-[var(--sh-border)]';
                  if (quizChoice !== null) {
                    if (isCorrect) cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300';
                    else if (chosen) cls = 'bg-red-500/10 border-red-500 text-red-600 dark:text-red-300';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        playSoftClick();
                        setQuizChoice(idx);
                      }}
                      className={`w-full p-3 rounded-xl border text-right text-xs font-bold cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizChoice !== null && (
                <p className="p-3 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold">
                  {quizChoice === MINI_QUIZ.correctIndex ? '✓ صح يا بطل! ' : 'توضيح: '}
                  {MINI_QUIZ.explanation}
                </p>
              )}
            </div>
          </div>

          {/* Comparison Table */}
          <div className="sh-card p-6 overflow-x-auto">
            <h3 className="font-display text-xl font-extrabold mb-4">ليه StudyHub أوفر وأذكى من الدروس التقليدية؟</h3>
            <table className="w-full text-right text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--sh-border)] text-[var(--sh-muted)]">
                  <th className="py-3 px-3">الميزة</th>
                  <th className="py-3 px-3 text-[#6D28D9] dark:text-[#A3E635] font-extrabold">منصة StudyHub</th>
                  <th className="py-3 px-3">الدروس التقليدية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sh-border)]">
                {[
                  ['حل الواجبات 24/7 بالصورة', 'متاح فوراً في 7 خطوات + مثال مصري', 'تستنى الحصة الجاية'],
                  ['بنك الأسئلة وتكرار الأخطاء', '+2,040 سؤال + امتحانك الشخصي من أخطائك', 'ورق متفرق وبيضيع'],
                  ['أدوات PDF و OCR وبومودورو', 'تحويل صور لـ PDF + نطق صوتي + تايمر تركيز', 'غير متوفرة'],
                  ['التكلفة الشهرية', 'مجاناً أو VIP بسعر رمزي لكل المواد', 'مصاريف عالية لكل مادة'],
                ].map(([f, sh, trad]) => (
                  <tr key={f}>
                    <td className="py-3 px-3 font-bold">{f}</td>
                    <td className="py-3 px-3 font-extrabold text-emerald-600 dark:text-emerald-400">✓ {sh}</td>
                    <td className="py-3 px-3 text-[var(--sh-muted)]">{trad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Testimonials */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="sh-card p-5 space-y-3">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-xs leading-relaxed font-medium">«{t.quote}»</p>
                <div>
                  <p className="text-xs font-extrabold">{t.name}</p>
                  <p className="text-[11px] text-[var(--sh-muted)]">{t.governorate}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: FAQ ACCORDION */}
        <section id="faq" className="sh-container py-10">
          <div className="sh-card p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl font-extrabold">الأسئلة الشائعة</h2>
            <div className="space-y-2.5">
              {FAQS.map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={item.q} className="rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="w-full px-4 py-3.5 text-right flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <div className="px-4 pb-4 text-xs text-[var(--sh-muted)] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 6: FOOTER WITH REAL MODALS */}
      <footer className="relative z-10 border-t border-[var(--sh-border)] bg-[var(--sh-surface-solid)] mt-8">
        <div className="sh-container py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <StudyHubLogo size="sm" />
              <p className="text-xs text-[var(--sh-muted)] leading-relaxed max-w-sm">
                منصة StudyHub التعليمية لطلاب مصر وتانية بكالوريا — ذكاء اصطناعي، بنوك أسئلة، ومراقبة تركيز ذكية.
              </p>
            </div>
            <div className="md:col-span-4 space-y-2 text-xs">
              <p className="font-extrabold">عن StudyHub</p>
              <div className="grid grid-cols-2 gap-2 text-[var(--sh-muted)]">
                <button type="button" onClick={() => setInfoModal('about')} className="text-right hover:text-[#6D28D9] cursor-pointer">
                  عن المنصة
                </button>
                <button type="button" onClick={() => setInfoModal('contact')} className="text-right hover:text-[#6D28D9] cursor-pointer">
                  تواصل معنا
                </button>
                <button type="button" onClick={() => setInfoModal('privacy')} className="text-right hover:text-[#6D28D9] cursor-pointer">
                  سياسة الخصوصية
                </button>
                <button type="button" onClick={() => setInfoModal('terms')} className="text-right hover:text-[#6D28D9] cursor-pointer">
                  شروط الاستخدام
                </button>
              </div>
            </div>
            <div className="md:col-span-3 space-y-2 text-xs">
              <p className="font-extrabold">روابط سريعة</p>
              <div className="flex flex-col gap-1.5 text-[var(--sh-muted)]">
                <button type="button" onClick={() => openAuthModal('register')} className="text-right hover:text-[#6D28D9] cursor-pointer">
                  إنشاء حساب طالب جديد
                </button>
                <button type="button" onClick={onOpenAdminLogin} className="text-right hover:text-[#6D28D9] cursor-pointer">
                  دخول لوحة الإدارة
                </button>
              </div>
            </div>
          </div>
          <div className="mt-8 pt-5 border-t border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sh-muted)]">
            <span>© {new Date().getFullYear()} StudyHub. جميع الحقوق محفوظة.</span>
            <span>صُنع لطلاب مصر 🇪🇬</span>
          </div>
        </div>
      </footer>

      {/* COURSE PREVIEW MODAL */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedCourse(null)}>
          <div className="max-w-lg w-full sh-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                  {selectedCourse.categoryLabel} · {selectedCourse.lessonsCount} درس
                </p>
                <h3 className="font-display text-xl font-extrabold mt-1">{selectedCourse.title}</h3>
              </div>
              <button type="button" onClick={() => setSelectedCourse(null)} className="btn-icon-sm w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--sh-muted)] leading-relaxed">{selectedCourse.summary}</p>
            <div className="space-y-2">
              {selectedCourse.units.map((u, idx) => (
                <div key={u} className="p-3 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold flex items-center gap-2">
                  <span className="text-[#6D28D9] dark:text-[#A3E635]">0{idx + 1}.</span>
                  <span>{u}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCourse(null);
                  openAuthModal('register');
                }}
                className="flex-1 btn-3d btn-3d-primary text-xs font-extrabold"
              >
                ابدأ المذاكرة الآن
              </button>
              <button type="button" onClick={() => setSelectedCourse(null)} className="btn-3d btn-3d-ghost px-4 text-xs font-bold">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER INFO MODAL (About / Contact / Privacy / Terms) */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setInfoModal(null)}>
          <div className="max-w-lg w-full sh-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">
                {infoModal === 'about'
                  ? 'عن منصة StudyHub'
                  : infoModal === 'contact'
                  ? 'تواصل مع فريق StudyHub'
                  : infoModal === 'privacy'
                  ? 'سياسة الخصوصية وحماية البيانات'
                  : 'شروط الاستخدام'}
              </h3>
              <button type="button" onClick={() => setInfoModal(null)} className="btn-icon-sm p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {infoModal === 'contact' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  showToast('تم استلام رسالتك وهنرد عليك قريب!', 'success');
                  setContactName('');
                  setContactMsg('');
                  setInfoModal(null);
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="اسمك أو رقم موبايلك"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                />
                <textarea
                  rows={3}
                  required
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="اكتب استفسارك أو اقتراحك..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                />
                <button type="submit" className="w-full btn-3d btn-3d-primary text-xs font-extrabold">
                  إرسال الرسالة
                </button>
              </form>
            ) : (
              <p className="text-xs text-[var(--sh-muted)] leading-relaxed">
                {infoModal === 'about'
                  ? 'StudyHub منصة تعليمية مصرية شاملة تدمج الذكاء الاصطناعي التعليمي مع بنوك الأسئلة والتعلم التفاعلي لطلاب الصف الثاني بكالوريا والثانوية العامة.'
                  : infoModal === 'privacy'
                  ? 'تحترم StudyHub خصوصية الطلاب وأولياء الأمور بالكامل. لا يتم مشاركة أرقام الهواتف أو صور الكاميرا أو سجل الحلول مع أي طرف ثالث، مع إتاحة حذف الحساب أو تسجيل الخروج من كل الأجهزة في أي وقت.'
                  : 'استخدام منصة StudyHub مخصص للأغراض التعليمية الشخصية. يمنع إعادة نشر الملخصات المحمية تجارياً، ويلتزم المستخدم باحترام قواعد مجتمع الطلاب.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* AUTH MODAL (Login: Password / OTP 60s / Parent + Signup: 4-part name validation) */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAuthModalOpen(false)}>
          <div className="max-w-md w-full sh-card p-6 space-y-4 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold">
                  {authMode === 'login' ? 'تسجيل الدخول إلى StudyHub' : authMode === 'register' ? 'حساب طالب جديد' : 'استعادة كلمة المرور'}
                </h2>
                <p className="text-xs text-[var(--sh-muted)]">StudyHub — بوابة الطالب وولي الأمر</p>
              </div>
              <button type="button" onClick={() => setAuthModalOpen(false)} className="btn-icon-sm w-9 h-9 rounded-xl border border-[var(--sh-border)] flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {authMode !== 'forgot' && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--sh-elevated)]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    authMode === 'login' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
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
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    authMode === 'register' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
                  }`}
                >
                  حساب جديد
                </button>
              </div>
            )}

            {error && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-600 dark:text-red-300">{error}</div>}
            {notice && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300">{notice}</div>}

            {authMode === 'login' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--sh-elevated)] text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setLoginMethod('password')}
                    className={`py-1.5 rounded-lg cursor-pointer ${loginMethod === 'password' ? 'bg-[var(--sh-surface-solid)] shadow-sm text-[#6D28D9] dark:text-[#A3E635]' : 'text-[var(--sh-muted)]'}`}
                  >
                    كلمة المرور
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMethod('otp')}
                    className={`py-1.5 rounded-lg cursor-pointer ${loginMethod === 'otp' ? 'bg-[var(--sh-surface-solid)] shadow-sm text-[#6D28D9] dark:text-[#A3E635]' : 'text-[var(--sh-muted)]'}`}
                  >
                    موبايل OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMethod('parent')}
                    className={`py-1.5 rounded-lg cursor-pointer ${loginMethod === 'parent' ? 'bg-[var(--sh-surface-solid)] shadow-sm text-[#6D28D9] dark:text-[#A3E635]' : 'text-[var(--sh-muted)]'}`}
                  >
                    ولي أمر
                  </button>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-3">
                  {loginMethod === 'password' && (
                    <>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[var(--sh-muted)] absolute right-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="رقم الهاتف أو البريد الإلكتروني"
                          className="w-full pr-10 pl-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs sm:text-sm outline-none focus:border-[#6D28D9]"
                        />
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[var(--sh-muted)] absolute right-3.5 top-3.5" />
                        <input
                          type={showPass ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="كلمة المرور"
                          className="w-full pr-10 pl-10 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs sm:text-sm outline-none focus:border-[#6D28D9]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((p) => !p)}
                          className="btn-icon-sm absolute left-3 top-3 text-[var(--sh-muted)] cursor-pointer"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </>
                  )}

                  {loginMethod === 'otp' && (
                    <>
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          dir="ltr"
                          required
                          value={otpPhone}
                          onChange={(e) => setOtpPhone(e.target.value)}
                          placeholder="01012345678"
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs sm:text-sm"
                        />
                        <button
                          type="button"
                          disabled={otpTimer > 0 || loading}
                          onClick={handleSendOtp}
                          className="btn-3d btn-3d-lime px-3 text-xs font-extrabold whitespace-nowrap disabled:opacity-60"
                        >
                          {otpTimer > 0 ? `${otpTimer} ث` : 'إرسال OTP'}
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder={otpSentCode ? `أدخل الكود (${otpSentCode})` : 'أدخل كود التحقق'}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs sm:text-sm"
                      />
                    </>
                  )}

                  {loginMethod === 'parent' && (
                    <>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={parentPhoneLogin}
                        onChange={(e) => setParentPhoneLogin(e.target.value)}
                        placeholder="رقم موبايل ولي الأمر"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                      />
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={studentPhoneLogin}
                        onChange={(e) => setStudentPhoneLogin(e.target.value)}
                        placeholder="رقم موبايل الطالب"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={studentFullNameLogin}
                        onChange={(e) => setStudentFullNameLogin(e.target.value)}
                        placeholder="اسم الطالب رباعي كما في الحساب"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                      />
                      <input
                        type="password"
                        required
                        value={studentPasswordLogin}
                        onChange={(e) => setStudentPasswordLogin(e.target.value)}
                        placeholder="كلمة مرور حساب الطالب"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                      />
                    </>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    <button type="button" onClick={() => setAuthMode('forgot')} className="text-[#6D28D9] dark:text-[#A3E635] font-bold hover:underline cursor-pointer">
                      نسيت كلمة المرور؟
                    </button>
                    <button type="button" onClick={handleDemoStudentLogin} className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer">
                      دخول طالب تجريبي
                    </button>
                  </div>

                  <button type="submit" disabled={loading} className="w-full btn-3d btn-3d-primary text-xs sm:text-sm font-extrabold">
                    {loading ? 'جاري الدخول...' : 'دخول إلى StudyHub'}
                  </button>
                </form>
              </div>
            )}

            {authMode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
                <div>
                  <div className="relative">
                    <User className="w-4 h-4 text-[var(--sh-muted)] absolute right-3 top-3" />
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="الاسم رباعي (مثال: يوسف محمد محمود علي)"
                      className="w-full pr-9 pl-8 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs outline-none focus:border-[#6D28D9]"
                    />
                    {isRegNameValid && <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />}
                  </div>
                  {regName.trim().length > 0 && !isRegNameValid && (
                    <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 mt-1">
                      كمل اسمك رباعي يا بطل ({regNameWords.length}/4 كلمات)
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative">
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="موبايل الطالب 01xxxxxxxxx"
                      className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                    />
                    {isRegPhoneValid && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 absolute right-2 top-3" />}
                  </div>
                  <div className="relative">
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={regParentPhone}
                      onChange={(e) => setRegParentPhone(e.target.value)}
                      placeholder="موبايل ولي الأمر"
                      className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                    />
                    {isRegParentValid && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 absolute right-2 top-3" />}
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                  />
                  {isRegEmailValid && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 absolute right-2.5 top-3" />}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={regTrack}
                    onChange={(e) => {
                      const next = e.target.value as TrackId;
                      setRegTrack(next);
                      setRegElective(getTrackConfig(next).electiveOptions[0].name);
                    }}
                    className="px-2.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
                  >
                    {TRACK_LIST.map((t) => (
                      <option key={t.id} value={t.id}>{t.shortLabel}</option>
                    ))}
                  </select>
                  <select
                    value={regElective}
                    onChange={(e) => setRegElective(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
                  >
                    {getTrackConfig(regTrack).electiveOptions.map((o) => (
                      <option key={o.id} value={o.name}>{o.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="كلمة المرور (6+)"
                    className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                  />
                  <input
                    type="password"
                    required
                    value={regConfirmPass}
                    onChange={(e) => setRegConfirmPass(e.target.value)}
                    placeholder="تأكيد كلمة المرور"
                    className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                  />
                </div>

                <button type="submit" disabled={loading} className="w-full btn-3d btn-3d-lime text-xs sm:text-sm font-extrabold">
                  {loading ? 'جاري التسجيل...' : 'إنشاء الحساب والبدء (+50 نقطة هدية)'}
                </button>
              </form>
            )}

            {authMode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="رقم الهاتف أو البريد المسجل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                />
                {forgotStep === 'reset' && (
                  <>
                    <input
                      type="text"
                      required
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value)}
                      placeholder="كود التحقق"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder="كلمة المرور الجديدة"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                    />
                  </>
                )}
                <div className="flex gap-2">
                  <button type="submit" disabled={loading} className="flex-1 btn-3d btn-3d-primary text-xs font-bold">
                    {forgotStep === 'request' ? 'إرسال الكود' : 'تأكيد كلمة المرور'}
                  </button>
                  <button type="button" onClick={() => setAuthMode('login')} className="btn-3d btn-3d-ghost px-4 text-xs font-bold">
                    رجوع
                  </button>
                </div>
              </form>
            )}

            <div className="pt-3 border-t border-[var(--sh-border)] space-y-2">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 rounded-xl border border-[var(--sh-border)] hover:border-[#6D28D9] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>المتابعة بحساب Google</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalOpen(false);
                    onOpenAdminLogin();
                  }}
                  className="inline-flex items-center gap-1.5 font-bold text-[#6D28D9] dark:text-[#A3E635] hover:underline cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>دخول لوحة الإدارة</span>
                </button>
                {!isAdminSetupDone && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalOpen(false);
                      onOpenAdminSetup();
                    }}
                    className="text-[var(--sh-muted)] hover:underline cursor-pointer"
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
