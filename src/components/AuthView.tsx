import React, { useState } from 'react';
import {
  Phone, Lock, UserCheck, ShieldCheck, ArrowLeft, CheckCircle2,
  AlertTriangle, Eye, EyeOff, KeyRound, MessageCircle, Timer,
  Brain, Layers, Users, BookOpen, Sparkles,
} from 'lucide-react';
import { apiFetch, setToken } from '../utils/api';
import { playSoftClick, playChime } from '../utils/sound';
import { UserProfile, TrackId } from '../types';
import { BACCALAUREATE_GRADE, FIXED_SUBJECTS, TRACK_LIST, getTrackConfig } from '../constants/tracks';
import { AvatarBadge } from './three/Avatar3D';

interface AuthViewProps {
  isAdminSetupDone: boolean;
  onAuthenticated: (user: UserProfile) => void;
  onOpenAdminSetup: () => void;
  onOpenAdminLogin: () => void;
}

const GOVERNORATES = [
  'الجيزة - 6 أكتوبر',
  'القاهرة - مدينة نصر',
  'القاهرة - المعادي',
  'الإسكندرية',
  'الشرقية - الزقازيق',
  'الدقهلية - المنصورة',
  'القليوبية - بنها',
  'الغربية - طنطا',
  'أسيوط',
  'المنيا',
];

function passwordStrength(pw: string): { label: string; color: string; pct: number } {
  if (!pw) return { label: '', color: 'bg-[#FFF2D1]', pct: 0 };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) || /[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'ضعيفة', color: 'bg-[#FF2E4D]', pct: 30 };
  if (score === 2) return { label: 'متوسطة', color: 'bg-[#FFC91F]', pct: 65 };
  return { label: 'قوية جداً', color: 'bg-[#6ED95B]', pct: 100 };
}

