import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Award,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  FileJson,
  Gift,
  Globe,
  HelpCircle,
  KeyRound,
  Landmark,
  Laptop,
  Lock,
  LogOut,
  MessageSquareHeart,
  Printer,
  QrCode,
  Radar,
  Send,
  Shield,
  Sliders,
  Smartphone,
  Star,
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
import { apiFetch, setToken } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { playChime, playSoftClick } from '../utils/sound';
import { useToast } from './ToastProvider';

interface AccountProfileViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onLogout: () => void;
  onOpenAdmin?: () => void;
  onOpenZiko?: () => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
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

interface BadgeDef {
  id: string;
  title: string;
  criteria: string;
  emoji: string;
  unlocked: boolean;
}

function build30Badges(user: UserProfile): BadgeDef[] {
  const trees = Number(user.trees_completed || 0);
  const streak = Number(user.streak_days || 0);
  const xp = Number(user.xp_weekly || 0);
  const points = Number(user.coins || 0);
  const hours = Math.round(Number(user.total_focus_seconds || 0) / 3600);
  const isVip = Boolean(user.is_premium);

  return [
    { id: 'b1', title: 'انطلاقة بطل', criteria: 'إنشاء حساب على StudyHub', emoji: '🚀', unlocked: true },
    { id: 'b2', title: 'أول بذرة', criteria: 'زراعة أول شجرة تركيز', emoji: '🌱', unlocked: trees >= 1 },
    { id: 'b3', title: 'بستان المعرفة', criteria: 'إكمال 5 أشجار تركيز', emoji: '🌳', unlocked: trees >= 5 },
    { id: 'b4', title: 'غابة التفوق', criteria: 'إكمال 15 شجرة تركيز', emoji: '🌲', unlocked: trees >= 15 },
    { id: 'b5', title: 'أسطورة الواحة', criteria: 'إكمال 30 شجرة تركيز', emoji: '🏝️', unlocked: trees >= 30 },
    { id: 'b6', title: 'خطوة أولى', criteria: 'سلسلة التزام يومين', emoji: '🔥', unlocked: streak >= 2 },
    { id: 'b7', title: 'بطل الأسبوع', criteria: 'سلسلة التزام 7 أيام متواصلة', emoji: '⚡', unlocked: streak >= 7 },
    { id: 'b8', title: 'نَفَس طويل', criteria: 'سلسلة التزام 14 يوماً', emoji: '💫', unlocked: streak >= 14 },
    { id: 'b9', title: 'ماراثون البكالوريا', criteria: 'سلسلة التزام 30 يوماً', emoji: '🏅', unlocked: streak >= 30 },
    { id: 'b10', title: 'جامع النقاط', criteria: 'جمع 100 نقطة مكافأة', emoji: '🪙', unlocked: points >= 100 },
    { id: 'b11', title: 'خزنة المتفوق', criteria: 'جمع 500 نقطة مكافأة', emoji: '💎', unlocked: points >= 500 },
    { id: 'b12', title: 'مليونير المذاكرة', criteria: 'جمع 1500 نقطة مكافأة', emoji: '👑', unlocked: points >= 1500 },
    { id: 'b13', title: 'نجم الأسبوع', criteria: 'تحقيق 100 XP أسبوعياً', emoji: '⭐', unlocked: xp >= 100 },
    { id: 'b14', title: 'صاروخ الترتيب', criteria: 'تحقيق 500 XP أسبوعياً', emoji: '☄️', unlocked: xp >= 500 },
    { id: 'b15', title: 'قمة الجمهورية', criteria: 'تحقيق 1200 XP أسبوعياً', emoji: '🏆', unlocked: xp >= 1200 },
    { id: 'b16', title: 'ساعة تركيز', criteria: 'إتمام ساعة مذاكرة مسجلة', emoji: '⏱️', unlocked: hours >= 1 },
    { id: 'b17', title: 'عقل فولاذي', criteria: 'إتمام 10 ساعات تركيز', emoji: '🧠', unlocked: hours >= 10 },
    { id: 'b18', title: 'عالم المستقبل', criteria: 'إتمام 50 ساعة تركيز', emoji: '🔭', unlocked: hours >= 50 },
    { id: 'b19', title: 'صديق زيكو', criteria: 'تفعيل المساعد الذكي في خطتك', emoji: '🤖', unlocked: xp >= 20 || trees >= 1 },
    { id: 'b20', title: 'بطل الاختبارات', criteria: 'اجتياز اختبار بنجاح', emoji: '📝', unlocked: points >= 50 },
    { id: 'b21', title: 'قناص التحديات', criteria: 'المشاركة في تحدي اليوم', emoji: '🎯', unlocked: Boolean(user.daily_challenge_joined) },
    { id: 'b22', title: 'صاحب السيلفي', criteria: 'تخصيص صورة الحساب الشخصية', emoji: '📸', unlocked: Boolean(user.avatar_url) },
    { id: 'b23', title: 'سفير الشعبة', criteria: 'مشاركة كود الدعوة الخاص بك', emoji: '🤝', unlocked: Boolean(user.referral_code) },
    { id: 'b24', title: 'عضوية النخبة', criteria: 'تفعيل اشتراك VIP الذهبي', emoji: '✨', unlocked: isVip },
    { id: 'b25', title: 'الذاكرة الحديدية', criteria: 'مراجعة بطاقات الاستذكار 3D', emoji: '🗂️', unlocked: xp >= 40 },
    { id: 'b26', title: 'فارس الفيزياء', criteria: 'فتح مختبر المحاكاة التفاعلي', emoji: '⚡', unlocked: hours >= 2 || trees >= 2 },
    { id: 'b27', title: 'باحث المكتبة', criteria: 'تصفح ملخصات وكتب المنصة', emoji: '📚', unlocked: true },
    { id: 'b28', title: 'حارس الستريك', criteria: 'امتلاك تجميد ستريك احتياطي', emoji: '❄️', unlocked: Number(user.streak_freezes || 0) >= 1 },
    { id: 'b29', title: 'المنافس الشرس', criteria: 'الوصول لدرجة الفضة أو أعلى', emoji: '🛡️', unlocked: Boolean(user.league_tier) },
    { id: 'b30', title: 'أوائل مصر', criteria: 'استكمال خطة الإنقاذ والمراجعة الشاملة', emoji: '🇪🇬', unlocked: isVip && streak >= 7 },
  ];
}

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({
  user,
  onUserUpdate,
  onLogout,
  onOpenAdmin,
  onOpenZiko,
  isDark,
  onToggleTheme,
}) => {
  const { showToast } = useToast();
  const isVip = Boolean(user.is_premium);
  const trackCfg = getTrackConfig(user.track);
  const [sectionTab, setSectionTab] = useState<'profile' | 'badges' | 'customize' | 'security' | 'support'>('profile');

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
  const [instapayHandle, setInstapayHandle] = useState('studyhub@instapay');
  const [priceEgp, setPriceEgp] = useState(300);
  const [requests, setRequests] = useState<PremiumRequest[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'vodafone_cash' | 'instapay'>('vodafone_cash');
  const [senderPhone, setSenderPhone] = useState(user.phone || '');
  const [screenshotBase64, setScreenshotBase64] = useState('');
  const [submittingPay, setSubmittingPay] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // VIP Weak-Point Radar & Rescue Planner
  const [radar, setRadar] = useState<WeakPointRadarEntry[]>([]);
  const [radarLoading, setRadarLoading] = useState(false);
  const [syncingRescue, setSyncingRescue] = useState(false);
  const [rescueAlarms, setRescueAlarms] = useState<UserAlarmItem[]>([]);
  const [rescueMsg, setRescueMsg] = useState('');

  // Customizations state
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('studyhub_font_scale'));
      return saved === 0.92 || saved === 1 || saved === 1.1 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [arabicNumerals, setArabicNumerals] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyhub_arabic_nums') === '1';
    } catch {
      return false;
    }
  });
  const [dailyGoalHours, setDailyGoalHours] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('studyhub_daily_goal_hours')) || 3;
    } catch {
      return 3;
    }
  });

  // Security & Delete account state
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAcc, setDeletingAcc] = useState(false);

  // Support / Feedback state
  const [fbCategory, setFbCategory] = useState('اقتراح ميزة');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');
  const [fbSending, setFbSending] = useState(false);
  const [tickets, setTickets] = useState<any[]>([]);

  // Notification toggles persisted locally
  const [notifPrefs, setNotifPrefs] = useState<{ alarms: boolean; battles: boolean; weekly: boolean }>(() => {
    try {
      const raw = localStorage.getItem('studyhub_notif_prefs_v1');
      return raw ? JSON.parse(raw) : { alarms: true, battles: true, weekly: true };
    } catch {
      return { alarms: true, battles: true, weekly: true };
    }
  });

  const badges = useMemo(() => build30Badges(user), [user]);
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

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

    apiFetch('/support/feedback')
      .then((res) => setTickets(res.tickets || []))
      .catch(() => {});

    if (isVip) {
      setRadarLoading(true);
      apiFetch('/vip/weak-radar')
        .then((res) => setRadar(res.radar || []))
        .catch(() => {})
        .finally(() => setRadarLoading(false));
    }
  }, [isVip]);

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
    ctx.fillStyle = '#F8F7FF';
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

      ctx.fillStyle = '#FDFCFF';
      ctx.fillRect(0, 0, 280, 280);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const jpegDataUrl = out.toDataURL('image/jpeg', 0.85);
      const res = await apiFetch('/student/profile', {
        method: 'PUT',
        body: JSON.stringify({ avatar_url: jpegDataUrl }),
      });
      if (res.user) onUserUpdate(res.user);
      setCropSrc(null);
      showToast('تم تحديث صورتك الشخصية وحفظها في لوحة الشرف!', 'success');
      playChime(true);
    } catch (err: any) {
      showToast(err.message || 'تعذر حفظ الصورة الشخصية', 'error');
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
      showToast('تم حذف الصورة الشخصية', 'info');
    } catch (err: any) {
      showToast(err.message || 'تعذر الحذف', 'error');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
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
      showToast(res.message || 'تم تحديث بيانات حسابك بنجاح', 'success');
      playChime(true);
    } catch (err: any) {
      showToast(err.message || 'تعذر حفظ التعديلات', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopy = (key: string, text: string) => {
    playSoftClick();
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    showToast('تم النسخ إلى الحافظة', 'info');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSubmitVipRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setSubmittingPay(true);
    try {
      const res = await apiFetch('/premium/request', {
        method: 'POST',
        body: JSON.stringify({
          senderPhone: senderPhone.trim(),
          notes: '',
          screenshotBase64,
          paymentMethod,
        }),
      });
      showToast(res.message || 'تم استلام طلب الترقية وسيتم تفعيل VIP فور المراجعة', 'success');
      setScreenshotBase64('');
      const st = await apiFetch('/premium/status');
      setRequests(st.requests || []);
      playChime(true);
    } catch (err: any) {
      showToast(err.message || 'تعذر إرسال الطلب', 'error');
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;
    playSoftClick();
    setVoucherLoading(true);
    try {
      const res = await apiFetch('/vouchers/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: voucherCode.trim() }),
      });
      if (res.user) onUserUpdate(res.user);
      showToast(res.message || 'تم تفعيل اشتراك VIP بنجاح!', 'xp', 50);
      setVoucherCode('');
      playChime(true);
    } catch (err: any) {
      showToast(err.message || 'كود التفعيل غير صحيح', 'error');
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
      showToast('تمت مزامنة خطة الإنقاذ الذكية بنجاح!', 'success');
      playChime(true);
    } catch (err: any) {
      showToast(err.message || 'تعذر المزامنة', 'error');
    } finally {
      setSyncingRescue(false);
    }
  };

  const applyFontScale = (scale: number) => {
    playSoftClick();
    setFontScale(scale);
    document.documentElement.style.setProperty('--sh-font-scale', String(scale));
    try {
      localStorage.setItem('studyhub_font_scale', String(scale));
    } catch {
      // ignore
    }
    showToast('تم تحديث حجم الخط', 'info');
  };

  const handleLogoutAllDevices = async () => {
    playSoftClick();
    setLoggingOutAll(true);
    try {
      const res = await apiFetch('/account/logout-all', { method: 'POST' });
      if (res.token) setToken(res.token);
      playChime(true);
      showToast(res.message || 'تم تسجيل الخروج من كل الأجهزة الأخرى وتجديد جلستك', 'success');
    } catch (err: any) {
      showToast(err.message || 'تعذر تنفيذ الطلب', 'error');
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim() !== 'حذف حسابي') {
      showToast('اكتب جملة "حذف حسابي" بدقة للتأكيد', 'error');
      return;
    }
    setDeletingAcc(true);
    try {
      const res = await apiFetch('/account/delete', {
        method: 'POST',
        body: JSON.stringify({
          confirmText: deleteConfirmText.trim(),
          password: deletePassword.trim() || undefined,
        }),
      });
      showToast(res.message || 'تم حذف الحساب بنجاح', 'info');
      setDeleteModalOpen(false);
      onLogout();
    } catch (err: any) {
      showToast(err.message || 'تعذر حذف الحساب', 'error');
    } finally {
      setDeletingAcc(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim()) return;
    setFbSending(true);
    try {
      const res = await apiFetch('/support/feedback', {
        method: 'POST',
        body: JSON.stringify({
          category: fbCategory,
          rating: fbRating,
          message: fbMessage.trim(),
        }),
      });
      if (res.ticket) setTickets((t) => [res.ticket, ...t]);
      setFbMessage('');
      playChime(true);
      showToast('شكراً لتقييمك! تم استلام رسالتك بنجاح', 'xp', 10);
    } catch (err: any) {
      showToast(err.message || 'تعذر إرسال التقييم', 'error');
    } finally {
      setFbSending(false);
    }
  };

  const handleExportProgressJson = () => {
    playSoftClick();
    const payload = {
      platform: 'StudyHub',
      exportedAt: new Date().toISOString(),
      student: {
        name: user.name,
        track: trackCfg.nameAr,
        elective: user.elective_subject,
        governorate: user.governorate,
        streakDays: user.streak_days,
        xpWeekly: user.xp_weekly,
        treesCompleted: user.trees_completed,
        totalFocusHours: Math.round(Number(user.total_focus_seconds || 0) / 3600),
        unlockedBadges: badges.filter((b) => b.unlocked).map((b) => b.title),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StudyHub-Progress-${user.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير ملف تقدمك الدراسي (JSON)', 'success');
  };

  const handleDownloadCertificatePng = () => {
    playSoftClick();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1200, 800);
    grad.addColorStop(0, '#171626');
    grad.addColorStop(0.55, '#4C1D95');
    grad.addColorStop(1, '#6D28D9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 800);

    ctx.strokeStyle = '#A3E635';
    ctx.lineWidth = 8;
    ctx.strokeRect(36, 36, 1128, 728);

    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 42px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('StudyHub', 600, 130);

    ctx.fillStyle = '#F5F3FF';
    ctx.font = 'bold 50px Cairo, sans-serif';
    ctx.fillText('شهادة تفوق والتزام دراسي', 600, 220);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '28px Cairo, sans-serif';
    ctx.fillText('تُمنح هذه الشهادة للطالب المجتهد', 600, 310);

    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 54px Cairo, sans-serif';
    ctx.fillText(user.name, 600, 395);

    ctx.fillStyle = '#F5F3FF';
    ctx.font = 'bold 28px Cairo, sans-serif';
    ctx.fillText(`${trackCfg.nameAr} · ${user.governorate}`, 600, 470);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText(
      `الرصيد: ${user.xp_weekly} XP  |  سلسلة الالتزام: ${user.streak_days} يوم  |  الأشجار: ${user.trees_completed}`,
      600,
      555
    );

    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 22px Cairo, sans-serif';
    ctx.fillText(`تاريخ الإصدار: ${new Date().toLocaleDateString('ar-EG')} — StudyHub Egypt`, 600, 680);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `StudyHub-Certificate-${user.id}.png`;
    a.click();
    playChime(true);
    showToast('تم تنزيل شهادة تفوقك من StudyHub بصيغة PNG!', 'xp', 15);
  };

  const referralUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${user.referral_code || 'STUDYHUB'}`
      : `https://studyhub.eg/invite/${user.referral_code || 'STUDYHUB'}`;

  return (
    <div className="space-y-6" dir="rtl">
      {/* 3D HOLOGRAPHIC STUDENT ID CARD */}
      <section className="relative overflow-hidden rounded-3xl border border-[#6D28D9]/40 bg-gradient-to-br from-[#171626] via-[#3B0764] to-[#6D28D9] text-[#F5F3FF] p-6 sm:p-7 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-[#A3E635]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-12 w-64 h-64 rounded-full bg-[#8B5CF6]/30 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarBadge avatarUrl={user.avatar_url} name={user.name} size={78} isPremium={isVip} />
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A3E635]">
                  StudyHub Student ID
                </span>
                {isVip && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B]/50 text-[11px] font-extrabold text-[#FCD34D]">
                    <Crown className="w-3 h-3" /> VIP نشط
                  </span>
                )}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold truncate">{user.name}</h1>
              <p className="text-xs text-violet-200">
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
                  className="btn-3d btn-3d-lime px-3.5 py-1.5 text-xs font-extrabold inline-flex items-center gap-1.5"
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
                    <Trash2 className="w-3.5 h-3.5 text-[#DC2626]" />
                    <span>حذف</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                <span className="text-[10px] text-violet-200 block">أشجار</span>
                <strong className="text-lg font-extrabold text-[#10B981] tabular-nums">{user.trees_completed}</strong>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                <span className="text-[10px] text-violet-200 block">XP</span>
                <strong className="text-lg font-extrabold text-[#A3E635] tabular-nums">{user.xp_weekly}</strong>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                <span className="text-[10px] text-violet-200 block">الشارات</span>
                <strong className="text-lg font-extrabold text-[#F59E0B] tabular-nums">{unlockedBadgesCount}/30</strong>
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
                <LogOut className="w-4 h-4 text-[#DC2626]" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Account Navigation Chips */}
      <div className="sh-card p-2.5 flex flex-wrap gap-2">
        {[
          { id: 'profile', label: 'البيانات واشتراك VIP', icon: User },
          { id: 'badges', label: `الشارات (${unlockedBadgesCount}/30)`, icon: Award },
          { id: 'customize', label: 'التخصيص والخط', icon: Sliders },
          { id: 'security', label: 'الأمان والأجهزة', icon: Shield },
          { id: 'support', label: 'الشهادة والتصدير والدعم', icon: HelpCircle },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playSoftClick();
                setSectionTab(tab.id as any);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                sectionTab === tab.id
                  ? 'bg-[#6D28D9] text-[#F5F3FF]'
                  : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] hover:text-[var(--sh-text)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFILE, VIP & RADAR */}
      {sectionTab === 'profile' && (
        <>
          <form onSubmit={handleSaveProfile} className="sh-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--sh-border)] pb-3">
              <User className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
              <h2 className="font-display text-base font-extrabold">تعديل بيانات الحساب والمنهج</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="space-y-1.5 text-xs font-bold">
                <span>الاسم الكامل</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                />
              </label>

              <label className="space-y-1.5 text-xs font-bold">
                <span>رقم الهاتف</span>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs text-right tabular-nums"
                />
              </label>

              <label className="space-y-1.5 text-xs font-bold">
                <span>المحافظة</span>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                >
                  {EGYPT_GOVERNORATES.map((g) => (
                    <option key={g} value={g}>{g}</option>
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                >
                  {TRACK_LIST.map((t) => (
                    <option key={t.id} value={t.id}>{t.nameAr}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 text-xs font-bold">
                <span>المادة الاختيارية (من ٢)</span>
                <select
                  value={electiveSubject}
                  onChange={(e) => setElectiveSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                >
                  {activeTrackObj.electiveOptions.map((opt) => (
                    <option key={opt.id} value={opt.name}>{opt.name}</option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5 text-xs font-bold">
                <span className="flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
                  <span>لغة دراسة المواد العلمية</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStudyLanguage('arabic')}
                    className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                      studyLanguage === 'arabic'
                        ? 'border-[#6D28D9] bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635]'
                        : 'border-[var(--sh-border)] bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                    }`}
                  >
                    عربي (AR)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudyLanguage('english')}
                    className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                      studyLanguage === 'english'
                        ? 'border-[#6D28D9] bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635]'
                        : 'border-[var(--sh-border)] bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                    }`}
                  >
                    لغات (EN)
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--sh-border)] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs font-bold">
                <span className="flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
                  <span>كلمة المرور الحالية (عند التغيير فقط)</span>
                </span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                />
              </label>
              <label className="space-y-1.5 text-xs font-bold">
                <span>كلمة المرور الجديدة (6 أحرف على الأقل)</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--sh-border)]">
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
                        : 'bg-[var(--sh-elevated)] border-[var(--sh-border)] text-[var(--sh-muted)]'
                    }`}
                  >
                    {notifPrefs[item.key] ? '✓ ' : ''}
                    {item.label}
                  </button>
                ))}
              </div>

              <button type="submit" disabled={savingProfile} className="btn-3d btn-3d-primary px-6 py-2.5 text-xs font-extrabold">
                {savingProfile ? 'جاري الحفظ...' : 'حفظ التغييرات'}
              </button>
            </div>
          </form>

          {/* VIP UPGRADE & WEAK-POINT AI STUDY PLANNER */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="sh-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--sh-border)] pb-3">
                <div className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-[#F59E0B]" />
                  <div>
                    <h2 className="font-display text-base font-extrabold">العضوية الذهبية (VIP)</h2>
                    <p className="text-[11px] text-[var(--sh-muted)]">
                      بدون إعلانات + 1.5x XP + زيكو بلا حدود + خطة الإنقاذ الذكية
                    </p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-[#F59E0B] tabular-nums">{priceEgp} ج.م / شهر</span>
              </div>

              {isVip ? (
                <div className="p-4 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 space-y-1 text-xs">
                  <p className="font-extrabold text-[#10B981] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> حسابك مفعّل على باقة VIP
                  </p>
                  {user.premium_expires_at && (
                    <p className="text-[var(--sh-muted)]">
                      صالح حتى: {new Date(user.premium_expires_at).toLocaleDateString('ar-EG')}
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#6D28D9] dark:text-[#A3E635] flex items-center gap-1">
                          <Smartphone className="w-3.5 h-3.5" /> فودافون كاش
                        </span>
                        <strong className="text-sm tabular-nums" dir="ltr">{walletNumber}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('vf', walletNumber)}
                        className="btn-icon-sm px-2.5 py-1.5 rounded-lg bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-[11px] font-bold"
                      >
                        {copiedKey === 'vf' ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="p-3 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#6D28D9] dark:text-[#A3E635] flex items-center gap-1">
                          <Landmark className="w-3.5 h-3.5" /> إنستاباي
                        </span>
                        <strong className="text-xs truncate block" dir="ltr">{instapayHandle}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('ip', instapayHandle)}
                        className="btn-icon-sm px-2.5 py-1.5 rounded-lg bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-[11px] font-bold shrink-0"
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
                            ? 'border-[#6D28D9] bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635]'
                            : 'border-[var(--sh-border)] bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                        }`}
                      >
                        Vodafone Cash
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('instapay')}
                        className={`py-2 rounded-xl border font-bold cursor-pointer ${
                          paymentMethod === 'instapay'
                            ? 'border-[#6D28D9] bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635]'
                            : 'border-[var(--sh-border)] bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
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
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs"
                    />

                    <div className="flex items-center gap-2">
                      <label className="flex-1 px-3 py-2 rounded-xl border border-dashed border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs font-bold text-[var(--sh-muted)] flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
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

              <form onSubmit={handleRedeemVoucher} className="pt-3 border-t border-[var(--sh-border)] flex items-center gap-2">
                <div className="relative flex-1">
                  <Ticket className="w-4 h-4 text-[var(--sh-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="لديك كود تفعيل VIP؟ أدخله هنا"
                    className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-xs font-bold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={voucherLoading || !voucherCode.trim()}
                  className="btn-3d btn-3d-lime px-4 py-2.5 text-xs font-extrabold disabled:opacity-50"
                >
                  {voucherLoading ? 'تفعيل...' : 'تفعيل'}
                </button>
              </form>

              {requests.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-bold text-[var(--sh-muted)]">آخر طلبات التفعيل ({requests.length})</p>
                  {requests.slice(0, 2).map((r) => (
                    <div key={r.id} className="p-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between text-xs">
                      <span>{r.payment_method === 'instapay' ? 'InstaPay' : 'Vodafone Cash'} · {r.sender_phone}</span>
                      <span className="font-bold text-[#6D28D9] dark:text-[#A3E635]">
                        {r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weak-Point AI Study Planner */}
            <div className="sh-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--sh-border)] pb-3">
                <div className="flex items-center gap-2">
                  <Radar className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
                  <div>
                    <h2 className="font-display text-base font-extrabold">مخطط الإنقاذ الذكي لنقاط الضعف</h2>
                    <p className="text-[11px] text-[var(--sh-muted)]">تحليل آلي لأخطائك وجدولتها داخل منبه زيكو</p>
                  </div>
                </div>
              </div>

              {!isVip ? (
                <div className="p-5 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] text-center space-y-2.5">
                  <Lock className="w-7 h-7 text-[#6D28D9] dark:text-[#A3E635] mx-auto" />
                  <p className="text-sm font-extrabold">ميزة حصرية لمشتركي VIP</p>
                  <p className="text-xs text-[var(--sh-muted)] leading-relaxed">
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
                        <button type="button" onClick={onOpenZiko} className="btn-3d btn-3d-primary px-2.5 py-1 text-[11px]">
                          افتح زيكو
                        </button>
                      )}
                    </div>
                  )}

                  {rescueAlarms.length > 0 && (
                    <div className="space-y-1.5">
                      {rescueAlarms.map((al) => (
                        <div key={al.id} className="p-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold">
                          {al.title} — {new Date(al.trigger_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      ))}
                    </div>
                  )}

                  {radarLoading ? (
                    <p className="text-xs text-[var(--sh-muted)] text-center py-4">جاري تحليل نقاط الضعف...</p>
                  ) : radar.length === 0 ? (
                    <p className="text-xs text-[var(--sh-muted)] text-center py-4">لا توجد نقاط ضعف نشطة حالياً — ممتاز!</p>
                  ) : (
                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {radar.map((item, idx) => (
                        <div key={idx} className="p-3 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)] space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>{item.subject} · {item.lesson_name}</span>
                            <span className="text-[#6D28D9] dark:text-[#A3E635] tabular-nums">{item.mastery_pct}% إتقان</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div className="h-full bg-gradient-to-l from-[#6D28D9] to-[#A3E635]" style={{ width: `${item.mastery_pct}%` }} />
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
          <section className="sh-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-[#6D28D9] dark:text-[#A3E635]">
                <Gift className="w-4 h-4" />
                <span>ادعُ أصحابك واكسب نقاط ومكافآت</span>
              </div>
              <h3 className="font-display text-base font-extrabold">كود الدعوة الخاص بك: {user.referral_code || 'STUDYHUB'}</h3>
              <p className="text-xs text-[var(--sh-muted)]">كل صديق يسجل بكودك يمنحك +100 نقطة وXP لتصعد في الترتيب القومي.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => handleCopy('ref', referralUrl)} className="btn-3d btn-3d-ghost px-4 py-2.5 text-xs font-bold inline-flex items-center gap-1.5">
                {copiedKey === 'ref' ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />}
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
        </>
      )}

      {/* TAB 2: 30 BADGES SHOWCASE */}
      {sectionTab === 'badges' && (
        <section className="sh-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sh-border)] pb-3">
            <div>
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                <Award className="w-5 h-5 text-[#F59E0B]" />
                <span>معرض الإنجازات (30 شارة StudyHub)</span>
              </h2>
              <p className="text-xs text-[var(--sh-muted)]">فتحت {unlockedBadgesCount} من أصل 30 شارة تفوق — كمّل التحديات لفتح الباقي!</p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#A3E635] text-[#1A1625] text-xs font-extrabold tabular-nums">
              {Math.round((unlockedBadgesCount / 30) * 100)}% مكتمل
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`p-3.5 rounded-2xl border text-center space-y-1.5 transition ${
                  b.unlocked
                    ? 'border-[#A3E635]/60 bg-[#6D28D9]/10'
                    : 'border-[var(--sh-border)] bg-[var(--sh-elevated)] opacity-60'
                }`}
              >
                <div className="text-2xl">{b.unlocked ? b.emoji : '🔒'}</div>
                <p className="text-xs font-extrabold">{b.title}</p>
                <p className="text-[10px] text-[var(--sh-muted)] leading-snug">{b.criteria}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: CUSTOMIZATIONS */}
      {sectionTab === 'customize' && (
        <section className="sh-card p-5 sm:p-6 space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2 border-b border-[var(--sh-border)] pb-3">
            <Sliders className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
            <span>تخصيص تجربة StudyHub</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-3">
              <p className="text-xs font-extrabold">حجم الخط في المنصة</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'A- صغير', val: 0.92 },
                  { label: 'A افتراضي', val: 1 },
                  { label: 'A+ كبير', val: 1.1 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => applyFontScale(opt.val)}
                    className={`py-2.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      fontScale === opt.val
                        ? 'bg-[#6D28D9] text-[#F5F3FF]'
                        : 'bg-[var(--sh-surface-solid)] border border-[var(--sh-border)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {onToggleTheme && (
              <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-3">
                <p className="text-xs font-extrabold">المظهر (Dark / Light)</p>
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick();
                    onToggleTheme();
                  }}
                  className="btn-3d btn-3d-primary w-full py-2.5 text-xs font-extrabold"
                >
                  {isDark ? 'التبديل إلى الوضع الفاتح (#F8F7FF)' : 'التبديل إلى الوضع الداكن (#0F0F1A)'}
                </button>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-3">
              <p className="text-xs font-extrabold">عرض الأرقام المفضّل</p>
              <button
                type="button"
                onClick={() => {
                  playSoftClick();
                  const next = !arabicNumerals;
                  setArabicNumerals(next);
                  try {
                    localStorage.setItem('studyhub_arabic_nums', next ? '1' : '0');
                  } catch {
                    // ignore
                  }
                  showToast(next ? 'تم تفعيل عرض الأرقام الهندية/العربية (٠١٢٣)' : 'تم التبديل للأرقام القياسية (0123)', 'info');
                }}
                className="btn-3d btn-3d-ghost w-full py-2.5 text-xs font-extrabold"
              >
                {arabicNumerals ? 'الأرقام العربية (٠١٢٣) مفعّلة ✓' : 'الأرقام القياسية (0123) مفعّلة ✓'}
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2">
              <div className="flex justify-between text-xs font-extrabold">
                <span>هدف التركيز اليومي</span>
                <span className="text-[#6D28D9] dark:text-[#A3E635] tabular-nums">{dailyGoalHours} ساعات</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={dailyGoalHours}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDailyGoalHours(v);
                  try {
                    localStorage.setItem('studyhub_daily_goal_hours', String(v));
                  } catch {
                    // ignore
                  }
                }}
                className="w-full accent-[#6D28D9]"
              />
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: SECURITY & DEVICES */}
      {sectionTab === 'security' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="sh-card p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Laptop className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>الأجهزة المتصلة وإدارة الجلسات</span>
            </h2>
            <div className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[#10B981]/30 flex items-center justify-between text-xs">
              <div>
                <p className="font-extrabold">هذا المتصفح (جلسة نشطة حالياً)</p>
                <p className="text-[11px] text-[var(--sh-muted)] mt-0.5">حماية Token Version مفعّلة ضد الدخول غير المصرح</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#10B981]/15 text-[#10B981] font-extrabold">متصل</span>
            </div>

            <button
              type="button"
              disabled={loggingOutAll}
              onClick={handleLogoutAllDevices}
              className="btn-3d btn-3d-primary w-full py-2.5 text-xs font-extrabold"
            >
              {loggingOutAll ? 'جاري إنهاء الجلسات...' : 'تسجيل الخروج من كل الأجهزة الأخرى'}
            </button>
          </div>

          <div className="sh-card p-5 sm:p-6 space-y-4 border border-[#DC2626]/30">
            <h2 className="text-base font-extrabold text-[#DC2626] flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              <span>منطقة الخطر — حذف الحساب</span>
            </h2>
            <p className="text-xs text-[var(--sh-muted)] leading-relaxed">
              حذف الحساب يمسح بياناتك وتقدمك الدراسي نهائياً ولا يمكن التراجع عنه.
            </p>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="btn-3d btn-3d-danger w-full py-2.5 text-xs font-extrabold"
            >
              حذف الحساب نهائياً
            </button>
          </div>
        </section>
      )}

      {/* TAB 5: SUPPORT, QR PROFILE, EXPORT & CERTIFICATE */}
      {sectionTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            {/* QR Student Badge & Exports */}
            <div className="sh-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> بطاقة التعريف السريع (QR)
                </h3>
                <span className="text-[11px] font-bold text-[var(--sh-muted)]">#{user.id}</span>
              </div>

              <div className="p-4 rounded-2xl bg-[#FDFCFF] text-[#1A1625] border border-[var(--sh-border)] flex items-center gap-4">
                <svg viewBox="0 0 64 64" className="w-20 h-20 shrink-0" aria-label="QR Code الطالب">
                  <rect width="64" height="64" rx="8" fill="#F8F7FF" />
                  <rect x="6" y="6" width="16" height="16" rx="3" fill="#6D28D9" />
                  <rect x="10" y="10" width="8" height="8" fill="#F8F7FF" />
                  <rect x="42" y="6" width="16" height="16" rx="3" fill="#6D28D9" />
                  <rect x="46" y="10" width="8" height="8" fill="#F8F7FF" />
                  <rect x="6" y="42" width="16" height="16" rx="3" fill="#6D28D9" />
                  <rect x="10" y="46" width="8" height="8" fill="#F8F7FF" />
                  <rect x="28" y="12" width="6" height="6" fill="#1A1625" />
                  <rect x="26" y="26" width="12" height="12" rx="2" fill="#A3E635" stroke="#1A1625" strokeWidth="2" />
                  <rect x="44" y="30" width="8" height="8" fill="#1A1625" />
                  <rect x="30" y="46" width="10" height="6" fill="#1A1625" />
                  <rect x="46" y="46" width="10" height="10" rx="2" fill="#6D28D9" />
                </svg>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-extrabold truncate">{user.name}</p>
                  <p className="text-[11px] text-[#5B5475]">{trackCfg.shortLabel} · {user.governorate}</p>
                  <p className="text-[11px] font-extrabold text-[#6D28D9]">كود الدعوة: {user.referral_code || 'STUDYHUB'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button type="button" onClick={handleDownloadCertificatePng} className="btn-3d btn-3d-lime py-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5">
                  <Download className="w-4 h-4" /> شهادة التفوق PNG
                </button>
                <button type="button" onClick={handleExportProgressJson} className="btn-3d btn-3d-ghost py-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5">
                  <FileJson className="w-4 h-4 text-[#6D28D9]" /> تصدير التقدم JSON
                </button>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-3d btn-3d-primary w-full py-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> طباعة التقرير الدراسي الشامل
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 sh-card p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <MessageSquareHeart className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>تقييم المنصة والدعم الفني السريع</span>
            </h3>

            <form onSubmit={handleSubmitFeedback} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1.5">
                  {(['اقتراح ميزة', 'بلاغ عن خطأ', 'تقييم المنصة'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFbCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                        fbCategory === cat ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1" aria-label="التقييم بالنجوم">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFbRating(star)}
                      className="btn-icon-sm p-1 cursor-pointer"
                    >
                      <Star className={`w-5 h-5 ${star <= fbRating ? 'text-[#F59E0B] fill-[#F59E0B]' : 'text-[var(--sh-muted)]'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                required
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                placeholder="اكتب رأيك أو أي مشكلة واجهتك وفريق StudyHub هيرد عليك فوراً..."
                className="w-full p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
              />
              <button type="submit" disabled={fbSending} className="btn-3d btn-3d-primary px-6 py-2.5 text-xs font-extrabold">
                {fbSending ? 'جاري الإرسال...' : 'إرسال التقييم / البلاغ'}
              </button>
            </form>

            {tickets.length > 0 && (
              <div className="pt-3 border-t border-[var(--sh-border)] space-y-2">
                <p className="text-xs font-extrabold text-[var(--sh-muted)]">رسائلك السابقة ({tickets.length})</p>
                {tickets.slice(0, 4).map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{t.category} · {'⭐'.repeat(t.rating || 5)}</span>
                      <p className="truncate text-[var(--sh-muted)] mt-0.5">{t.message}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#10B981]/15 text-[#10B981] font-bold shrink-0">{t.status || 'تم الاستلام'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DELETE ACCOUNT MODAL */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleDeleteAccount} className="max-w-md w-full sh-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#DC2626]">تأكيد حذف الحساب نهائياً</h3>
              <button type="button" onClick={() => setDeleteModalOpen(false)} className="btn-icon-sm text-[var(--sh-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--sh-muted)] leading-relaxed">
              للتأكيد اكتب جملة <strong className="text-[var(--sh-text)]">حذف حسابي</strong> بالضبط في المربع التالي:
            </p>
            <input
              type="text"
              required
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="حذف حسابي"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
            />
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="كلمة المرور (اختياري لحسابات OTP)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
            />
            <div className="flex gap-2">
              <button type="submit" disabled={deletingAcc} className="btn-3d btn-3d-danger flex-1 py-2.5 text-xs font-extrabold">
                {deletingAcc ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}
              </button>
              <button type="button" onClick={() => setDeleteModalOpen(false)} className="btn-3d btn-3d-ghost px-4 py-2.5 text-xs font-bold">
                تراجع
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INTERACTIVE CANVAS PHOTO CROPPER MODAL */}
      {cropSrc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full sh-card p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">قص وتعديل الصورة الشخصية</h3>
              <button
                type="button"
                onClick={() => setCropSrc(null)}
                className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-elevated)] text-[var(--sh-muted)] cursor-pointer"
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
                className="w-[220px] h-[220px] rounded-full border-2 border-[#6D28D9] dark:border-[#A3E635] cursor-move touch-none"
              />
              <p className="text-[11px] text-[var(--sh-muted)]">اسحب الصورة لضبط الموضع واستخدم شريط التكبير</p>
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
                className="w-full accent-[#6D28D9]"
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
              <button type="button" onClick={() => setCropSrc(null)} className="btn-3d btn-3d-ghost px-4 py-2.5 text-xs font-bold">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
