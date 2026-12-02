import {
  AdSettings,
  AdminUserRow,
  AuditLogRow,
  AvatarConfig,
  LibraryPostItem,
  PlatformConfig,
  TrackId,
  UserProfile,
  UserRole,
  VideoSummaryItem,
} from '../types';
import { getTrackConfig } from '../constants/tracks';
import { getToken } from './api';

/* ============================================================================
   StudyHub Static-Host Local Engine (Vercel Static Fallback)
   Only activated when the app is served statically without the Express Node
   backend (e.g., Vercel static SPA hosting returning 404/405/HTML for /api/v1).
   When server.ts Express backend is running, all requests use the real DB.
   ============================================================================ */

const STORE_KEY = 'studyhub_static_db_v1';

const DEFAULT_AVATAR: AvatarConfig = {
  faceShape: 'oval',
  skinColor: '#F1C27D',
  hairStyle: 'short_fade',
  hairColor: '#1E1B4B',
  eyes: 'focused',
  eyebrows: 'natural',
  nose: 'classic',
  mouth: 'smile',
  glasses: 'none',
  beard: 'none',
  top: 'hoodie_forest',
  pants: 'denim_indigo',
  shoes: 'runners_orange',
  hat: 'none',
  accessory: 'none',
};

interface StoredUser extends AdminUserRow {
  password: string;
}

function makeStoredUser(partial: Partial<StoredUser> & { id: number; name: string; phone: string; role: UserRole }): StoredUser {
  const track = (partial.track || 'engineering') as TrackId;
  return {
    id: partial.id,
    name: partial.name,
    phone: partial.phone,
    email: partial.email || '',
    role: partial.role,
    governorate: partial.governorate || 'القاهرة',
    school: partial.school || 'StudyHub',
    grade: partial.grade || 'الصف الثاني بكالوريا',
    track,
    elective_subject: partial.elective_subject || getTrackConfig(track).electiveOptions[0].name,
    section: partial.section || 'عام',
    gender: partial.gender || 'male',
    parent_phone: partial.parent_phone || '',
    referral_code: partial.referral_code || `SH${partial.id}2027`,
    streak_days: partial.streak_days ?? 1,
    streak_protections: partial.streak_protections ?? 0,
    streak_freezes: partial.streak_freezes ?? 0,
    hearts: partial.hearts ?? 5,
    xp_weekly: partial.xp_weekly ?? 0,
    league_tier: partial.league_tier || 'الماسي',
    pomodoros_today: partial.pomodoros_today ?? 0,
    target_pomodoros: partial.target_pomodoros ?? 4,
    bac_exam_date: partial.bac_exam_date || '2027-06-15',
    coins: partial.coins ?? 100,
    water_drops: partial.water_drops ?? 10,
    trees_completed: partial.trees_completed ?? 0,
    trees_killed: partial.trees_killed ?? 0,
    current_tree_seconds: partial.current_tree_seconds ?? 0,
    study_mode: partial.study_mode || 'cam_2h',
    pending_exam_mode: partial.pending_exam_mode ?? null,
    pending_exam_subject: partial.pending_exam_subject ?? null,
    today_focus_seconds: partial.today_focus_seconds ?? 0,
    total_focus_seconds: partial.total_focus_seconds ?? 0,
    is_premium: partial.is_premium ?? 0,
    premium_expires_at: partial.premium_expires_at ?? null,
    theme: partial.theme || 'default',
    low_data_mode: partial.low_data_mode ?? 0,
    hide_from_parents: partial.hide_from_parents ?? 0,
    study_hours_limit: partial.study_hours_limit ?? 6,
    avatar: partial.avatar || DEFAULT_AVATAR,
    unlocked_items: partial.unlocked_items || [],
    daily_challenge_joined: partial.daily_challenge_joined ?? 0,
    onboarding_completed: partial.onboarding_completed ?? 1,
    avatar_url: partial.avatar_url || '',
    sayed: partial.sayed || {
      custom_name: 'زيكو',
      avatar_style: 'egyptian_cap',
      personality_style: 'motivating',
      wake_time: '07:00',
      sleep_time: '23:00',
    },
    is_banned: partial.is_banned ?? 0,
    is_content_hidden: partial.is_content_hidden ?? 0,
    has_password: partial.has_password ?? Boolean(partial.password),
    password: partial.password ?? '123456',
    created_at: partial.created_at || new Date().toISOString(),
  };
}

