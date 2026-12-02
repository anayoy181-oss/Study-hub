import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Ban,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogIn,
  MessageSquareHeart,
  Palette,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Star,
  Ticket,
  Trash2,
  Trees,
  Unlock,
  UserPlus,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdSettings,
  AdminUserRow,
  AuditLogRow,
  ContentLessonItem,
  ExamAttemptRow,
  ExamItem,
  LibraryPostItem,
  PlatformConfig,
  PremiumRequest,
  SubscriptionRow,
  TrackId,
  UserProfile,
  UserRole,
  VideoSummaryItem,
  VoucherCodeRow,
} from '../types';
import { ALL_VALID_SUBJECT_NAMES, TRACK_LIST, getTrackConfig } from '../constants/tracks';
import { apiFetch, getToken, setAdminRestoreToken, setToken } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { StudyHubLogo } from './StudyHubLogo';

interface SupportTicketAdminRow {
  id: number;
  user_id: number;
  user_name?: string;
  user_phone?: string;
  category: string;
  rating: number;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

const INPUT_CLS =
  'w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] text-[var(--sh-text)] placeholder:text-[var(--sh-muted)] border border-[var(--sh-border)] text-xs font-medium outline-none focus:border-[#6D28D9] dark:focus:border-[#A3E635] transition';

const SELECT_CLS =
  'w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] text-[var(--sh-text)] border border-[var(--sh-border)] text-xs font-bold outline-none focus:border-[#6D28D9] dark:focus:border-[#A3E635] transition';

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
  const [showPass, setShowPass] = useState(false);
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
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          password,
        }),
      });
      setToken(res.token);
      playChime(true);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'تعذر إنشاء حساب الأدمن');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8F7FF] dark:bg-[#0F0F1A] text-[#1A1625] dark:text-[#F5F3FF] flex items-center justify-center p-4 transition-colors"
      dir="rtl"
    >
      <div className="max-w-md w-full sh-card p-6 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <StudyHubLogo size="sm" />
          <button
            type="button"
            onClick={onBack}
            className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold text-[var(--sh-muted)] hover:text-[#6D28D9] dark:hover:text-[#A3E635] flex items-center gap-1 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع</span>
          </button>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <div className="w-11 h-11 rounded-2xl bg-[#6D28D9] text-[#F5F3FF] flex items-center justify-center shrink-0 shadow-md">
            <KeyRound className="w-5 h-5 text-[#A3E635]" />
          </div>
          <div>
            <h1 className="font-display text-lg font-extrabold">إعداد السوبر أدمن الأول</h1>
            <p className="text-xs text-[var(--sh-muted)]">تعمل لمرة واحدة فقط وتُقفل تلقائياً لحماية المنصة</p>
          </div>
        </div>

        {isSetupDone ? (
          <div className="p-5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-center space-y-3">
            <Lock className="w-8 h-8 text-[#6D28D9] dark:text-[#A3E635] mx-auto" />
            <h2 className="font-display text-base font-extrabold">تم إنشاء حساب الأدمن بالفعل</h2>
            <p className="text-xs text-[var(--sh-muted)] leading-relaxed">
              صفحة الإعداد مغلقة للأمان. يمكنك تسجيل الدخول مباشرة بحساب الأدمن الخاص بك.
            </p>
            <button
              type="button"
              onClick={onGoLogin}
              className="w-full py-2.5 btn-3d btn-3d-primary text-xs font-extrabold"
            >
              الذهاب إلى دخول الأدمن
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetup} className="space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-bold text-[#DC2626] dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--sh-muted)] block">اسم الأدمن بالكامل</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="إدارة StudyHub"
                className={INPUT_CLS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--sh-muted)] block">رقم الموبايل</label>
              <input
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01000000000"
                className={`${INPUT_CLS} tabular-nums`}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--sh-muted)] block">البريد الإلكتروني</label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@studyhub.eg"
                className={INPUT_CLS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[var(--sh-muted)] block">كلمة المرور (8 أحرف فأكثر)</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="كلمة مرور قوية"
                  className={`${INPUT_CLS} pl-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="btn-icon-sm absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--sh-muted)] cursor-pointer"
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 btn-3d btn-3d-primary text-sm font-extrabold"
            >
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
}> = ({ isSetupDone = true, onSuccess, onBack, onGoSetup }) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setError('');
    setLoading(true);
    try {
      const cleanId = identifier.trim() || 'admin';
      const res = await apiFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: cleanId, phone: cleanId, password }),
      });
      setToken(res.token);
      playChime(true);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'بيانات الأدمن غير صحيحة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8F7FF] dark:bg-[#0F0F1A] text-[#1A1625] dark:text-[#F5F3FF] flex items-center justify-center p-4 transition-colors"
      dir="rtl"
    >
      <form onSubmit={handleLogin} className="max-w-md w-full sh-card p-6 sm:p-7 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <StudyHubLogo size="sm" />
          <button
            type="button"
            onClick={onBack}
            className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold text-[var(--sh-muted)] hover:text-[#6D28D9] dark:hover:text-[#A3E635] flex items-center gap-1 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع</span>
          </button>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <div className="w-10 h-10 rounded-xl bg-[#6D28D9]/15 border border-[#6D28D9]/30 text-[#6D28D9] dark:text-[#A3E635] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-extrabold">دخول الإدارة والسوبر أدمن</h1>
            <p className="text-[11px] text-[var(--sh-muted)]">لوحة تحكم StudyHub الكاملة — آمنة ومشفرة</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-[#DC2626] dark:text-red-300 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--sh-muted)]">
              معرّف الأدمن (admin أو الهاتف أو البريد)
            </label>
            {identifier && (
              <button
                type="button"
                onClick={() => setIdentifier('')}
                className="btn-icon-sm text-[11px] font-bold text-[#6D28D9] dark:text-[#A3E635] hover:underline cursor-pointer"
              >
                مسح
              </button>
            )}
          </div>
          <input
            type="text"
            dir="ltr"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="admin أو admin@studyhub.eg أو 01000000000"
            className={INPUT_CLS}
          />
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[10px] font-bold text-[var(--sh-muted)]">اختيار سريع:</span>
            {['admin', 'admin@studyhub.eg', '01000000000'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playSoftClick();
                  setIdentifier(preset);
                }}
                className={`btn-icon-sm px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer transition ${
                  identifier === preset
                    ? 'bg-[#6D28D9] text-[#F5F3FF] border-[#6D28D9]'
                    : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] border-[var(--sh-border)] hover:border-[#6D28D9]'
                }`}
                dir="ltr"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--sh-muted)] block">كلمة مرور الأدمن</label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة مرور لوحة التحكم"
              className={`${INPUT_CLS} pl-10`}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="btn-icon-sm absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--sh-muted)] cursor-pointer"
              aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 btn-3d btn-3d-primary text-sm font-extrabold"
        >
          {loading ? 'جاري التحقق والدخول...' : 'دخول لوحة التحكم المطلقة'}
        </button>

        {!isSetupDone && onGoSetup && (
          <div className="pt-2 border-t border-[var(--sh-border)] text-center">
            <button
              type="button"
              onClick={onGoSetup}
              className="btn-icon-sm text-xs font-bold text-[#6D28D9] dark:text-[#A3E635] hover:underline cursor-pointer"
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
  const [tickets, setTickets] = useState<SupportTicketAdminRow[]>([]);

  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    body: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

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
    'teachers' | 'library' | 'video_summaries' | 'lessons' | 'courses' | 'summaries' | 'books'
  >('teachers');
  const [newTeacher, setNewTeacher] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    track: 'engineering' as TrackId,
  });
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
    author_name: 'فريق StudyHub',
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
    teacher_name: 'أستاذ StudyHub',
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
    prefix: 'SH',
    reward_type: 'coins' as 'coins' | 'premium_days' | 'course',
    value_amount: 200,
    target_ref: 'باقة نقاط',
    max_uses: 1,
    custom_code: '',
  });
  const [copiedCode, setCopiedCode] = useState('');

  // TAB 5 State: Global Platform Settings, Notifications, Feedback & Logs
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
    setTimeout(() => setNotice(''), 4200);
  };

  const flashError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 5200);
  };

  const runAction = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err: any) {
      flashError(err?.message || 'حدث خطأ أثناء تنفيذ العملية');
    }
  };

  const loadAll = async () => {
    setRefreshing(true);
    try {
      const [ovRes, uRes, cRes, eRes, fRes, lRes, libRes, vidRes, fbRes] = await Promise.all([
        apiFetch('/admin/overview'),
        apiFetch('/admin/users'),
        apiFetch('/admin/content'),
        apiFetch('/admin/exams'),
        apiFetch('/admin/finance'),
        apiFetch('/admin/logs'),
        apiFetch('/library/posts').catch(() => ({ posts: [] })),
        apiFetch('/videos/summaries').catch(() => ({ videos: [] })),
        apiFetch('/admin/feedback').catch(() => ({ tickets: [] })),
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
      setTickets(fbRes.tickets || []);
    } catch (err: any) {
      flashError(err?.message || 'تعذر تحميل بيانات لوحة الإدارة');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setPlatForm(platform);
  }, [platform]);

  if (!overview) {
    return (
      <div className="sh-card p-10 text-center space-y-3">
        <div className="w-10 h-10 mx-auto rounded-2xl bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635] flex items-center justify-center animate-pulse">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <p className="text-sm font-extrabold">جاري تحميل مركز القيادة المطلقة (StudyHub Admin)...</p>
        {errorMsg && <p className="text-xs font-bold text-[#DC2626]">{errorMsg}</p>}
      </div>
    );
  }

  // ==================== HANDLERS ====================
  const handleImpersonate = async (target: AdminUserRow) => {
    playSoftClick();
    await runAction(async () => {
      const currentAdminToken = getToken();
      const res = await apiFetch(`/admin/users/${target.id}/impersonate`, { method: 'POST' });
      if (currentAdminToken) setAdminRestoreToken(currentAdminToken);
      setToken(res.token);
      playChime(true);
      onImpersonate(res.user);
    });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    await runAction(async () => {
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
    });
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
    await runAction(async () => {
      await apiFetch(`/admin/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify(editUserForm),
      });
      setEditingUser(null);
      await loadAll();
      flashNotice('تم حفظ تعديلات الحساب بنجاح!');
    });
  };

  const handleClearPassword = async (uid: number) => {
    await runAction(async () => {
      await apiFetch(`/admin/users/${uid}`, {
        method: 'PUT',
        body: JSON.stringify({ clearPassword: true }),
      });
      setEditingUser(null);
      await loadAll();
      flashNotice('تم حذف كلمة المرور الحالية للحساب بنجاح!');
    });
  };

  const handleDeleteUser = (u: AdminUserRow) => {
    setConfirmAction({
      title: `حذف حساب "${u.name}" نهائياً`,
      body: 'سيتم حذف هذا الحساب وكافة بياناته ونتائجه من قاعدة البيانات نهائياً ولا يمكن التراجع.',
      onConfirm: async () => {
        await runAction(async () => {
          await apiFetch(`/admin/users/${u.id}`, { method: 'DELETE' });
          await loadAll();
          flashNotice('تم حذف الحساب نهائياً من النظام!');
        });
      },
    });
  };

  const handleReorderLesson = async (idx: number, dir: -1 | 1) => {
    const list = [...contentData.lessons];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
    await runAction(async () => {
      await apiFetch('/admin/lessons/reorder', {
        method: 'POST',
        body: JSON.stringify({ orderedIds: list.map((l) => l.id) }),
      });
      await loadAll();
      flashNotice('تم تحديث ترتيب الدروس!');
    });
  };

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.phone.includes(q) ||
      (u.email || '').toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  const selectedExam = examsData.exams.find((ex) => ex.id === selectedExamId) || examsData.exams[0] || null;
  const filteredLogs = logs.filter((l) => {
    const q = logSearch.trim().toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.actor_name.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q)
    );
  });

  const pendingReqCount = (overview.premiumRequests || []).filter((r: PremiumRequest) => r.status === 'pending').length;
  const openTicketsCount = tickets.filter((t) => t.status === 'open').length;

  return (
    <div className="space-y-6">
      {/* GOD MODE HEADER & KPIs */}
      <section className="sh-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#6D28D9] text-[#F5F3FF] flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-7 h-7 text-[#A3E635]" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold">
                لوحة تحكم الإدارة — StudyHub Admin
              </h2>
              <p className="text-xs sm:text-sm text-[var(--sh-muted)]">
                تحكم مطلق في الحسابات، الدخول المباشر (Login As)، المناهج، الامتحانات، الدرجات، الأكواد، وتذاكر الطلاب.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={refreshing}
              className="btn-3d btn-3d-ghost px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-4 h-4 text-[#6D28D9] dark:text-[#A3E635] ${refreshing ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
            <button
              type="button"
              onClick={() =>
                runAction(async () => {
                  const nextMode = !platForm.maintenance_mode;
                  const res = await apiFetch('/admin/platform-settings', {
                    method: 'PUT',
                    body: JSON.stringify({ maintenance_mode: nextMode }),
                  });
                  onPlatformUpdated(res.platform);
                  await loadAll();
                  flashNotice(
                    nextMode
                      ? 'تم تفعيل وضع الصيانة — المنصة مغلقة لغير الإدارة!'
                      : 'تم إيقاف وضع الصيانة — المنصة مفتوحة للجميع!'
                  );
                })
              }
              className={`btn-3d px-4 py-2 text-xs font-extrabold flex items-center gap-2 ${
                platForm.maintenance_mode ? 'btn-3d-emerald' : 'btn-3d-primary'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>{platForm.maintenance_mode ? 'وضع الصيانة مفعّل (اضغط للفتح)' : 'تفعيل وضع الصيانة'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'إجمالي الحسابات', value: users.length, icon: Users },
            { label: 'الطلاب', value: overview.totalStudents, icon: Users },
            { label: 'الأشجار المزروعة', value: overview.totalTrees, icon: Trees },
            { label: 'الدروس والكورسات', value: contentData.lessons.length + contentData.courses.length, icon: BookOpen },
            { label: 'الامتحانات', value: examsData.exams.length, icon: ClipboardList },
            { label: 'طلبات VIP / تذاكر', value: `${pendingReqCount} / ${openTicketsCount}`, icon: Crown },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] font-bold text-[var(--sh-muted)] block">{k.label}</span>
                  <span className="text-lg font-extrabold tabular-nums">{k.value}</span>
                </div>
                <Icon className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635] shrink-0" />
              </div>
            );
          })}
        </div>
      </section>

      {notice && (
        <div className="p-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice('')} className="btn-icon-sm cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-2xl border border-red-500/35 bg-red-500/10 text-[#DC2626] dark:text-red-300 text-xs font-extrabold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg('')} className="btn-icon-sm cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 5 MAIN GOD MODE TABS */}
      <nav className="sh-card p-2.5 flex flex-wrap gap-2">
        {[
          { id: 'users', label: '1. الحسابات والدخول المباشر', icon: Users },
          { id: 'content', label: '2. المدرسين والمحتوى والترتيب', icon: BookOpen },
          { id: 'exams', label: '3. الامتحانات وبنك الأسئلة والدرجات', icon: ClipboardList },
          { id: 'finance', label: '4. الاشتراكات والأكواد والمالية', icon: Ticket },
          { id: 'settings', label: `5. الإعدادات والتذاكر والسجلات${openTicketsCount > 0 ? ` (${openTicketsCount})` : ''}`, icon: Wrench },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playSoftClick();
                setActiveTab(t.id as AdminTab);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                active
                  ? 'bg-[#6D28D9] text-[#F5F3FF] shadow-md'
                  : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] hover:text-[var(--sh-text)] border border-[var(--sh-border)]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#A3E635]' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== TAB 1: USERS & IMPERSONATION ==================== */}
      {activeTab === 'users' && (
        <section className="sh-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold">التحكم المطلق في الحسابات (طلاب، مدرسين، مشرفين، أولياء أمور)</h3>
              <p className="text-xs text-[var(--sh-muted)]">
                دخول مباشر لأي حساب بضغطة، تعديل كامل للبيانات أو كلمة المرور، ترقية/تنزيل الأدوار، تجميد، أو حذف نهائي.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateUser(!showCreateUser)}
              className="btn-3d btn-3d-lime px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب جديد مفعل فوراً (بدون OTP)</span>
            </button>
          </div>

          {showCreateUser && (
            <form
              onSubmit={handleCreateUser}
              className="p-5 rounded-2xl bg-[var(--sh-elevated)] border border-[#6D28D9]/35 space-y-3"
            >
              <h4 className="text-sm font-extrabold">إنشاء وتفعيل حساب يدوي فوري</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  placeholder="الاسم الكامل"
                  className={INPUT_CLS}
                />
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={newUserForm.phone}
                  onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                  placeholder="رقم الهاتف (01xxxxxxxxx)"
                  className={`${INPUT_CLS} tabular-nums`}
                />
                <input
                  type="email"
                  dir="ltr"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  placeholder="البريد الإلكتروني (اختياري)"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  placeholder="كلمة المرور (افتراضي 123456)"
                  className={INPUT_CLS}
                />
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })}
                  className={SELECT_CLS}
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
                  className={SELECT_CLS}
                >
                  {TRACK_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameAr}
                    </option>
                  ))}
                </select>
                <select
                  value={newUserForm.elective_subject}
                  onChange={(e) => setNewUserForm({ ...newUserForm, elective_subject: e.target.value })}
                  className={SELECT_CLS}
                >
                  {getTrackConfig(newUserForm.track).electiveOptions.map((o) => (
                    <option key={o.id} value={o.name}>
                      {o.name}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newUserForm.is_premium}
                    onChange={(e) => setNewUserForm({ ...newUserForm, is_premium: e.target.checked })}
                  />
                  <span>تفعيل بريميوم GOLD</span>
                </label>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold">
                  إنشاء وتفعيل فوري
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateUser(false)}
                  className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold"
                >
                  إلغاء
                </button>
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
                { id: 'advertiser', label: 'معلنين' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRoleFilter(r.id)}
                  className={`btn-icon-sm px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                    roleFilter === r.id
                      ? 'bg-[#A3E635] text-[#1A1625] shadow-sm'
                      : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] border border-[var(--sh-border)]'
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
              className="px-3.5 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs w-full sm:w-64 outline-none focus:border-[#6D28D9]"
            />
          </div>

          {/* Users Table / Cards */}
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
            {filteredUsers.map((u) => {
              const t = getTrackConfig(u.track);
              return (
                <div
                  key={u.id}
                  className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-[220px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-sm">{u.name}</span>
                      <span className="px-2 py-0.5 rounded-lg bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-[10px] font-extrabold">
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                      {Boolean(u.is_premium) && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#F59E0B] text-[#1A1625] text-[10px] font-extrabold">
                          GOLD
                        </span>
                      )}
                      {Boolean(u.is_banned) && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#DC2626] text-white text-[10px] font-extrabold">
                          مجمد / محظور
                        </span>
                      )}
                      {!u.has_password && (
                        <span className="px-2 py-0.5 rounded-lg bg-red-500/15 text-[#DC2626] dark:text-red-300 text-[10px] font-extrabold">
                          بدون كلمة مرور
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--sh-muted)] tabular-nums">
                      #{u.id} · {u.phone} {u.email ? `· ${u.email}` : ''} · {t.shortLabel} (
                      {u.elective_subject.split(' - ')[0]}) · {u.coins} نقطة · {u.trees_completed} شجرة
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleImpersonate(u)}
                      className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#6D28D9] text-[#F5F3FF] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                      title="الدخول المباشر بحسابه بدون باسورد"
                    >
                      <LogIn className="w-3.5 h-3.5 text-[#A3E635]" />
                      <span>دخول مباشر كـ {u.name.split(' ')[0]}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل شامل</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/admin/users/${u.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ is_banned: !Boolean(u.is_banned) }),
                          });
                          await loadAll();
                          flashNotice(u.is_banned ? `تم فك تجميد ${u.name}` : `تم تجميد/حظر ${u.name}`);
                        })
                      }
                      className={`btn-icon-sm px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                        u.is_banned
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[var(--sh-surface-solid)] border border-[#DC2626]/50 text-[#DC2626]'
                      }`}
                    >
                      {u.is_banned ? <Unlock className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                      <span>{u.is_banned ? 'فك التجميد' : 'تجميد'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteUser(u)}
                      className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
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
        <section className="sh-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold">إدارة المدرسين والمحتوى التعليمي الكامل (CMS)</h3>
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
                  className={`btn-icon-sm px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                    contentSubTab === st.id
                      ? 'bg-[#6D28D9] text-[#F5F3FF]'
                      : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] border border-[var(--sh-border)]'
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/teachers', { method: 'POST', body: JSON.stringify(newTeacher) });
                    setNewTeacher({ name: '', phone: '', email: '', password: '', track: 'engineering' });
                    await loadAll();
                    flashNotice('تمت إضافة المدرس وتفعيل حسابه فوراً!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-center"
              >
                <input
                  type="text"
                  required
                  value={newTeacher.name}
                  onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
                  placeholder="اسم المدرس"
                  className={INPUT_CLS}
                />
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={newTeacher.phone}
                  onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })}
                  placeholder="الموبايل"
                  className={`${INPUT_CLS} tabular-nums`}
                />
                <input
                  type="email"
                  dir="ltr"
                  value={newTeacher.email}
                  onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                  placeholder="البريد"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={newTeacher.password}
                  onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })}
                  placeholder="باسورد (افتراضي 123456)"
                  className={INPUT_CLS}
                />
                <select
                  value={newTeacher.track}
                  onChange={(e) => setNewTeacher({ ...newTeacher, track: e.target.value as TrackId })}
                  className={SELECT_CLS}
                >
                  {TRACK_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.shortLabel}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-3d btn-3d-primary py-2 text-xs font-extrabold">
                  + إضافة مدرس
                </button>
              </form>

              <div className="space-y-2.5">
                {contentData.teachers.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm">{t.name}</span>
                        {Boolean(t.is_content_hidden) && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#DC2626] text-white text-[10px] font-extrabold">
                            محتواه مخفي
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--sh-muted)] tabular-nums">
                        {t.phone} · {t.email || 'بدون إيميل'} · {getTrackConfig(t.track).nameAr}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/teachers/${t.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ is_content_hidden: !Boolean(t.is_content_hidden) }),
                            });
                            await loadAll();
                            flashNotice(
                              t.is_content_hidden
                                ? 'تم إظهار محتوى المدرس للطلاب'
                                : 'تم إخفاء كل محتوى المدرس عن الطلاب'
                            );
                          })
                        }
                        className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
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
                              await runAction(async () => {
                                await apiFetch(`/admin/teachers/${t.id}`, { method: 'DELETE' });
                                await loadAll();
                                flashNotice('تم حذف المدرس ومحتواه!');
                              });
                            },
                          })
                        }
                        className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#DC2626] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف نهائي</span>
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/lessons', { method: 'POST', body: JSON.stringify(newLesson) });
                    setNewLesson({
                      ...newLesson,
                      title: '',
                      description: '',
                      video_url: '',
                      pdf_url: '',
                      notes_text: '',
                    });
                    await loadAll();
                    flashNotice('تمت إضافة الدرس بنجاح وسيظهر للطلاب!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-3"
              >
                <h4 className="text-sm font-extrabold">إضافة درس / وحدة / فيديو / ملف PDF جديد</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <select
                    value={newLesson.track}
                    onChange={(e) => setNewLesson({ ...newLesson, track: e.target.value })}
                    className={SELECT_CLS}
                  >
                    <option value="all">كل الشعب (المواد الثابتة)</option>
                    {TRACK_LIST.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameAr}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newLesson.subject}
                    onChange={(e) => setNewLesson({ ...newLesson, subject: e.target.value })}
                    className={SELECT_CLS}
                  >
                    {ALL_VALID_SUBJECT_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={newLesson.unit_title}
                    onChange={(e) => setNewLesson({ ...newLesson, unit_title: e.target.value })}
                    placeholder="اسم الوحدة"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    required
                    value={newLesson.title}
                    onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                    placeholder="عنوان الدرس"
                    className={INPUT_CLS}
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={newLesson.video_url}
                    onChange={(e) => setNewLesson({ ...newLesson, video_url: e.target.value })}
                    placeholder="رابط الفيديو (YouTube / MP4)"
                    className={INPUT_CLS}
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={newLesson.pdf_url}
                    onChange={(e) => setNewLesson({ ...newLesson, pdf_url: e.target.value })}
                    placeholder="رابط ملف PDF / المذكرة"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={newLesson.teacher_name}
                    onChange={(e) => setNewLesson({ ...newLesson, teacher_name: e.target.value })}
                    placeholder="اسم المدرس"
                    className={INPUT_CLS}
                  />
                  <div className="flex items-center gap-2 bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] px-3 py-2 rounded-xl">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newLesson.is_free}
                        onChange={(e) => setNewLesson({ ...newLesson, is_free: e.target.checked })}
                      />
                      <span>مجاني</span>
                    </label>
                    {!newLesson.is_free && (
                      <input
                        type="number"
                        value={newLesson.price_points}
                        onChange={(e) => setNewLesson({ ...newLesson, price_points: Number(e.target.value) })}
                        className="w-16 px-2 py-1 rounded bg-[var(--sh-elevated)] text-xs tabular-nums"
                      />
                    )}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={newLesson.notes_text}
                  onChange={(e) => setNewLesson({ ...newLesson, notes_text: e.target.value })}
                  placeholder="ملاحظات أو ملخص الدرس..."
                  className={INPUT_CLS}
                />
                <button type="submit" className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold">
                  + نشر الدرس فوراً
                </button>
              </form>

              <div className="space-y-2.5">
                {contentData.lessons.map((l, idx) => (
                  <div
                    key={l.id}
                    className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-[#A3E635] text-[#1A1625] text-[10px] font-extrabold">
                          #{idx + 1}
                        </span>
                        <span className="font-extrabold text-sm">{l.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                            l.is_free ? 'bg-[#10B981] text-white' : 'bg-[#DC2626] text-white'
                          }`}
                        >
                          {l.is_free ? 'مجاني' : `مدفوع (${l.price_points} نقطة)`}
                        </span>
                        {Boolean(l.is_hidden) && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#1A1625] text-white text-[10px] font-extrabold">
                            مخفي
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {l.subject} · {l.unit_title} · {l.teacher_name} {l.video_url ? '· 🎥 فيديو' : ''}{' '}
                        {l.pdf_url ? '· 📄 PDF' : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleReorderLesson(idx, -1)}
                        className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] cursor-pointer"
                        title="نقل لأعلى"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReorderLesson(idx, 1)}
                        className="btn-icon-sm p-1.5 rounded-lg bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] cursor-pointer"
                        title="نقل لأسفل"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/lessons/${l.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ is_free: !Boolean(l.is_free), price_points: 50 }),
                            });
                            await loadAll();
                            flashNotice('تم تغيير تسعير الدرس!');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold cursor-pointer"
                      >
                        {l.is_free ? 'تحويل لمدفوع' : 'جعله مجاني'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/lessons/${l.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ is_hidden: !Boolean(l.is_hidden) }),
                            });
                            await loadAll();
                            flashNotice(l.is_hidden ? 'تم إظهار الدرس للطلاب' : 'تم إخفاء الدرس');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-[11px] font-extrabold cursor-pointer"
                      >
                        {l.is_hidden ? 'إظهار' : 'إخفاء'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/lessons/${l.id}`, { method: 'DELETE' });
                            await loadAll();
                            flashNotice('تم حذف الدرس!');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/courses', { method: 'POST', body: JSON.stringify(newCourse) });
                    setNewCourse({ ...newCourse, title: '', description: '' });
                    await loadAll();
                    flashNotice('تمت إضافة الكورس!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              >
                <input
                  type="text"
                  required
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  placeholder="اسم الكورس"
                  className={INPUT_CLS}
                />
                <select
                  value={newCourse.subject}
                  onChange={(e) => setNewCourse({ ...newCourse, subject: e.target.value })}
                  className={SELECT_CLS}
                >
                  {ALL_VALID_SUBJECT_NAMES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newCourse.teacher_name}
                  onChange={(e) => setNewCourse({ ...newCourse, teacher_name: e.target.value })}
                  placeholder="المدرس"
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  value={newCourse.description}
                  onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                  placeholder="الوصف"
                  className={`${INPUT_CLS} sm:col-span-2`}
                />
                <button type="submit" className="btn-3d btn-3d-primary py-2 text-xs font-extrabold">
                  + إضافة كورس
                </button>
              </form>
              <div className="space-y-2">
                {contentData.courses.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-extrabold">
                        {c.title} ·{' '}
                        <span className="text-[#6D28D9] dark:text-[#A3E635]">
                          {c.is_free ? 'مجاني' : `مدفوع (${c.price_points} نقطة)`}
                        </span>
                      </p>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {c.subject} · {c.teacher_name}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/courses/${c.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ is_free: !Boolean(c.is_free), price_points: 100 }),
                            });
                            await loadAll();
                            flashNotice('تم تحديث حالة الكورس!');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold cursor-pointer"
                      >
                        {c.is_free ? 'تحويل لمدفوع' : 'جعله مجاني'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/courses/${c.id}`, { method: 'DELETE' });
                            await loadAll();
                            flashNotice('تم حذف الكورس!');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/summaries', { method: 'POST', body: JSON.stringify(newSummary) });
                    setNewSummary({ ...newSummary, title: '', summary_text: '', pdf_url: '' });
                    await loadAll();
                    flashNotice('تمت إضافة المذكرة / الملخص!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newSummary.title}
                    onChange={(e) => setNewSummary({ ...newSummary, title: e.target.value })}
                    placeholder="عنوان المذكرة / الملخص"
                    className={INPUT_CLS}
                  />
                  <select
                    value={newSummary.subject}
                    onChange={(e) => setNewSummary({ ...newSummary, subject: e.target.value })}
                    className={SELECT_CLS}
                  >
                    {ALL_VALID_SUBJECT_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="url"
                    dir="ltr"
                    value={newSummary.pdf_url}
                    onChange={(e) => setNewSummary({ ...newSummary, pdf_url: e.target.value })}
                    placeholder="رابط PDF (اختياري)"
                    className={INPUT_CLS}
                  />
                  <input
                    type="number"
                    value={newSummary.price_points}
                    onChange={(e) => setNewSummary({ ...newSummary, price_points: Number(e.target.value) })}
                    placeholder="السعر بالنقط (0 مجاني)"
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={newSummary.summary_text}
                  onChange={(e) => setNewSummary({ ...newSummary, summary_text: e.target.value })}
                  placeholder="محتوى الملخص..."
                  className={INPUT_CLS}
                />
                <button type="submit" className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold">
                  + إضافة ملخص
                </button>
              </form>
              <div className="space-y-2">
                {contentData.summaries.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-extrabold">{s.title}</p>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {s.subject} · {s.teacher_name} · {s.price_points > 0 ? `${s.price_points} نقطة` : 'مجاني'}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/summaries/${s.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ is_hidden: !Boolean(s.is_hidden) }),
                            });
                            await loadAll();
                            flashNotice(s.is_hidden ? 'تم إظهار الملخص' : 'تم إخفاء الملخص');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold cursor-pointer"
                      >
                        {s.is_hidden ? 'إظهار' : 'إخفاء'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/summaries/${s.id}`, { method: 'DELETE' });
                            await loadAll();
                            flashNotice('تم حذف الملخص!');
                          })
                        }
                        className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/library/posts', { method: 'POST', body: JSON.stringify(newLibPost) });
                    setNewLibPost({
                      ...newLibPost,
                      title: '',
                      description: '',
                      file_url: '',
                      content_preview: '',
                    });
                    await loadAll();
                    flashNotice('تم نشر الكتاب/الملخص في المكتبة المفتوحة!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2.5"
              >
                <h4 className="text-sm font-extrabold">إضافة كتاب وزارة / كتاب خارجي / ملخص للمكتبة المجانية</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newLibPost.title}
                    onChange={(e) => setNewLibPost({ ...newLibPost, title: e.target.value })}
                    placeholder="عنوان الكتاب أو الملخص"
                    className={INPUT_CLS}
                  />
                  <select
                    value={newLibPost.subject}
                    onChange={(e) => setNewLibPost({ ...newLibPost, subject: e.target.value })}
                    className={SELECT_CLS}
                  >
                    {ALL_VALID_SUBJECT_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newLibPost.category}
                    onChange={(e) => setNewLibPost({ ...newLibPost, category: e.target.value })}
                    className={SELECT_CLS}
                  >
                    <option value="كتاب وزارة">كتاب وزارة</option>
                    <option value="كتاب خارجي">كتاب خارجي</option>
                    <option value="ملخص">ملخص</option>
                    <option value="مراجعة مدرس">مراجعة مدرس</option>
                  </select>
                  <input
                    type="text"
                    value={newLibPost.author_name}
                    onChange={(e) => setNewLibPost({ ...newLibPost, author_name: e.target.value })}
                    placeholder="اسم المؤلف / المدرس"
                    className={INPUT_CLS}
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={newLibPost.file_url}
                    onChange={(e) => setNewLibPost({ ...newLibPost, file_url: e.target.value })}
                    placeholder="رابط PDF المباشر (اختياري)"
                    className={INPUT_CLS}
                  />
                  <input
                    type="number"
                    min={1}
                    value={newLibPost.pages_count}
                    onChange={(e) => setNewLibPost({ ...newLibPost, pages_count: Number(e.target.value) })}
                    placeholder="عدد الصفحات"
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <input
                  type="text"
                  value={newLibPost.description}
                  onChange={(e) => setNewLibPost({ ...newLibPost, description: e.target.value })}
                  placeholder="وصف مختصر للمحتوى..."
                  className={INPUT_CLS}
                />
                <textarea
                  rows={2}
                  value={newLibPost.content_preview}
                  onChange={(e) => setNewLibPost({ ...newLibPost, content_preview: e.target.value })}
                  placeholder="معاينة نصية لأهم نقاط الملف..."
                  className={INPUT_CLS}
                />
                <button type="submit" className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold">
                  + نشر في المكتبة المجانية
                </button>
              </form>
              <div className="space-y-2">
                {libraryPosts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-extrabold">
                        {p.title} · <span className="text-[#6D28D9] dark:text-[#A3E635]">{p.category}</span>
                      </p>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {p.subject} · {p.author_name} · {p.downloads} تحميل
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/admin/library/posts/${p.id}`, { method: 'DELETE' });
                          await loadAll();
                          flashNotice('تم حذف المنشور من المكتبة!');
                        })
                      }
                      className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/videos/summaries', {
                      method: 'POST',
                      body: JSON.stringify(newVideoSummary),
                    });
                    setNewVideoSummary({ ...newVideoSummary, title: '', video_url: '', notes_markdown: '' });
                    await loadAll();
                    flashNotice('تم نشر فيديو الملخص بنجاح!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2.5"
              >
                <h4 className="text-sm font-extrabold">إضافة فيديو ملخص جديد</h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newVideoSummary.title}
                    onChange={(e) => setNewVideoSummary({ ...newVideoSummary, title: e.target.value })}
                    placeholder="عنوان الفيديو"
                    className={INPUT_CLS}
                  />
                  <select
                    value={newVideoSummary.subject}
                    onChange={(e) => setNewVideoSummary({ ...newVideoSummary, subject: e.target.value })}
                    className={SELECT_CLS}
                  >
                    {ALL_VALID_SUBJECT_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newVideoSummary.teacher_name}
                    onChange={(e) => setNewVideoSummary({ ...newVideoSummary, teacher_name: e.target.value })}
                    placeholder="اسم المدرس"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newVideoSummary.duration_label}
                    onChange={(e) => setNewVideoSummary({ ...newVideoSummary, duration_label: e.target.value })}
                    placeholder="المدة (12:00)"
                    className={INPUT_CLS}
                  />
                </div>
                <input
                  type="url"
                  dir="ltr"
                  value={newVideoSummary.video_url}
                  onChange={(e) => setNewVideoSummary({ ...newVideoSummary, video_url: e.target.value })}
                  placeholder="رابط Embed YouTube أو MP4"
                  className={INPUT_CLS}
                />
                <textarea
                  rows={2}
                  value={newVideoSummary.notes_markdown}
                  onChange={(e) => setNewVideoSummary({ ...newVideoSummary, notes_markdown: e.target.value })}
                  placeholder="ملاحظات وقوانين الفيديو (يدعم Markdown و LaTeX)..."
                  className={INPUT_CLS}
                />
                <button type="submit" className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold">
                  + نشر فيديو الملخص
                </button>
              </form>
              <div className="space-y-2">
                {videoSummaries.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-extrabold">
                        {v.title} · <span className="text-[#6D28D9] dark:text-[#A3E635]">{v.duration_label}</span>
                      </p>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {v.subject} · {v.teacher_name} · {v.views} مشاهدة
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/admin/videos/summaries/${v.id}`, { method: 'DELETE' });
                          await loadAll();
                          flashNotice('تم حذف فيديو الملخص!');
                        })
                      }
                      className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    await apiFetch('/admin/books', { method: 'POST', body: JSON.stringify(newBook) });
                    setNewBook({ ...newBook, title: '', description: '', pdf_url: '' });
                    await loadAll();
                    flashNotice('تمت إضافة الكتاب!');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] grid grid-cols-1 sm:grid-cols-4 gap-2.5"
              >
                <input
                  type="text"
                  required
                  value={newBook.title}
                  onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                  placeholder="اسم الكتاب"
                  className={INPUT_CLS}
                />
                <select
                  value={newBook.subject}
                  onChange={(e) => setNewBook({ ...newBook, subject: e.target.value })}
                  className={SELECT_CLS}
                >
                  {ALL_VALID_SUBJECT_NAMES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="url"
                  dir="ltr"
                  value={newBook.pdf_url}
                  onChange={(e) => setNewBook({ ...newBook, pdf_url: e.target.value })}
                  placeholder="رابط PDF"
                  className={INPUT_CLS}
                />
                <button type="submit" className="btn-3d btn-3d-primary py-2 text-xs font-extrabold">
                  + إضافة كتاب
                </button>
              </form>
              <div className="space-y-2">
                {contentData.books.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-extrabold">{b.title}</p>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {b.subject} · {b.category}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/admin/books/${b.id}`, { method: 'DELETE' });
                          await loadAll();
                          flashNotice('تم حذف الكتاب!');
                        })
                      }
                      className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
            <div className="lg:col-span-5 sh-card p-5 sm:p-6 space-y-4">
              <h3 className="text-lg font-extrabold">الامتحانات وبنوك الأسئلة</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(async () => {
                    const res = await apiFetch('/admin/exams', { method: 'POST', body: JSON.stringify(newExam) });
                    setNewExam({ ...newExam, title: '' });
                    await loadAll();
                    if (res.id) setSelectedExamId(res.id);
                    flashNotice('تم إنشاء الامتحان! أضف أسئلته الآن من اللوحة المجاورة.');
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2.5"
              >
                <input
                  type="text"
                  required
                  value={newExam.title}
                  onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                  placeholder="عنوان الامتحان الجديد"
                  className={INPUT_CLS}
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newExam.track}
                    onChange={(e) => setNewExam({ ...newExam, track: e.target.value })}
                    className={SELECT_CLS}
                  >
                    <option value="all">كل الشعب</option>
                    {TRACK_LIST.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.shortLabel}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newExam.subject}
                    onChange={(e) => setNewExam({ ...newExam, subject: e.target.value })}
                    className={SELECT_CLS}
                  >
                    {ALL_VALID_SUBJECT_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="w-full py-2.5 btn-3d btn-3d-primary text-xs font-extrabold">
                  + إنشاء امتحان جديد
                </button>
              </form>

              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {examsData.exams.map((ex) => (
                  <div
                    key={ex.id}
                    className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-2 ${
                      selectedExam?.id === ex.id
                        ? 'bg-[#6D28D9]/10 border-[#6D28D9]'
                        : 'bg-[var(--sh-elevated)] border-[var(--sh-border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedExamId(ex.id)}
                      className="btn-icon-sm text-right flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-extrabold">{ex.title}</p>
                      <p className="text-[11px] text-[var(--sh-muted)]">
                        {ex.subject} · {ex.questions.length} سؤال · {ex.duration_minutes} دقيقة
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/admin/exams/${ex.id}`, { method: 'DELETE' });
                          await loadAll();
                          flashNotice('تم حذف الامتحان وأسئلته!');
                        })
                      }
                      className="btn-icon-sm p-1.5 rounded-lg bg-[#DC2626] text-white cursor-pointer"
                      aria-label="حذف الامتحان"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Question Bank for Selected Exam */}
            <div className="lg:col-span-7 sh-card p-5 sm:p-6 space-y-4">
              {selectedExam ? (
                <>
                  <h3 className="text-lg font-extrabold">بنك أسئلة: {selectedExam.title}</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runAction(async () => {
                        await apiFetch(`/admin/exams/${selectedExam.id}/questions`, {
                          method: 'POST',
                          body: JSON.stringify({
                            question_text: newQuestion.question_text,
                            options: [
                              newQuestion.opt0,
                              newQuestion.opt1,
                              newQuestion.opt2,
                              newQuestion.opt3,
                            ].filter(Boolean),
                            correct_index: newQuestion.correct_index,
                            explanation: newQuestion.explanation,
                          }),
                        });
                        setNewQuestion({
                          question_text: '',
                          opt0: '',
                          opt1: '',
                          opt2: '',
                          opt3: '',
                          correct_index: 0,
                          explanation: '',
                        });
                        await loadAll();
                        flashNotice('تمت إضافة السؤال لبنك الامتحان!');
                      });
                    }}
                    className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2.5"
                  >
                    <input
                      type="text"
                      required
                      value={newQuestion.question_text}
                      onChange={(e) => setNewQuestion({ ...newQuestion, question_text: e.target.value })}
                      placeholder="نص السؤال..."
                      className={INPUT_CLS}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={newQuestion.opt0}
                        onChange={(e) => setNewQuestion({ ...newQuestion, opt0: e.target.value })}
                        placeholder="الاختيار 1"
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        required
                        value={newQuestion.opt1}
                        onChange={(e) => setNewQuestion({ ...newQuestion, opt1: e.target.value })}
                        placeholder="الاختيار 2"
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        value={newQuestion.opt2}
                        onChange={(e) => setNewQuestion({ ...newQuestion, opt2: e.target.value })}
                        placeholder="الاختيار 3"
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        value={newQuestion.opt3}
                        onChange={(e) => setNewQuestion({ ...newQuestion, opt3: e.target.value })}
                        placeholder="الاختيار 4"
                        className={INPUT_CLS}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={newQuestion.correct_index}
                        onChange={(e) => setNewQuestion({ ...newQuestion, correct_index: Number(e.target.value) })}
                        className={SELECT_CLS}
                      >
                        <option value={0}>الإجابة الصحيحة: الاختيار 1</option>
                        <option value={1}>الإجابة الصحيحة: الاختيار 2</option>
                        <option value={2}>الإجابة الصحيحة: الاختيار 3</option>
                        <option value={3}>الإجابة الصحيحة: الاختيار 4</option>
                      </select>
                      <input
                        type="text"
                        value={newQuestion.explanation}
                        onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })}
                        placeholder="الدليل / التعليل..."
                        className={`${INPUT_CLS} sm:col-span-2`}
                      />
                    </div>
                    <button type="submit" className="btn-3d btn-3d-lime px-4 py-2 text-xs font-extrabold">
                      + إضافة سؤال للامتحان
                    </button>
                  </form>

                  <div className="space-y-2 max-h-[360px] overflow-y-auto">
                    {selectedExam.questions.map((q, i) => (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-start justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-extrabold">
                            {i + 1}. {q.question_text}
                          </p>
                          <p className="text-[11px] text-[#10B981] font-bold">
                            الإجابة الصحيحة: {q.options[q.correct_index]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            runAction(async () => {
                              await apiFetch(`/admin/questions/${q.id}`, { method: 'DELETE' });
                              await loadAll();
                              flashNotice('تم حذف السؤال!');
                            })
                          }
                          className="btn-icon-sm p-1.5 rounded-lg bg-[#DC2626] text-white cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[var(--sh-muted)]">أنشئ امتحاناً لإدارة أسئلته.</p>
              )}
            </div>
          </div>

          {/* Student Grades & Attempts Control */}
          <section className="sh-card p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-lg font-extrabold">التحكم المطلق في درجات الطلاب ومحاولات الامتحانات</h3>
              <p className="text-xs text-[var(--sh-muted)]">
                تعديل درجة أي طالب يدوياً، إعادة فتح الامتحان له، أو مسح محاولته السابقة نهائياً.
              </p>
            </div>
            <div className="space-y-2.5">
              {examsData.attempts.length === 0 ? (
                <p className="text-xs text-[var(--sh-muted)]">لا توجد محاولات امتحانات مسجلة بعد.</p>
              ) : (
                examsData.attempts.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm">{a.student_name || `طالب #${a.user_id}`}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold tabular-nums">
                          {a.score} / {a.total} ({a.percentage}%)
                        </span>
                        {a.status === 'reopened' && (
                          <span className="px-2 py-0.5 rounded-lg bg-[#10B981] text-white text-[10px] font-extrabold">
                            مفتوح للإعادة
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--sh-muted)]">
                        {a.exam_title} · {a.exam_subject} {a.admin_note ? `· ملاحظة: ${a.admin_note}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAttempt(a);
                          setAttemptScoreForm({ score: a.score, total: a.total, admin_note: a.admin_note || '' });
                        }}
                        className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#A3E635] text-[#1A1625] text-[11px] font-extrabold cursor-pointer"
                      >
                        تعديل الدرجة يدوياً
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/attempts/${a.id}/reopen`, { method: 'POST' });
                            await loadAll();
                            flashNotice('تم فتح إعادة الامتحان للطالب وإشعاره!');
                          })
                        }
                        className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#6D28D9] text-[#F5F3FF] text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> إعادة فتح الامتحان
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/attempts/${a.id}`, { method: 'DELETE' });
                            await loadAll();
                            flashNotice('تم مسح المحاولة السابقة للطالب!');
                          })
                        }
                        className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  await apiFetch('/admin/subscriptions/grant', {
                    method: 'POST',
                    body: JSON.stringify(grantForm),
                  });
                  await loadAll();
                  flashNotice('تم تفعيل الاشتراك المجاني للطالب وإشعاره!');
                });
              }}
              className="lg:col-span-6 sh-card p-5 sm:p-6 space-y-3"
            >
              <h3 className="text-lg font-extrabold">منح اشتراك مجاني يدوياً لطالب (كورس / مادة / بريميوم)</h3>
              <select
                value={grantForm.userId}
                onChange={(e) => setGrantForm({ ...grantForm, userId: Number(e.target.value) })}
                className={SELECT_CLS}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.phone}) — {ROLE_LABELS[u.role]}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={grantForm.target_type}
                  onChange={(e) => {
                    const tp = e.target.value as any;
                    setGrantForm({
                      ...grantForm,
                      target_type: tp,
                      target_ref:
                        tp === 'premium'
                          ? 'gold'
                          : tp === 'subject'
                          ? ALL_VALID_SUBJECT_NAMES[0]
                          : financeData.courses[0]?.title || 'كورس شامل',
                      title:
                        tp === 'premium'
                          ? 'باقة البريميوم الذهبية (منحة إدارة)'
                          : 'فتح اشتراك مجاني من الإدارة',
                    });
                  }}
                  className={SELECT_CLS}
                >
                  <option value="premium">بريميوم GOLD كامل</option>
                  <option value="course">كورس محدد</option>
                  <option value="subject">مادة دراسية كاملة</option>
                </select>
                <input
                  type="number"
                  value={grantForm.days}
                  onChange={(e) => setGrantForm({ ...grantForm, days: Number(e.target.value) })}
                  placeholder="المدة بالأيام"
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <input
                type="text"
                value={grantForm.target_ref}
                onChange={(e) => setGrantForm({ ...grantForm, target_ref: e.target.value })}
                placeholder="المرجع (gold / اسم الكورس / اسم المادة)"
                className={INPUT_CLS}
              />
              <input
                type="text"
                required
                value={grantForm.title}
                onChange={(e) => setGrantForm({ ...grantForm, title: e.target.value })}
                placeholder="عنوان التفعيل الظاهر للطالب"
                className={INPUT_CLS}
              />
              <button type="submit" className="w-full py-2.5 btn-3d btn-3d-primary text-xs font-extrabold">
                تفعيل الاشتراك مجاناً الآن
              </button>
            </form>

            {/* Bulk Voucher Generator */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  const res = await apiFetch('/admin/vouchers/generate', {
                    method: 'POST',
                    body: JSON.stringify(voucherForm),
                  });
                  setVoucherForm({ ...voucherForm, custom_code: '' });
                  await loadAll();
                  flashNotice(`تم توليد ${res.codes?.length || 1} كود شحن وتفعيل بنجاح!`);
                });
              }}
              className="lg:col-span-6 sh-card p-5 sm:p-6 space-y-3"
            >
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Ticket className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> توليد أكواد شحن وتفعيل بكميات كبيرة
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <select
                  value={voucherForm.reward_type}
                  onChange={(e) => setVoucherForm({ ...voucherForm, reward_type: e.target.value as any })}
                  className={SELECT_CLS}
                >
                  <option value="coins">شحن نقاط / عملات</option>
                  <option value="premium_days">أيام بريميوم GOLD</option>
                  <option value="course">تفعيل كورس</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={voucherForm.value_amount}
                  onChange={(e) => setVoucherForm({ ...voucherForm, value_amount: Number(e.target.value) })}
                  placeholder="القيمة (نقط/أيام)"
                  className={`${INPUT_CLS} tabular-nums`}
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={voucherForm.count}
                  onChange={(e) => setVoucherForm({ ...voucherForm, count: Number(e.target.value) })}
                  placeholder="الكمية (1-100)"
                  className={`${INPUT_CLS} tabular-nums`}
                />
                <input
                  type="text"
                  value={voucherForm.prefix}
                  onChange={(e) => setVoucherForm({ ...voucherForm, prefix: e.target.value })}
                  placeholder="البادئة (SH)"
                  className={INPUT_CLS}
                />
                <input
                  type="number"
                  min={1}
                  value={voucherForm.max_uses}
                  onChange={(e) => setVoucherForm({ ...voucherForm, max_uses: Number(e.target.value) })}
                  placeholder="أقصى استخدام"
                  className={`${INPUT_CLS} tabular-nums`}
                />
                <input
                  type="text"
                  value={voucherForm.custom_code}
                  onChange={(e) => setVoucherForm({ ...voucherForm, custom_code: e.target.value })}
                  placeholder="كود مخصص (اختياري)"
                  className={INPUT_CLS}
                />
              </div>
              <button type="submit" className="w-full py-2.5 btn-3d btn-3d-lime text-xs font-extrabold">
                توليد الأكواد الآن
              </button>
            </form>
          </div>

          {/* Active Subscriptions & Vouchers Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="sh-card p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-extrabold">
                الاشتراكات المفعلة والملغاة ({financeData.subscriptions.length})
              </h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {financeData.subscriptions.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-extrabold">
                        {s.user_name || `#${s.user_id}`} · {s.title}
                      </p>
                      <p className="text-[11px] text-[var(--sh-muted)]">
                        {s.status === 'active' ? 'مفعل ✓' : 'ملغى ✗'} · {s.target_type} ({s.target_ref})
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {s.status === 'active' && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(async () => {
                              await apiFetch(`/admin/subscriptions/${s.id}/revoke`, { method: 'POST' });
                              await loadAll();
                              flashNotice('تم إلغاء الاشتراك!');
                            })
                          }
                          className="btn-icon-sm px-2.5 py-1 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
                        >
                          إلغاء الاشتراك
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sh-card p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-extrabold">أكواد الشحن والتفعيل ({financeData.vouchers.length})</h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {financeData.vouchers.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold tabular-nums" dir="ltr">
                          {v.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(v.code);
                            setCopiedCode(v.code);
                            setTimeout(() => setCopiedCode(''), 1500);
                          }}
                          className="btn-icon-sm text-[#6D28D9] dark:text-[#A3E635] cursor-pointer"
                        >
                          {copiedCode === v.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-[var(--sh-muted)]">
                        {v.reward_type === 'premium_days'
                          ? `${v.value_amount} يوم بريميوم`
                          : v.reward_type === 'course'
                          ? `كورس: ${v.target_ref}`
                          : `${v.value_amount} نقطة`}{' '}
                        · استخدم {v.used_count}/{v.max_uses}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/vouchers/${v.id}/toggle`, { method: 'PUT' });
                            await loadAll();
                            flashNotice(v.is_active ? 'تم تعطيل الكود' : 'تم تفعيل الكود');
                          })
                        }
                        className={`btn-icon-sm px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                          v.is_active ? 'bg-[#A3E635] text-[#1A1625]' : 'bg-[#10B981] text-white'
                        }`}
                      >
                        {v.is_active ? 'تعطيل' : 'تفعيل'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/admin/vouchers/${v.id}`, { method: 'DELETE' });
                            await loadAll();
                            flashNotice('تم حذف الكود');
                          })
                        }
                        className="btn-icon-sm px-2 py-1 rounded-xl bg-[#DC2626] text-white text-[11px] font-extrabold cursor-pointer"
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
          <section className="sh-card p-5 sm:p-6 space-y-4">
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#F59E0B]" /> طلبات VIP اليدوية عبر فودافون كاش (01099026044) وإنستاباي (
              <span dir="ltr">studyhub@instapay</span>) — {pendingReqCount} قيد المراجعة
            </h3>
            {(overview.premiumRequests || []).length === 0 ? (
              <p className="text-xs text-[var(--sh-muted)]">لا توجد طلبات تحويل حالياً.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {overview.premiumRequests.map((reqRow: PremiumRequest) => (
                  <div
                    key={reqRow.id}
                    className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm">{reqRow.user_name}</span>
                      <span className="font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                        {reqRow.payment_method === 'instapay' ? 'إنستاباي' : 'فودافون كاش'} · {reqRow.status}
                      </span>
                    </div>
                    <p className="text-[var(--sh-muted)] tabular-nums">
                      تحويل من: {reqRow.sender_phone} · {reqRow.amount_egp} ج.م
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewReqId(previewReqId === reqRow.id ? null : reqRow.id)}
                        className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />{' '}
                        {previewReqId === reqRow.id ? 'إخفاء الإيصال' : 'عرض الإيصال'}
                      </button>
                      {reqRow.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(async () => {
                                await apiFetch(`/admin/premium-requests/${reqRow.id}/approve`, { method: 'POST' });
                                await loadAll();
                                flashNotice('تم تفعيل البريميوم 30 يوم للطالب!');
                              })
                            }
                            className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#10B981] text-white font-extrabold cursor-pointer"
                          >
                            موافقة وتفعيل
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(async () => {
                                await apiFetch(`/admin/premium-requests/${reqRow.id}/reject`, { method: 'POST' });
                                await loadAll();
                                flashNotice('تم رفض الطلب');
                              })
                            }
                            className="btn-icon-sm px-3 py-1.5 rounded-xl bg-[#DC2626] text-white font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> رفض
                          </button>
                        </>
                      )}
                    </div>
                    {previewReqId === reqRow.id && reqRow.screenshot_base64 && (
                      <img
                        src={reqRow.screenshot_base64}
                        alt="إيصال التحويل"
                        className="max-h-56 rounded-xl border border-[var(--sh-border)] object-contain"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== TAB 5: GLOBAL PLATFORM SETTINGS, SUPPORT TICKETS & AUDIT LOGS ==================== */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Platform Identity, Colors, Maintenance & Ad Banners */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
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
                });
              }}
              className="lg:col-span-7 sh-card p-5 sm:p-6 space-y-4"
            >
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Palette className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> الإعدادات العامة، الألوان، الشعار،
                ووضع الصيانة
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[var(--sh-muted)] mb-1">اسم المنصة</label>
                  <input
                    type="text"
                    value={platForm.site_name}
                    onChange={(e) => setPlatForm({ ...platForm, site_name: e.target.value })}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[var(--sh-muted)] mb-1">رابط الشعار (Logo URL)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={platForm.logo_url}
                    onChange={(e) => setPlatForm({ ...platForm, logo_url: e.target.value })}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { key: 'primary_color', label: 'البنفسجي الأساسي' },
                  { key: 'accent_color', label: 'الليموني' },
                  { key: 'success_color', label: 'الأخضر' },
                  { key: 'danger_color', label: 'التحذير' },
                  { key: 'canvas_color', label: 'الخلفية' },
                ].map((c) => (
                  <label
                    key={c.key}
                    className="p-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-col items-center gap-1.5 text-[11px] font-extrabold cursor-pointer"
                  >
                    <span>{c.label}</span>
                    <input
                      type="color"
                      value={(platForm as any)[c.key]}
                      onChange={(e) => setPlatForm({ ...platForm, [c.key]: e.target.value })}
                      className="w-10 h-7 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[var(--sh-muted)] mb-1">
                    شريط تنبيه علوي بالمنصة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={platForm.announcement_banner}
                    onChange={(e) => setPlatForm({ ...platForm, announcement_banner: e.target.value })}
                    placeholder="مثال: مراجعة ليلة الامتحان تبدأ الساعة 8 مساءً!"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[var(--sh-muted)] mb-1">
                    رابط تحميل تطبيق الأندرويد (APK URL)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={platForm.apk_download_url || ''}
                    onChange={(e) => setPlatForm({ ...platForm, apk_download_url: e.target.value })}
                    placeholder="https://example.com/studyhub.apk"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[var(--sh-muted)] mb-1">
                  بانر جائزة الشهر لأوائل الجمهورية
                </label>
                <input
                  type="text"
                  value={platForm.monthly_prize_banner || ''}
                  onChange={(e) => setPlatForm({ ...platForm, monthly_prize_banner: e.target.value })}
                  placeholder="جائزة الشهر الكبرى لأعلى 3 طلاب..."
                  className={INPUT_CLS}
                />
              </div>

              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/35 space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-extrabold text-[#DC2626] dark:text-red-300">
                    وضع الصيانة الشامل (يغلق المنصة للجميع عدا الأدمن)
                  </span>
                  <input
                    type="checkbox"
                    checked={platForm.maintenance_mode}
                    onChange={(e) => setPlatForm({ ...platForm, maintenance_mode: e.target.checked })}
                  />
                </label>
                <input
                  type="text"
                  value={platForm.maintenance_message}
                  onChange={(e) => setPlatForm({ ...platForm, maintenance_message: e.target.value })}
                  placeholder="رسالة الصيانة للطلاب"
                  className={INPUT_CLS}
                />
              </div>

              <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2.5">
                <label className="flex items-center justify-between text-xs font-extrabold cursor-pointer">
                  <span>تفعيل الإعلانات وشبكات الربح للطلاب المجانيين (مخفية لـ VIP)</span>
                  <input
                    type="checkbox"
                    checked={adForm.ads_enabled}
                    onChange={(e) => setAdForm({ ...adForm, ads_enabled: e.target.checked })}
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={adForm.banner_title}
                    onChange={(e) => setAdForm({ ...adForm, banner_title: e.target.value })}
                    placeholder="عنوان الإعلان"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={adForm.banner_subtitle}
                    onChange={(e) => setAdForm({ ...adForm, banner_subtitle: e.target.value })}
                    placeholder="وصف الإعلان"
                    className={INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={adForm.banner_cta}
                    onChange={(e) => setAdForm({ ...adForm, banner_cta: e.target.value })}
                    placeholder="نص زر الإجراء (CTA)"
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={adForm.sponsor_banner_url}
                    onChange={(e) => setAdForm({ ...adForm, sponsor_banner_url: e.target.value })}
                    placeholder="صورة البانر الراعي (URL)"
                    className={INPUT_CLS}
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={adForm.sponsor_link}
                    onChange={(e) => setAdForm({ ...adForm, sponsor_link: e.target.value })}
                    placeholder="رابط الراعي (Sponsor Link)"
                    className={INPUT_CLS}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={adForm.adsense_code}
                    onChange={(e) => setAdForm({ ...adForm, adsense_code: e.target.value })}
                    placeholder="Google AdSense ID / Code"
                    className={`${INPUT_CLS} font-mono`}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={adForm.admob_code}
                    onChange={(e) => setAdForm({ ...adForm, admob_code: e.target.value })}
                    placeholder="AdMob App / Unit ID"
                    className={`${INPUT_CLS} font-mono`}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={adForm.monetag_code}
                    onChange={(e) => setAdForm({ ...adForm, monetag_code: e.target.value })}
                    placeholder="Monetag Zone ID"
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
              </div>

              <button type="submit" className="w-full py-3 btn-3d btn-3d-primary text-xs font-extrabold">
                حفظ وتطبيق جميع التغييرات على المنصة فوراً
              </button>
            </form>

            {/* Targeted & Broadcast Notifications */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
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
                });
              }}
              className="lg:col-span-5 sh-card p-5 sm:p-6 space-y-3"
            >
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> إرسال إشعارات عامة أو خاصة لطالب محدد
              </h3>
              <select
                value={notifForm.targetUserId}
                onChange={(e) => setNotifForm({ ...notifForm, targetUserId: e.target.value })}
                className={SELECT_CLS}
              >
                <option value="">إشعار جماعي لجميع الطلاب والمستخدمين</option>
                {users.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    خاص إلى: {u.name} ({u.phone})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                placeholder="عنوان الإشعار"
                className={INPUT_CLS}
              />
              <textarea
                rows={3}
                required
                value={notifForm.body}
                onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })}
                placeholder="نص الرسالة..."
                className={INPUT_CLS}
              />
              <button
                type="submit"
                className="w-full py-2.5 btn-3d btn-3d-lime text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4" /> إرسال الإشعار الآن
              </button>
            </form>
          </div>

          {/* Student Support & Feedback Tickets */}
          <section className="sh-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <MessageSquareHeart className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> رسائل وتقييمات الطلاب (
                {tickets.length})
              </h3>
              <span className="px-2.5 py-1 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-[11px] font-extrabold">
                {openTicketsCount} مفتوحة
              </span>
            </div>
            {tickets.length === 0 ? (
              <p className="text-xs text-[var(--sh-muted)]">لا توجد رسائل دعم أو مقترحات مرسلة من الطلاب بعد.</p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold">{t.user_name || `طالب #${t.user_id}`}</span>
                        {t.user_phone && (
                          <span className="text-[11px] text-[var(--sh-muted)] tabular-nums" dir="ltr">
                            {t.user_phone}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-[#F59E0B] font-extrabold">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {t.rating}/5
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                            t.status === 'resolved'
                              ? 'bg-[#10B981]/15 text-[#10B981]'
                              : 'bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635]'
                          }`}
                        >
                          {t.status === 'resolved' ? 'تمت المراجعة ✓' : 'قيد المراجعة'}
                        </span>
                      </div>
                      {t.subject && <p className="font-bold text-[var(--sh-text)]">{t.subject}</p>}
                      <p className="text-[var(--sh-muted)]">{t.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          const nextStatus = t.status === 'resolved' ? 'open' : 'resolved';
                          await apiFetch(`/admin/feedback/${t.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ status: nextStatus }),
                          });
                          await loadAll();
                          flashNotice(nextStatus === 'resolved' ? 'تم تحديد التذكرة كمراجعة ✓' : 'تم إعادة فتح التذكرة');
                        })
                      }
                      className={`btn-icon-sm px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                        t.status === 'resolved'
                          ? 'bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-[var(--sh-muted)]'
                          : 'bg-[#10B981] text-white'
                      }`}
                    >
                      {t.status === 'resolved' ? 'إعادة فتح' : 'تمت المراجعة'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Audit Logs */}
          <section className="sh-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> سجل الأنشطة والرقابة الشامل (Audit
                Logs)
              </h3>
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="فلترة السجل..."
                className="px-3.5 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs w-full sm:w-64 outline-none focus:border-[#6D28D9]"
              />
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredLogs.map((l) => (
                <div
                  key={l.id}
                  className="p-3 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-extrabold">{l.action}</span>
                    <span className="mx-1.5 text-[#6D28D9] dark:text-[#A3E635] font-bold">· {l.actor_name}</span>
                    <p className="text-[var(--sh-muted)]">{l.details}</p>
                  </div>
                  <span className="text-[10px] font-bold text-[var(--sh-muted)] tabular-nums" dir="ltr">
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
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingUser(null)}
        >
          <form
            onSubmit={handleSaveEditUser}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full sh-card p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">تعديل شامل لحساب: {editingUser.name}</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="btn-icon-sm text-xs font-extrabold text-[var(--sh-muted)] cursor-pointer"
              >
                إغلاق
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">الاسم</label>
                <input
                  type="text"
                  required
                  value={editUserForm.name}
                  onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={editUserForm.phone}
                  onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })}
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  value={editUserForm.email}
                  onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">الدور / الصلاحية</label>
                <select
                  value={editUserForm.role}
                  onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value as UserRole })}
                  className={SELECT_CLS}
                >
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
                    setEditUserForm({
                      ...editUserForm,
                      track: t,
                      elective_subject: getTrackConfig(t).electiveOptions[0].name,
                    });
                  }}
                  className={SELECT_CLS}
                >
                  {TRACK_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nameAr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">المادة الاختيارية</label>
                <select
                  value={editUserForm.elective_subject}
                  onChange={(e) => setEditUserForm({ ...editUserForm, elective_subject: e.target.value })}
                  className={SELECT_CLS}
                >
                  {getTrackConfig(editUserForm.track).electiveOptions.map((o) => (
                    <option key={o.id} value={o.name}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">النقاط / العملات</label>
                <input
                  type="number"
                  value={editUserForm.coins}
                  onChange={(e) => setEditUserForm({ ...editUserForm, coins: Number(e.target.value) })}
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">الأشجار المكتملة</label>
                <input
                  type="number"
                  value={editUserForm.trees_completed}
                  onChange={(e) => setEditUserForm({ ...editUserForm, trees_completed: Number(e.target.value) })}
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2 text-xs">
              <label className="block font-extrabold">تعيين كلمة مرور جديدة (اتركه فارغاً للإبقاء على الحالية)</label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={editUserForm.newPassword}
                  onChange={(e) => setEditUserForm({ ...editUserForm, newPassword: e.target.value })}
                  placeholder="كلمة مرور جديدة..."
                  className={`${INPUT_CLS} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => handleClearPassword(editingUser.id)}
                  className="btn-icon-sm px-3 py-2 rounded-xl bg-[#DC2626] text-white font-extrabold cursor-pointer"
                >
                  حذف كلمة المرور نهائياً
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
              <input
                type="checkbox"
                checked={editUserForm.is_premium}
                onChange={(e) => setEditUserForm({ ...editUserForm, is_premium: e.target.checked })}
              />
              <span>تفعيل باقة البريميوم GOLD لهذا الحساب</span>
            </label>

            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 btn-3d btn-3d-primary text-xs font-extrabold">
                حفظ كل التعديلات
              </button>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2.5 btn-3d btn-3d-ghost text-xs font-extrabold"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT ATTEMPT SCORE ==================== */}
      {editingAttempt && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingAttempt(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await apiFetch(`/admin/attempts/${editingAttempt.id}`, {
                  method: 'PUT',
                  body: JSON.stringify(attemptScoreForm),
                });
                setEditingAttempt(null);
                await loadAll();
                flashNotice('تم تحديث درجة الطالب يدوياً!');
              });
            }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full sh-card p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold">تعديل درجة الطالب: {editingAttempt.student_name}</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">الدرجة المحققة</label>
                <input
                  type="number"
                  value={attemptScoreForm.score}
                  onChange={(e) => setAttemptScoreForm({ ...attemptScoreForm, score: Number(e.target.value) })}
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">الدرجة النهائية (من)</label>
                <input
                  type="number"
                  min={1}
                  value={attemptScoreForm.total}
                  onChange={(e) => setAttemptScoreForm({ ...attemptScoreForm, total: Number(e.target.value) })}
                  className={`${INPUT_CLS} tabular-nums`}
                />
              </div>
            </div>
            <input
              type="text"
              value={attemptScoreForm.admin_note}
              onChange={(e) => setAttemptScoreForm({ ...attemptScoreForm, admin_note: e.target.value })}
              placeholder="سبب التعديل / ملاحظة..."
              className={INPUT_CLS}
            />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 btn-3d btn-3d-primary text-xs font-extrabold">
                حفظ الدرجة
              </button>
              <button
                type="button"
                onClick={() => setEditingAttempt(null)}
                className="px-4 py-2.5 btn-3d btn-3d-ghost text-xs font-extrabold"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: IN-UI CONFIRMATION (NO window.confirm) ==================== */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full sh-card p-6 space-y-4 text-center"
          >
            <AlertTriangle className="w-10 h-10 text-[#DC2626] mx-auto" />
            <h3 className="text-base font-extrabold">{confirmAction.title}</h3>
            <p className="text-xs text-[var(--sh-muted)] leading-relaxed">{confirmAction.body}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  await fn();
                }}
                className="flex-1 py-2.5 btn-3d btn-3d-danger text-xs font-extrabold"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 btn-3d btn-3d-ghost text-xs font-extrabold"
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
