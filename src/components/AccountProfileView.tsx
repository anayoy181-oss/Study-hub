import React, { useEffect, useRef, useState } from 'react';
import {
  AlarmClock,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Globe,
  KeyRound,
  Landmark,
  Lock,
  LogOut,
  Radar,
  Send,
  Shield,
  Smartphone,
  Ticket,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  PremiumRequest,
  TrackId,
  UserAlarmItem,
  UserProfile,
  WeakPointRadarEntry,
} from '../types';
import { TRACK_LIST, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { playChime, playSoftClick } from '../utils/sound';

interface AccountProfileViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onLogout: () => void;
  onOpenAdmin?: () => void;
  onOpenZiko?: () => void;
}

const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'المنوفية',
  'القليوبية',
  'الغربية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
];

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({
  user,
  onUserUpdate,
  onLogout,
  onOpenAdmin,
  onOpenZiko,
}) => {
  const isVip = Boolean(user.is_premium);
  const trackCfg = getTrackConfig(user.track);

  // Editable Profile State
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [governorate, setGovernorate] = useState(user.governorate || 'القاهرة');
  const [selectedTrack, setSelectedTrack] = useState<TrackId>(
    (TRACK_LIST.some((t) => t.id === user.track) ? user.track : 'engineering') as TrackId
  );
  const activeTrackObj = getTrackConfig(selectedTrack);
  const [electiveSubject, setElectiveSubject] = useState(
    user.elective_subject || activeTrackObj.electiveOptions[0].name
  );
  const [studyLanguage, setStudyLanguage] = useState<'arabic' | 'english'>(
    user.study_language === 'english' ? 'english' : 'arabic'
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  // Interactive Photo Cropper State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number }>({ x: 0, y: 0, ox: 0, oy: 0 });
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // VIP & Payments State
  const [walletNumber, setWalletNumber] = useState('01099026044');
  const [instapayHandle, setInstapayHandle] = useState('yallanezaker@instapay');
  const [priceEgp, setPriceEgp] = useState(300);
  const [requests, setRequests] = useState<PremiumRequest[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'vodafone_cash' | 'instapay'>('vodafone_cash');
  const [senderPhone, setSenderPhone] = useState(user.phone || '');
  const [notes, setNotes] = useState('');
  const [screenshotBase64, setScreenshotBase64] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [vipNotice, setVipNotice] = useState('');
  const [vipError, setVipError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // VIP Weak-Point Radar & Rescue Planner
  const [radar, setRadar] = useState<WeakPointRadarEntry[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [syncingRescue, setSyncingRescue] = useState(false);
  const [rescueAlarms, setRescueAlarms] = useState<UserAlarmItem[]>([]);
  const [rescueMsg, setRescueMsg] = useState('');

  // Notification toggles persisted locally
  const [notifPrefs, setNotifPrefs] = useState<{ alarms: boolean; battles: boolean; weekly: boolean }>(() => {
    try {
      const raw = localStorage.getItem('studyhub_notif_prefs_v1');
      return raw ? JSON.parse(raw) : { alarms: true, battles: true, weekly: true };
    } catch {
      return { alarms: true, battles: true, weekly: true };
    }
  });
  const toggleNotifPref = (key: 'alarms' | 'battles' | 'weekly') => {
    playSoftClick();
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('studyhub_notif_prefs_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    setName(user.name || '');
    setPhone(user.phone || '');
    setGovernorate(user.governorate || 'القاهرة');
    const validTrack = (TRACK_LIST.some((t) => t.id === user.track) ? user.track : 'engineering') as TrackId;
    setSelectedTrack(validTrack);
    setElectiveSubject(user.elective_subject || getTrackConfig(validTrack).electiveOptions[0].name);
    setStudyLanguage(user.study_language === 'english' ? 'english' : 'arabic');
  }, [user]);

  useEffect(() => {
    apiFetch('/premium/status')
      .then((res) => {
        if (res.walletNumber) setWalletNumber(res.walletNumber);
        if (res.instapayHandle) setInstapayHandle(res.instapayHandle);
        if (res.priceEgp) setPriceEgp(res.priceEgp);
        setRequests(res.requests || []);
      })
      .catch(() => {});

    if (isVip) {
      setRadarLoading(true);
      apiFetch('/vip/weak-radar')
        .then((res) => setRadar(res.radar || []))
        .catch(() => {})
        .finally(() => setRadarLoading(false));
    }
  }, [isVip]);

  // Draw Cropper Preview onto 220x220 Canvas
  useEffect(() => {
    if (!cropSrc) return;
    const img = new Image();
    img.onload = () => {
      loadedImgRef.current = img;
      drawCropCanvas();
    };
    img.src = cropSrc;
  }, [cropSrc]);

  const drawCropCanvas = () => {
    const canvas = previewCanvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 220;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#F4F5F7';
    ctx.fillRect(0, 0, size, size);

    const baseScale = Math.max(size / img.width, size / img.height);
    const scale = baseScale * cropZoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (size - drawW) / 2 + cropOffset.x;
    const dy = (size - drawH) / 2 + cropOffset.y;

    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();
  };

  useEffect(() => {
    if (cropSrc) drawCropCanvas();
  }, [cropZoom, cropOffset]);

  const handleSelectPhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropZoom(1);
      setCropOffset({ x: 0, y: 0 });
      setCropSrc(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCroppedAvatar = async () => {
    const img = loadedImgRef.current;
    if (!img) return;
    setSavingAvatar(true);
    setProfileError('');
    try {
      const out = document.createElement('canvas');
      out.width = 280;
      out.height = 280;
      const ctx = out.getContext('2d');
      if (!ctx) throw new Error('تعذر معالجة الصورة');

      const previewSize = 220;
      const ratio = 280 / previewSize;
      const baseScale = Math.max(previewSize / img.width, previewSize / img.height);
      const scale = baseScale * cropZoom * ratio;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (280 - drawW) / 2 + cropOffset.x * ratio;
      const dy = (280 - drawH) / 2 + cropOffset.y * ratio;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 280, 280);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const jpegDataUrl = out.toDataURL('image/jpeg', 0.85);
      const res = await apiFetch('/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ avatar_url: jpegDataUrl }),
      });
      if (res.user) onUserUpdate(res.user);
      setCropSrc(null);
      setProfileNotice('تم تحديث صورتك الشخصية وحفظها في لوحة الشرف');
      playChime(true);
    } catch (err: any) {
      setProfileError(err.message || 'تعذر حفظ الصورة الشخصية');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setSavingAvatar(true);
    try {
      const res = await apiFetch('/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ avatar_url: '' }),
      });
      if (res.user) onUserUpdate(res.user);
      setProfileNotice('تم حذف الصورة الشخصية');
    } catch (err: any) {
      setProfileError(err.message);
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setProfileError('');
    setProfileNotice('');
    setSavingProfile(true);
    try {
      const res = await apiFetch('/student/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          governorate,
          track: selectedTrack,
          elective_subject: electiveSubject,
          study_language: studyLanguage,
          show_bilingual_terms: studyLanguage === 'english' ? 1 : 0,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      if (res.user) onUserUpdate(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setProfileNotice(res.message || 'تم تحديث بيانات حسابك بنجاح');
      playChime(true);
    } catch (err: any) {
      setProfileError(err.message || 'تعذر حفظ التعديلات');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopy = (key: string, text: string) => {
    playSoftClick();
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSubmitVipRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setVipError('');
    setVipNotice('');
    setSubmittingPay(true);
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
      setVipNotice(res.message || 'تم استلام طلب الترقية وسيتم تفعيل VIP فور المراجعة');
      setScreenshotBase64('');
      setNotes('');
      const st = await apiFetch('/premium/status');
      setRequests(st.requests || []);
      playChime(true);
    } catch (err: any) {
      setVipError(err.message);
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;
    playSoftClick();
    setVipError('');
    setVipNotice('');
    setVoucherLoading(true);
    try {
      const res = await apiFetch('/vouchers/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: voucherCode.trim() }),
      });
      if (res.user) onUserUpdate(res.user);
      setVipNotice(res.message || 'تم تفعيل اشتراك VIP بنجاح');
      setVoucherCode('');
      playChime(true);
    } catch (err: any) {
      setVipError(err.message);
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleSyncRescuePlan = async () => {
    playSoftClick();
    setSyncingRescue(true);
    setRescueMsg('');
    try {
      const res = await apiFetch('/vip/rescue-plan/sync-alarms', { method: 'POST' });
      setRescueAlarms(res.createdAlarms || []);
      setRescueMsg(res.message || 'تمت مزامنة خطة الإنقاذ داخل منبه زيكو الذكي');
      playChime(true);
    } catch (err: any) {
      setRescueMsg(err.message);
    } finally {
      setSyncingRescue(false);
    }
  };

  const referralUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${user.referral_code || 'YALLA'}`
      : `https://yallanezaker.com/invite/${user.referral_code || 'YALLA'}`;

  return (
    <div className="space-y-6" dir="rtl">
      {/* 3D HOLOGRAPHIC STUDENT ID CARD */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#0E7490] text-white p-6 sm:p-7 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-[#22D3EE]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-12 w-64 h-64 rounded-full bg-[#10B981]/20 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarBadge
              avatarUrl={user.avatar_url}
              name={user.name}
              size={78}
              isPremium={isVip}
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#22D3EE]">
                  StudyHub Student ID
                </span>
                {isVip && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B]/50 text-[11px] font-extrabold text-[#FCD34D]">
                    <Crown className="w-3 h-3" /> VIP نشط
                  </span>
                )}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold truncate">{user.name}</h1>
              <p className="text-xs text-slate-300">
                {trackCfg.nameAr} · {user.elective_subject || trackCfg.electiveOptions[0].name} · {user.governorate}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleSelectPhotoFile}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-3d btn-3d-primary px-3.5 py-1.5 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>تغيير الصورة</span>
                </button>
                {user.avatar_url && (
                  <button
                    type="button"
                    disabled={savingAvatar}
                    onClick={handleRemoveAvatar}
                    className="btn-3d btn-3d-ghost px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Holographic Metrics + Staff/Logout Actions */}
          <div className="flex flex-col items-end gap-3">
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                <span className="text-[10px] text-slate-300 block">أشجار الواحة</span>
                <strong className="text-lg font-extrabold text-[#10B981] tabular-nums">{user.trees_completed}</strong>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                <span className="text-[10px] text-slate-300 block">رتبة XP</span>
                <strong className="text-lg font-extrabold text-[#F59E0B] tabular-nums">{user.xp_weekly}</strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(user.role === 'admin' || user.role === 'sub_admin') && onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="btn-3d btn-3d-gold px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Shield className="w-4 h-4" />
                  <span>لوحة تحكم الأدمن</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* PROFILE EDITING FORM */}
      <form
        onSubmit={handleSaveProfile}
        className="card-3d p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <User className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE]" />
          <h2 className="font-display text-base font-extrabold">تعديل بيانات الحساب والمنهج</h2>
        </div>

        {profileError && (
          <div className="p-3 rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-bold text-red-500">
            {profileError}
          </div>
        )}
        {profileNotice && (
          <div className="p-3 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 text-xs font-bold text-[#10B981] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{profileNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-xs font-bold">
            <span>الاسم الكامل</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
            />
          </label>

          <label className="space-y-1.5 text-xs font-bold">
            <span>رقم الهاتف</span>
            <input
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs text-right tabular-nums"
            />
          </label>

          <label className="space-y-1.5 text-xs font-bold">
            <span>المحافظة</span>
            <select
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
            >
              {EGYPT_GOVERNORATES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs font-bold">
            <span>المسار (تانية بكالوريا)</span>
            <select
              value={selectedTrack}
              onChange={(e) => {
                const nextT = e.target.value as TrackId;
                setSelectedTrack(nextT);
                setElectiveSubject(getTrackConfig(nextT).electiveOptions[0].name);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
            >
              {TRACK_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nameAr}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs font-bold">
            <span>المادة الاختيارية (من ٢)</span>
            <select
              value={electiveSubject}
              onChange={(e) => setElectiveSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
            >
              {activeTrackObj.electiveOptions.map((opt) => (
                <option key={opt.id} value={opt.name}>
                  {opt.name}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-xs font-bold">
            <span className="flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
              <span>لغة دراسة المواد العلمية</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStudyLanguage('arabic')}
                className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  studyLanguage === 'arabic'
                    ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#22D3EE] dark:border-[#22D3EE]'
                    : 'border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-[#475569] dark:text-slate-400'
                }`}
              >
                عربي (AR)
              </button>
              <button
                type="button"
                onClick={() => setStudyLanguage('english')}
                className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  studyLanguage === 'english'
                    ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#22D3EE] dark:border-[#22D3EE]'
                    : 'border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-[#475569] dark:text-slate-400'
                }`}
              >
                لغات (EN)
              </button>
            </div>
          </div>
        </div>

        {/* Password Change */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs font-bold">
            <span className="flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
              <span>كلمة المرور الحالية (عند التغيير فقط)</span>
            </span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
            />
          </label>
          <label className="space-y-1.5 text-xs font-bold">
            <span>كلمة المرور الجديدة (6 أحرف على الأقل)</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'alarms' as const, label: 'تنبيهات المذاكرة' },
              { key: 'battles' as const, label: 'إشعارات تحدي 60ث' },
              { key: 'weekly' as const, label: 'التقرير الأسبوعي' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleNotifPref(item.key)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-extrabold cursor-pointer transition ${
                  notifPrefs[item.key]
                    ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                    : 'bg-[#EDF1F8] dark:bg-[#1E293B] border-slate-200 dark:border-slate-700 text-[#475569] dark:text-slate-400'
                }`}
              >
                {notifPrefs[item.key] ? '✓ ' : ''}
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="btn-3d btn-3d-primary px-6 py-2.5 text-xs font-extrabold"
          >
            {savingProfile ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </form>

      {/* VIP UPGRADE & WEAK-POINT AI STUDY PLANNER */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* VIP Payment / Voucher Card */}
        <div className="card-3d p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500" />
              <div>
                <h2 className="font-display text-base font-extrabold">العضوية الذهبية (VIP)</h2>
                <p className="text-[11px] text-[#475569] dark:text-slate-400">
                  بدون إعلانات + 1.5x XP + زيكو بلا حدود + خطة الإنقاذ الذكية
                </p>
              </div>
            </div>
            <span className="text-sm font-extrabold text-amber-500 tabular-nums">{priceEgp} ج.م / شهر</span>
          </div>

          {vipError && (
            <div className="p-3 rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-bold text-red-500">
              {vipError}
            </div>
          )}
          {vipNotice && (
            <div className="p-3 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 text-xs font-bold text-[#10B981]">
              {vipNotice}
            </div>
          )}

          {isVip ? (
            <div className="p-4 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 space-y-1 text-xs">
              <p className="font-extrabold text-[#10B981] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> حسابك مفعّل على باقة VIP
              </p>
              {user.premium_expires_at && (
                <p className="text-[#475569] dark:text-slate-300">
                  صالح حتى: {new Date(user.premium_expires_at).toLocaleDateString('ar-EG')}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#4F46E5] dark:text-[#22D3EE] flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5" /> فودافون كاش
                    </span>
                    <strong className="text-sm tabular-nums" dir="ltr">
                      {walletNumber}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('vf', walletNumber)}
                    className="btn-3d btn-3d-secondary px-2.5 py-1.5 text-[11px] font-bold"
                  >
                    {copiedKey === 'vf' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-[#4F46E5] dark:text-[#22D3EE] flex items-center gap-1">
                      <Landmark className="w-3.5 h-3.5" /> إنستاباي
                    </span>
                    <strong className="text-xs truncate block" dir="ltr">
                      {instapayHandle}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('ip', instapayHandle)}
                    className="btn-3d btn-3d-secondary px-2.5 py-1.5 text-[11px] font-bold shrink-0"
                  >
                    {copiedKey === 'ip' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmitVipRequest} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('vodafone_cash')}
                    className={`py-2 rounded-xl border font-bold cursor-pointer ${
                      paymentMethod === 'vodafone_cash'
                        ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#22D3EE] dark:border-[#22D3EE]'
                        : 'border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-[#475569] dark:text-slate-400'
                    }`}
                  >
                    Vodafone Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('instapay')}
                    className={`py-2 rounded-xl border font-bold cursor-pointer ${
                      paymentMethod === 'instapay'
                        ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#22D3EE] dark:border-[#22D3EE]'
                        : 'border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-[#475569] dark:text-slate-400'
                    }`}
                  >
                    InstaPay
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="الرقم أو الحساب المحوّل منه"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs"
                />

                <div className="flex items-center gap-2">
                  <label className="flex-1 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs font-bold text-[#475569] dark:text-slate-400 flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#22D3EE]" />
                    <span>{screenshotBase64 ? 'تم إرفاق إيصال التحويل' : 'إرفاق صورة الإيصال (اختياري)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => setScreenshotBase64(String(r.result || ''));
                        r.readAsDataURL(f);
                      }}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submittingPay}
                    className="btn-3d btn-3d-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submittingPay ? 'جاري الإرسال...' : 'تأكيد التحويل'}</span>
                  </button>
                </div>
              </form>
            </>
          )}

          {/* Voucher Code */}
          <form onSubmit={handleRedeemVoucher} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <div className="relative flex-1">
              <Ticket className="w-4 h-4 text-[#475569] dark:text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="لديك كود تفعيل VIP؟ أدخله هنا"
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-xs font-bold"
              />
            </div>
            <button
              type="submit"
              disabled={voucherLoading || !voucherCode.trim()}
              className="btn-3d btn-3d-secondary px-4 py-2.5 text-xs font-bold disabled:opacity-50"
            >
              {voucherLoading ? 'تفعيل...' : 'تفعيل'}
            </button>
          </form>

          {requests.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <p className="text-[11px] font-bold text-[#475569] dark:text-slate-400">آخر طلبات التفعيل ({requests.length})</p>
              {requests.slice(0, 2).map((r) => (
                <div key={r.id} className="p-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span>{r.payment_method === 'instapay' ? 'InstaPay' : 'Vodafone Cash'} · {r.sender_phone}</span>
                  <span className="font-bold text-[#4F46E5] dark:text-[#22D3EE]">
                    {r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weak-Point AI Study Planner */}
        <div className="card-3d p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Radar className="w-5 h-5 text-[#4F46E5] dark:text-[#22D3EE]" />
              <div>
                <h2 className="font-display text-base font-extrabold">مخطط الإنقاذ الذكي لنقاط الضعف</h2>
                <p className="text-[11px] text-[#475569] dark:text-slate-400">تحليل آلي لأخطائك وجدولتها داخل منبه زيكو</p>
              </div>
            </div>
          </div>

          {!isVip ? (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] text-center space-y-2.5">
              <Lock className="w-7 h-7 text-[#4F46E5] dark:text-[#22D3EE] mx-auto" />
              <p className="text-sm font-extrabold">ميزة حصرية لمشتركي VIP</p>
              <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                ارصد الدروس الأقل إتقاناً تلقائياً وولّد جدول مراجعة يومي بضغطة واحدة في منبه زيكو الذكي.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                disabled={syncingRescue}
                onClick={handleSyncRescuePlan}
                className="btn-3d btn-3d-primary w-full py-2.5 text-xs font-bold flex items-center justify-center gap-2"
              >
                <AlarmClock className="w-4 h-4" />
                <span>{syncingRescue ? 'جاري جدولة خطة الإنقاذ...' : 'توليد خطة الإنقاذ ومزامنة المنبه الذكي'}</span>
              </button>

              {rescueMsg && (
                <div className="p-3 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 text-xs font-bold text-[#10B981] flex items-center justify-between gap-2">
                  <span>{rescueMsg}</span>
                  {onOpenZiko && (
                    <button
                      type="button"
                      onClick={onOpenZiko}
                      className="btn-3d btn-3d-primary px-2.5 py-1 text-[11px]"
                    >
                      افتح زيكو
                    </button>
                  )}
                </div>
              )}

              {rescueAlarms.length > 0 && (
                <div className="space-y-1.5">
                  {rescueAlarms.map((al) => (
                    <div key={al.id} className="p-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#070B14] border border-slate-200 dark:border-slate-700 text-xs font-bold">
                      {al.title} — {new Date(al.trigger_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  ))}
                </div>
              )}

              {radarLoading ? (
                <p className="text-xs text-[#475569] dark:text-slate-400 text-center py-4">جاري تحليل نقاط الضعف...</p>
              ) : radar.length === 0 ? (
                <p className="text-xs text-[#475569] dark:text-slate-400 text-center py-4">
                  لا توجد نقاط ضعف نشطة حالياً — ممتاز!
                </p>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto">
                  {radar.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EDF1F8] dark:bg-[#070B14] space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{item.subject} · {item.lesson_name}</span>
                        <span className="text-[#4F46E5] dark:text-[#22D3EE] tabular-nums">{item.mastery_pct}% إتقان</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-l from-[#4F46E5] to-[#06B6D4]"
                          style={{ width: `${item.mastery_pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* INVITE & EARN REFERRAL */}
      <section className="card-3d p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">
            <Gift className="w-4 h-4" />
            <span>ادعُ أصحابك واكسب نقاط ومكافآت</span>
          </div>
          <h3 className="font-display text-base font-extrabold">كود الدعوة الخاص بك: {user.referral_code || 'STUDYHUB'}</h3>
          <p className="text-xs text-[#475569] dark:text-slate-400">
            كل صديق يسجل بكودك يمنحك +100 نقطة وXP لتصعد في الترتيب القومي.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy('ref', referralUrl)}
            className="btn-3d btn-3d-secondary px-4 py-2.5 text-xs font-bold inline-flex items-center gap-1.5"
          >
            {copiedKey === 'ref' ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE]" />}
            <span>{copiedKey === 'ref' ? 'تم نسخ الرابط' : 'نسخ رابط الدعوة'}</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`ذاكر معايا على منصة StudyHub: ${referralUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d btn-3d-emerald px-4 py-2.5 text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>مشاركة عبر واتساب</span>
          </a>
        </div>
      </section>

      {/* INTERACTIVE CANVAS PHOTO CROPPER MODAL */}
      {cropSrc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full card-3d p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">قص وتعديل الصورة الشخصية</h3>
              <button
                type="button"
                onClick={() => setCropSrc(null)}
                className="p-1.5 rounded-lg bg-[#EDF1F8] dark:bg-[#070B14] text-[#475569] dark:text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3">
              <canvas
                ref={previewCanvasRef}
                width={220}
                height={220}
                onMouseDown={(e) => {
                  setDragging(true);
                  dragStartRef.current = { x: e.clientX, y: e.clientY, ox: cropOffset.x, oy: cropOffset.y };
                }}
                onMouseMove={(e) => {
                  if (!dragging) return;
                  setCropOffset({
                    x: dragStartRef.current.ox + (e.clientX - dragStartRef.current.x),
                    y: dragStartRef.current.oy + (e.clientY - dragStartRef.current.y),
                  });
                }}
                onMouseUp={() => setDragging(false)}
                onMouseLeave={() => setDragging(false)}
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  setDragging(true);
                  dragStartRef.current = { x: t.clientX, y: t.clientY, ox: cropOffset.x, oy: cropOffset.y };
                }}
                onTouchMove={(e) => {
                  if (!dragging) return;
                  const t = e.touches[0];
                  setCropOffset({
                    x: dragStartRef.current.ox + (t.clientX - dragStartRef.current.x),
                    y: dragStartRef.current.oy + (t.clientY - dragStartRef.current.y),
                  });
                }}
                onTouchEnd={() => setDragging(false)}
                className="w-[220px] h-[220px] rounded-full border-2 border-[#4F46E5] dark:border-[#22D3EE] cursor-move touch-none"
              />
              <p className="text-[11px] text-[#475569] dark:text-slate-400">اسحب الصورة لضبط الموضع واستخدم شريط التكبير</p>
            </div>

            <label className="block space-y-1 text-xs font-bold">
              <span>التكبير ({cropZoom.toFixed(1)}x)</span>
              <input
                type="range"
                min={1}
                max={2.8}
                step={0.05}
                value={cropZoom}
                onChange={(e) => setCropZoom(Number(e.target.value))}
                className="w-full accent-[#4F46E5]"
              />
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={savingAvatar}
                onClick={handleSaveCroppedAvatar}
                className="btn-3d btn-3d-primary flex-1 py-2.5 text-xs font-bold disabled:opacity-60"
              >
                {savingAvatar ? 'جاري الحفظ...' : 'حفظ الصورة'}
              </button>
              <button
                type="button"
                onClick={() => setCropSrc(null)}
                className="btn-3d btn-3d-secondary px-4 py-2.5 text-xs font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