export const AuthView: React.FC<AuthViewProps> = ({
  isAdminSetupDone,
  onAuthenticated,
  onOpenAdminSetup,
  onOpenAdminLogin,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'parent' | 'forgot'>('login');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Login State
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register State (Step 1 Track -> Step 2 Auto 3 Fixed -> Step 3 Pick 1 of 2 Electives)
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regParentPhone, setRegParentPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regGov, setRegGov] = useState(GOVERNORATES[0]);
  const [regSchool, setRegSchool] = useState('');
  const [regTrack, setRegTrack] = useState<TrackId>('engineering');
  const [regElective, setRegElective] = useState<string>(TRACK_LIST[0].electiveOptions[0].name);
  const [regGender, setRegGender] = useState<'ولد' | 'بنت'>('ولد');
  const [regOtp, setRegOtp] = useState('');
  const [otpSentCode, setOtpSentCode] = useState('');
  const [regReferral, setRegReferral] = useState('');

  // Parent Login State
  const [parentPhone, setParentPhone] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentFullName, setStudentFullName] = useState('');
  const [studentPassword, setStudentPassword] = useState('');

  // Forgot Password State
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotPhoneResolved, setForgotPhoneResolved] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotDemoOtp, setForgotDemoOtp] = useState('');

  const selectedTrackCfg = getTrackConfig(regTrack);
  const strength = passwordStrength(regPassword);
  const nameWordsCount = regName.trim().split(/\s+/).filter(Boolean).length;

  const handleSelectTrack = (tId: TrackId) => {
    playSoftClick();
    setRegTrack(tId);
    const nextCfg = getTrackConfig(tId);
    setRegElective(nextCfg.electiveOptions[0].name);
  };

  const handleDemoLogin = async (phone: string) => {
    playSoftClick();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/auth/login-student', {
        method: 'POST',
        body: JSON.stringify({ phone, password: '123456' }),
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/auth/login-student', {
        method: 'POST',
        body: JSON.stringify({ phone: loginPhone.trim(), password: loginPassword }),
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

  const handleSendOtp = async () => {
    setError('');
    setInfo('');
    if (!/^01[0125][0-9]{8}$/.test(regPhone.trim())) {
      setError('اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: regPhone.trim(), purpose: 'register' }),
      });
      setOtpSentCode(res.whatsappDemoCode);
      setRegOtp(res.whatsappDemoCode);
      setInfo(`${res.message} — كود الواتساب التجريبي: ${res.whatsappDemoCode}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setError('');
    setInfo('');
    if (nameWordsCount < 4) {
      setError('كمل اسمك رباعي يا بطل');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('كلمتا المرور غير متطابقتين');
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
          confirmPassword: regConfirmPassword,
          governorate: regGov,
          school: regSchool.trim() || 'مدرسة الثاني',
          grade: BACCALAUREATE_GRADE,
          track: regTrack,
          electiveSubject: regElective,
          gender: regGender,
          otpCode: regOtp.trim(),
          referralCode: regReferral.trim(),
        }),
      });
      setToken(res.token);
      playChime(true);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleParentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setLoading(true);
    setError('');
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

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier: forgotIdentifier.trim() }),
      });
      setForgotPhoneResolved(res.phone);
      setForgotDemoOtp(res.whatsappDemoCode);
      setForgotOtp(res.whatsappDemoCode);
      setInfo(`تم إرسال كود استرجاع الحساب على واتساب (${res.phone}): ${res.whatsappDemoCode}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          phone: forgotPhoneResolved,
          otpCode: forgotOtp.trim(),
          newPassword: forgotNewPassword,
        }),
      });
      setInfo(res.message);
      setMode('login');
      setLoginPhone(forgotPhoneResolved);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8E7] text-[#111111] flex flex-col justify-between" dir="rtl">
      {/* TOP BAR */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#111111]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="شعار يلا نذاكر"
              className="w-11 h-11 rounded-xl object-cover border border-[#38BDF8]"
            />
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#111111] leading-none">يلا نذاكر</h1>
              <p className="text-[11px] font-bold text-[#444444]">Yalla Nzaker · نظام الـ 4 مواد</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setInfo(''); }}
              className="px-3.5 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              إنشاء حساب جديد
            </button>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="px-3 py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer whitespace-nowrap hidden sm:inline-flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>دخول الإدارة</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* HERO + AUTH GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Vivid Light Blue Hero */}
          <div className="lg:col-span-5 yn-hero-blue p-7 sm:p-8 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/logo.jpg"
                  alt="يلا نذاكر"
                  className="w-16 h-16 rounded-2xl object-cover bg-[#FFFFFF] border-2 border-[#FFC91F] shadow-md"
                />
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-[#FFC91F] text-[#111111] text-[11px] font-extrabold mb-1">
                    السنة الثانية · 4 مواد فقط
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#FFFFFF]">يلا نذاكر - Yalla Nzaker</h2>
                </div>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold leading-snug text-[#FFFFFF]">
                ذاكر بتركيز حقيقي.. واختار شعبتك + مادتك الاختيارية بذكاء!
              </h3>
              <p className="text-sm text-[#FFFFFF]/95 leading-relaxed">
                3 مواد أساسية ثابتة للكل (التاريخ، الانجليزي، العربي) + مادة اختيارية واحدة فقط من اختيارين حسب شعبتك = 4 مواد بالظبط في حسابك.
              </p>

              <div className="space-y-2.5 text-sm text-[#111111]">
                <div className="flex items-center gap-3 bg-[#FFFFFF] rounded-xl p-3">
                  <CheckCircle2 className="w-5 h-5 text-[#6ED95B] shrink-0" />
                  <span className="font-bold">تايمر بومودورو + غابة التركيز + وضع الكاميرا الذكي</span>
                </div>
                <div className="flex items-center gap-3 bg-[#FFFFFF] rounded-xl p-3">
                  <CheckCircle2 className="w-5 h-5 text-[#2EA5E8] shrink-0" />
                  <span className="font-bold">بطاقات SM-2 + حل الواجب + الأستاذ الافتراضي بالـ AI</span>
                </div>
                <div className="flex items-center gap-3 bg-[#FFFFFF] rounded-xl p-3">
                  <CheckCircle2 className="w-5 h-5 text-[#FF2E4D] shrink-0" />
                  <span className="font-bold">دوري أسبوعي + قلوب + تجميد الستريك + جروب الشلة</span>
                </div>
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-[#FFFFFF]/25">
              <p className="text-xs text-[#FFFFFF] mb-2.5 font-extrabold">دخول سريع للتجربة (الباسورد 123456):</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('01012345678')}
                  className="px-2.5 py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  حساب طالب
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('01511223344')}
                  className="px-2.5 py-2.5 rounded-xl bg-[#FFFFFF] text-[#111111] hover:bg-[#FFF8E7] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  حساب مدرس
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin('01055667788')}
                  className="px-2.5 py-2.5 rounded-xl bg-[#FFFFFF] text-[#111111] hover:bg-[#FFF8E7] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  حساب معلن
                </button>
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-7 yn-card p-6 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Tabs */}
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#FFF8E7] border border-[#111111]/10 mb-6">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setInfo(''); }}
                  className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    mode === 'login' ? 'yn-btn-blue' : 'text-[#444444] hover:text-[#111111]'
                  }`}
                >
                  دخول الطالب
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); setInfo(''); }}
                  className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    mode === 'register' ? 'yn-btn-blue' : 'text-[#444444] hover:text-[#111111]'
                  }`}
                >
                  حساب جديد (4 مواد)
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('parent'); setError(''); setInfo(''); }}
                  className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                    mode === 'parent' ? 'yn-btn-blue' : 'text-[#444444] hover:text-[#111111]'
                  }`}
                >
                  ولي الأمر
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-[#FF2E4D]/10 border border-[#FF2E4D] text-[#FF2E4D] text-xs sm:text-sm font-extrabold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {info && (
                <div className="mb-4 p-3 rounded-xl bg-[#FFC91F] text-[#111111] text-xs sm:text-sm font-extrabold flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#FF2E4D]" />
                  <span>{info}</span>
                </div>
              )}

              {/* 1. STUDENT LOGIN */}
              {mode === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-[#444444] mb-1.5">رقم الموبايل (11 رقم)</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#444444] absolute right-3.5 top-3.5" />
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        placeholder="01012345678"
                        className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm tabular-nums focus:outline-none focus:border-[#2EA5E8]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#444444] mb-1.5">كلمة المرور</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#444444] absolute right-3.5 top-3.5" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pr-10 pl-10 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none focus:border-[#2EA5E8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute left-3 top-3 text-[#444444] cursor-pointer"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(''); setInfo(''); }}
                      className="text-[#FF2E4D] font-extrabold hover:underline cursor-pointer"
                    >
                      نسيت كلمة المرور؟ استرجاع بـ OTP
                    </button>
                    <span className="text-[#444444] font-bold">حماية 5 محاولات</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl yn-btn-blue font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <span>{loading ? 'جاري الدخول...' : 'دخول للمنصة'}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* 2. STUDENT REGISTRATION WITH STRICT 4-SUBJECT FLOW */}
              {mode === 'register' && (
                <form onSubmit={handleRegister} className="space-y-4">
                  {/* Step 1: Track */}
                  <div className="p-4 rounded-2xl bg-[#FFF8E7] border-2 border-[#38BDF8] space-y-2.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-lg bg-[#2EA5E8] text-[#FFFFFF] text-[11px] font-extrabold">
                      1) اختار شعبتك أولاً
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {TRACK_LIST.map((t) => {
                        const active = regTrack === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => handleSelectTrack(t.id)}
                            className={`p-3 rounded-xl border-2 text-right transition cursor-pointer ${
                              active
                                ? 'bg-[#FFFFFF] border-[#2EA5E8] text-[#111111] shadow-sm'
                                : 'bg-[#FFFFFF]/70 border-[#111111]/10 text-[#444444] hover:border-[#38BDF8]'
                            }`}
                          >
                            <p className="text-xs font-extrabold text-[#111111]">{t.nameAr}</p>
                            <p className="text-[11px] text-[#444444] mt-0.5">{t.nameEn}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: 3 Fixed Subjects (Auto-displayed) */}
                  <div className="p-3.5 rounded-2xl bg-[#E0F4FE] border border-[#38BDF8] space-y-2">
                    <span className="text-[11px] font-extrabold text-[#111111] block">
                      2) موادك الـ 3 الثابتة لجميع الشعب (تُضاف تلقائياً):
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {FIXED_SUBJECTS.map((fs) => (
                        <div key={fs.id} className="p-2 rounded-xl bg-[#FFFFFF] border border-[#38BDF8] text-center">
                          <CheckCircle2 className="w-4 h-4 text-[#6ED95B] mx-auto mb-1" />
                          <span className="text-[11px] font-extrabold text-[#111111] block">{fs.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Step 3: Pick 1 of ONLY 2 Elective Options for selected track */}
                  <div className="p-4 rounded-2xl bg-[#FFF4CC] border-2 border-[#FFC91F] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#111111]">
                        3) اختار مادة واحدة فقط من اختيارين لشعبة {selectedTrackCfg.shortLabel}:
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#6ED95B] text-[#111111] text-[10px] font-extrabold">
                        الإجمالي = 4 مواد فقط
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedTrackCfg.electiveOptions.map((opt) => {
                        const active = regElective === opt.name;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              playSoftClick();
                              setRegElective(opt.name);
                            }}
                            className={`p-3 rounded-xl border-2 text-right transition cursor-pointer flex items-center justify-between ${
                              active
                                ? 'bg-[#6ED95B] border-[#111111] text-[#111111]'
                                : 'bg-[#FFFFFF] border-[#111111]/15 text-[#111111] hover:border-[#2EA5E8]'
                            }`}
                          >
                            <div>
                              <p className="text-xs font-extrabold">{opt.name}</p>
                              <p className="text-[10px] text-[#444444] mt-0.5">{opt.unitTitle}</p>
                            </div>
                            {active && <CheckCircle2 className="w-5 h-5 text-[#111111] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Personal Details */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-extrabold text-[#444444]">الاسم رباعي بالكامل *</label>
                      <span className={`text-[11px] font-extrabold ${nameWordsCount >= 4 ? 'text-[#2EA5E8]' : 'text-[#FF2E4D]'}`}>
                        {nameWordsCount}/4 كلمات
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="مثال: عبدالرحمن احمد محمد علي"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none focus:border-[#2EA5E8]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">موبايل الطالب (واتساب OTP) *</label>
                      <div className="flex gap-1.5">
                        <input
                          type="tel"
                          dir="ltr"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="01012345678"
                          className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          className="px-3 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold shrink-0 cursor-pointer"
                        >
                          كود OTP
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">موبايل ولي الأمر (إجباري) *</label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={regParentPhone}
                        onChange={(e) => setRegParentPhone(e.target.value)}
                        placeholder="01098765432"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>

                  {otpSentCode && (
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">كود الواتساب (6 أرقام)</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={regOtp}
                        onChange={(e) => setRegOtp(e.target.value)}
                        placeholder="123456"
                        className="w-full px-3 py-2 rounded-xl bg-[#FFF4CC] border border-[#FFC91F] text-sm tabular-nums"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">البريد الإلكتروني *</label>
                      <input
                        type="email"
                        dir="ltr"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="student@gmail.com"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">المحافظة</label>
                      <select
                        value={regGov}
                        onChange={(e) => setRegGov(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
                      >
                        {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={regSchool}
                      onChange={(e) => setRegSchool(e.target.value)}
                      placeholder="اسم المدرسة (الثاني)"
                      className="px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs focus:outline-none"
                    />
                    <select
                      value={regGender}
                      onChange={(e) => setRegGender(e.target.value as 'ولد' | 'بنت')}
                      className="px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs focus:outline-none"
                    >
                      <option value="ولد">ولد</option>
                      <option value="بنت">بنت</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">كلمة المرور (6+ أحرف)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
                      />
                      {regPassword && (
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#FFF2D1] overflow-hidden">
                            <div className={`h-full ${strength.color}`} style={{ width: `${strength.pct}%` }} />
                          </div>
                          <span className="text-[11px] font-bold text-[#444444]">{strength.label}</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">تأكيد كلمة المرور</label>
                      <input
                        type="password"
                        required
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={regReferral}
                    onChange={(e) => setRegReferral(e.target.value)}
                    placeholder="كود دعوة صاحبك (اختياري — بيكسبك +50 نقطة زيادة)"
                    className="w-full px-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl yn-btn-green font-extrabold text-sm cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'جاري التسجيل...' : 'إنشاء الحساب بـ 4 مواد فقط (+50 نقطة وشجرة ترحيبية)'}
                  </button>
                </form>
              )}

              {/* 3. PARENT LOGIN */}
              {mode === 'parent' && (
                <form onSubmit={handleParentLogin} className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-[#E0F4FE] text-xs text-[#111111] leading-relaxed">
                    بوابة متابعة ولي الأمر: لازم تطابق رقم ولي الأمر + رقم الابن + الاسم الرباعي + كلمة مرور الابن.
                    <span className="block mt-1 tabular-nums text-[#111111] font-extrabold">
                      للتجربة: ولي الأمر 01098765432 · الابن 01012345678 · الاسم: عبدالرحمن احمد محمد علي · الباسورد: 123456
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">رقم موبايل ولي الأمر</label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={parentPhone}
                        onChange={(e) => setParentPhone(e.target.value)}
                        placeholder="01098765432"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#444444] mb-1">رقم موبايل الطالب</label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={studentPhone}
                        onChange={(e) => setStudentPhone(e.target.value)}
                        placeholder="01012345678"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#444444] mb-1">اسم الطالب رباعي بالكامل</label>
                    <input
                      type="text"
                      required
                      value={studentFullName}
                      onChange={(e) => setStudentFullName(e.target.value)}
                      placeholder="عبدالرحمن احمد محمد علي"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-[#444444] mb-1">كلمة مرور الطالب</label>
                    <input
                      type="password"
                      required
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl yn-btn-blue font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>دخول ولي الأمر لمتابعة التقرير</span>
                  </button>
                </form>
              )}

              {/* 4. FORGOT PASSWORD */}
              {mode === 'forgot' && (
                <div className="space-y-4">
                  {!forgotPhoneResolved ? (
                    <form onSubmit={handleForgotRequest} className="space-y-4">
                      <div>
                        <label className="block text-xs font-extrabold text-[#444444] mb-1.5">رقم الموبايل أو البريد الإلكتروني</label>
                        <input
                          type="text"
                          required
                          value={forgotIdentifier}
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          placeholder="01012345678"
                          className="w-full px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
                        />
                      </div>
                      <button type="submit" disabled={loading} className="w-full py-3 rounded-xl yn-btn-yellow font-extrabold text-sm cursor-pointer">
                        إرسال كود OTP على واتساب
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                      <div className="text-xs text-[#444444] font-bold">
                        كود الاسترجاع ({forgotDemoOtp}) وصل لرقم {forgotPhoneResolved}
                      </div>
                      <input
                        type="text"
                        dir="ltr"
                        required
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value)}
                        placeholder="كود OTP (6 أرقام)"
                        className="w-full px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm tabular-nums"
                      />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="كلمة المرور الجديدة"
                        className="w-full px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
                      />
                      <button type="submit" disabled={loading} className="w-full py-3 rounded-xl yn-btn-blue font-extrabold text-sm cursor-pointer">
                        تأكيد وتغيير كلمة المرور
                      </button>
                    </form>
                  )}
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setForgotPhoneResolved(''); }}
                    className="text-xs font-extrabold text-[#2EA5E8] hover:underline cursor-pointer"
                  >
                    رجوع لتسجيل الدخول
                  </button>
                </div>
              )}
            </div>

            {/* Admin Setup / Admin Login Footer */}
            <div className="mt-6 pt-4 border-t border-[#111111]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#444444] font-bold">إدارة المنصة:</span>
              <div className="flex items-center gap-3">
                {!isAdminSetupDone && (
                  <button
                    type="button"
                    onClick={onOpenAdminSetup}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg yn-btn-yellow font-extrabold cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#FF2E4D]" />
                    <span>إعداد الأدمن الأول</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenAdminLogin}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg yn-btn-blue font-extrabold cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>دخول الإدارة</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* BASSTHALK 4 CORE FEATURES */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#111111]">ليه يلا نذاكر أقوى منصة للثاني؟</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Timer, title: 'بومودورو + غابة حقيقية', desc: 'تايمر 25/5 أو 50/10 + كاميرا ذكية ومكافآت أشجار 3D حية.', bg: 'bg-[#38BDF8] text-[#111111]' },
              { icon: BookOpen, title: '4 مواد واضحة فقط', desc: 'التاريخ + الانجليزي + العربي + مادتك الاختيارية بدون أي تشتيت.', bg: 'bg-[#6ED95B] text-[#111111]' },
              { icon: Layers, title: 'بطاقات المراجعة SM-2', desc: '8 طرق حفظ وتكرار متباعد + تحويل صور كراستك لكروت ذكية.', bg: 'bg-[#FFC91F] text-[#111111]' },
              { icon: Brain, title: 'حل الواجب والأستاذ الافتراضي', desc: 'شرح بالدارجة أو الفصحى وامتحانات وتوقعات بالذكاء الاصطناعي.', bg: 'bg-[#FF2E4D] text-[#FFFFFF]' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="yn-card p-5 space-y-2.5">
                  <div className={`w-11 h-11 rounded-2xl ${f.bg} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-base text-[#111111]">{f.title}</h3>
                  <p className="text-xs text-[#444444] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* TRACKS & TEACHERS OVERVIEW */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 yn-card p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FFC91F]" />
              <span>الشعب الـ 4 ونظام المادة الاختيارية</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TRACK_LIST.map((t) => (
                <div key={t.id} className="p-4 rounded-2xl yn-subtle space-y-1.5">
                  <h4 className="font-extrabold text-sm text-[#111111]">{t.nameAr}</h4>
                  <p className="text-[11px] font-bold text-[#2EA5E8]">
                    3 ثابتة + اختر 1 من: {t.electiveOptions.map((e) => e.name.split(' - ')[0]).join(' أو ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 yn-card p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#2EA5E8]" />
              <span>نخبة أساتذة يلا نذاكر</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {TRACK_LIST[0].teachers.slice(0, 4).map((teacher) => (
                <div key={teacher.id} className="p-3 rounded-2xl yn-subtle flex items-center gap-2.5">
                  <AvatarBadge config={teacher.avatar} size={42} />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#111111] truncate">{teacher.name}</p>
                    <p className="text-[10px] font-bold text-[#444444] truncate">{teacher.subject}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* CLEAN 4-COLUMN FOOTER */}
      <footer className="bg-[#FFFFFF] border-t border-[#111111]/10 py-6 px-4 sm:px-6 mt-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <img src="/logo.jpg" alt="يلا نذاكر" className="w-8 h-8 rounded-lg object-cover" />
              <span className="font-extrabold text-sm text-[#111111]">يلا نذاكر</span>
            </div>
            <p className="text-[#444444]">منصة التركيز والمذاكرة بالذكاء الاصطناعي لطلاب الثاني.</p>
          </div>
          <div className="space-y-1">
            <p className="font-extrabold text-[#111111]">المواد الثابتة للكل</p>
            <p className="text-[#444444]">التاريخ - History</p>
            <p className="text-[#444444]">الانجليزي - English</p>
            <p className="text-[#444444]">العربي - Arabic</p>
          </div>
          <div className="space-y-1">
            <p className="font-extrabold text-[#111111]">الأدوات الذكية</p>
            <p className="text-[#444444]">تايمر بومودورو + الكاميرا</p>
            <p className="text-[#444444]">بطاقات SM-2 + الملاحظات</p>
            <p className="text-[#444444]">الأستاذ الافتراضي وحل الواجب</p>
          </div>
          <div className="space-y-1">
            <p className="font-extrabold text-[#111111]">باقة البريميوم</p>
            <p className="text-[#444444]">300 ج.م / شهر فودافون كاش</p>
            <p className="text-[#444444]">بدون إعلانات + نقط ×2 + شجرة ذهبية</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
