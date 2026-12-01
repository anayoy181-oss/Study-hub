import React, { useEffect, useState } from 'react';
import {
  ShieldCheck, KeyRound, Lock, Users, Trees, DollarSign, Send, Trash2,
  CheckCircle2, AlertTriangle, ArrowRight, Crown, Image as ImageIcon, XCircle,
  LogIn, UserPlus, Edit3, Ban, Unlock, BookOpen, Video, FileText, ArrowUp,
  ArrowDown, Eye, EyeOff, ClipboardList, Plus, Ticket, Copy, Check, Wrench,
  Bell, Activity, Palette, RotateCcw,
} from 'lucide-react';
import {
  AdSettings, AdminUserRow, AuditLogRow, ContentLessonItem,
  ExamAttemptRow, ExamItem, LibraryPostItem, PlatformConfig, PremiumRequest,
  SubscriptionRow, TrackId, UserProfile, UserRole, VideoSummaryItem, VoucherCodeRow,
} from '../types';
import { ALL_VALID_SUBJECT_NAMES, TRACK_LIST, getTrackConfig } from '../constants/tracks';
import { apiFetch, getToken, setAdminRestoreToken, setToken } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface AdminSetupProps {
  isSetupDone: boolean;
  onSuccess: (user: UserProfile) => void;
  onBack: () => void;
  onGoLogin: () => void;
}

export const AdminSetupView: React.FC<AdminSetupProps> = ({
  isSetupDone,
  onSuccess,
  onBack,
  onGoLogin,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/admin/setup', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, password }),
      });
      setToken(res.token);
      playChime(true);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center p-4 transition-colors" dir="rtl">
      <div className="max-w-md w-full glass-card bg-white/95 dark:bg-slate-900/95 p-7 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold">إعداد الأدمن الأول</h1>
              <p className="text-xs text-[#475569] dark:text-slate-400">تعمل لمرة واحدة فقط وتُقفل تلقائياً</p>
            </div>
          </div>
          <button type="button" onClick={onBack} className="text-xs font-bold text-[#475569] dark:text-slate-300 hover:text-[#4F46E5] flex items-center gap-1 cursor-pointer">
            <ArrowRight className="w-4 h-4" /> رجوع
          </button>
        </div>

        {isSetupDone ? (
          <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center space-y-3">
            <Lock className="w-8 h-8 text-[#4F46E5] dark:text-[#22D3EE] mx-auto" />
            <h2 className="font-display text-base font-extrabold">تم إنشاء حساب الأدمن بالفعل</h2>
            <p className="text-xs text-[#475569] dark:text-slate-300">
              صفحة الإعداد مغلقة للأمان. يمكنك تسجيل الدخول بحساب الأدمن مباشرة.
            </p>
            <button type="button" onClick={onGoLogin} className="w-full py-2.5 rounded-xl sh-btn-primary text-xs font-extrabold cursor-pointer">
              الذهاب إلى دخول الأدمن
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetup} className="space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-600 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم الأدمن بالكامل"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="tel"
              dir="ltr"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01000000000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm tabular-nums"
            />
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@studyhub.eg"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة مرور قوية (8 أحرف على الأقل)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button type="submit" disabled={loading} className="w-full py-3 rounded-xl sh-btn-primary text-sm font-extrabold cursor-pointer">
              {loading ? 'جاري الإنشاء...' : 'إنشاء حساب الأدمن وفتح لوحة التحكم'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const AdminLoginView: React.FC<{
  isSetupDone?: boolean;
  onSuccess: (u: UserProfile) => void;
  onBack: () => void;
  onGoSetup?: () => void;
}> = ({
  isSetupDone = true,
  onSuccess,
  onBack,
  onGoSetup,
}) => {
  const [identifier, setIdentifier] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const cleanId = identifier.trim() || 'admin';
      const res = await apiFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: cleanId, phone: cleanId, password }),
      });
      setToken(res.token);
      playChime(false);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center p-4 transition-colors" dir="rtl">
      <form onSubmit={handleLogin} className="max-w-md w-full glass-card bg-white/95 dark:bg-slate-900/95 p-7 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#4F46E5]/10 dark:bg-[#4F46E5]/20 border border-[#4F46E5]/30 text-[#4F46E5] dark:text-[#22D3EE] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="font-display text-lg font-extrabold">دخول الإدارة والسوبر أدمن</h1>
          </div>
          <button type="button" onClick={onBack} className="text-xs font-bold text-[#475569] dark:text-slate-300 hover:text-[#4F46E5] cursor-pointer">
            رجوع
          </button>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 text-xs font-bold">{error}</div>}

        <div className="space-y-1">
          <label className="text-xs font-bold text-[#475569] dark:text-slate-300 block">
            معرّف الأدمن (الهاتف، البريد، أو admin)
          </label>
          <input
            type="text"
            dir="ltr"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="admin أو 01000000000"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#4F46E5]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-[#475569] dark:text-slate-300 block">
            كلمة مرور الأدمن
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="أدخل كلمة مرور لوحة التحكم"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#4F46E5]"
          />
        </div>
        <button type="submit" disabled={loading} className="w-full py-3 rounded-xl sh-btn-primary text-sm font-extrabold cursor-pointer disabled:opacity-60">
          {loading ? 'جاري الدخول...' : 'دخول لوحة التحكم المطلقة'}
        </button>

        {!isSetupDone && onGoSetup && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={onGoSetup}
              className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE] hover:underline cursor-pointer"
            >
              لم تقم بإنشاء حساب الأدمن بعد؟ اضغط هنا لإعداد الأدمن الأول
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

interface AdminPanelProps {
  platform: PlatformConfig;
  onAdsUpdated: (ads: AdSettings) => void;
  onPlatformUpdated: (platform: PlatformConfig) => void;
  onImpersonate: (targetUser: UserProfile) => void;
}

type AdminTab = 'users' | 'content' | 'exams' | 'finance' | 'settings';

