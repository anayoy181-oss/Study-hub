import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  FileCheck2,
  Landmark,
  Lock,
  Radar,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  Trees,
  Trophy,
  Upload,
} from 'lucide-react';
import { PremiumRequest, UserProfile, VipPredictionItem } from '../types';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { getTrackConfig } from '../constants/tracks';

interface PremiumViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

const VIP_BENEFITS = [
  {
    icon: Trophy,
    title: 'تعزيز 1.5x في لوحة الشرف',
    desc: 'كل نقاط الخبرة XP من الامتحانات، التحديات، والمذاكرة بتتضاعف تلقائياً ×1.5 لتصعد لأوائل الجمهورية.',
  },
  {
    icon: Ban,
    title: 'تصفح بدون إعلانات 100%',
    desc: 'إخفاء كل البانرات الإعلانية والإعلانات الفاصلة نهائياً لتركيز كامل أثناء المذاكرة.',
  },
  {
    icon: Brain,
    title: 'زيكو AI بلا حدود يومية',
    desc: 'أسئلة وملفات PDF وصور مسائل غير محدودة يومياً مع تحليل أعمق للمنهج.',
  },
  {
    icon: FileCheck2,
    title: 'المصحح الآلي بالقلم الأحمر (طبقة 7)',
    desc: 'تصوير خطوات حلك اليدوي أو المقالي وتصحيحها خطوة بخطوة مع امتحانات الـ 3 ساعات الشاملة.',
  },
  {
    icon: Radar,
    title: 'رادار الضعف وخطة الإنقاذ (طبقة 8)',
    desc: 'كشف الدروس الحرجة تلقائياً ومزامنة 3 تنبيهات إنقاذ يومية في منبه زيكو الذكي.',
  },
  {
    icon: Trees,
    title: 'أشجار 3D أسطورية + حماية الستريك',
    desc: 'فتح شجرة البلوط الذهبي والشجرة الكريستالية في مزرعتك مع حمايتين متجددتين للستريك.',
  },
];