interface StaticDbState {
  users: StoredUser[];
  platform: PlatformConfig;
  ads: AdSettings;
  teachers: any[];
  lessons: any[];
  courses: any[];
  summaries: any[];
  books: any[];
  libraryPosts: LibraryPostItem[];
  videoSummaries: VideoSummaryItem[];
  exams: any[];
  attempts: any[];
  subscriptions: any[];
  vouchers: any[];
  premiumRequests: any[];
  notifications: any[];
  feedbackTickets: any[];
  auditLogs: AuditLogRow[];
  tasks: any[];
  flashcards: any[];
}

function defaultState(): StaticDbState {
  return {
    users: [
      makeStoredUser({
        id: 1,
        name: 'مدير منصة StudyHub',
        phone: '01000000000',
        email: 'admin@studyhub.eg',
        role: 'admin',
        track: 'engineering',
        coins: 9999,
        trees_completed: 25,
        is_premium: 1,
        has_password: true,
        password: '123456780',
        school: 'StudyHub HQ',
        avatar_url: '/logo.jpg',
        streak_days: 30,
        xp_weekly: 1500,
      }),
      makeStoredUser({
        id: 2,
        name: 'عبدالرحمن أحمد محمد علي',
        phone: '01012345678',
        email: 'student@studyhub.eg',
        role: 'student',
        track: 'engineering',
        coins: 450,
        trees_completed: 6,
        has_password: true,
        password: '123456',
        school: 'ثانوية المتفوقين',
        streak_days: 7,
        xp_weekly: 620,
        total_focus_seconds: 52200,
      }),
      makeStoredUser({
        id: 3,
        name: 'د. أحمد الديب',
        phone: '01022223333',
        email: 'teacher@studyhub.eg',
        role: 'teacher',
        track: 'engineering',
        elective_subject: 'الفيزياء',
        coins: 800,
        trees_completed: 10,
        is_premium: 1,
        has_password: true,
        password: '123456',
        governorate: 'الجيزة',
        school: 'نخبة أساتذة StudyHub',
        streak_days: 12,
        xp_weekly: 900,
      }),
    ],
    platform: {
      site_name: 'StudyHub',
      logo_url: '/logo.jpg',
      primary_color: '#6D28D9',
      accent_color: '#A3E635',
      success_color: '#10B981',
      danger_color: '#DC2626',
      canvas_color: '#F8F7FF',
      maintenance_mode: false,
      maintenance_message: 'المنصة في وضع الصيانة والتحديث حالياً — هنرجعلكم خلال دقايق بأقوى تجربة.',
      announcement_banner: '',
      monthly_prize_banner: 'جائزة الشهر الكبرى لأعلى 3 أبطال في StudyHub!',
      apk_download_url: '',
    },
    ads: {
      ads_enabled: true,
      placement: 'dashboard_bottom',
      banner_title: 'انضم لباقة StudyHub VIP',
      banner_subtitle: 'شروحات غير محدودة مع زيكو AI وخطة إنقاذ أسبوعية',
      banner_cta: 'ترقية الآن',
      adsense_code: '',
      admob_code: '',
      monetag_code: '',
      sponsor_banner_url: '',
      sponsor_link: '',
      impressions: 0,
      clicks: 0,
      rewarded_views: 0,
      estimated_earnings_usd: 0,
    },
    teachers: [
      {
        id: 3,
        name: 'د. أحمد الديب',
        phone: '01022223333',
        email: 'teacher@studyhub.eg',
        track: 'engineering',
        is_content_hidden: 0,
      },
    ],
    lessons: [
      {
        id: 1,
        track: 'engineering',
        subject: 'الفيزياء',
        unit_title: 'الوحدة الأولى: التيار المستمر',
        title: 'قانون أوم ودوائر شحن المكثف RC',
        description: 'شرح عملي بالمعادلات والرسوم التفاعلية',
        video_url: '',
        pdf_url: '',
        notes_text: 'ثابت الزمن τ = R × C يحدد سرعة الشحن والتفريغ.',
        teacher_name: 'د. أحمد الديب',
        is_free: 1,
        price_points: 0,
        is_hidden: 0,
      },
    ],
    courses: [
      {
        id: 1,
        title: 'مراجعة الفيزياء الشاملة — تانية بكالوريا',
        subject: 'الفيزياء',
        teacher_name: 'د. أحمد الديب',
        description: 'تغطية كل قوانين المنهج مع بنك أسئلة متدرج',
        is_free: 1,
        price_points: 0,
      },
    ],
    summaries: [
      {
        id: 1,
        track: 'engineering',
        title: 'كبسولة قوانين كيرشوف والمكثفات',
        subject: 'الفيزياء',
        teacher_name: 'فريق StudyHub',
        summary_text: 'ملخص شامل لأهم القوانين والأفكار الامتحانية.',
        price_points: 0,
        is_hidden: 0,
      },
    ],
    books: [
      {
        id: 1,
        track: 'all',
        title: 'كتاب الوزارة — الفيزياء 2026/2027',
        subject: 'الفيزياء',
        category: 'كتاب وزارة',
        pdf_url: '',
      },
    ],
    libraryPosts: [
      {
        id: 1,
        title: 'ملخص الدوائر الكهربائية والمكثفات RC',
        track: 'engineering',
        subject: 'الفيزياء',
        category: 'ملخص',
        author_name: 'فريق StudyHub',
        description: 'أهم القوانين والمسائل المحلولة خطوة بخطوة.',
        file_url: '',
        content_preview: 'قانون أوم: V = I × R، ثابت الزمن: τ = R × C.',
        pages_count: 18,
        year_tag: '2026 / 2027',
        downloads: 124,
        likes: 48,
      } as any,
    ],
    videoSummaries: [
      {
        id: 1,
        title: 'ملخص شامل: هياكل البيانات و Big-O في 12 دقيقة',
        track: 'engineering',
        subject: 'البرمجة',
        teacher_name: 'أستاذ StudyHub',
        duration_label: '12:00',
        video_url: '',
        notes_markdown: '### أهم النقاط\n- البحث الثنائي يعمل بزمن `O(log n)`.\n- المكدس Stack يتبع LIFO.',
        views: 215,
      } as any,
    ],
    exams: [
      {
        id: 1,
        title: 'امتحان تجريبي — أساسيات الفيزياء والكهرباء',
        track: 'all',
        subject: 'الفيزياء',
        duration_minutes: 20,
        is_free: 1,
        price_points: 0,
        questions: [
          {
            id: 101,
            question_text: 'في دائرة RC، ما وحدة قياس حاصل ضرب المقاومة في السعة (R × C)؟',
            options: ['الأوم', 'الفاراد', 'الثانية', 'الأمبير'],
            correct_index: 2,
            explanation: 'ثابت الزمن τ = R × C يقاس بالثانية.',
          },
        ],
      },
    ],
    attempts: [],
    subscriptions: [],
    vouchers: [],
    premiumRequests: [],
    notifications: [
      {
        id: 1,
        title: 'أهلاً بك في StudyHub!',
        body: 'لوحة التحكم وجاهزية المنصة مفعّلة بالكامل.',
        created_at: new Date().toISOString(),
      },
    ],
    feedbackTickets: [],
    auditLogs: [
      {
        id: 1,
        actor_name: 'النظام',
        action: 'تشغيل المنصة',
        target_type: 'system',
        target_id: '1',
        details: 'تهيئة بيئة StudyHub بنجاح',
        created_at: new Date().toISOString(),
      } as any,
    ],
    tasks: [],
    flashcards: [],
  };
}