const ROLE_LABELS: Record<string, string> = {
  student: 'طالب',
  teacher: 'مدرس',
  sub_admin: 'مشرف (Sub-Admin)',
  admin: 'سوبر أدمن',
  parent: 'ولي أمر',
  advertiser: 'معلن',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  platform,
  onAdsUpdated,
  onPlatformUpdated,
  onImpersonate,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [contentData, setContentData] = useState<{
    teachers: any[];
    lessons: ContentLessonItem[];
    courses: any[];
    summaries: any[];
    books: any[];
  }>({ teachers: [], lessons: [], courses: [], summaries: [], books: [] });
  const [libraryPosts, setLibraryPosts] = useState<LibraryPostItem[]>([]);
  const [videoSummaries, setVideoSummaries] = useState<VideoSummaryItem[]>([]);
  const [examsData, setExamsData] = useState<{ exams: ExamItem[]; attempts: ExamAttemptRow[] }>({
    exams: [],
    attempts: [],
  });
  const [financeData, setFinanceData] = useState<{
    subscriptions: SubscriptionRow[];
    vouchers: VoucherCodeRow[];
    courses: any[];
  }>({ subscriptions: [], vouchers: [], courses: [] });
  const [logs, setLogs] = useState<AuditLogRow[]>([]);

  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmAction, setConfirmAction] = useState<{ title: string; body: string; onConfirm: () => Promise<void> } | null>(null);

  // TAB 1 State: Users & Impersonation
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    role: 'student' as UserRole,
    track: 'engineering' as TrackId,
    elective_subject: TRACK_LIST[0].electiveOptions[0].name,
    is_premium: false,
  });
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    track: 'engineering' as TrackId,
    elective_subject: '',
    role: 'student' as UserRole,
    coins: 0,
    trees_completed: 0,
    is_premium: false,
    newPassword: '',
  });

  // TAB 2 State: Teachers & Content CMS
  const [contentSubTab, setContentSubTab] = useState<
    'teachers' | 'lessons' | 'courses' | 'summaries' | 'books' | 'library' | 'video_summaries'
  >('teachers');
  const [newTeacher, setNewTeacher] = useState({ name: '', phone: '', email: '', password: '', track: 'engineering' as TrackId });
  const [newLesson, setNewLesson] = useState({
    track: 'engineering',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    unit_title: 'الوحدة الأولى',
    title: '',
    description: '',
    video_url: '',
    pdf_url: '',
    notes_text: '',
    teacher_name: 'إدارة المنهج',
    is_free: true,
    price_points: 50,
  });
  const [newCourse, setNewCourse] = useState({
    title: '',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    lesson_name: 'الوحدة الأولى',
    teacher_name: 'أ. كريم محمود حسن',
    description: '',
    video_url: '',
    pdf_url: '',
    is_free: true,
    price_points: 100,
  });
  const [newSummary, setNewSummary] = useState({
    track: 'engineering',
    title: '',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    lesson: 'ملخص شامل',
    teacher_name: 'إدارة المنصة',
    summary_text: '',
    pdf_url: '',
    price_points: 0,
  });
  const [newBook, setNewBook] = useState({
    track: 'engineering',
    title: '',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    category: 'كتاب PDF',
    description: '',
    pdf_url: '',
    is_free: true,
    price_points: 50,
  });
  const [newLibPost, setNewLibPost] = useState({
    title: '',
    track: 'all',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    category: 'ملخص',
    author_name: 'فريق يلا نذاكر',
    description: '',
    file_url: '',
    content_preview: '',
    pages_count: 25,
    year_tag: '2026 / 2027',
  });
  const [newVideoSummary, setNewVideoSummary] = useState({
    title: '',
    track: 'all',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    teacher_name: 'أستاذ يلا نذاكر',
    duration_label: '12:00',
    video_url: '',
    notes_markdown: '',
  });

  // TAB 3 State: Exams & Grades
  const [newExam, setNewExam] = useState({
    title: '',
    track: 'all',
    subject: ALL_VALID_SUBJECT_NAMES[0],
    duration_minutes: 30,
    is_free: true,
    price_points: 0,
  });
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [newQuestion, setNewQuestion] = useState({
    question_text: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correct_index: 0,
    explanation: '',
  });
  const [editingAttempt, setEditingAttempt] = useState<ExamAttemptRow | null>(null);
  const [attemptScoreForm, setAttemptScoreForm] = useState({ score: 0, total: 1, admin_note: '' });

  // TAB 4 State: Subscriptions, Requests & Vouchers
  const [previewReqId, setPreviewReqId] = useState<number | null>(null);
  const [grantForm, setGrantForm] = useState({
    userId: 1,
    target_type: 'premium' as 'premium' | 'course' | 'subject',
    target_ref: 'gold',
    title: 'باقة البريميوم الذهبية (منحة إدارة)',
    days: 30,
  });
  const [voucherForm, setVoucherForm] = useState({
    count: 5,
    prefix: 'YN',
    reward_type: 'coins' as 'coins' | 'premium_days' | 'course',
    value_amount: 200,
    target_ref: 'باقة نقاط',
    max_uses: 1,
    custom_code: '',
  });
  const [copiedCode, setCopiedCode] = useState('');

  // TAB 5 State: Global Platform Settings, Notifications & Logs
  const [platForm, setPlatForm] = useState<PlatformConfig>(platform);
  const [adForm, setAdForm] = useState({
    ads_enabled: true,
    banner_title: '',
    banner_subtitle: '',
    banner_cta: '',
    adsense_code: '',
    admob_code: '',
    monetag_code: '',
    sponsor_banner_url: '',
    sponsor_link: '',
  });
  const [notifForm, setNotifForm] = useState({
    targetUserId: '' as string,
    title: '',
    body: '',
  });
  const [logSearch, setLogSearch] = useState('');

  const flashNotice = (msg: string) => {
    setErrorMsg('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const flashError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 5000);
  };

  const loadAll = async () => {
    try {
      const [ovRes, uRes, cRes, eRes, fRes, lRes, libRes, vidRes] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch('/admin/users'),
        apiFetch('/admin/content'),
        apiFetch('/admin/exams'),
        apiFetch('/admin/finance'),
        apiFetch('/admin/logs'),
        apiFetch('/library/posts').catch(() => ({ posts: [] })),
        apiFetch('/videos/summaries').catch(() => ({ videos: [] })),
      ]);
      setOverview(ovRes);
      if (ovRes.ads) {
        onAdsUpdated(ovRes.ads);
        setAdForm({
          ads_enabled: Boolean(ovRes.ads.ads_enabled),
          banner_title: ovRes.ads.banner_title || '',
          banner_subtitle: ovRes.ads.banner_subtitle || '',
          banner_cta: ovRes.ads.banner_cta || '',
          adsense_code: ovRes.ads.adsense_code || '',
          admob_code: ovRes.ads.admob_code || '',
          monetag_code: ovRes.ads.monetag_code || '',
          sponsor_banner_url: ovRes.ads.sponsor_banner_url || '',
          sponsor_link: ovRes.ads.sponsor_link || '',
        });
      }
      setUsers(uRes.users || []);
      if (uRes.users?.length && !grantForm.userId) {
        setGrantForm((p) => ({ ...p, userId: uRes.users[0].id }));
      }
      setContentData(cRes);
      setLibraryPosts(libRes.posts || []);
      setVideoSummaries(vidRes.videos || []);
      setExamsData(eRes);
      if (eRes.exams?.length && !selectedExamId) {
        setSelectedExamId(eRes.exams[0].id);
      }
      setFinanceData(fRes);
      setLogs(lRes.logs || []);
    } catch (err: any) {
      flashError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setPlatForm(platform);
  }, [platform]);

  if (!overview) {
    return <div className="yn-card p-8 text-center text-sm font-extrabold text-[#444444]">جاري تحميل مركز القيادة المطلقة (God Mode)...</div>;
  }

  // ==================== HANDLERS ====================
  const handleImpersonate = async (target: AdminUserRow) => {
    playSoftClick();
    try {
      const currentAdminToken = getToken();
      const res = await apiFetch(`/admin/users/${target.id}/impersonate`, { method: 'POST' });
      if (currentAdminToken) setAdminRestoreToken(currentAdminToken);
      setToken(res.token);
      playChime(true);
      onImpersonate(res.user);
    } catch (err: any) {
      flashError(err.message);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    try {
      await apiFetch('/admin/users', { method: 'POST', body: JSON.stringify(newUserForm) });
      setShowCreateUser(false);
      setNewUserForm({
        name: '',
        phone: '',
        email: '',
        password: '',
        role: 'student',
        track: 'engineering',
        elective_subject: TRACK_LIST[0].electiveOptions[0].name,
        is_premium: false,
      });
      await loadAll();
      flashNotice('تم إنشاء الحساب وتفعيله فوراً بدون تحقق!');
      playChime(true);
    } catch (err: any) {
      flashError(err.message);
    }
  };

  const openEditUser = (u: AdminUserRow) => {
    setEditingUser(u);
    setEditUserForm({
      name: u.name,
      email: u.email || '',
      phone: u.phone,
      track: u.track,
      elective_subject: u.elective_subject,
      role: u.role,
      coins: u.coins,
      trees_completed: u.trees_completed,
      is_premium: Boolean(u.is_premium),
      newPassword: '',
    });
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await apiFetch(`/admin/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(editUserForm),
      });
      setEditingUser(null);
      await loadAll();
      flashNotice('تم حفظ تعديلات الحساب بنجاح!');
    } catch (err: any) {
      flashError(err.message);
    }
  };

  const handleClearPassword = async (uid: number) => {
    try {
      await apiFetch(`/admin/users/${uid}`, {
        method: 'PUT',
        body: JSON.stringify({ clearPassword: true }),
      });
      setEditingUser(null);
      await loadAll();
      flashNotice('تم حذف كلمة المرور الحالية للحساب بنجاح!');
    } catch (err: any) {
      flashError(err.message);
    }
  };

  const handleDeleteUser = (u: AdminUserRow) => {
    setConfirmAction({
      title: `حذف حساب "${u.name}" نهائياً`,
      body: 'سيتم حذف هذا الحساب وكافة بياناته ونتائجه من قاعدة البيانات نهائياً ولا يمكن التراجع.',
      onConfirm: async () => {
        await apiFetch(`/admin/users/${u.id}`, { method: 'DELETE' });
        await loadAll();
        flashNotice('تم حذف الحساب نهائياً من النظام!');
      },
    });
  };

  const handleReorderLesson = async (idx: number, dir: -1 | 1) => {
    const list = [...contentData.lessons];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
    await apiFetch('/admin/lessons/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds: list.map((l) => l.id) }),
    });
    await loadAll();
    flashNotice('تم تحديث ترتيب الدروس!');
  };

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchQ = !q || u.name.toLowerCase().includes(q) || u.phone.includes(q) || (u.email || '').toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const selectedExam = examsData.exams.find((ex) => ex.id === selectedExamId) || examsData.exams[0] || null;
  const filteredLogs = logs.filter((l) => {
    const q = logSearch.trim().toLowerCase();
    return !q || l.action.toLowerCase().includes(q) || l.actor_name.toLowerCase().includes(q) || l.details.toLowerCase().includes(q);
  });

  const pendingReqCount = (overview.premiumRequests || []).filter((r: PremiumRequest) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* GOD MODE HEADER & KPIs */}
      <section className="glass-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white">
                لوحة تحكم الإدارة (Super Admin / God Mode)
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-slate-300">
                تحكم مطلق في الحسابات، الدخول المباشر (Login As)، المناهج، الامتحانات، الدرجات، الأكواد، وإعدادات المنصة.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              const nextMode = !platForm.maintenance_mode;
              const res = await apiFetch('/admin/platform-settings', {
                method: 'PUT',
                body: JSON.stringify({ maintenance_mode: nextMode }),
              });
              onPlatformUpdated(res.platform);
              await loadAll();
              flashNotice(nextMode ? 'تم تفعيل وضع الصيانة — المنصة مغلقة لغير الإدارة!' : 'تم إيقاف وضع الصيانة — المنصة مفتوحة للجميع!');
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer ${
              platForm.maintenance_mode ? 'bg-[#10B981] text-white' : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>{platForm.maintenance_mode ? 'وضع الصيانة مفعّل (اضغط للفتح)' : 'تفعيل وضع الصيانة فوراً'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'إجمالي الحسابات', value: users.length, icon: Users },
            { label: 'الطلاب', value: overview.totalStudents, icon: Users },
            { label: 'الأشجار المزروعة', value: overview.totalTrees, icon: Trees },
            { label: 'الدروس والكورسات', value: contentData.lessons.length + contentData.courses.length, icon: BookOpen },
            { label: 'الامتحانات', value: examsData.exams.length, icon: ClipboardList },
            { label: 'طلبات فودافون كاش', value: pendingReqCount, icon: Crown },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="p-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 text-[#0F172A] dark:text-white flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-[#475569] dark:text-slate-400 block">{k.label}</span>
                  <span className="text-lg font-extrabold tabular-nums">{k.value}</span>
                </div>
                <Icon className="w-5 h-5 text-[#4F46E5] dark:text-[#22D3EE] shrink-0" />
              </div>
            );
          })}
        </div>
      </section>

      {notice && (
        <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50 text-[#007A00] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl border border-red-200 bg-red-50 text-[#CC0000] text-xs font-extrabold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 5 MAIN GOD MODE TABS */}
      <nav className="yn-card p-2.5 flex flex-wrap gap-2">
        {[
          { id: 'users', label: '1. الحسابات والدخول المباشر', icon: Users },
          { id: 'content', label: '2. المدرسين والمحتوى والترتيب', icon: BookOpen },
          { id: 'exams', label: '3. الامتحانات وبنك الأسئلة والدرجات', icon: ClipboardList },
          { id: 'finance', label: '4. الاشتراكات والأكواد والمالية', icon: Ticket },
          { id: 'settings', label: '5. الإعدادات والصيانة والإشعارات والسجلات', icon: Wrench },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playSoftClick();
                setActiveTab(t.id as AdminTab);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                activeTab === t.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== TAB 1: USERS & IMPERSONATION ==================== */}
      {activeTab === 'users' && (
        <section className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#1A1A1A]">التحكم المطلق في الحسابات (طلاب، مدرسين، مشرفين، أولياء أمور)</h3>
              <p className="text-xs text-[#444444]">دخول مباشر لأي حساب بضغطة، تعديل كامل للبيانات أو كلمة المرور، ترقية/تنزيل الأدوار، تجميد، أو حذف نهائي.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateUser(!showCreateUser)}
              className="px-4 py-2.5 rounded-xl yn-btn-green text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب جديد مفعل فوراً (بدون OTP)</span>
            </button>
          </div>

          {showCreateUser && (
            <form onSubmit={handleCreateUser} className="p-5 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] border border-[#E60000] space-y-3">
              <h4 className="text-sm font-extrabold text-[#1A1A1A]">إنشاء وتفعيل حساب يدوي فوري</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  placeholder="الاسم الكامل"
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs"
                />
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={newUserForm.phone}
                  onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                  placeholder="رقم الهاتف (01xxxxxxxxx)"
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs tabular-nums"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  placeholder="البريد الإلكتروني (اختياري)"
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs"
                />
                <input
                  type="text"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  placeholder="كلمة المرور (افتراضي 123456)"
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs"
                />
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })}
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
                >
                  <option value="student">طالب (Student)</option>
                  <option value="teacher">مدرس (Teacher)</option>
                  <option value="sub_admin">مشرف (Sub-Admin)</option>
                  <option value="admin">سوبر أدمن (Admin)</option>
                  <option value="parent">ولي أمر (Parent)</option>
                  <option value="advertiser">معلن (Advertiser)</option>
                </select>
                <select
                  value={newUserForm.track}
                  onChange={(e) => {
                    const t = e.target.value as TrackId;
                    setNewUserForm({
                      ...newUserForm,
                      track: t,
                      elective_subject: getTrackConfig(t).electiveOptions[0].name,
                    });
                  }}
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
                >
                  {TRACK_LIST.map((t) => <option key={t.id} value={t.id}>{t.nameAr}</option>)}
                </select>
                <select
                  value={newUserForm.elective_subject}
                  onChange={(e) => setNewUserForm({ ...newUserForm, elective_subject: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
                >
                  {getTrackConfig(newUserForm.track).electiveOptions.map((o) => (
                    <option key={o.id} value={o.name}>{o.name}</option>
                  ))}
                </select>
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newUserForm.is_premium}
                    onChange={(e) => setNewUserForm({ ...newUserForm, is_premium: e.target.checked })}
                  />
                  <span>تفعيل بريميوم GOLD</span>
                </label>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">إنشاء وتفعيل فوري</button>
                <button type="button" onClick={() => setShowCreateUser(false)} className="px-4 py-2 rounded-xl yn-subtle text-xs font-extrabold cursor-pointer">إلغاء</button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: `الكل (${users.length})` },
                { id: 'student', label: 'طلاب' },
                { id: 'teacher', label: 'مدرسين' },
                { id: 'sub_admin', label: 'مشرفين' },
                { id: 'admin', label: 'أدمن' },
                { id: 'parent', label: 'أولياء أمور' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRoleFilter(r.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                    roleFilter === r.id ? 'yn-btn-yellow' : 'yn-subtle text-[#444444]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="ابحث بالاسم أو الموبايل أو البريد..."
              className="px-3.5 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs w-full sm:w-64"
            />
          </div>

          {/* Users Table / Cards */}
          <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
            {filteredUsers.map((u) => {
              const t = getTrackConfig(u.track);
              return (
                <div key={u.id} className="p-4 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-sm text-[#1A1A1A]">{u.name}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#F4F5F7] border border-[#E5E7EB] text-[#1A1A1A] text-[10px] font-extrabold">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                      {Boolean(u.is_premium) && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#FFC91F] text-[#1A1A1A] text-[10px] font-extrabold">GOLD</span>
                      )}
                      {Boolean(u.is_banned) && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#E60000] text-[#FFFFFF] text-[10px] font-extrabold">مجمد / محظور</span>
                      )}
                      {!u.has_password && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#E60000]/15 text-[#E60000] text-[10px] font-extrabold">بدون كلمة مرور</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#444444] tabular-nums">
                      #{u.id} · {u.phone} {u.email ? `· ${u.email}` : ''} · {t.shortLabel} ({u.elective_subject.split(' - ')[0]}) · {u.coins} نقطة · {u.trees_completed} شجرة
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleImpersonate(u)}
                      className="px-3 py-1.5 rounded-xl yn-btn-blue text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                      title="الدخول المباشر بحسابه بدون باسورد"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>دخول مباشر كـ {u.name.split(' ')[0]}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="px-3 py-1.5 rounded-xl yn-btn-yellow text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل شامل</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/users/${u.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ is_banned: !Boolean(u.is_banned) }),
                        });
                        await loadAll();
                        flashNotice(u.is_banned ? `تم فك تجميد ${u.name}` : `تم تجميد/حظر ${u.name}`);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                        u.is_banned ? 'yn-btn-green' : 'bg-[#FFFFFF] border border-[#FF2E4D] text-[#E60000]'
                      }`}
                    >
                      {u.is_banned ? <Unlock className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      <span>{u.is_banned ? 'فك التجميد' : 'تجميد'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteUser(u)}
                      className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== TAB 2: TEACHERS & CONTENT CMS ==================== */}
      {activeTab === 'content' && (
        <section className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-[#1A1A1A]">إدارة المدرسين والمحتوى التعليمي الكامل (CMS)</h3>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'teachers', label: `المدرسين (${contentData.teachers.length})` },
                { id: 'library', label: `المكتبة المجانية (${libraryPosts.length})` },
                { id: 'video_summaries', label: `فيديوهات الملخص (${videoSummaries.length})` },
                { id: 'lessons', label: `الدروس (${contentData.lessons.length})` },
                { id: 'courses', label: `الكورسات (${contentData.courses.length})` },
                { id: 'summaries', label: `المذكرات (${contentData.summaries.length})` },
                { id: 'books', label: `الكتب (${contentData.books.length})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setContentSubTab(st.id as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                    contentSubTab === st.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {contentSubTab === 'teachers' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/teachers', { method: 'POST', body: JSON.stringify(newTeacher) });
                  setNewTeacher({ name: '', phone: '', email: '', password: '', track: 'engineering' });
                  await loadAll();
                  flashNotice('تمت إضافة المدرس وتفعيل حسابه فوراً!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-center"
              >
                <input type="text" required value={newTeacher.name} onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })} placeholder="اسم المدرس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <input type="tel" dir="ltr" required value={newTeacher.phone} onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })} placeholder="الموبايل" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs tabular-nums" />
                <input type="email" dir="ltr" value={newTeacher.email} onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })} placeholder="البريد" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <input type="text" value={newTeacher.password} onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })} placeholder="باسورد (افتراضي 123456)" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <select value={newTeacher.track} onChange={(e) => setNewTeacher({ ...newTeacher, track: e.target.value as TrackId })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                  {TRACK_LIST.map((t) => <option key={t.id} value={t.id}>{t.shortLabel}</option>)}
                </select>
                <button type="submit" className="py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ إضافة مدرس</button>
              </form>

              <div className="space-y-2.5">
                {contentData.teachers.map((t) => (
                  <div key={t.id} className="p-4 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm">{t.name}</span>
                        {Boolean(t.is_content_hidden) && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#E60000] text-[#FFFFFF] text-[10px] font-extrabold">محتواه مخفي</span>
                        )}
                      </div>
                      <p className="text-xs text-[#444444] tabular-nums">{t.phone} · {t.email || 'بدون إيميل'} · {getTrackConfig(t.track).nameAr}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/teachers/${t.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ is_content_hidden: !Boolean(t.is_content_hidden) }),
                          });
                          await loadAll();
                          flashNotice(t.is_content_hidden ? 'تم إظهار محتوى المدرس للطلاب' : 'تم إخفاء كل محتوى المدرس عن الطلاب');
                        }}
                        className="px-3 py-1.5 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        {t.is_content_hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{t.is_content_hidden ? 'إظهار المحتوى' : 'إخفاء كل محتواه'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            title: `حذف المدرس ${t.name}`,
                            body: 'سيتم حذف حساب المدرس وجميع كورساته وحصصه اللايف نهائياً.',
                            onConfirm: async () => {
                              await apiFetch(`/admin/teachers/${t.id}`, { method: 'DELETE' });
                              await loadAll();
                              flashNotice('تم حذف المدرس ومحتواه!');
                            },
                          })
                        }
                        className="px-3 py-1.5 rounded-xl yn-btn-red text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> <span>حذف نهائي</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentSubTab === 'lessons' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/lessons', { method: 'POST', body: JSON.stringify(newLesson) });
                  setNewLesson({ ...newLesson, title: '', description: '', video_url: '', pdf_url: '', notes_text: '' });
                  await loadAll();
                  flashNotice('تمت إضافة الدرس بنجاح وسيظهر للطلاب!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-3"
              >
                <h4 className="text-sm font-extrabold">إضافة درس / وحدة / فيديو / ملف PDF جديد</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <select value={newLesson.track} onChange={(e) => setNewLesson({ ...newLesson, track: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    <option value="all">كل الشعب (المواد الثابتة)</option>
                    {TRACK_LIST.map((t) => <option key={t.id} value={t.id}>{t.nameAr}</option>)}
                  </select>
                  <select value={newLesson.subject} onChange={(e) => setNewLesson({ ...newLesson, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="text" required value={newLesson.unit_title} onChange={(e) => setNewLesson({ ...newLesson, unit_title: e.target.value })} placeholder="اسم الوحدة" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="text" required value={newLesson.title} onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })} placeholder="عنوان الدرس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="url" dir="ltr" value={newLesson.video_url} onChange={(e) => setNewLesson({ ...newLesson, video_url: e.target.value })} placeholder="رابط الفيديو (YouTube / MP4)" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="url" dir="ltr" value={newLesson.pdf_url} onChange={(e) => setNewLesson({ ...newLesson, pdf_url: e.target.value })} placeholder="رابط ملف PDF / المذكرة" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="text" value={newLesson.teacher_name} onChange={(e) => setNewLesson({ ...newLesson, teacher_name: e.target.value })} placeholder="اسم المدرس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <div className="flex items-center gap-2 bg-[#FFFFFF] px-3 py-2 rounded-xl">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold cursor-pointer">
                      <input type="checkbox" checked={newLesson.is_free} onChange={(e) => setNewLesson({ ...newLesson, is_free: e.target.checked })} />
                      <span>مجاني</span>
                    </label>
                    {!newLesson.is_free && (
                      <input type="number" value={newLesson.price_points} onChange={(e) => setNewLesson({ ...newLesson, price_points: Number(e.target.value) })} className="w-16 px-2 py-1 rounded bg-[#F4F5F7] text-xs tabular-nums" />
                    )}
                  </div>
                </div>
                <textarea rows={2} value={newLesson.notes_text} onChange={(e) => setNewLesson({ ...newLesson, notes_text: e.target.value })} placeholder="ملاحظات أو ملخص الدرس..." className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <button type="submit" className="px-5 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ نشر الدرس فوراً</button>
              </form>

              <div className="space-y-2.5">
                {contentData.lessons.map((l, idx) => (
                  <div key={l.id} className="p-4 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-[#FFC91F] text-[10px] font-extrabold">#{idx + 1}</span>
                        <span className="font-extrabold text-sm text-[#1A1A1A]">{l.title}</span>
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${l.is_free ? 'bg-[#6ED95B] text-[#1A1A1A]' : 'bg-[#E60000] text-[#FFFFFF]'}`}>
                          {l.is_free ? 'مجاني' : `مدفوع (${l.price_points} نقطة)`}
                        </span>
                        {Boolean(l.is_hidden) && <span className="px-2 py-0.5 rounded-lg bg-[#111111] text-[#FFFFFF] text-[10px] font-extrabold">مخفي</span>}
                      </div>
                      <p className="text-xs text-[#444444]">
                        {l.subject} · {l.unit_title} · {l.teacher_name} {l.video_url ? '· 🎥 فيديو' : ''} {l.pdf_url ? '· 📄 PDF' : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => handleReorderLesson(idx, -1)} className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#111111]/15 cursor-pointer" title="نقل لأعلى">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleReorderLesson(idx, 1)} className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#111111]/15 cursor-pointer" title="نقل لأسفل">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/lessons/${l.id}`, { method: 'PUT', body: JSON.stringify({ is_free: !Boolean(l.is_free), price_points: 50 }) });
                          await loadAll();
                          flashNotice('تم تغيير تسعير الدرس!');
                        }}
                        className="px-2.5 py-1.5 rounded-xl yn-btn-yellow text-[11px] font-extrabold cursor-pointer"
                      >
                        {l.is_free ? 'تحويل لمدفوع' : 'جعله مجاني'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/lessons/${l.id}`, { method: 'PUT', body: JSON.stringify({ is_hidden: !Boolean(l.is_hidden) }) });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-[11px] font-extrabold cursor-pointer"
                      >
                        {l.is_hidden ? 'إظهار' : 'إخفاء'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/lessons/${l.id}`, { method: 'DELETE' });
                          await loadAll();
                          flashNotice('تم حذف الدرس!');
                        }}
                        className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentSubTab === 'courses' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/courses', { method: 'POST', body: JSON.stringify(newCourse) });
                  setNewCourse({ ...newCourse, title: '', description: '' });
                  await loadAll();
                  flashNotice('تمت إضافة الكورس!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              >
                <input type="text" required value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} placeholder="اسم الكورس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <select value={newCourse.subject} onChange={(e) => setNewCourse({ ...newCourse, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                  {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input type="text" value={newCourse.teacher_name} onChange={(e) => setNewCourse({ ...newCourse, teacher_name: e.target.value })} placeholder="المدرس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <input type="text" value={newCourse.description} onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })} placeholder="الوصف" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs sm:col-span-2" />
                <button type="submit" className="py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ إضافة كورس</button>
              </form>
              <div className="space-y-2">
                {contentData.courses.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{c.title} · <span className="text-[#E60000]">{c.is_free ? 'مجاني' : `مدفوع (${c.price_points} نقطة)`}</span></p>
                      <p className="text-xs text-[#444444]">{c.subject} · {c.teacher_name}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/courses/${c.id}`, { method: 'PUT', body: JSON.stringify({ is_free: !Boolean(c.is_free), price_points: 100 }) });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-xl yn-btn-yellow text-[11px] font-extrabold cursor-pointer"
                      >
                        {c.is_free ? 'تحويل لمدفوع' : 'جعله مجاني'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/courses/${c.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentSubTab === 'summaries' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/summaries', { method: 'POST', body: JSON.stringify(newSummary) });
                  setNewSummary({ ...newSummary, title: '', summary_text: '', pdf_url: '' });
                  await loadAll();
                  flashNotice('تمت إضافة المذكرة / الملخص!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input type="text" required value={newSummary.title} onChange={(e) => setNewSummary({ ...newSummary, title: e.target.value })} placeholder="عنوان المذكرة / الملخص" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <select value={newSummary.subject} onChange={(e) => setNewSummary({ ...newSummary, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="url" dir="ltr" value={newSummary.pdf_url} onChange={(e) => setNewSummary({ ...newSummary, pdf_url: e.target.value })} placeholder="رابط PDF (اختياري)" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="number" value={newSummary.price_points} onChange={(e) => setNewSummary({ ...newSummary, price_points: Number(e.target.value) })} placeholder="السعر بالنقط (0 مجاني)" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs tabular-nums" />
                </div>
                <textarea rows={2} required value={newSummary.summary_text} onChange={(e) => setNewSummary({ ...newSummary, summary_text: e.target.value })} placeholder="محتوى الملخص..." className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ إضافة ملخص</button>
              </form>
              <div className="space-y-2">
                {contentData.summaries.map((s) => (
                  <div key={s.id} className="p-3.5 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{s.title}</p>
                      <p className="text-xs text-[#444444]">{s.subject} · {s.teacher_name} · {s.price_points > 0 ? `${s.price_points} نقطة` : 'مجاني'}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/summaries/${s.id}`, { method: 'PUT', body: JSON.stringify({ is_hidden: !Boolean(s.is_hidden) }) });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-xl yn-btn-yellow text-[11px] font-extrabold cursor-pointer"
                      >
                        {s.is_hidden ? 'إظهار' : 'إخفاء'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/summaries/${s.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentSubTab === 'library' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/library/posts', { method: 'POST', body: JSON.stringify(newLibPost) });
                  setNewLibPost({ ...newLibPost, title: '', description: '', file_url: '', content_preview: '' });
                  await loadAll();
                  flashNotice('تم نشر الكتاب/الملخص في المكتبة المفتوحة للطبقة 1!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2.5"
              >
                <h4 className="text-sm font-extrabold">إضافة كتاب وزارة / كتاب خارجي / ملخص للمكتبة المجانية</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input type="text" required value={newLibPost.title} onChange={(e) => setNewLibPost({ ...newLibPost, title: e.target.value })} placeholder="عنوان الكتاب أو الملخص" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <select value={newLibPost.subject} onChange={(e) => setNewLibPost({ ...newLibPost, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select value={newLibPost.category} onChange={(e) => setNewLibPost({ ...newLibPost, category: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    <option value="كتاب وزارة">كتاب وزارة</option>
                    <option value="كتاب خارجي">كتاب خارجي</option>
                    <option value="ملخص">ملخص</option>
                    <option value="مراجعة مدرس">مراجعة مدرس</option>
                  </select>
                  <input type="text" value={newLibPost.author_name} onChange={(e) => setNewLibPost({ ...newLibPost, author_name: e.target.value })} placeholder="اسم المؤلف / المدرس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="url" dir="ltr" value={newLibPost.file_url} onChange={(e) => setNewLibPost({ ...newLibPost, file_url: e.target.value })} placeholder="رابط PDF المباشر (اختياري)" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="number" min={1} value={newLibPost.pages_count} onChange={(e) => setNewLibPost({ ...newLibPost, pages_count: Number(e.target.value) })} placeholder="عدد الصفحات" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs tabular-nums" />
                </div>
                <input type="text" value={newLibPost.description} onChange={(e) => setNewLibPost({ ...newLibPost, description: e.target.value })} placeholder="وصف مختصر للمحتوى..." className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <textarea rows={2} value={newLibPost.content_preview} onChange={(e) => setNewLibPost({ ...newLibPost, content_preview: e.target.value })} placeholder="معاينة نصية لأهم نقاط الملف..." className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ نشر في المكتبة المجانية</button>
              </form>
              <div className="space-y-2">
                {libraryPosts.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-2xl yn-subtle flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{p.title} · <span className="text-[#E60000]">{p.category}</span></p>
                      <p className="text-xs text-[#444444]">{p.subject} · {p.author_name} · {p.downloads} تحميل</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/library/posts/${p.id}`, { method: 'DELETE' });
                        await loadAll();
                        flashNotice('تم حذف المنشور من المكتبة!');
                      }}
                      className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentSubTab === 'video_summaries' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/videos/summaries', { method: 'POST', body: JSON.stringify(newVideoSummary) });
                  setNewVideoSummary({ ...newVideoSummary, title: '', video_url: '', notes_markdown: '' });
                  await loadAll();
                  flashNotice('تم نشر فيديو الملخص بنجاح في الطبقة 2!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2.5"
              >
                <h4 className="text-sm font-extrabold">إضافة فيديو ملخص جديد (طبقة 2)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input type="text" required value={newVideoSummary.title} onChange={(e) => setNewVideoSummary({ ...newVideoSummary, title: e.target.value })} placeholder="عنوان الفيديو" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <select value={newVideoSummary.subject} onChange={(e) => setNewVideoSummary({ ...newVideoSummary, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="text" value={newVideoSummary.teacher_name} onChange={(e) => setNewVideoSummary({ ...newVideoSummary, teacher_name: e.target.value })} placeholder="اسم المدرس" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="text" dir="ltr" value={newVideoSummary.duration_label} onChange={(e) => setNewVideoSummary({ ...newVideoSummary, duration_label: e.target.value })} placeholder="المدة (12:00)" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                </div>
                <input type="url" dir="ltr" value={newVideoSummary.video_url} onChange={(e) => setNewVideoSummary({ ...newVideoSummary, video_url: e.target.value })} placeholder="رابط Embed YouTube أو MP4" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <textarea rows={2} value={newVideoSummary.notes_markdown} onChange={(e) => setNewVideoSummary({ ...newVideoSummary, notes_markdown: e.target.value })} placeholder="ملاحظات وقوانين الفيديو (يدعم Markdown و LaTeX)..." className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ نشر فيديو الملخص</button>
              </form>
              <div className="space-y-2">
                {videoSummaries.map((v) => (
                  <div key={v.id} className="p-3.5 rounded-2xl yn-subtle flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{v.title} · <span className="text-[#E60000]">{v.duration_label}</span></p>
                      <p className="text-xs text-[#444444]">{v.subject} · {v.teacher_name} · {v.views} مشاهدة</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/videos/summaries/${v.id}`, { method: 'DELETE' });
                        await loadAll();
                        flashNotice('تم حذف فيديو الملخص!');
                      }}
                      className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {contentSubTab === 'books' && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/admin/books', { method: 'POST', body: JSON.stringify(newBook) });
                  setNewBook({ ...newBook, title: '', description: '', pdf_url: '' });
                  await loadAll();
                  flashNotice('تمت إضافة الكتاب!');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-4 gap-2.5"
              >
                <input type="text" required value={newBook.title} onChange={(e) => setNewBook({ ...newBook, title: e.target.value })} placeholder="اسم الكتاب" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <select value={newBook.subject} onChange={(e) => setNewBook({ ...newBook, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                  {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input type="url" dir="ltr" value={newBook.pdf_url} onChange={(e) => setNewBook({ ...newBook, pdf_url: e.target.value })} placeholder="رابط PDF" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <button type="submit" className="py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ إضافة كتاب</button>
              </form>
              <div className="space-y-2">
                {contentData.books.map((b) => (
                  <div key={b.id} className="p-3.5 rounded-2xl yn-subtle flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{b.title}</p>
                      <p className="text-xs text-[#444444]">{b.subject} · {b.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/books/${b.id}`, { method: 'DELETE' });
                        await loadAll();
                      }}
                      className="px-2.5 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 3: EXAMS, QUESTION BANK & GRADES ==================== */}
      {activeTab === 'exams' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Create Exam + Exam List */}
            <div className="lg:col-span-5 yn-card p-6 space-y-4">
              <h3 className="text-lg font-extrabold text-[#1A1A1A]">الامتحانات وبنوك الأسئلة</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await apiFetch('/admin/exams', { method: 'POST', body: JSON.stringify(newExam) });
                  setNewExam({ ...newExam, title: '' });
                  await loadAll();
                  if (res.id) setSelectedExamId(res.id);
                  flashNotice('تم إنشاء الامتحان! أضف أسئلته الآن من اليسار.');
                }}
                className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2.5"
              >
                <input type="text" required value={newExam.title} onChange={(e) => setNewExam({ ...newExam, title: e.target.value })} placeholder="عنوان الامتحان الجديد" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={newExam.track} onChange={(e) => setNewExam({ ...newExam, track: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    <option value="all">كل الشعب</option>
                    {TRACK_LIST.map((t) => <option key={t.id} value={t.id}>{t.shortLabel}</option>)}
                  </select>
                  <select value={newExam.subject} onChange={(e) => setNewExam({ ...newExam, subject: e.target.value })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                    {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <button type="submit" className="w-full py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">+ إنشاء امتحان جديد</button>
              </form>

              <div className="space-y-2">
                {examsData.exams.map((ex) => (
                  <div
                    key={ex.id}
                    className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-2 ${
                      selectedExam?.id === ex.id ? 'bg-[#F4F5F7] border border-[#E5E7EB] border-[#E60000]' : 'yn-subtle border-transparent'
                    }`}
                  >
                    <button type="button" onClick={() => setSelectedExamId(ex.id)} className="text-right flex-1 cursor-pointer">
                      <p className="text-xs font-extrabold text-[#1A1A1A]">{ex.title}</p>
                      <p className="text-[11px] text-[#444444]">{ex.subject} · {ex.questions.length} سؤال · {ex.duration_minutes} دقيقة</p>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/exams/${ex.id}`, { method: 'DELETE' });
                        await loadAll();
                        flashNotice('تم حذف الامتحان وأسئلته!');
                      }}
                      className="p-1.5 rounded-lg yn-btn-red cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Question Bank for Selected Exam */}
            <div className="lg:col-span-7 yn-card p-6 space-y-4">
              {selectedExam ? (
                <>
                  <h3 className="text-lg font-extrabold text-[#1A1A1A]">بنك أسئلة: {selectedExam.title}</h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await apiFetch(`/admin/exams/${selectedExam.id}/questions`, {
                        method: 'POST',
                        body: JSON.stringify({
                          question_text: newQuestion.question_text,
                          options: [newQuestion.opt0, newQuestion.opt1, newQuestion.opt2, newQuestion.opt3].filter(Boolean),
                          correct_index: newQuestion.correct_index,
                          explanation: newQuestion.explanation,
                        }),
                      });
                      setNewQuestion({ question_text: '', opt0: '', opt1: '', opt2: '', opt3: '', correct_index: 0, explanation: '' });
                      await loadAll();
                      flashNotice('تمت إضافة السؤال لبنك الامتحان!');
                    }}
                    className="p-4 rounded-2xl yn-subtle space-y-2.5"
                  >
                    <input type="text" required value={newQuestion.question_text} onChange={(e) => setNewQuestion({ ...newQuestion, question_text: e.target.value })} placeholder="نص السؤال..." className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input type="text" required value={newQuestion.opt0} onChange={(e) => setNewQuestion({ ...newQuestion, opt0: e.target.value })} placeholder="الاختيار 1" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                      <input type="text" required value={newQuestion.opt1} onChange={(e) => setNewQuestion({ ...newQuestion, opt1: e.target.value })} placeholder="الاختيار 2" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                      <input type="text" value={newQuestion.opt2} onChange={(e) => setNewQuestion({ ...newQuestion, opt2: e.target.value })} placeholder="الاختيار 3" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                      <input type="text" value={newQuestion.opt3} onChange={(e) => setNewQuestion({ ...newQuestion, opt3: e.target.value })} placeholder="الاختيار 4" className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select value={newQuestion.correct_index} onChange={(e) => setNewQuestion({ ...newQuestion, correct_index: Number(e.target.value) })} className="px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-bold">
                        <option value={0}>الإجابة الصحيحة: الاختيار 1</option>
                        <option value={1}>الإجابة الصحيحة: الاختيار 2</option>
                        <option value={2}>الإجابة الصحيحة: الاختيار 3</option>
                        <option value={3}>الإجابة الصحيحة: الاختيار 4</option>
                      </select>
                      <input type="text" value={newQuestion.explanation} onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })} placeholder="الدليل / التعليل..." className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">+ إضافة سؤال للامتحان</button>
                  </form>

                  <div className="space-y-2">
                    {selectedExam.questions.map((q, i) => (
                      <div key={q.id} className="p-3.5 rounded-2xl yn-subtle flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-xs font-extrabold">{i + 1}. {q.question_text}</p>
                          <p className="text-[11px] text-[#E60000] font-bold">الصح: {q.options[q.correct_index]}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/admin/questions/${q.id}`, { method: 'DELETE' });
                            await loadAll();
                          }}
                          className="p-1.5 rounded-lg yn-btn-red cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#444444]">أنشئ امتحاناً لإدارة أسئلته.</p>
              )}
            </div>
          </div>

          {/* Student Grades & Attempts Control */}
          <section className="yn-card p-6 space-y-4">
            <div>
              <h3 className="text-lg font-extrabold text-[#1A1A1A]">التحكم المطلق في درجات الطلاب ومحاولات الامتحانات</h3>
              <p className="text-xs text-[#444444]">تعديل درجة أي طالب يدوياً، إعادة فتح الامتحان له، أو مسح محاولته السابقة نهائياً.</p>
            </div>
            <div className="space-y-2.5">
              {examsData.attempts.length === 0 ? (
                <p className="text-xs text-[#444444]">لا توجد محاولات امتحانات مسجلة بعد.</p>
              ) : (
                examsData.attempts.map((a) => (
                  <div key={a.id} className="p-4 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-[#1A1A1A]">{a.student_name || `طالب #${a.user_id}`}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-[#FFC91F] text-[11px] font-extrabold tabular-nums">
                          {a.score} / {a.total} ({a.percentage}%)
                        </span>
                        {a.status === 'reopened' && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#6ED95B] text-[10px] font-extrabold">مفتوح للإعادة</span>
                        )}
                      </div>
                      <p className="text-xs text-[#444444]">{a.exam_title} · {a.exam_subject} {a.admin_note ? `· ملاحظة: ${a.admin_note}` : ''}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAttempt(a);
                          setAttemptScoreForm({ score: a.score, total: a.total, admin_note: a.admin_note || '' });
                        }}
                        className="px-3 py-1.5 rounded-xl yn-btn-yellow text-[11px] font-extrabold cursor-pointer"
                      >
                        تعديل الدرجة يدوياً
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/attempts/${a.id}/reopen`, { method: 'POST' });
                          await loadAll();
                          flashNotice('تم فتح إعادة الامتحان للطالب وإشعاره!');
                        }}
                        className="px-3 py-1.5 rounded-xl yn-btn-blue text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> إعادة فتح الامتحان
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/attempts/${a.id}`, { method: 'DELETE' });
                          await loadAll();
                          flashNotice('تم مسح المحاولة السابقة للطالب!');
                        }}
                        className="px-3 py-1.5 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                      >
                        مسح المحاولة
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 4: SUBSCRIPTIONS, VOUCHERS & FINANCE ==================== */}
      {activeTab === 'finance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Manual Free Subscription Grant */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/admin/subscriptions/grant', { method: 'POST', body: JSON.stringify(grantForm) });
                await loadAll();
                flashNotice('تم تفعيل الاشتراك المجاني للطالب وإشعاره!');
              }}
              className="lg:col-span-6 yn-card-blue p-6 space-y-3"
            >
              <h3 className="text-lg font-extrabold text-[#1A1A1A]">منح اشتراك مجاني يدوياً لطالب (كورس / مادة / بريميوم)</h3>
              <select value={grantForm.userId} onChange={(e) => setGrantForm({ ...grantForm, userId: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs font-bold">
                {users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.phone}) — {ROLE_LABELS[u.role]}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={grantForm.target_type}
                  onChange={(e) => {
                    const tp = e.target.value as any;
                    setGrantForm({
                      ...grantForm,
                      target_type: tp,
                      target_ref: tp === 'premium' ? 'gold' : tp === 'subject' ? ALL_VALID_SUBJECT_NAMES[0] : (financeData.courses[0]?.title || 'كورس شامل'),
                      title: tp === 'premium' ? 'باقة البريميوم الذهبية (منحة إدارة)' : 'فتح اشتراك مجاني من الإدارة',
                    });
                  }}
                  className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs font-bold"
                >
                  <option value="premium">بريميوم GOLD كامل</option>
                  <option value="course">كورس محدد</option>
                  <option value="subject">مادة دراسية كاملة</option>
                </select>
                <input type="number" value={grantForm.days} onChange={(e) => setGrantForm({ ...grantForm, days: Number(e.target.value) })} placeholder="المدة بالأيام" className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs tabular-nums" />
              </div>
              <input type="text" value={grantForm.target_ref} onChange={(e) => setGrantForm({ ...grantForm, target_ref: e.target.value })} placeholder="المرجع (gold / اسم الكورس / اسم المادة)" className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
              <input type="text" required value={grantForm.title} onChange={(e) => setGrantForm({ ...grantForm, title: e.target.value })} placeholder="عنوان التفعيل الظاهر للطالب" className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
              <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">تفعيل الاشتراك مجاناً الآن</button>
            </form>

            {/* Bulk Voucher Generator */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await apiFetch('/admin/vouchers/generate', { method: 'POST', body: JSON.stringify(voucherForm) });
                setVoucherForm({ ...voucherForm, custom_code: '' });
                await loadAll();
                flashNotice(`تم توليد ${res.codes?.length || 1} كود شحن وتفعيل بنجاح!`);
              }}
              className="lg:col-span-6 yn-card p-6 space-y-3"
            >
              <h3 className="text-lg font-extrabold text-[#1A1A1A] flex items-center gap-2">
                <Ticket className="w-5 h-5 text-[#E60000]" /> توليد أكواد شحن وتفعيل بكميات كبيرة
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <select value={voucherForm.reward_type} onChange={(e) => setVoucherForm({ ...voucherForm, reward_type: e.target.value as any })} className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs font-bold">
                  <option value="coins">شحن نقاط / عملات</option>
                  <option value="premium_days">أيام بريميوم GOLD</option>
                  <option value="course">تفعيل كورس</option>
                </select>
                <input type="number" min={1} value={voucherForm.value_amount} onChange={(e) => setVoucherForm({ ...voucherForm, value_amount: Number(e.target.value) })} placeholder="القيمة (نقط/أيام)" className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs tabular-nums" />
                <input type="number" min={1} max={100} value={voucherForm.count} onChange={(e) => setVoucherForm({ ...voucherForm, count: Number(e.target.value) })} placeholder="الكمية (1-100)" className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs tabular-nums" />
                <input type="text" value={voucherForm.prefix} onChange={(e) => setVoucherForm({ ...voucherForm, prefix: e.target.value })} placeholder="البادئة (YN)" className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
                <input type="number" min={1} value={voucherForm.max_uses} onChange={(e) => setVoucherForm({ ...voucherForm, max_uses: Number(e.target.value) })} placeholder="أقصى استخدام" className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs tabular-nums" />
                <input type="text" value={voucherForm.custom_code} onChange={(e) => setVoucherForm({ ...voucherForm, custom_code: e.target.value })} placeholder="كود مخصص (اختياري)" className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer">توليد الأكواد الآن</button>
            </form>
          </div>

          {/* Active Subscriptions & Vouchers Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="yn-card p-6 space-y-3">
              <h3 className="text-base font-extrabold">الاشتراكات المفعلة والملغاة ({financeData.subscriptions.length})</h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {financeData.subscriptions.map((s) => (
                  <div key={s.id} className="p-3 rounded-2xl yn-subtle flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-extrabold">{s.user_name || `#${s.user_id}`} · {s.title}</p>
                      <p className="text-[11px] text-[#444444]">
                        {s.status === 'active' ? 'مفعل ✓' : 'ملغى ✗'} · {s.target_type} ({s.target_ref})
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {s.status === 'active' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/admin/subscriptions/${s.id}/revoke`, { method: 'POST' });
                            await loadAll();
                            flashNotice('تم إلغاء الاشتراك!');
                          }}
                          className="px-2.5 py-1 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                        >
                          إلغاء الاشتراك
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="yn-card p-6 space-y-3">
              <h3 className="text-base font-extrabold">أكواد الشحن والتفعيل ({financeData.vouchers.length})</h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {financeData.vouchers.map((v) => (
                  <div key={v.id} className="p-3 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold tabular-nums text-[#1A1A1A]" dir="ltr">{v.code}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(v.code);
                            setCopiedCode(v.code);
                            setTimeout(() => setCopiedCode(''), 1500);
                          }}
                          className="text-[#E60000] cursor-pointer"
                        >
                          {copiedCode === v.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-[#444444]">
                        {v.reward_type === 'premium_days' ? `${v.value_amount} يوم بريميوم` : v.reward_type === 'course' ? `كورس: ${v.target_ref}` : `${v.value_amount} نقطة`} · استخدم {v.used_count}/{v.max_uses}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/vouchers/${v.id}/toggle`, { method: 'PUT' });
                          await loadAll();
                        }}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer ${v.is_active ? 'yn-btn-yellow' : 'yn-btn-green'}`}
                      >
                        {v.is_active ? 'تعطيل الكود' : 'تفعيل'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/vouchers/${v.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        className="px-2 py-1 rounded-xl yn-btn-red text-[11px] font-extrabold cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Vodafone Cash & InstaPay Queue */}
          <section className="yn-card-blue p-6 space-y-4">
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#E60000]" /> طلبات VIP اليدوية عبر فودافون كاش (01099026044) وإنستاباي (yallanezaker@instapay) — {pendingReqCount} قيد المراجعة
            </h3>
            {(overview.premiumRequests || []).length === 0 ? (
              <p className="text-xs text-[#444444]">لا توجد طلبات تحويل حالياً.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {overview.premiumRequests.map((reqRow: PremiumRequest) => (
                  <div key={reqRow.id} className="p-4 rounded-2xl yn-subtle space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm">{reqRow.user_name}</span>
                      <span className="font-extrabold text-[#E60000]">
                        {reqRow.payment_method === 'instapay' ? 'إنستاباي' : 'فودافون كاش'} · {reqRow.status}
                      </span>
                    </div>
                    <p className="text-[#444444] tabular-nums">تحويل من: {reqRow.sender_phone} · {reqRow.amount_egp} ج.م</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setPreviewReqId(previewReqId === reqRow.id ? null : reqRow.id)} className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 font-extrabold flex items-center gap-1 cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5" /> {previewReqId === reqRow.id ? 'إخفاء الإيصال' : 'عرض الإيصال'}
                      </button>
                      {reqRow.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/admin/premium-requests/${reqRow.id}/approve`, { method: 'POST' });
                              await loadAll();
                              flashNotice('تم تفعيل البريميوم 30 يوم للطالب!');
                            }}
                            className="px-3 py-1.5 rounded-xl yn-btn-green font-extrabold cursor-pointer"
                          >
                            موافقة وتفعيل
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/admin/premium-requests/${reqRow.id}/reject`, { method: 'POST' });
                              await loadAll();
                            }}
                            className="px-3 py-1.5 rounded-xl yn-btn-red font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> رفض
                          </button>
                        </>
                      )}
                    </div>
                    {previewReqId === reqRow.id && reqRow.screenshot_base64 && (
                      <img src={reqRow.screenshot_base64} alt="إيصال" className="max-h-56 rounded-xl border border-[#111111]/15 object-contain" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 5: GLOBAL PLATFORM SETTINGS, MAINTENANCE & AUDIT LOGS ==================== */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Platform Identity, Colors, Maintenance & Ad Banners */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const resPlat = await apiFetch('/admin/platform-settings', {
                  method: 'PUT',
                  body: JSON.stringify(platForm),
                });
                const resAd = await apiFetch('/admin/ads', {
                  method: 'PUT',
                  body: JSON.stringify(adForm),
                });
                onPlatformUpdated(resPlat.platform);
                if (resAd.ads) onAdsUpdated(resAd.ads);
                await loadAll();
                flashNotice('تم حفظ الهوية والألوان وإعدادات المنصة والبانر بنجاح!');
                playChime(true);
              }}
              className="lg:col-span-7 yn-card p-6 space-y-4"
            >
              <h3 className="text-lg font-extrabold flex items-center gap-2 text-[#1A1A1A]">
                <Palette className="w-5 h-5 text-[#E60000]" /> الإعدادات العامة، الألوان، الشعار، ووضع الصيانة
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">اسم المنصة</label>
                  <input type="text" value={platForm.site_name} onChange={(e) => setPlatForm({ ...platForm, site_name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">رابط الشعار (Logo URL)</label>
                  <input type="text" dir="ltr" value={platForm.logo_url} onChange={(e) => setPlatForm({ ...platForm, logo_url: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { key: 'primary_color', label: 'الأزرق الأساسي' },
                  { key: 'accent_color', label: 'الأصفر' },
                  { key: 'success_color', label: 'الأخضر' },
                  { key: 'danger_color', label: 'الأحمر' },
                  { key: 'canvas_color', label: 'الخلفية' },
                ].map((c) => (
                  <label key={c.key} className="p-2.5 rounded-xl yn-subtle flex flex-col items-center gap-1.5 text-[11px] font-extrabold cursor-pointer">
                    <span>{c.label}</span>
                    <input
                      type="color"
                      value={(platForm as any)[c.key]}
                      onChange={(e) => setPlatForm({ ...platForm, [c.key]: e.target.value })}
                      className="w-10 h-7 rounded cursor-pointer border-0"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">شريط تنبيه علوي بالمنصة (اختياري)</label>
                  <input type="text" value={platForm.announcement_banner} onChange={(e) => setPlatForm({ ...platForm, announcement_banner: e.target.value })} placeholder="مثال: مراجعة ليلة الامتحان تبدأ الساعة 8 مساءً!" className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">رابط تحميل تطبيق الأندرويد المباشر (APK URL)</label>
                  <input type="url" dir="ltr" value={platForm.apk_download_url || ''} onChange={(e) => setPlatForm({ ...platForm, apk_download_url: e.target.value })} placeholder="https://example.com/yalla-nezaker.apk" className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#444444] mb-1">بانر جائزة الشهر لأوائل الجمهورية (الطبقة 1)</label>
                <input type="text" value={platForm.monthly_prize_banner || ''} onChange={(e) => setPlatForm({ ...platForm, monthly_prize_banner: e.target.value })} placeholder="جائزة الشهر الكبرى لأعلى 3 طلاب..." className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
              </div>

              <div className="p-4 rounded-2xl bg-[#E60000]/10 border border-[#FF2E4D] space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-extrabold text-[#E60000]">وضع الصيانة الشامل (يغلق المنصة للجميع عدا الأدمن)</span>
                  <input type="checkbox" checked={platForm.maintenance_mode} onChange={(e) => setPlatForm({ ...platForm, maintenance_mode: e.target.checked })} />
                </label>
                <input type="text" value={platForm.maintenance_message} onChange={(e) => setPlatForm({ ...platForm, maintenance_message: e.target.value })} placeholder="رسالة الصيانة للطلاب" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
              </div>

              <div className="p-4 rounded-2xl yn-subtle space-y-2.5">
                <label className="flex items-center justify-between text-xs font-extrabold cursor-pointer">
                  <span>تفعيل الإعلانات وشبكات الربح للطلاب المجانيين (مخفية لـ VIP)</span>
                  <input type="checkbox" checked={adForm.ads_enabled} onChange={(e) => setAdForm({ ...adForm, ads_enabled: e.target.checked })} />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" value={adForm.banner_title} onChange={(e) => setAdForm({ ...adForm, banner_title: e.target.value })} placeholder="عنوان الإعلان" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="text" value={adForm.banner_subtitle} onChange={(e) => setAdForm({ ...adForm, banner_subtitle: e.target.value })} placeholder="وصف الإعلان" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="text" value={adForm.banner_cta} onChange={(e) => setAdForm({ ...adForm, banner_cta: e.target.value })} placeholder="نص زر الإجراء (CTA)" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input type="url" dir="ltr" value={adForm.sponsor_banner_url} onChange={(e) => setAdForm({ ...adForm, sponsor_banner_url: e.target.value })} placeholder="صورة البانر الراعي (URL)" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                  <input type="url" dir="ltr" value={adForm.sponsor_link} onChange={(e) => setAdForm({ ...adForm, sponsor_link: e.target.value })} placeholder="رابط الراعي (Sponsor Link)" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" dir="ltr" value={adForm.adsense_code} onChange={(e) => setAdForm({ ...adForm, adsense_code: e.target.value })} placeholder="Google AdSense ID / Code" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-mono" />
                  <input type="text" dir="ltr" value={adForm.admob_code} onChange={(e) => setAdForm({ ...adForm, admob_code: e.target.value })} placeholder="AdMob App / Unit ID" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-mono" />
                  <input type="text" dir="ltr" value={adForm.monetag_code} onChange={(e) => setAdForm({ ...adForm, monetag_code: e.target.value })} placeholder="Monetag Zone ID" className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] text-xs font-mono" />
                </div>
              </div>

              <button type="submit" className="w-full py-3 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
                حفظ وتطبيق جميع التغييرات على المنصة فوراً
              </button>
            </form>

            {/* Targeted & Broadcast Notifications */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/admin/notifications/send', {
                  method: 'POST',
                  body: JSON.stringify({
                    targetUserId: notifForm.targetUserId ? Number(notifForm.targetUserId) : null,
                    title: notifForm.title,
                    body: notifForm.body,
                  }),
                });
                setNotifForm({ ...notifForm, title: '', body: '' });
                await loadAll();
                flashNotice('تم إرسال الإشعار بنجاح!');
              }}
              className="lg:col-span-5 yn-card-blue p-6 space-y-3"
            >
              <h3 className="text-lg font-extrabold flex items-center gap-2 text-[#1A1A1A]">
                <Bell className="w-5 h-5 text-[#E60000]" /> إرسال إشعارات عامة أو خاصة لطالب محدد
              </h3>
              <select
                value={notifForm.targetUserId}
                onChange={(e) => setNotifForm({ ...notifForm, targetUserId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs font-bold"
              >
                <option value="">إشعار جماعي لجميع الطلاب والمستخدمين</option>
                {users.map((u) => <option key={u.id} value={String(u.id)}>خاص إلى: {u.name} ({u.phone})</option>)}
              </select>
              <input type="text" required value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="عنوان الإشعار" className="w-full px-3 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
              <textarea rows={3} required value={notifForm.body} onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })} placeholder="نص الرسالة..." className="w-full px-3 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
              <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
                <Send className="w-4 h-4" /> إرسال الإشعار الآن
              </button>
            </form>
          </div>

          {/* Audit Logs */}
          <section className="yn-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#E60000]" /> سجل الأنشطة والرقابة الشامل (Audit Logs)
              </h3>
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="فلترة السجل..."
                className="px-3.5 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs w-full sm:w-64"
              />
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredLogs.map((l) => (
                <div key={l.id} className="p-3 rounded-2xl yn-subtle flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-extrabold text-[#1A1A1A]">{l.action}</span>
                    <span className="mx-1.5 text-[#E60000] font-bold">· {l.actor_name}</span>
                    <p className="text-[#444444]">{l.details}</p>
                  </div>
                  <span className="text-[10px] font-bold text-[#444444] tabular-nums" dir="ltr">
                    {new Date(l.created_at).toLocaleString('ar-EG')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== MODAL: FULL EDIT USER & PASSWORD RESET/DELETE ==================== */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-[#111111]/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditUser} className="max-w-lg w-full yn-card p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1A1A1A]">تعديل شامل لحساب: {editingUser.name}</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="text-xs font-extrabold text-[#444444] cursor-pointer">إغلاق</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">الاسم</label>
                <input type="text" required value={editUserForm.name} onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15" />
              </div>
              <div>
                <label className="block font-bold mb-1">رقم الهاتف</label>
                <input type="tel" dir="ltr" required value={editUserForm.phone} onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 tabular-nums" />
              </div>
              <div>
                <label className="block font-bold mb-1">البريد الإلكتروني</label>
                <input type="email" dir="ltr" value={editUserForm.email} onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15" />
              </div>
              <div>
                <label className="block font-bold mb-1">الدور / الصلاحية</label>
                <select value={editUserForm.role} onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value as UserRole })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 font-bold">
                  <option value="student">طالب</option>
                  <option value="teacher">مدرس</option>
                  <option value="sub_admin">مشرف (Sub-Admin)</option>
                  <option value="admin">سوبر أدمن</option>
                  <option value="parent">ولي أمر</option>
                  <option value="advertiser">معلن</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">الشعبة الدراسية</label>
                <select
                  value={editUserForm.track}
                  onChange={(e) => {
                    const t = e.target.value as TrackId;
                    setEditUserForm({ ...editUserForm, track: t, elective_subject: getTrackConfig(t).electiveOptions[0].name });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 font-bold"
                >
                  {TRACK_LIST.map((t) => <option key={t.id} value={t.id}>{t.nameAr}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">المادة الاختيارية</label>
                <select value={editUserForm.elective_subject} onChange={(e) => setEditUserForm({ ...editUserForm, elective_subject: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 font-bold">
                  {getTrackConfig(editUserForm.track).electiveOptions.map((o) => <option key={o.id} value={o.name}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">النقاط / العملات</label>
                <input type="number" value={editUserForm.coins} onChange={(e) => setEditUserForm({ ...editUserForm, coins: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 tabular-nums" />
              </div>
              <div>
                <label className="block font-bold mb-1">الأشجار المكتملة</label>
                <input type="number" value={editUserForm.trees_completed} onChange={(e) => setEditUserForm({ ...editUserForm, trees_completed: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 tabular-nums" />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2 text-xs">
              <label className="block font-extrabold">تعيين كلمة مرور جديدة (اتركه فارغاً للإبقاء على الحالية)</label>
              <div className="flex gap-2">
                <input type="text" value={editUserForm.newPassword} onChange={(e) => setEditUserForm({ ...editUserForm, newPassword: e.target.value })} placeholder="كلمة مرور جديدة..." className="flex-1 px-3 py-2 rounded-xl bg-[#FFFFFF]" />
                <button type="button" onClick={() => handleClearPassword(editingUser.id)} className="px-3 py-2 rounded-xl yn-btn-red font-extrabold cursor-pointer">
                  حذف كلمة المرور نهائياً
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
              <input type="checkbox" checked={editUserForm.is_premium} onChange={(e) => setEditUserForm({ ...editUserForm, is_premium: e.target.checked })} />
              <span>تفعيل باقة البريميوم GOLD لهذا الحساب</span>
            </label>

            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">حفظ كل التعديلات</button>
              <button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2.5 rounded-xl yn-subtle text-xs font-extrabold cursor-pointer">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT ATTEMPT SCORE ==================== */}
      {editingAttempt && (
        <div className="fixed inset-0 z-50 bg-[#111111]/70 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch(`/admin/attempts/${editingAttempt.id}`, {
                method: 'PUT',
                body: JSON.stringify(attemptScoreForm),
              });
              setEditingAttempt(null);
              await loadAll();
              flashNotice('تم تحديث درجة الطالب يدوياً!');
            }}
            className="max-w-md w-full yn-card p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold">تعديل درجة الطالب: {editingAttempt.student_name}</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">الدرجة المحققة</label>
                <input type="number" value={attemptScoreForm.score} onChange={(e) => setAttemptScoreForm({ ...attemptScoreForm, score: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 tabular-nums" />
              </div>
              <div>
                <label className="block font-bold mb-1">الدرجة النهائية (من)</label>
                <input type="number" min={1} value={attemptScoreForm.total} onChange={(e) => setAttemptScoreForm({ ...attemptScoreForm, total: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 tabular-nums" />
              </div>
            </div>
            <input type="text" value={attemptScoreForm.admin_note} onChange={(e) => setAttemptScoreForm({ ...attemptScoreForm, admin_note: e.target.value })} placeholder="سبب التعديل / ملاحظة..." className="w-full px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#111111]/15 text-xs" />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">حفظ الدرجة</button>
              <button type="button" onClick={() => setEditingAttempt(null)} className="px-4 py-2.5 rounded-xl yn-subtle text-xs font-extrabold cursor-pointer">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: IN-UI CONFIRMATION (NO window.confirm) ==================== */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-[#111111]/75 flex items-center justify-center p-4">
          <div className="max-w-sm w-full yn-card p-6 space-y-4 text-center">
            <AlertTriangle className="w-10 h-10 text-[#E60000] mx-auto" />
            <h3 className="text-base font-extrabold text-[#1A1A1A]">{confirmAction.title}</h3>
            <p className="text-xs text-[#444444] leading-relaxed">{confirmAction.body}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  await fn();
                }}
                className="flex-1 py-2.5 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl yn-subtle text-xs font-extrabold cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