export const PremiumView: React.FC<PremiumViewProps> = ({ user, onUserUpdate }) => {
  const [walletNumber, setWalletNumber] = useState('01099026044');
  const [instapayHandle, setInstapayHandle] = useState('yallanezaker@instapay');
  const [priceEgp, setPriceEgp] = useState(300);
  const [requests, setRequests] = useState<PremiumRequest[]>([]);
  const [predictions, setPredictions] = useState<VipPredictionItem[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<'vodafone_cash' | 'instapay'>('vodafone_cash');
  const [senderPhone, setSenderPhone] = useState(user.phone || '');
  const [notes, setNotes] = useState('');
  const [screenshotBase64, setScreenshotBase64] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<'vodafone' | 'instapay' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [voucherCode, setVoucherCode] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);

  const trackCfg = getTrackConfig(user.track);
  const isPrem = Boolean(user.is_premium);
  const expiresLabel = user.premium_expires_at
    ? new Date(user.premium_expires_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'لمدة 30 يوم';

  const loadStatus = async () => {
    try {
      const [statRes, predRes] = await Promise.all([
        apiFetch('/premium/status'),
        apiFetch('/vip/predictions').catch(() => ({ predictions: [] })),
      ]);
      setWalletNumber(statRes.walletNumber || '01099026044');
      setInstapayHandle(statRes.instapayHandle || 'yallanezaker@instapay');
      if (statRes.priceEgp) setPriceEgp(statRes.priceEgp);
      setRequests(statRes.requests || []);
      if (statRes.user) onUserUpdate(statRes.user);
      setPredictions(predRes.predictions || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleCopy = (target: 'vodafone' | 'instapay', value: string) => {
    playSoftClick();
    navigator.clipboard?.writeText(value);
    setCopiedTarget(target);
    setTimeout(() => setCopiedTarget(null), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setScreenshotBase64(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/premium/request', {
        method: 'POST',
        body: JSON.stringify({
          senderPhone: senderPhone.trim(),
          notes: notes.trim(),
          screenshotBase64,
          paymentMethod,
        }),
      });
      playChime(true);
      setNotice(res.message);
      setScreenshotBase64('');
      setNotes('');
      await loadStatus();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;
    playSoftClick();
    setError('');
    setNotice('');
    setVoucherLoading(true);
    try {
      const res = await apiFetch('/vouchers/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: voucherCode.trim() }),
      });
      playChime(true);
      if (res.user) onUserUpdate(res.user);
      setNotice(res.message);
      setVoucherCode('');
      await loadStatus();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVoucherLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* HERO BANNER */}
      <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-l from-[#111827] via-[#0F172A] to-[#1E293B] text-white p-6 flex flex-wrap items-center justify-between gap-5 shadow-lg">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400">
            <Crown className="w-4 h-4" />
            <span>باقة يلا نذاكر VIP الذهبية · {trackCfg.nameAr}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            {isPrem ? 'حسابك مفعل بباقة VIP الذهبية!' : `ضاعف تفوقك مع VIP — ${priceEgp} ج.م / شهر`}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {isPrem
              ? `اشتراكك ساري حتى ${expiresLabel} · معاك تعزيز 1.5x XP في لوحة الشرف، تصفح خالي من الإعلانات، زيكو بلا حدود، والمصحح الآلي + رادار الضعف.`
              : 'افتح جميع طبقات الذكاء الاصطناعي الحصرية (المصحح الآلي بالقلم الأحمر + رادار الضعف + توقعات ليلة الامتحان) وتصفح 100% بدون إعلانات.'}
          </p>
        </div>

        <div className="px-6 py-4 rounded-2xl border border-amber-500/30 bg-white/5 text-center shrink-0">
          <span className="text-xs text-slate-300 block">الاشتراك الشهري (30 يوم)</span>
          <p className="text-3xl font-extrabold tabular-nums text-amber-400 mt-0.5">{priceEgp} ج.م</p>
          <span className="text-[11px] font-semibold text-emerald-400">فودافون كاش أو إنستاباي</span>
        </div>
      </section>

      {/* VOUCHER REDEMPTION */}
      <form
        onSubmit={handleRedeemVoucher}
        className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-500 flex items-center justify-center shrink-0">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">معاك كود تفعيل VIP أو شحن عملات (Voucher)؟</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">أدخل الكود لتفعيل اشتراكك أو شحن رصيدك في ثوانٍ.</p>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <input
            type="text"
            dir="ltr"
            value={voucherCode}
            onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
            placeholder="YN-VIP-30D"
            className="flex-1 sm:w-48 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-xs font-mono uppercase"
          />
          <button
            type="submit"
            disabled={voucherLoading || !voucherCode.trim()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {voucherLoading ? 'جاري التفعيل...' : 'تفعيل الكود'}
          </button>
        </div>
      </form>

      {/* 6 EXCLUSIVE VIP BENEFITS */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">مميزات باقة يلا نذاكر VIP</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {VIP_BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 space-y-2"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{b.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* PAYMENT FORM + REQUEST HISTORY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmitPayment}
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {isPrem ? 'تجديد أو تمديد اشتراك VIP (30 يوم)' : 'الدفع وتفعيل باقة VIP'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                حوّل {priceEgp} جنيه عبر فودافون كاش أو إنستاباي وارفع سكرين شوت الإيصال للتفعيل الفوري.
              </p>
            </div>
            <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
          </div>

          {/* Payment Method Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                setPaymentMethod('vodafone_cash');
              }}
              className={`p-3 rounded-xl border text-right flex items-center gap-2.5 cursor-pointer transition ${
                paymentMethod === 'vodafone_cash'
                  ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Smartphone className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">فودافون كاش</p>
                <span className="text-[11px] font-mono tabular-nums" dir="ltr">
                  {walletNumber}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                setPaymentMethod('instapay');
              }}
              className={`p-3 rounded-xl border text-right flex items-center gap-2.5 cursor-pointer transition ${
                paymentMethod === 'instapay'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300'
              }`}
            >
              <Landmark className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">إنستاباي InstaPay</p>
                <span className="text-[11px] font-mono truncate block" dir="ltr">
                  {instapayHandle}
                </span>
              </div>
            </button>
          </div>

          {/* Official Wallet Copy Box */}
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">
                {paymentMethod === 'vodafone_cash'
                  ? 'رقم محفظة فودافون كاش الرسمي'
                  : 'عنوان حساب إنستاباي الرسمي (IPA)'}
              </span>
              <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white font-mono" dir="ltr">
                {paymentMethod === 'vodafone_cash' ? walletNumber : instapayHandle}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  paymentMethod === 'vodafone_cash' ? 'vodafone' : 'instapay',
                  paymentMethod === 'vodafone_cash' ? walletNumber : instapayHandle
                )
              }
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {(paymentMethod === 'vodafone_cash' && copiedTarget === 'vodafone') ||
              (paymentMethod === 'instapay' && copiedTarget === 'instapay') ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>
                {(paymentMethod === 'vodafone_cash' && copiedTarget === 'vodafone') ||
                (paymentMethod === 'instapay' && copiedTarget === 'instapay')
                  ? 'تم النسخ'
                  : 'نسخ'}
              </span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-500 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {paymentMethod === 'vodafone_cash'
                  ? 'رقم المحفظة المحوّل منها (11 رقم) *'
                  : 'حساب إنستاباي أو الموبايل المحوّل منه *'}
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder={paymentMethod === 'vodafone_cash' ? '01099026044' : 'username@instapay'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-sm tabular-nums focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                رقم العملية / ملاحظة (اختياري)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: رقم مرجعي 84920"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              ارفع سكرين شوت إيصال التحويل *
            </label>
            <label className="w-full p-4 rounded-xl border border-dashed border-emerald-500/50 bg-slate-50 dark:bg-[#0B1120] flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-emerald-500 transition">
              <Upload className="w-6 h-6 text-emerald-500" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {screenshotBase64
                  ? 'تم اختيار صورة الإيصال بنجاح (اضغط للتغيير)'
                  : `اضغط هنا لرفع إيصال ${paymentMethod === 'vodafone_cash' ? 'فودافون كاش' : 'إنستاباي'}`}
              </span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            {screenshotBase64 && (
              <img
                src={screenshotBase64}
                alt="إيصال التحويل"
                className="mt-3 max-h-44 rounded-xl border border-slate-200 dark:border-white/10 mx-auto object-contain"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'جاري الإرسال...' : 'إرسال الإيصال لتفعيل باقة VIP'}</span>
          </button>
        </form>

        {/* REQUESTS + EXAM NIGHT PREDICTIONS */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 space-y-4">
            <h2 className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <Clock className="w-5 h-5 text-indigo-500" />
              <span>حالة طلبات التفعيل</span>
            </h2>

            {requests.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2 leading-relaxed">
                لا توجد طلبات تحويل مرسلة بعد. فور إرسال الإيصال، يقوم فريق الإدارة بمراجعته وتفعيل الباقة فوراً لمدة 30 يوماً.
              </p>
            ) : (
              <div className="space-y-2.5">
                {requests.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                        {r.amount_egp} ج.م · {r.sender_phone}
                      </span>
                      <span
                        className={`font-bold ${
                          r.status === 'approved'
                            ? 'text-emerald-500'
                            : r.status === 'rejected'
                            ? 'text-rose-500'
                            : 'text-amber-500'
                        }`}
                      >
                        {r.status === 'approved'
                          ? 'مفعل'
                          : r.status === 'rejected'
                          ? 'مرفوض'
                          : 'قيد المراجعة'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                      <span>{r.payment_method === 'instapay' ? 'إنستاباي' : 'فودافون كاش'}</span>
                      {r.notes && <span className="truncate max-w-[160px]">{r.notes}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* EXAM NIGHT PREDICTIONS PREVIEW */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">توقعات ليلة الامتحان (VIP)</h2>
              </div>
              {!isPrem && <Lock className="w-4 h-4 text-amber-500" />}
            </div>

            <div className="space-y-2.5">
              {predictions.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-indigo-500">{p.subject.split(' - ')[0]}</span>
                    <span className="font-bold text-emerald-500 tabular-nums">ثقة {p.confidence}</span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className={`text-[11px] leading-relaxed ${p.locked ? 'text-amber-500 font-semibold' : 'text-slate-600 dark:text-slate-300'}`}>
                    {p.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