function readDb(): StaticDbState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const init = defaultState();
      localStorage.setItem(STORE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

function writeDb(db: StaticDbState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

function makeLocalToken(userId: number, impersonatorId?: number): string {
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ id: userId, impersonatorId: impersonatorId || null }))));
  return `local.${payload}`;
}

function readLocalToken(token: string | null): { id: number; impersonatorId: number | null } | null {
  if (!token) return null;
  if (token.startsWith('local.')) {
    try {
      const raw = token.slice(6);
      const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
      return { id: Number(parsed.id), impersonatorId: parsed.impersonatorId ? Number(parsed.impersonatorId) : null };
    } catch {
      return null;
    }
  }
  return null;
}

function toUserProfile(u: StoredUser): UserProfile {
  const { password: _pw, is_banned: _b, is_content_hidden: _h, has_password: _hp, created_at: _c, ...rest } = u;
  return rest;
}

function parseBody(options: RequestInit): any {
  if (!options.body || typeof options.body !== 'string') return {};
  try {
    return JSON.parse(options.body);
  } catch {
    return {};
  }
}

export async function handleStaticLocalApi(path: string, options: RequestInit = {}): Promise<any> {
  const db = readDb();
  const method = (options.method || 'GET').toUpperCase();
  const cleanPath = path.split('?')[0];
  const body = parseBody(options);
  const authInfo = readLocalToken(getToken());
  const currentUser = authInfo ? db.users.find((u) => u.id === authInfo.id) || null : null;

  const log = (action: string, targetType: string, targetId: string | number, details: string) => {
    db.auditLogs.unshift({
      id: Date.now(),
      actor_name: currentUser?.name || 'الإدارة',
      action,
      target_type: targetType,
      target_id: String(targetId),
      details,
      created_at: new Date().toISOString(),
    } as any);
    db.auditLogs = db.auditLogs.slice(0, 80);
  };

  // ---------- PLATFORM & SETUP ----------
  if (cleanPath === '/admin/setup-status' && method === 'GET') {
    const hasAdmin = db.users.some((u) => u.role === 'admin');
    return { isSetupDone: hasAdmin };
  }

  if (cleanPath === '/platform/config' && method === 'GET') {
    return { platform: db.platform };
  }

  if (cleanPath === '/admin/setup' && method === 'POST') {
    if (db.users.some((u) => u.role === 'admin')) {
      throw new Error('تم إنشاء الأدمن بالفعل');
    }
    const id = Math.max(0, ...db.users.map((u) => u.id)) + 1;
    const newAdmin = makeStoredUser({
      id,
      name: String(body.name || 'مدير StudyHub').trim(),
      phone: String(body.phone || '01000000000').trim(),
      email: String(body.email || 'admin@studyhub.eg').trim(),
      role: 'admin',
      coins: 9999,
      is_premium: 1,
      has_password: true,
      password: String(body.password || '123456780'),
      avatar_url: '/logo.jpg',
    });
    db.users.unshift(newAdmin);
    writeDb(db);
    return { ok: true, token: makeLocalToken(newAdmin.id), user: toUserProfile(newAdmin) };
  }

  if (cleanPath === '/admin/login' && method === 'POST') {
    const idVal = String(body.identifier || body.phone || '').trim().toLowerCase();
    const pw = String(body.password || '');
    const staff = db.users.filter((u) => u.role === 'admin' || u.role === 'sub_admin');
    let match: StoredUser | undefined;
    if (!idVal || idVal === 'admin') {
      match = staff.find((u) => u.password === pw);
    } else {
      match = staff.find(
        (u) =>
          (u.phone.toLowerCase() === idVal || (u.email || '').toLowerCase() === idVal) &&
          u.password === pw
      );
    }
    if (!match) {
      throw new Error('بيانات الأدمن غير صحيحة');
    }
    log('تسجيل دخول الأدمن', 'user', match.id, `دخول ${match.name}`);
    writeDb(db);
    return { ok: true, token: makeLocalToken(match.id), user: toUserProfile(match) };
  }

  // ---------- STUDENT / USER AUTH ----------
  if (cleanPath === '/auth/login-email' && method === 'POST') {
    const idVal = String(body.identifier || '').trim().toLowerCase();
    const pw = String(body.password || '');
    const found = db.users.find(
      (u) =>
        (u.phone.toLowerCase() === idVal || (u.email || '').toLowerCase() === idVal) &&
        u.password === pw
    );
    if (!found) {
      throw new Error('بيانات الدخول غير صحيحة');
    }
    if (found.is_banned) {
      throw new Error('تم تجميد هذا الحساب من الإدارة');
    }
    return { ok: true, token: makeLocalToken(found.id), user: toUserProfile(found) };
  }

  if (cleanPath === '/auth/send-otp' && method === 'POST') {
    return { ok: true, whatsappDemoCode: '123456', message: 'تم إرسال كود الدخول (123456)' };
  }

  if (cleanPath === '/auth/verify-otp' && method === 'POST') {
    const phone = String(body.phone || '01012345678').trim();
    const code = String(body.otpCode || '').trim();
    if (code !== '123456') {
      throw new Error('كود التحقق غير صحيح (استخدم 123456)');
    }
    let userRow = db.users.find((x) => x.phone === phone);
    if (!userRow) {
      const id = Math.max(0, ...db.users.map((x) => x.id)) + 1;
      userRow = makeStoredUser({
        id,
        name: String(body.name || 'طالب StudyHub').trim(),
        phone,
        role: 'student',
        coins: 100,
        has_password: false,
        password: '',
      });
      db.users.push(userRow);
      writeDb(db);
    }
    return { ok: true, token: makeLocalToken(userRow.id), user: toUserProfile(userRow) };
  }

  if (cleanPath === '/auth/register-full' && method === 'POST') {
    const phone = String(body.phone || '').trim();
    if (!phone) throw new Error('رقم الهاتف مطلوب');
    if (db.users.some((x) => x.phone === phone)) {
      throw new Error('رقم الهاتف مسجل بالفعل');
    }
    const id = Math.max(0, ...db.users.map((x) => x.id)) + 1;
    const track = (body.track || 'engineering') as TrackId;
    const newStudent = makeStoredUser({
      id,
      name: String(body.name || 'طالب جديد').trim(),
      phone,
      email: String(body.email || '').trim(),
      role: 'student',
      track,
      elective_subject: String(body.elective_subject || getTrackConfig(track).electiveOptions[0].name),
      coins: 150,
      has_password: Boolean(body.password),
      password: String(body.password || '123456'),
      governorate: String(body.governorate || 'القاهرة'),
      school: String(body.school || 'ثانوية عامة'),
      xp_weekly: 50,
    });
    db.users.push(newStudent);
    writeDb(db);
    return { ok: true, token: makeLocalToken(newStudent.id), user: toUserProfile(newStudent) };
  }

  if (cleanPath === '/me' && method === 'GET') {
    const me = currentUser;
    if (!me) throw new Error('يرجى تسجيل الدخول');
    return {
      user: toUserProfile(me),
      impersonatorId: authInfo?.impersonatorId || null,
      weeklyStats: [
        { day: 'أحد', hours: 1.5, pomodoros: 3 },
        { day: 'اثنين', hours: 2.0, pomodoros: 4 },
        { day: 'ثلاثاء', hours: 1.2, pomodoros: 2 },
        { day: 'أربعاء', hours: 2.5, pomodoros: 5 },
        { day: 'خميس', hours: 1.8, pomodoros: 3 },
        { day: 'جمعة', hours: 3.0, pomodoros: 6 },
        { day: 'سبت', hours: 2.2, pomodoros: 4 },
      ],
      notifications: db.notifications,
      ads: db.ads,
      platform: db.platform,
    };
  }

  // ---------- ADMIN PANEL ENDPOINTS ----------
  if (cleanPath === '/admin/overview' && method === 'GET') {
    const students = db.users.filter((u) => u.role === 'student');
    return {
      ads: db.ads,
      totalStudents: students.length,
      totalTrees: db.users.reduce((acc, u) => acc + (u.trees_completed || 0), 0),
      students,
      reports: [],
      premiumRequests: db.premiumRequests,
    };
  }

  if (cleanPath === '/admin/users' && method === 'GET') {
    return { users: db.users };
  }

  if (cleanPath === '/admin/users' && method === 'POST') {
    const id = Math.max(0, ...db.users.map((u) => u.id)) + 1;
    const track = (body.track || 'engineering') as TrackId;
    const u = makeStoredUser({
      id,
      name: String(body.name || 'مستخدم جديد').trim(),
      phone: String(body.phone || `010${Math.floor(10000000 + Math.random() * 89999999)}`).trim(),
      email: String(body.email || '').trim(),
      role: (body.role || 'student') as UserRole,
      track,
      elective_subject: String(body.elective_subject || getTrackConfig(track).electiveOptions[0].name),
      is_premium: body.is_premium ? 1 : 0,
      has_password: true,
      password: String(body.password || '123456'),
    });
    db.users.unshift(u);
    if (u.role === 'teacher') db.teachers.unshift(u);
    log('إنشاء حساب', 'user', id, `تم إنشاء ${u.name}`);
    writeDb(db);
    return { ok: true, user: u };
  }

  const impMatch = cleanPath.match(/^\/admin\/users\/(\d+)\/impersonate$/);
  if (impMatch && method === 'POST') {
    const target = db.users.find((u) => u.id === Number(impMatch[1]));
    if (!target) throw new Error('الحساب غير موجود');
    return { ok: true, token: makeLocalToken(target.id, currentUser?.id || 1), user: toUserProfile(target) };
  }

  const userMatch = cleanPath.match(/^\/admin\/users\/(\d+)$/);
  if (userMatch) {
    const uid = Number(userMatch[1]);
    const idx = db.users.findIndex((u) => u.id === uid);
    if (idx === -1) throw new Error('الحساب غير موجود');
    if (method === 'PUT') {
      const target = db.users[idx];
      if (body.clearPassword) {
        target.password = '';
        target.has_password = false;
      } else {
        if (body.name !== undefined) target.name = String(body.name);
        if (body.phone !== undefined) target.phone = String(body.phone);
        if (body.email !== undefined) target.email = String(body.email);
        if (body.role !== undefined) target.role = body.role;
        if (body.track !== undefined) target.track = body.track;
        if (body.elective_subject !== undefined) target.elective_subject = body.elective_subject;
        if (body.coins !== undefined) target.coins = Number(body.coins);
        if (body.trees_completed !== undefined) target.trees_completed = Number(body.trees_completed);
        if (body.is_premium !== undefined) target.is_premium = body.is_premium ? 1 : 0;
        if (body.is_banned !== undefined) target.is_banned = body.is_banned ? 1 : 0;
        if (body.newPassword) {
          target.password = String(body.newPassword);
          target.has_password = true;
        }
      }
      log('تعديل حساب', 'user', uid, `تحديث ${target.name}`);
      writeDb(db);
      return { ok: true, user: target };
    }
    if (method === 'DELETE') {
      const removed = db.users.splice(idx, 1)[0];
      log('حذف حساب', 'user', uid, `حذف ${removed?.name}`);
      writeDb(db);
      return { ok: true };
    }
  }

  if (cleanPath === '/admin/content' && method === 'GET') {
    return {
      teachers: db.teachers,
      lessons: db.lessons,
      courses: db.courses,
      summaries: db.summaries,
      books: db.books,
    };
  }

  if (cleanPath === '/admin/teachers' && method === 'POST') {
    const id = Math.max(0, ...db.users.map((u) => u.id), ...db.teachers.map((t) => t.id)) + 1;
    const t = {
      id,
      name: String(body.name || 'مدرس').trim(),
      phone: String(body.phone || '').trim(),
      email: String(body.email || '').trim(),
      track: (body.track || 'engineering') as TrackId,
      is_content_hidden: 0,
    };
    db.teachers.unshift(t);
    db.users.unshift(
      makeStoredUser({
        id,
        name: t.name,
        phone: t.phone,
        email: t.email,
        role: 'teacher',
        track: t.track,
        is_premium: 1,
        has_password: true,
        password: String(body.password || '123456'),
      })
    );
    writeDb(db);
    return { ok: true, teacher: t };
  }

  if (cleanPath === '/admin/lessons/reorder' && method === 'POST') {
    const ids: number[] = body.orderedIds || [];
    db.lessons.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    writeDb(db);
    return { ok: true };
  }

  if (cleanPath === '/admin/lessons' && method === 'POST') {
    const item = { id: Date.now(), ...body, is_free: body.is_free ? 1 : 0, is_hidden: 0 };
    db.lessons.push(item);
    writeDb(db);
    return { ok: true, item };
  }
  if (cleanPath === '/admin/courses' && method === 'POST') {
    const item = { id: Date.now(), ...body, is_free: body.is_free ? 1 : 0 };
    db.courses.push(item);
    writeDb(db);
    return { ok: true, item };
  }
  if (cleanPath === '/admin/summaries' && method === 'POST') {
    const item = { id: Date.now(), ...body, is_hidden: 0 };
    db.summaries.push(item);
    writeDb(db);
    return { ok: true, item };
  }
  if (cleanPath === '/admin/books' && method === 'POST') {
    const item = { id: Date.now(), ...body };
    db.books.push(item);
    writeDb(db);
    return { ok: true, item };
  }
  if (cleanPath === '/admin/library/posts' && method === 'POST') {
    const item = { id: Date.now(), ...body, downloads: 0, likes: 0 };
    db.libraryPosts.unshift(item as any);
    writeDb(db);
    return { ok: true, post: item };
  }
  if (cleanPath === '/admin/videos/summaries' && method === 'POST') {
    const item = { id: Date.now(), ...body, views: 0 };
    db.videoSummaries.unshift(item as any);
    writeDb(db);
    return { ok: true, video: item };
  }

  if (cleanPath === '/library/posts' && method === 'GET') {
    return { posts: db.libraryPosts };
  }
  if (cleanPath === '/videos/summaries' && method === 'GET') {
    return { videos: db.videoSummaries };
  }

  if (cleanPath === '/admin/exams' && method === 'GET') {
    return { exams: db.exams, attempts: db.attempts };
  }
  if (cleanPath === '/admin/exams' && method === 'POST') {
    const ex = { id: Date.now(), ...body, questions: [] };
    db.exams.unshift(ex);
    writeDb(db);
    return { ok: true, id: ex.id, exam: ex };
  }

  const examQMatch = cleanPath.match(/^\/admin\/exams\/(\d+)\/questions$/);
  if (examQMatch && method === 'POST') {
    const ex = db.exams.find((e) => e.id === Number(examQMatch[1]));
    if (ex) {
      ex.questions.push({ id: Date.now(), ...body });
      writeDb(db);
    }
    return { ok: true };
  }

  if (cleanPath === '/admin/finance' && method === 'GET') {
    return { subscriptions: db.subscriptions, vouchers: db.vouchers, courses: db.courses };
  }
  if (cleanPath === '/admin/subscriptions/grant' && method === 'POST') {
    const sub = {
      id: Date.now(),
      ...body,
      user_id: Number(body.userId),
      user_name: db.users.find((u) => u.id === Number(body.userId))?.name,
      status: 'active',
    };
    db.subscriptions.unshift(sub);
    if (body.target_type === 'premium') {
      const u = db.users.find((x) => x.id === Number(body.userId));
      if (u) u.is_premium = 1;
    }
    writeDb(db);
    return { ok: true, subscription: sub };
  }
  if (cleanPath === '/admin/vouchers/generate' && method === 'POST') {
    const count = Math.min(100, Math.max(1, Number(body.count) || 1));
    const prefix = String(body.prefix || 'SH').toUpperCase();
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      const code = body.custom_code && i === 0
        ? String(body.custom_code).toUpperCase()
        : `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      codes.push(code);
      db.vouchers.unshift({
        id: Date.now() + i,
        code,
        reward_type: body.reward_type || 'coins',
        value_amount: Number(body.value_amount || 100),
        target_ref: body.target_ref || '',
        max_uses: Number(body.max_uses || 1),
        used_count: 0,
        is_active: 1,
      });
    }
    writeDb(db);
    return { ok: true, codes };
  }

  if (cleanPath === '/admin/platform-settings' && method === 'PUT') {
    db.platform = { ...db.platform, ...body };
    log('تحديث إعدادات المنصة', 'platform', 'config', `صيانة=${db.platform.maintenance_mode}`);
    writeDb(db);
    return { ok: true, platform: db.platform };
  }

  if (cleanPath === '/admin/ads' && method === 'PUT') {
    db.ads = { ...db.ads, ...body };
    writeDb(db);
    return { ok: true, ads: db.ads };
  }

  if (cleanPath === '/admin/notifications/send' && method === 'POST') {
    db.notifications.unshift({
      id: Date.now(),
      user_id: body.targetUserId || null,
      title: String(body.title || ''),
      body: String(body.body || ''),
      created_at: new Date().toISOString(),
    });
    writeDb(db);
    return { ok: true };
  }

  if (cleanPath === '/admin/logs' && method === 'GET') {
    return { logs: db.auditLogs };
  }

  if (cleanPath === '/admin/feedback' && method === 'GET') {
    return { tickets: db.feedbackTickets };
  }

  const fbMatch = cleanPath.match(/^\/admin\/feedback\/(\d+)$/);
  if (fbMatch && method === 'PUT') {
    const t = db.feedbackTickets.find((x) => x.id === Number(fbMatch[1]));
    if (t) t.status = body.status === 'resolved' ? 'resolved' : 'open';
    writeDb(db);
    return { ok: true };
  }

  if (cleanPath === '/support/feedback') {
    if (method === 'GET') {
      return { tickets: db.feedbackTickets };
    }
    if (method === 'POST') {
      const t = {
        id: Date.now(),
        user_id: currentUser?.id || 2,
        user_name: currentUser?.name || 'طالب StudyHub',
        user_phone: currentUser?.phone || '',
        category: body.category || 'suggestion',
        rating: Number(body.rating || 5),
        subject: String(body.subject || ''),
        message: String(body.message || ''),
        status: 'open',
        created_at: new Date().toISOString(),
      };
      db.feedbackTickets.unshift(t);
      writeDb(db);
      return { ok: true, ticket: t, message: 'تم حفظ رسالتك بنجاح!' };
    }
  }

  if (cleanPath === '/account/logout-all' && method === 'POST') {
    return { ok: true, token: getToken(), message: 'تم تسجيل الخروج من جميع الأجهزة الأخرى.' };
  }

  // Generic delete/toggle handlers for CMS sub-items
  const genericCmsMatch = cleanPath.match(/^\/admin\/(teachers|lessons|courses|summaries|books|library\/posts|videos\/summaries|exams|questions|vouchers|attempts)\/(\d+)(\/.*)?$/);
  if (genericCmsMatch) {
    const [, kind, idStr, sub] = genericCmsMatch;
    const id = Number(idStr);
    const listMap: Record<string, any[]> = {
      teachers: db.teachers,
      lessons: db.lessons,
      courses: db.courses,
      summaries: db.summaries,
      books: db.books,
      'library/posts': db.libraryPosts,
      'videos/summaries': db.videoSummaries,
      exams: db.exams,
      vouchers: db.vouchers,
      attempts: db.attempts,
    };
    const arr = listMap[kind];
    if (method === 'DELETE' && arr) {
      const idx = arr.findIndex((x) => x.id === id);
      if (idx !== -1) arr.splice(idx, 1);
      writeDb(db);
      return { ok: true };
    }
    if (method === 'PUT' && arr) {
      const item = arr.find((x) => x.id === id);
      if (item) {
        if (sub === '/toggle') item.is_active = item.is_active ? 0 : 1;
        else Object.assign(item, body);
      }
      writeDb(db);
      return { ok: true, item };
    }
  }

  // Safe workspace defaults when browsed statically
  if (cleanPath === '/tasks') return { tasks: db.tasks };
  if (cleanPath === '/flashcards') return { cards: db.flashcards };
  if (cleanPath === '/exams') return { exams: db.exams };
  if (cleanPath === '/question-bank') return { questions: db.exams[0]?.questions || [] };
  if (cleanPath === '/home/dashboard') return { tasks: db.tasks, recentLibrary: db.libraryPosts, leaderboard: [] };
  if (cleanPath === '/focus/stats') return { stats: [], totalSeconds: 0 };

  return { ok: true };
}
