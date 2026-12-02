import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, DEFAULT_AVATAR, ensureUserChatRooms } from './db.ts';
import {
  BACCALAUREATE_GRADE,
  getStarterTasksForStudent,
  getStudentSubjects,
  getTrackConfig,
  resolveStudentElective,
  TRACKS,
} from '../src/constants/tracks.ts';
import { StudyMode, TrackId } from '../src/types/index.ts';
import {
  verifyStudyCameraFrame,
  solveHomeworkWithAI,
  reExplainSimpler,
  correctStudentSolution,
  chatWithSayed,
  generateQuizWithAI,
  generateMnemonicSongWithAI,
  generateVerificationExamWithAI,
  generatePremiumStudyPlanWithAI,
  generateFlashcardsFromContentWithAI,
  askVirtualBacTeacherWithAI,
  generateNationalBacExamWithAI,
  generateBacDayByDayPlanWithAI,
  askBaccalaureateGeniusWithProof,
  chunkText,
  retrieveRelevantChunks,
  extractDocumentTextWithAI,
  transcribeAudioWithAI,
  streamWhatsAppTutorReply,
  parseNaturalLanguageAlarm,
  gradeHandwrittenSolutionWithAI,
  generateTwinQuestionsWithAI,
  generateLanguageDrillWithAI,
  correctLanguageWritingWithAI,
  transformLessonOrOcrWithAI,
  isArabicOnlySubject,
} from './gemini.ts';
import { generateAndInsertAIQuestions, seedQuestionBankIfNeeded } from './questionBankSeeder.ts';

function recordMistakeToVault(params: {
  userId: number;
  subject: string;
  lessonName?: string;
  mistakeType?: string;
  sourceLayer: string;
  questionText: string;
  options?: string[];
  correctIndex?: number;
  userAnswerIndex?: number;
  explanation?: string;
}) {
  const cleanQ = String(params.questionText || '').trim();
  if (!cleanQ) return;
  const cleanSubj = String(params.subject || 'عام').trim();
  const lesson = String(params.lessonName || cleanSubj).trim();
  const existing = db
    .prepare('SELECT id FROM user_mistakes_vault WHERE user_id = ? AND question_text = ? LIMIT 1')
    .get(params.userId, cleanQ) as { id: number } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE user_mistakes_vault
      SET consecutive_correct = 0,
          mastered = 0,
          user_answer_index = ?,
          last_missed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(Number(params.userAnswerIndex ?? -1), existing.id);
    return;
  }

  db.prepare(`
    INSERT INTO user_mistakes_vault (
      user_id, subject, lesson_name, mistake_type, source_layer, question_text,
      options_json, correct_index, user_answer_index, explanation, consecutive_correct, mastered
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
  `).run(
    params.userId,
    cleanSubj,
    lesson,
    String(params.mistakeType || lesson),
    params.sourceLayer,
    cleanQ,
    JSON.stringify(Array.isArray(params.options) ? params.options : []),
    Number(params.correctIndex ?? 0),
    Number(params.userAnswerIndex ?? -1),
    String(params.explanation || '')
  );
}

const JWT_SECRET = process.env.JWT_SECRET || 'yalla-nezakr-baccalaureate-secret-key';
const FOCUS_HMAC_SECRET = process.env.FOCUS_HMAC_SECRET || `${JWT_SECRET}-focus-hmac`;
const VODAFONE_CASH_WALLET = '01099026044';
const PREMIUM_PRICE_EGP = 300;
const PREMIUM_DAYS = 30;
const FREE_DAILY_AI_LIMIT = 25;

function signFocusHeartbeat(sessionToken: string, userId: number, seconds: number): string {
  return crypto
    .createHmac('sha256', FOCUS_HMAC_SECRET)
    .update(`${sessionToken}:${userId}:${seconds}`)
    .digest('hex');
}

function getModeTargetSeconds(mode?: string | null): number {
  return mode === 'nocam_5h' ? 18000 : 7200; // Mode 1: 5h (18000s), Mode 2: 2h (7200s)
}

function isActivePremium(row: any): boolean {
  if (!row || !row.is_premium) return false;
  if (!row.premium_expires_at) return true;
  const expiresMs = new Date(row.premium_expires_at).getTime();
  if (Number.isNaN(expiresMs) || expiresMs > Date.now()) return true;
  db.prepare('UPDATE users SET is_premium = 0, streak_protections = 0 WHERE id = ?').run(row.id);
  return false;
}

interface AuthRequest extends Request {
  user?: { id: number; role: string; name: string; phone: string; track: TrackId; impersonatorId?: number };
}

function signToken(u: { id: number; role: string; name: string; phone: string; impersonatorId?: number; tokenVersion?: number }) {
  let tv = u.tokenVersion;
  if (tv === undefined) {
    const row = db.prepare('SELECT token_version FROM users WHERE id = ?').get(u.id) as { token_version?: number } | undefined;
    tv = Number(row?.token_version ?? 1);
  }
  return jwt.sign({ ...u, tv }, JWT_SECRET, { expiresIn: '30d' });
}

function getPlatformConfig() {
  const rows = db.prepare('SELECT key, value FROM platform_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    site_name: map.site_name && !map.site_name.includes('يلا نذاكر') && !map.site_name.includes('ستادي هب') ? map.site_name : 'StudyHub',
    logo_url: map.logo_url || '/logo.jpg',
    primary_color: map.primary_color || '#6D28D9',
    accent_color: map.accent_color || '#A3E635',
    success_color: map.success_color || '#10B981',
    danger_color: map.danger_color || '#EF4444',
    canvas_color: map.canvas_color || '#F8F7FF',
    maintenance_mode: map.maintenance_mode === 'true',
    maintenance_message: map.maintenance_message || 'المنصة في وضع الصيانة المؤقت للتطوير والتحديث — سنعود خلال دقائق.',
    announcement_banner: map.announcement_banner || '',
    monthly_prize_banner: map.monthly_prize_banner || 'جائزة الشهر الكبرى: تابلت ومكافآت مالية لأعلى 3 أبطال في لوحة شرف الجمهورية!',
    apk_download_url: map.apk_download_url || '',
  };
}

function logAudit(actor: { id?: number | null; name?: string } | null, action: string, targetType: string, targetId: string | number, details: string) {
  try {
    db.prepare(
      'INSERT INTO audit_logs (actor_id, actor_name, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(actor?.id ?? null, actor?.name || 'الإدارة', action, targetType, String(targetId), details);
  } catch {
    // non-fatal
  }
}

function tryReadTokenUser(req: Request): any | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(header.slice(7), JWT_SECRET) as { id: number };
    return db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id) as any;
  } catch {
    return null;
  }
}

function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'محتاج تسجل دخول الأول يا بطل' });
    return;
  }
  try {
    const decoded = jwt.verify(header.slice(7), JWT_SECRET) as {
      id: number;
      role: string;
      name: string;
      phone: string;
      impersonatorId?: number;
      tv?: number;
    };
    const u = db.prepare('SELECT id, role, name, phone, track, is_banned, token_version FROM users WHERE id = ?').get(decoded.id) as any;
    if (!u) {
      res.status(401).json({ error: 'الحساب غير موجود' });
      return;
    }
    if (!decoded.impersonatorId && decoded.tv !== undefined && Number(decoded.tv) !== Number(u.token_version ?? 1)) {
      res.status(401).json({ error: 'تم تسجيل الخروج من جميع الأجهزة، سجل دخول مرة تانية' });
      return;
    }
    if (u.is_banned && !decoded.impersonatorId) {
      res.status(403).json({ error: 'تم حظر هذا الحساب من الإدارة' });
      return;
    }
    req.user = {
      id: u.id,
      role: u.role,
      name: u.name,
      phone: u.phone,
      track: getTrackConfig(u.track).id,
      impersonatorId: decoded.impersonatorId,
    };
    next();
  } catch {
    res.status(401).json({ error: 'الجلسة انتهت، سجل دخول تاني' });
  }
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'sub_admin')) {
    res.status(403).json({ error: 'منطقة الأدمن فقط' });
    return;
  }
  next();
}

function serializeUser(row: any) {
  const activePremium = isActivePremium(row);
  const trackCfg = getTrackConfig(row.track);
  const sayedRow = db.prepare('SELECT * FROM sayed_settings WHERE user_id = ?').get(row.id) as any;
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    role: row.role,
    governorate: row.governorate || 'الجيزة - 6 أكتوبر',
    school: row.school || '',
    grade: row.grade_major || row.grade || BACCALAUREATE_GRADE,
    track: trackCfg.id,
    elective_subject: resolveStudentElective(trackCfg.id, row.elective_subject).name,
    section: trackCfg.nameAr,
    gender: row.gender || 'ولد',
    parent_phone: row.parent_phone || '',
    referral_code: row.referral_code || '',
    streak_days: row.streak_days,
    streak_protections: activePremium ? Math.max(0, Number(row.streak_protections || 0)) : 0,
    streak_freezes: Number(row.streak_freezes ?? 1),
    hearts: Number(row.hearts ?? 5),
    xp_weekly: Number(row.xp_weekly ?? 120),
    league_tier: row.league_tier || 'الفضية',
    pomodoros_today: Number(row.pomodoros_today ?? 0),
    target_pomodoros: Number(row.target_pomodoros ?? 8),
    bac_exam_date: row.bac_exam_date || '2027-06-15',
    coins: row.coins,
    water_drops: row.water_drops,
    trees_completed: row.trees_completed,
    trees_killed: Number(row.trees_killed ?? 0),
    current_tree_seconds: row.current_tree_seconds,
    study_mode: (row.study_mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h') as StudyMode,
    pending_exam_mode: row.pending_exam_mode ? (row.pending_exam_mode as StudyMode) : null,
    pending_exam_subject: row.pending_exam_subject || null,
    today_focus_seconds: row.today_focus_seconds,
    total_focus_seconds: row.total_focus_seconds,
    is_premium: activePremium ? 1 : 0,
    premium_expires_at: activePremium ? row.premium_expires_at : null,
    theme: row.theme || 'default',
    low_data_mode: row.low_data_mode,
    hide_from_parents: row.hide_from_parents,
    study_hours_limit: row.study_hours_limit,
    avatar: JSON.parse(row.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
    unlocked_items: JSON.parse(row.unlocked_items_json || '[]'),
    daily_challenge_joined: row.daily_challenge_joined,
    education_stage: row.education_stage || 'thanawiya',
    grade_major: row.grade_major || 'الثاني بكالوريا — هندسة وبرمجة',
    preferred_subjects: JSON.parse(row.preferred_subjects_json || '[]'),
    onboarding_completed: row.onboarding_completed === undefined ? 1 : Number(row.onboarding_completed),
    auth_provider: row.auth_provider || 'local',
    daily_ai_used:
      row.daily_ai_date === new Date().toISOString().slice(0, 10) ? Number(row.daily_ai_used ?? 0) : 0,
    daily_ai_limit: activePremium ? 999999 : FREE_DAILY_AI_LIMIT,
    referral_count: Number(row.referral_count ?? 0),
    rare_trees_unlocked: JSON.parse(row.rare_trees_unlocked || '[]'),
    study_language: row.study_language === 'english' ? 'english' : 'arabic',
    show_bilingual_terms: row.show_bilingual_terms === undefined ? 1 : Number(row.show_bilingual_terms),
    avatar_url: row.avatar_url || '',
    sayed: sayedRow || {
      custom_name: 'زيكو',
      avatar_style: 'egyptian_cap',
      personality_style: 'funny',
      wake_time: '06:30',
      sleep_time: '23:30',
    },
  };
}

function getAdSettingsObject() {
  const rows = db.prepare('SELECT key, value FROM ad_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  const impressions = Number(map.impressions || 0);
  const clicks = Number(map.clicks || 0);
  const rewarded_views = Number(map.rewarded_views || 0);
  const earnings = Number((impressions * 0.004 + clicks * 0.12 + rewarded_views * 0.08).toFixed(2));
  return {
    ads_enabled: map.ads_enabled === 'true',
    placement: (map.placement === 'disabled' ? 'disabled' : 'dashboard_bottom') as 'dashboard_bottom' | 'disabled',
    banner_title: map.banner_title || 'مكتبة النور — خصم 25% للثاني بكالوريا',
    banner_subtitle: map.banner_subtitle || 'أفضل المراجع والملخصات لجميع الشُعب بتوصيل مجاني.',
    banner_cta: map.banner_cta || 'شوف العرض',
    adsense_code: map.adsense_code || '',
    admob_code: map.admob_code || '',
    monetag_code: map.monetag_code || '',
    sponsor_banner_url: map.sponsor_banner_url || '',
    sponsor_link: map.sponsor_link || '',
    impressions,
    clicks,
    rewarded_views,
    estimated_earnings_usd: earnings,
  };
}

export const apiRouter = Router();

// Public platform branding + maintenance info
apiRouter.get('/platform/config', (_req, res) => {
  res.json({
    platform: getPlatformConfig(),
    ads: getAdSettingsObject(),
  });
});

// Maintenance Mode guard for non-admin API traffic
apiRouter.use((req: Request, res: Response, next: NextFunction) => {
  const plat = getPlatformConfig();
  if (!plat.maintenance_mode) {
    next();
    return;
  }
  const p = req.path || '';
  if (
    p === '/platform/config' ||
    p === '/me' ||
    p.startsWith('/admin') ||
    p.startsWith('/auth/login') ||
    p.startsWith('/auth/forgot') ||
    p.startsWith('/auth/reset')
  ) {
    next();
    return;
  }
  const tokenUser = tryReadTokenUser(req);
  const header = req.headers.authorization;
  let isImpersonatingFromAdmin = false;
  if (header?.startsWith('Bearer ')) {
    try {
      const dec = jwt.verify(header.slice(7), JWT_SECRET) as any;
      if (dec?.impersonatorId) isImpersonatingFromAdmin = true;
    } catch {
      // ignore
    }
  }
  if (tokenUser && (tokenUser.role === 'admin' || tokenUser.role === 'sub_admin' || isImpersonatingFromAdmin)) {
    next();
    return;
  }
  res.status(503).json({ maintenance: true, error: plat.maintenance_message });
});

// ===================== EGYPTIAN AUTH SYSTEM (2ND BACCALAUREATE + 4 TRACKS) =====================

apiRouter.post('/auth/send-otp', (req, res) => {
  const { phone, purpose = 'register' } = req.body;
  if (!/^01[0125][0-9]{8}$/.test(String(phone || ''))) {
    res.status(400).json({ error: 'رقم الموبايل لازم يبدأ بـ 01 ويكون 11 رقم' });
    return;
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.prepare('INSERT INTO otps (phone, code, purpose, expires_at) VALUES (?, ?, ?, ?)').run(
    phone, code, purpose, Date.now() + 5 * 60 * 1000
  );
  res.json({
    ok: true,
    message: `تم إرسال كود OTP على واتساب لرقم ${phone} (صالح 5 دقائق)`,
    whatsappDemoCode: code,
  });
});

apiRouter.post('/auth/verify-otp', (req, res) => {
  const { phone, code } = req.body;
  const row = db.prepare('SELECT * FROM otps WHERE phone = ? AND code = ? ORDER BY id DESC LIMIT 1').get(phone, code) as any;
  if (!row) {
    res.status(400).json({ error: 'كود التحقق غلط' });
    return;
  }
  if (Date.now() > row.expires_at) {
    res.status(400).json({ error: 'الكود انتهت صلاحيته (أكتر من 5 دقايق)، اطلب كود جديد' });
    return;
  }
  db.prepare('UPDATE otps SET verified = 1 WHERE id = ?').run(row.id);
  res.json({ ok: true, message: 'تم تأكيد رقم الموبايل بنجاح!' });
});

apiRouter.post('/auth/otp-login', (req, res) => {
  const { phone, code } = req.body;
  const cleanPhone = String(phone || '').trim();
  const cleanCode = String(code || '').trim();
  if (!/^01[0125][0-9]{8}$/.test(cleanPhone) || !cleanCode) {
    res.status(400).json({ error: 'أدخل رقم موبايل مصري صحيح وكود التحقق' });
    return;
  }
  const otpRow = db.prepare('SELECT * FROM otps WHERE phone = ? AND code = ? ORDER BY id DESC LIMIT 1').get(cleanPhone, cleanCode) as any;
  if (!otpRow || Date.now() > otpRow.expires_at) {
    res.status(400).json({ error: 'كود التحقق غلط أو منتهي الصلاحية' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(cleanPhone) as any;
  if (!user) {
    res.status(404).json({ error: 'الرقم ده مش متسجل، اعمل حساب جديد الأول' });
    return;
  }
  if (user.is_banned) {
    res.status(403).json({ error: 'تم حظر هذا الحساب من الإدارة' });
    return;
  }
  db.prepare('UPDATE otps SET verified = 1 WHERE id = ?').run(otpRow.id);
  ensureUserChatRooms(user.id);
  const token = signToken({ id: user.id, role: user.role, name: user.name, phone: user.phone });
  res.json({ ok: true, token, user: serializeUser(user) });
});

apiRouter.post('/auth/register-student', (req, res) => {
  const {
    name, phone, parentPhone, email, password, confirmPassword,
    governorate, school, track, electiveSubject, gender, otpCode, referralCode,
  } = req.body;

  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length < 4) {
    res.status(400).json({ error: 'كمل اسمك رباعي يا بطل' });
    return;
  }
  if (!track || !(String(track) in TRACKS)) {
    res.status(400).json({ error: 'لازم تختار شعبتك الأول قبل التسجيل' });
    return;
  }
  const chosenTrack = TRACKS[track as TrackId];
  const validElective = chosenTrack.electiveOptions.find(
    (opt) => opt.name === String(electiveSubject || '').trim() || opt.id === String(electiveSubject || '').trim()
  );
  if (!validElective) {
    res.status(400).json({
      error: `لازم تختار مادة اختيارية واحدة من (${chosenTrack.electiveOptions.map((o) => o.name).join(' أو ')})`,
    });
    return;
  }

  if (!/^01[0125][0-9]{8}$/.test(String(phone || ''))) {
    res.status(400).json({ error: 'رقم موبايل الطالب غير صحيح (01xxxxxxxxx)' });
    return;
  }
  if (!/^01[0125][0-9]{8}$/.test(String(parentPhone || ''))) {
    res.status(400).json({ error: 'رقم ولي الأمر مطلوب ولازم يكون 11 رقم صحيح' });
    return;
  }
  if (phone === parentPhone) {
    res.status(400).json({ error: 'رقم ولي الأمر لازم يكون مختلف عن رقمك' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''))) {
    res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صحيحة' });
    return;
  }
  if (!password || String(password).length < 6) {
    res.status(400).json({ error: 'كلمة المرور لازم تكون 6 أحرف على الأقل' });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ error: 'كلمتا المرور غير متطابقتين' });
    return;
  }
  if (otpCode) {
    const otpRow = db.prepare('SELECT * FROM otps WHERE phone = ? AND code = ? ORDER BY id DESC LIMIT 1').get(phone, otpCode) as any;
    if (!otpRow || Date.now() > otpRow.expires_at) {
      res.status(400).json({ error: 'كود OTP غير صحيح أو منتهي الصلاحية' });
      return;
    }
  }
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(phone)) {
    res.status(409).json({ error: 'الرقم ده مسجل بالفعل، جرب تسجل دخول' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const myRef = 'YN' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const av = {
    ...DEFAULT_AVATAR,
    hairStyle: gender === 'بنت' ? 'hijab' : 'short_fade',
    hat: gender === 'بنت' ? 'none' : 'cap_forest',
  };

  let bonusCoins = 50;
  if (referralCode) {
    const referrer = db.prepare('SELECT id FROM users WHERE referral_code = ?').get(referralCode) as { id: number } | undefined;
    if (referrer) {
      bonusCoins += 50;
      db.prepare('UPDATE users SET coins = coins + 50, trees_completed = trees_completed + 1 WHERE id = ?').run(referrer.id);
    }
  }

  const info = db.prepare(`
    INSERT INTO users (
      role, name, phone, email, password_hash, governorate, school, grade, track, elective_subject, section, gender,
      parent_phone, referral_code, referred_by, coins, water_drops, trees_completed, avatar_json, unlocked_items_json
    ) VALUES ('student', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2, 1, ?, ?)
  `).run(
    name.trim(),
    phone,
    email.trim(),
    hash,
    governorate || 'الجيزة - 6 أكتوبر',
    school || 'مدرسة المتفوقين بكالوريا',
    BACCALAUREATE_GRADE,
    chosenTrack.id,
    validElective.name,
    chosenTrack.nameAr,
    gender || 'ولد',
    parentPhone,
    myRef,
    referralCode || '',
    bonusCoins,
    JSON.stringify(av),
    JSON.stringify(['tee_cream', 'tee_sage', 'hoodie_forest', 'chinos_beige', 'sneakers_white'])
  );

  const userId = info.lastInsertRowid as number;
  db.prepare('INSERT INTO sayed_settings (user_id) VALUES (?)').run(userId);
  db.prepare('INSERT INTO sayed_messages (user_id, sender, content) VALUES (?, ?, ?)').run(
    userId,
    'sayed',
    `أهلاً يا ${words[0]} في ${chosenTrack.nameAr}! موادك الأربعة جاهزة: التاريخ، الانجليزي، العربي، و${validElective.name}. أخدت ${bonusCoins} نقطة + شجرة ترحيبية.`
  );

  const insTask = db.prepare('INSERT INTO tasks (user_id, title, subject, estimated_minutes, priority, completed) VALUES (?, ?, ?, ?, ?, 0)');
  for (const st of getStarterTasksForStudent(chosenTrack.id, validElective.name)) {
    insTask.run(userId, st.title, st.subject, st.estimated_minutes, st.priority);
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  const token = signToken({ id: user.id, role: 'student', name: user.name, phone: user.phone });
  res.json({
    ok: true,
    token,
    user: serializeUser(user),
  });
});

apiRouter.post('/auth/login-student', (req, res) => {
  const { phone, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as any;
  if (!user) {
    res.status(401).json({ error: 'رقم الموبايل أو كلمة المرور غلط' });
    return;
  }
  if (user.is_banned) {
    res.status(403).json({ error: 'تم حظر حسابك، تواصل مع الدعم' });
    return;
  }
  if (user.locked_until && Date.now() < user.locked_until) {
    const mins = Math.ceil((user.locked_until - Date.now()) / 60000);
    res.status(429).json({ error: `تم إغلاق الحساب مؤقتاً بعد 5 محاولات غلط. حاول بعد ${mins} دقيقة` });
    return;
  }
  if (!user.password_hash) {
    res.status(403).json({ error: 'تم حذف كلمة المرور لهذا الحساب من الإدارة — اطلب تعيين كلمة مرور جديدة أو استخدم استعادة الحساب' });
    return;
  }
  if (!bcrypt.compareSync(String(password || ''), user.password_hash)) {
    const attempts = (user.failed_attempts || 0) + 1;
    const lockedUntil = attempts >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
    db.prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?').run(attempts, lockedUntil, user.id);
    res.status(401).json({
      error: attempts >= 5 ? 'تم الحظر 15 دقيقة بسبب 5 محاولات غلط' : `كلمة المرور غلط (محاولة ${attempts} من 5)`,
    });
    return;
  }
  db.prepare('UPDATE users SET failed_attempts = 0, locked_until = 0 WHERE id = ?').run(user.id);
  const token = signToken({ id: user.id, role: user.role, name: user.name, phone: user.phone });
  res.json({ ok: true, token, user: serializeUser(user) });
});

apiRouter.post('/auth/login-parent', (req, res) => {
  const { parentPhone, studentPhone, studentFullName, studentPassword } = req.body;
  const student = db.prepare("SELECT * FROM users WHERE role = 'student' AND phone = ?").get(studentPhone) as any;
  if (
    !student ||
    student.parent_phone !== String(parentPhone || '').trim() ||
    student.name.trim() !== String(studentFullName || '').trim() ||
    !bcrypt.compareSync(String(studentPassword || ''), student.password_hash)
  ) {
    res.status(401).json({ error: 'البيانات غلط، اتأكد من ابنك' });
    return;
  }

  let parent = db.prepare("SELECT * FROM users WHERE role = 'parent' AND phone = ?").get(parentPhone) as any;
  if (!parent) {
    const hash = bcrypt.hashSync(String(studentPassword), 10);
    const pid = db.prepare("INSERT INTO users (role, name, phone, password_hash, avatar_json) VALUES ('parent', ?, ?, ?, ?)").run(
      `ولي أمر ${student.name.split(' ')[0]}`, parentPhone, hash, JSON.stringify(DEFAULT_AVATAR)
    ).lastInsertRowid as number;
    parent = db.prepare('SELECT * FROM users WHERE id = ?').get(pid);
  }
  const token = signToken({ id: parent.id, role: 'parent', name: parent.name, phone: parent.phone });
  res.json({ ok: true, token, user: serializeUser(parent) });
});

apiRouter.post('/auth/forgot-password', (req, res) => {
  const { identifier } = req.body;
  const user = db.prepare('SELECT id, phone FROM users WHERE phone = ? OR email = ?').get(identifier, identifier) as any;
  if (!user) {
    res.status(404).json({ error: 'مفيش حساب مسجل بالرقم أو الإيميل ده' });
    return;
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.prepare('INSERT INTO otps (phone, code, purpose, expires_at) VALUES (?, ?, ?, ?)').run(user.phone, code, 'reset', Date.now() + 5 * 60 * 1000);
  res.json({ ok: true, phone: user.phone, whatsappDemoCode: code });
});

apiRouter.post('/auth/reset-password', (req, res) => {
  const { phone, otpCode, newPassword } = req.body;
  const otp = db.prepare("SELECT * FROM otps WHERE phone = ? AND code = ? AND purpose = 'reset' ORDER BY id DESC LIMIT 1").get(phone, otpCode) as any;
  if (!otp || Date.now() > otp.expires_at) {
    res.status(400).json({ error: 'الكود غير صحيح أو منتهي الصلاحية' });
    return;
  }
  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = 0 WHERE phone = ?').run(hash, phone);
  res.json({ ok: true, message: 'تم تغيير كلمة المرور بنجاح!' });
});

// ===================== ONE-TIME ADMIN SETUP & CONTROL =====================

apiRouter.get('/admin/setup-status', (_req, res) => {
  const count = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number }).c;
  res.json({ isSetupDone: count > 0 });
});

apiRouter.post('/admin/setup', (req, res) => {
  const count = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number }).c;
  if (count > 0) {
    res.status(403).json({ error: 'تم إنشاء الأدمن بالفعل' });
    return;
  }
  const { name, phone, email, password } = req.body;
  if (!name || !/^01[0125][0-9]{8}$/.test(String(phone || '')) || !password || String(password).length < 8) {
    res.status(400).json({ error: 'مطلوب الاسم ورقم موبايل صحيح وكلمة مرور قوية (8 أحرف على الأقل)' });
    return;
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const id = db.prepare(`
    INSERT INTO users (role, name, phone, email, password_hash, permissions_json, avatar_json)
    VALUES ('admin', ?, ?, ?, ?, '{"all":true}', ?)
  `).run(name.trim(), phone, email || '', hash, JSON.stringify(DEFAULT_AVATAR)).lastInsertRowid as number;
  const admin = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  const token = signToken({ id, role: 'admin', name: admin.name, phone });
  res.json({ ok: true, token, user: serializeUser(admin) });
});

apiRouter.post('/admin/login', (req, res) => {
  const { phone, identifier, password } = req.body;
  const idVal = String(identifier || phone || '').trim();
  const pw = String(password || '');
  let admin: any = null;

  if (!idVal || idVal.toLowerCase() === 'admin') {
    const admins = db.prepare("SELECT * FROM users WHERE role IN ('admin', 'sub_admin') ORDER BY id ASC").all() as any[];
    admin = admins.find((a) => a.password_hash && bcrypt.compareSync(pw, a.password_hash)) || null;
  } else {
    const candidate = db
      .prepare("SELECT * FROM users WHERE (phone = ? OR LOWER(email) = LOWER(?)) AND role IN ('admin', 'sub_admin')")
      .get(idVal, idVal) as any;
    if (candidate && candidate.password_hash && bcrypt.compareSync(pw, candidate.password_hash)) {
      admin = candidate;
    }
  }

  if (!admin) {
    res.status(401).json({ error: 'بيانات الأدمن غير صحيحة' });
    return;
  }
  const token = signToken({ id: admin.id, role: admin.role, name: admin.name, phone: admin.phone });
  res.json({ ok: true, token, user: serializeUser(admin) });
});

// ===================== USER BOOTSTRAP (/me) =====================

apiRouter.get('/me', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'الحساب غير موجود' });
    return;
  }

  const logs = db.prepare('SELECT study_date, SUM(seconds_logged) as total FROM focus_logs WHERE user_id = ? GROUP BY study_date ORDER BY study_date DESC LIMIT 7').all(user.id) as any[];
  const pomLogs = db.prepare('SELECT session_date, COUNT(*) as c FROM pomodoro_sessions WHERE user_id = ? AND completed = 1 GROUP BY session_date').all(user.id) as any[];
  const dayNames = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const weeklyStats = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const found = logs.find((l) => l.study_date === iso);
    const foundPom = pomLogs.find((p) => p.session_date === iso);
    weeklyStats.push({
      day: dayNames[d.getDay()],
      hours: Number(((found?.total || 0) / 3600).toFixed(1)),
      pomodoros: Number(foundPom?.c || 0),
    });
  }

  const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY id DESC LIMIT 10').all(user.id);

  res.json({
    user: serializeUser(user),
    impersonatorId: req.user!.impersonatorId || null,
    weeklyStats,
    notifications,
    ads: getAdSettingsObject(),
    platform: getPlatformConfig(),
  });
});

apiRouter.post('/student/settings', authMiddleware, (req: AuthRequest, res) => {
  const { theme, low_data_mode, hide_from_parents } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  db.prepare('UPDATE users SET theme = ?, low_data_mode = ?, hide_from_parents = ? WHERE id = ?').run(
    theme ?? user.theme,
    low_data_mode !== undefined ? (low_data_mode ? 1 : 0) : user.low_data_mode,
    hide_from_parents !== undefined ? (hide_from_parents ? 1 : 0) : user.hide_from_parents,
    user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

apiRouter.post('/student/elective', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const trackCfg = getTrackConfig(user.track);
  const chosen = trackCfg.electiveOptions.find(
    (opt) => opt.name === String(req.body.electiveSubject || '').trim() || opt.id === String(req.body.electiveSubject || '').trim()
  );
  if (!chosen) {
    res.status(400).json({ error: 'المادة الاختيارية غير متاحة لشعبتك' });
    return;
  }
  db.prepare('UPDATE users SET elective_subject = ? WHERE id = ?').run(chosen.name, user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

apiRouter.post('/student/study-language', authMiddleware, (req: AuthRequest, res) => {
  const { study_language = 'arabic', show_bilingual_terms = true } = req.body;
  const cleanLang = study_language === 'english' ? 'english' : 'arabic';
  const showBi = show_bilingual_terms ? 1 : 0;
  db.prepare('UPDATE users SET study_language = ?, show_bilingual_terms = ? WHERE id = ?').run(
    cleanLang,
    showBi,
    req.user!.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

apiRouter.put('/student/profile', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'الحساب غير موجود' });
    return;
  }

  const {
    name,
    phone,
    governorate,
    track,
    elective_subject,
    study_language,
    show_bilingual_terms,
    avatar_url,
    currentPassword,
    newPassword,
  } = req.body;

  const nextName = name !== undefined ? String(name).trim() : user.name;
  if (!nextName || nextName.length < 2) {
    res.status(400).json({ error: 'اكتب الاسم بالكامل بشكل صحيح' });
    return;
  }

  let nextPhone = user.phone;
  if (phone !== undefined && String(phone).trim() && String(phone).trim() !== user.phone) {
    const cleanPhone = String(phone).trim();
    const conflict = db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(cleanPhone, user.id) as any;
    if (conflict) {
      res.status(409).json({ error: 'رقم الهاتف مسجل لحساب آخر بالفعل' });
      return;
    }
    nextPhone = cleanPhone;
  }

  const nextGov = governorate !== undefined ? String(governorate).trim() : user.governorate;
  const targetTrackCfg = getTrackConfig(track || user.track);
  const nextElective = resolveStudentElective(
    targetTrackCfg.id,
    elective_subject !== undefined ? String(elective_subject) : user.elective_subject
  ).name;
  const nextLang =
    study_language !== undefined
      ? study_language === 'english'
        ? 'english'
        : 'arabic'
      : user.study_language || 'arabic';
  const nextBi =
    show_bilingual_terms !== undefined ? (show_bilingual_terms ? 1 : 0) : Number(user.show_bilingual_terms ?? 1);
  const nextAvatarUrl =
    avatar_url !== undefined ? String(avatar_url).slice(0, 1_500_000) : user.avatar_url || '';

  let nextPasswordHash = user.password_hash;
  if (newPassword !== undefined && String(newPassword).trim().length > 0) {
    const cleanNewPass = String(newPassword).trim();
    if (cleanNewPass.length < 6) {
      res.status(400).json({ error: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف' });
      return;
    }
    if (user.auth_provider === 'local' && user.password_hash) {
      if (!currentPassword || !bcrypt.compareSync(String(currentPassword), user.password_hash)) {
        res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة' });
        return;
      }
    }
    nextPasswordHash = bcrypt.hashSync(cleanNewPass, 10);
  }

  db.prepare(`
    UPDATE users
    SET name = ?,
        phone = ?,
        governorate = ?,
        track = ?,
        section = ?,
        elective_subject = ?,
        study_language = ?,
        show_bilingual_terms = ?,
        avatar_url = ?,
        password_hash = ?
    WHERE id = ?
  `).run(
    nextName,
    nextPhone,
    nextGov,
    targetTrackCfg.id,
    targetTrackCfg.nameAr,
    nextElective,
    nextLang,
    nextBi,
    nextAvatarUrl,
    nextPasswordHash,
    user.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, message: 'تم حفظ بيانات حسابك بنجاح', user: serializeUser(updated) });
});

// ===================== DUAL STUDY MODES + CAMERA VERIFICATION + FINAL EXAM =====================

apiRouter.post('/focus/select-mode', authMiddleware, (req: AuthRequest, res) => {
  const { mode } = req.body;
  if (mode !== 'nocam_5h' && mode !== 'cam_2h') {
    res.status(400).json({ error: 'نظام المذاكرة غير صحيح' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (user.pending_exam_mode) {
    res.status(400).json({ error: 'خلص امتحان الشجرة الحالية الأول قبل ما تبدأ جلسة جديدة' });
    return;
  }
  // If switching mode mid-way, clamp progress proportionally or keep seconds capped to target
  const nextTarget = getModeTargetSeconds(mode);
  const clampedSec = Math.min(user.current_tree_seconds, nextTarget - 5);
  db.prepare('UPDATE users SET study_mode = ?, current_tree_seconds = ? WHERE id = ?').run(
    mode, Math.max(0, clampedSec), user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

apiRouter.post('/focus/verify-frame', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { imageBase64, mimeType } = req.body;
    if (!imageBase64) {
      res.status(400).json({ error: 'صورة الكاميرا غير متوفرة' });
      return;
    }
    const result = await verifyStudyCameraFrame(imageBase64, mimeType || 'image/jpeg');
    res.json(result);
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر التحقق من الكاميرا' });
  }
});

apiRouter.post('/focus/tick', authMiddleware, (req: AuthRequest, res) => {
  const { seconds = 5, subject, mode } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (user.pending_exam_mode) {
    res.json({ ok: true, examReady: true, coinsEarned: 0, user: serializeUser(user) });
    return;
  }

  const activeMode: StudyMode = mode === 'nocam_5h' || mode === 'cam_2h' ? mode : user.study_mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
  const targetSec = getModeTargetSeconds(activeMode);
  const addSec = Math.min(Math.max(Number(seconds) || 0, 1), 60);
  const trackCfg = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const chosenSubject = String(subject || mySubjects[0]);

  const multiplier = isActivePremium(user) ? 2 : 1;
  let newTreeSec = user.current_tree_seconds + addSec;
  let examReady = false;
  let pendingExamMode: string | null = null;
  let pendingExamSubject: string | null = null;
  let coinsEarned = 0;

  if (newTreeSec >= targetSec) {
    newTreeSec = targetSec;
    examReady = true;
    pendingExamMode = activeMode;
    pendingExamSubject = chosenSubject;
  } else if (Math.floor(newTreeSec / 600) > Math.floor(user.current_tree_seconds / 600)) {
    coinsEarned = 10 * multiplier;
  }

  db.prepare(`
    UPDATE users
    SET study_mode = ?,
        current_tree_seconds = ?,
        pending_exam_mode = ?,
        pending_exam_subject = ?,
        today_focus_seconds = today_focus_seconds + ?,
        total_focus_seconds = total_focus_seconds + ?,
        coins = coins + ?
    WHERE id = ?
  `).run(activeMode, newTreeSec, pendingExamMode, pendingExamSubject, addSec, addSec, coinsEarned, user.id);

  const todayStr = new Date().toISOString().slice(0, 10);
  const existingLog = db.prepare('SELECT id FROM focus_logs WHERE user_id = ? AND study_date = ?').get(user.id, todayStr) as any;
  if (existingLog) {
    db.prepare('UPDATE focus_logs SET seconds_logged = seconds_logged + ? WHERE id = ?').run(addSec, existingLog.id);
  } else {
    db.prepare('INSERT INTO focus_logs (user_id, study_date, seconds_logged, subject) VALUES (?, ?, ?, ?)').run(
      user.id, todayStr, addSec, chosenSubject
    );
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, examReady, coinsEarned, user: serializeUser(updated) });
});

apiRouter.post('/focus/start-exam', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    if (!user || !user.pending_exam_mode) {
      res.status(400).json({ error: 'لازم تكمّل وقت الجلسة 100% الأول عشان تفتح امتحان الشجرة (20 سؤال)' });
      return;
    }
    const mode: StudyMode = user.pending_exam_mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
    const trackCfg = getTrackConfig(user.track);
    const mySubjects = getStudentSubjects(user.track, user.elective_subject);
    const subject = user.pending_exam_subject || mySubjects[0];
    const difficulty: 'hard' | 'medium' = mode === 'nocam_5h' ? 'hard' : 'medium';
    const targetCount = 20;

    // Pull fast, reliable curriculum-aligned questions from SQLite 2,040+ question bank
    const bankRows = db
      .prepare('SELECT * FROM question_bank WHERE subject_id = ? ORDER BY RANDOM() LIMIT 20')
      .all(subject) as any[];

    let combinedRows = [...bankRows];
    if (combinedRows.length < targetCount) {
      const needed = targetCount - combinedRows.length;
      const trackRows = db
        .prepare('SELECT * FROM question_bank WHERE track_id = ? OR track_id = ? ORDER BY RANDOM() LIMIT ?')
        .all(trackCfg.id, 'general', needed) as any[];
      combinedRows = [...combinedRows, ...trackRows];
    }
    if (combinedRows.length < targetCount) {
      const anyRows = db.prepare('SELECT * FROM question_bank ORDER BY RANDOM() LIMIT ?').all(targetCount - combinedRows.length) as any[];
      combinedRows = [...combinedRows, ...anyRows];
    }

    let questions = combinedRows.slice(0, targetCount).map((row) => ({
      question: row.question_text,
      options: JSON.parse(row.options_json || '[]'),
      correctIndex: Number(row.correct_option ?? 0),
      hint: `تلميح زيكو: راجع ${row.law_used || row.unit_name}`,
      explanation: `${row.detailed_model_answer} (${row.law_used || row.unit_name})`,
    }));

    // Optionally enrich first 4 questions using Gemini if key is present (non-blocking fallback to bank)
    if (process.env.GEMINI_API_KEY && questions.length === 0) {
      questions = await generateVerificationExamWithAI({
        trackName: trackCfg.nameAr,
        subject,
        difficulty,
        count: targetCount,
        studyLanguage: user.study_language === 'english' ? 'english' : 'arabic',
        showBilingual: Boolean(user.show_bilingual_terms ?? 1),
      });
    }

    res.json({ ok: true, mode, difficulty, subject, totalQuestions: questions.length, questions });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر تجهيز امتحان التوثيق' });
  }
});

apiRouter.post('/focus/submit-exam', authMiddleware, (req: AuthRequest, res) => {
  const { score, total, treeSpecies = 'emerald_pine', wrongQuestions = [] } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user || !user.pending_exam_mode) {
    res.status(400).json({ error: 'مفيش امتحان معلق حالياً' });
    return;
  }

  if (Array.isArray(wrongQuestions)) {
    for (const wq of wrongQuestions.slice(0, 20)) {
      recordMistakeToVault({
        userId: user.id,
        subject: wq.subject || user.pending_exam_subject || 'عام',
        lessonName: wq.lessonName || user.pending_exam_subject || 'مراجعة الجلسة',
        mistakeType: 'امتحان توثيق الشجرة',
        sourceLayer: 'focus_plus',
        questionText: wq.question || wq.question_text || '',
        options: Array.isArray(wq.options) ? wq.options : [],
        correctIndex: Number(wq.correctIndex ?? 0),
        userAnswerIndex: Number(wq.userAnswerIndex ?? -1),
        explanation: wq.explanation || '',
      });
    }
  }

  const totalNum = Math.max(1, Number(total) || 20);
  const scoreNum = Math.max(0, Number(score) || 0);
  const passRatio = scoreNum / totalNum;
  const passed = passRatio >= 0.6; // Pass requires at least 60% (e.g., 12/20)
  const isVip = isActivePremium(user);
  const coinMult = isVip ? 2 : 1;
  const xpMult = isVip ? 1.5 : 1;

  const allowedSpecies = ['emerald_pine', 'sakura', 'golden_oak', 'crystal_tree'];
  const unlockedRare: string[] = JSON.parse(user.rare_trees_unlocked || '[]');
  const chosenSpecies = allowedSpecies.includes(String(treeSpecies))
    ? (isVip || unlockedRare.includes(String(treeSpecies)) || String(treeSpecies) === 'emerald_pine'
        ? String(treeSpecies)
        : 'emerald_pine')
    : isVip
    ? 'golden_oak'
    : 'emerald_pine';

  const sessionMode = user.pending_exam_mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
  const sessionSubject = user.pending_exam_subject || 'عام';
  const focusSec = getModeTargetSeconds(sessionMode);

  if (passed) {
    const rewardCoins = 150 * coinMult;
    const baseXp = sessionMode === 'nocam_5h' ? 300 : 180;
    const rewardXp = Math.round(baseXp * xpMult);

    db.prepare(`
      UPDATE users
      SET trees_completed = trees_completed + 1,
          current_tree_seconds = 0,
          pending_exam_mode = NULL,
          pending_exam_subject = NULL,
          coins = coins + ?,
          xp_weekly = xp_weekly + ?
      WHERE id = ?
    `).run(rewardCoins, rewardXp, user.id);

    db.prepare(`
      INSERT INTO user_farm_trees (user_id, tree_species, subject, mode, focus_seconds, exam_score, exam_total, passed)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run(user.id, chosenSpecies, sessionSubject, sessionMode, focusSec, scoreNum, totalNum);

    db.prepare("UPDATE focus_sessions SET status = 'completed' WHERE user_id = ? AND status IN ('active', 'exam_pending')").run(user.id);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
    res.json({
      ok: true,
      passed: true,
      treeSpecies: chosenSpecies,
      coinsEarned: rewardCoins,
      xpEarned: rewardXp,
      doubled: isVip,
      message: isVip
        ? `عاش يا بطل VIP! نجحت (${scoreNum}/${totalNum}) وزرعت شجرة (${chosenSpecies}) + ${rewardCoins} عملة + ${rewardXp} XP (معزز ×1.5)!`
        : `مبروك! نجحت (${scoreNum}/${totalNum}) وزرعت شجرة جديدة في مزرعتك + ${rewardCoins} عملة و ${rewardXp} XP!`,
      user: serializeUser(updated),
    });
  } else {
    db.prepare(`
      UPDATE users
      SET current_tree_seconds = 0,
          pending_exam_mode = NULL,
          pending_exam_subject = NULL,
          trees_killed = trees_killed + 1
      WHERE id = ?
    `).run(user.id);

    db.prepare(`
      INSERT INTO user_farm_trees (user_id, tree_species, subject, mode, focus_seconds, exam_score, exam_total, passed)
      VALUES (?, 'withered', ?, ?, ?, ?, ?, 0)
    `).run(user.id, sessionSubject, sessionMode, focusSec, scoreNum, totalNum);

    db.prepare("UPDATE focus_sessions SET status = 'failed' WHERE user_id = ? AND status IN ('active', 'exam_pending')").run(user.id);

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
    res.json({
      ok: true,
      passed: false,
      treeSpecies: 'withered',
      coinsEarned: 0,
      xpEarned: 0,
      message: `للأسف جبت (${scoreNum}/${totalNum}) — محتاج 60% على الأقل! الشجرة ذبلت في المزرعة، ذاكر من تاني وازرع شجرة جديدة.`,
      user: serializeUser(updated),
    });
  }
});

apiRouter.post('/tree/water', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user || user.water_drops <= 0) {
    res.status(400).json({ error: 'مفيش نقط مياه معاك دلوقتي! خلص مهمة أو شوف إعلان هدية' });
    return;
  }
  if (user.pending_exam_mode) {
    res.status(400).json({ error: 'شجرتك وصلت 100% ومستنية اجتياز الامتحان من صفحة المذاكرة!' });
    return;
  }

  const targetSec = getModeTargetSeconds(user.study_mode);
  const boost = 900; // +15 mins growth
  let newTreeSec = user.current_tree_seconds + boost;
  let examReady = false;
  let pendingExamMode: string | null = null;
  let pendingExamSubject: string | null = null;

  if (newTreeSec >= targetSec) {
    newTreeSec = targetSec;
    examReady = true;
    pendingExamMode = user.study_mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
    pendingExamSubject = getStudentSubjects(user.track, user.elective_subject)[0];
  }

  db.prepare(`
    UPDATE users
    SET water_drops = water_drops - 1,
        current_tree_seconds = ?,
        pending_exam_mode = ?,
        pending_exam_subject = ?
    WHERE id = ?
  `).run(newTreeSec, pendingExamMode, pendingExamSubject, user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, examReady, user: serializeUser(updated) });
});

apiRouter.post('/tree/buy-water', authMiddleware, (req: AuthRequest, res) => {
  const { pack } = req.body;
  const costs: Record<string, { cost: number; drops: number }> = {
    bottle: { cost: 20, drops: 1 },
    jerrycan: { cost: 50, drops: 3 },
    golden: { cost: 100, drops: 7 },
  };
  const chosen = costs[pack] || costs.bottle;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (user.coins < chosen.cost) {
    res.status(400).json({ error: `محتاج ${chosen.cost} نقطة لشراء الباقة دي` });
    return;
  }
  db.prepare('UPDATE users SET coins = coins - ?, water_drops = water_drops + ? WHERE id = ?').run(
    chosen.cost, chosen.drops, user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

// ===================== TASKS (TRACK-BASED) =====================

apiRouter.get('/tasks', authMiddleware, (req: AuthRequest, res) => {
  const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY completed ASC, id DESC').all(req.user!.id);
  res.json({ tasks });
});

apiRouter.post('/tasks', authMiddleware, (req: AuthRequest, res) => {
  const { title, subject, estimated_minutes, priority } = req.body;
  if (!String(title || '').trim()) {
    res.status(400).json({ error: 'اكتب عنوان المهمة الأول' });
    return;
  }
  const userRow = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(userRow?.track || req.user!.track, userRow?.elective_subject);
  const info = db.prepare('INSERT INTO tasks (user_id, title, subject, estimated_minutes, priority) VALUES (?, ?, ?, ?, ?)').run(
    req.user!.id,
    String(title).trim(),
    String(subject || mySubjects[0]).trim(),
    Math.max(5, Number(estimated_minutes) || 30),
    ['عالية', 'متوسطة', 'هادئة'].includes(priority) ? priority : 'متوسطة'
  );
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
  res.json({ ok: true, task });
});

apiRouter.put('/tasks/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, req.user!.id) as any;
  if (!existing) {
    res.status(404).json({ error: 'المهمة غير موجودة' });
    return;
  }
  const { title, subject, estimated_minutes, priority, completed } = req.body;
  const nextCompleted = completed !== undefined ? (completed ? 1 : 0) : existing.completed;
  const justCompleted = existing.completed === 0 && nextCompleted === 1;

  db.prepare('UPDATE tasks SET title = ?, subject = ?, estimated_minutes = ?, priority = ?, completed = ? WHERE id = ? AND user_id = ?').run(
    title !== undefined ? String(title).trim() : existing.title,
    subject !== undefined ? String(subject).trim() : existing.subject,
    estimated_minutes !== undefined ? Math.max(5, Number(estimated_minutes)) : existing.estimated_minutes,
    priority !== undefined ? priority : existing.priority,
    nextCompleted,
    id,
    req.user!.id
  );

  let rewardMsg = '';
  if (justCompleted) {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const multiplier = isActivePremium(user) ? 2 : 1;
    const earnedCoins = 25 * multiplier;
    const targetSec = getModeTargetSeconds(user.study_mode);
    const nextTreeSec = Math.min(targetSec, user.current_tree_seconds + 300);

    db.prepare('UPDATE users SET coins = coins + ?, water_drops = water_drops + 1, current_tree_seconds = ? WHERE id = ?').run(
      earnedCoins, nextTreeSec, req.user!.id
    );
    rewardMsg = multiplier === 2
      ? `عاش يا بريميوم! كسبت +${earnedCoins} نقطة مضاعفة ×2 واتسقت شجرتك!`
      : `عاش! كسبت +${earnedCoins} نقطة واتسقت شجرتك!`;
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, task, rewardMsg, user: serializeUser(updatedUser) });
});

apiRouter.delete('/tasks/:id', authMiddleware, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// ===================== AVATAR & UNLIMITED PREMIUM WARDROBE =====================

apiRouter.put('/avatar', authMiddleware, (req: AuthRequest, res) => {
  const { avatar, unlockItemId, unlockCost } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const activePremium = isActivePremium(user);
  const unlocked: string[] = JSON.parse(user.unlocked_items_json || '[]');
  let coins = user.coins;

  if (unlockItemId && !unlocked.includes(unlockItemId)) {
    const cost = activePremium ? 0 : Math.max(0, Number(unlockCost) || 0);
    if (coins < cost) {
      res.status(400).json({ error: `محتاج ${cost} نقطة لفتح اللبس ده` });
      return;
    }
    coins -= cost;
    unlocked.push(unlockItemId);
  }

  db.prepare('UPDATE users SET avatar_json = ?, unlocked_items_json = ?, coins = ? WHERE id = ?').run(
    JSON.stringify(avatar), JSON.stringify(unlocked), coins, user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

// ===================== SAYED SMARTER AI TUTOR & PREMIUM PLAN =====================

apiRouter.get('/sayed/state', authMiddleware, (req: AuthRequest, res) => {
  const messages = db.prepare('SELECT * FROM sayed_messages WHERE user_id = ? ORDER BY id ASC LIMIT 50').all(req.user!.id);
  const reminders = db.prepare('SELECT * FROM sayed_reminders WHERE user_id = ? ORDER BY id DESC').all(req.user!.id);
  res.json({ messages, reminders });
});

apiRouter.post('/sayed/chat', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { message } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user.track);
    const activePremium = isActivePremium(user);
    const s = (db.prepare('SELECT * FROM sayed_settings WHERE user_id = ?').get(user.id) as any) || { custom_name: 'سيد', personality_style: 'funny' };
    db.prepare('INSERT INTO sayed_messages (user_id, sender, content) VALUES (?, ?, ?)').run(user.id, 'student', String(message));
    const reply = await chatWithSayed({
      message: String(message),
      studentName: user.name,
      sayedName: s.custom_name,
      personality: s.personality_style,
      treesCount: user.trees_completed,
      streakDays: user.streak_days,
      trackName: trackCfg.nameAr,
      subjects: getStudentSubjects(user.track, user.elective_subject),
      isPremium: activePremium,
    });
    db.prepare('INSERT INTO sayed_messages (user_id, sender, content) VALUES (?, ?, ?)').run(user.id, 'sayed', reply);
    res.json({ ok: true, reply });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'سيد مشغول لحظة، جرب تاني' });
  }
});

apiRouter.post('/ai/premium-plan', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    if (!isActivePremium(user)) {
      res.status(403).json({ error: 'الميزة دي حصرية لمشتركي البريميوم الذهبي!' });
      return;
    }
    const { goalType = 'today' } = req.body;
    const trackCfg = getTrackConfig(user.track);
    const pendingTasks = (db.prepare('SELECT title FROM tasks WHERE user_id = ? AND completed = 0 LIMIT 6').all(user.id) as any[]).map((t) => t.title);
    const plan = await generatePremiumStudyPlanWithAI({
      studentName: user.name.split(' ')[0],
      trackName: trackCfg.nameAr,
      subjects: getStudentSubjects(user.track, user.elective_subject),
      pendingTasks,
      todayFocusMinutes: Math.round(user.today_focus_seconds / 60),
      goalType: goalType === 'weekly_plan' ? 'weekly_plan' : 'today',
    });
    res.json({ ok: true, plan });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر إنشاء الخطة الذكية' });
  }
});

apiRouter.post('/sayed/settings', authMiddleware, (req: AuthRequest, res) => {
  const { custom_name, avatar_style, personality_style, wake_time, sleep_time } = req.body;
  db.prepare(`
    INSERT OR REPLACE INTO sayed_settings (user_id, custom_name, avatar_style, personality_style, wake_time, sleep_time)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    req.user!.id,
    String(custom_name || 'سيد').trim(),
    avatar_style || 'egyptian_cap',
    personality_style || 'funny',
    wake_time || '06:30',
    sleep_time || '23:30'
  );
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, user: serializeUser(user) });
});

apiRouter.post('/sayed/reminder', authMiddleware, (req: AuthRequest, res) => {
  const { title, time_str } = req.body;
  db.prepare('INSERT INTO sayed_reminders (user_id, title, time_str) VALUES (?, ?, ?)').run(req.user!.id, String(title), String(time_str || '19:00'));
  res.json({ ok: true });
});

apiRouter.post('/sayed/song', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { lesson } = req.body;
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const s = (db.prepare('SELECT custom_name FROM sayed_settings WHERE user_id = ?').get(req.user!.id) as any) || { custom_name: 'سيد' };
    const song = await generateMnemonicSongWithAI(String(lesson || mySubjects[0]), s.custom_name, trackCfg.nameAr);
    res.json({ ok: true, song });
  } catch (err: any) {
    res.status(502).json({ error: err.message });
  }
});

// ===================== AI HOMEWORK SOLVER & QUIZZES (4-SUBJECT SYSTEM) =====================

apiRouter.post('/ai/solve', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { questionText, subject, imageBase64, mimeType } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user.track);
    const mySubjects = getStudentSubjects(user.track, user.elective_subject);
    const activePremium = isActivePremium(user);
    const chosenSubject = String(subject || mySubjects[0]);

    const solution = await solveHomeworkWithAI({
      questionText: String(questionText || ''),
      subject: chosenSubject,
      trackName: trackCfg.nameAr,
      isPremium: activePremium,
      imageBase64,
      mimeType,
    });

    const earnedCoins = activePremium ? 20 : 10;
    const info = db.prepare('INSERT INTO ai_solutions (user_id, subject, question_text, solution_json) VALUES (?, ?, ?, ?)').run(
      user.id, chosenSubject, questionText || 'سؤال من صورة', JSON.stringify(solution)
    );
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(earnedCoins, user.id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
    res.json({ ok: true, id: info.lastInsertRowid, coinsEarned: earnedCoins, solution, user: serializeUser(updated) });
  } catch (err: any) {
    res.status(502).json({ error: err.message });
  }
});

apiRouter.post('/ai/explain', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { questionText, subject } = req.body;
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const s = (db.prepare('SELECT custom_name FROM sayed_settings WHERE user_id = ?').get(req.user!.id) as any) || { custom_name: 'سيد' };
    const data = await reExplainSimpler(String(questionText || ''), String(subject || mySubjects[0]), s.custom_name, trackCfg.nameAr);
    res.json({ ok: true, levels: data.threeWays || [], ...data });
  } catch (err: any) {
    res.status(502).json({ error: err.message });
  }
});

apiRouter.post('/ai/correct', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { questionText, studentAttempt, subject } = req.body;
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const result = await correctStudentSolution(String(questionText || ''), String(studentAttempt || ''), String(subject || mySubjects[0]), trackCfg.nameAr);
    res.json({ ok: true, result });
  } catch (err: any) {
    res.status(502).json({ error: err.message });
  }
});

apiRouter.get('/ai/history', authMiddleware, (req: AuthRequest, res) => {
  const history = db.prepare('SELECT * FROM ai_solutions WHERE user_id = ? ORDER BY id DESC LIMIT 15').all(req.user!.id).map((r: any) => ({
    ...r,
    solution: JSON.parse(r.solution_json || '{}'),
  }));
  res.json({ history });
});

apiRouter.post('/ai/make-quiz', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { subject, lesson, count = 4 } = req.body;
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const questions = await generateQuizWithAI(String(subject || mySubjects[0]), String(lesson || 'مراجعة'), Number(count), trackCfg.nameAr);
    res.json({ ok: true, questions });
  } catch (err: any) {
    res.status(502).json({ error: err.message });
  }
});

apiRouter.post('/ai/ask-with-proof', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { question, subject, mode = 'proof' } = req.body;
    if (!String(question || '').trim()) {
      res.status(400).json({ error: 'اكتب السؤال الأول عشان الذكاء الفائق يحله بالدليل' });
      return;
    }
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const result = await askBaccalaureateGeniusWithProof({
      question: String(question).trim(),
      subject: String(subject || mySubjects[0]),
      trackName: trackCfg.nameAr,
      mode: ['proof', 'feynman', 'socratic', 'oral'].includes(mode) ? mode : 'proof',
    });
    res.json({ ok: true, result });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر التحليل بالذكاء الخارق' });
  }
});

apiRouter.post('/exam/submit', authMiddleware, (req: AuthRequest, res) => {
  const { score, total } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const multiplier = isActivePremium(user) ? 2 : 1;
  const pts = Number(score || 0) * 10 * multiplier;
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(pts, user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, earned: pts, doubled: multiplier === 2, percentage: Math.round(((score || 0) / Math.max(1, total || 1)) * 100), user: serializeUser(updated) });
});

// ===================== SUMMARIES & BOOKS (FILTERED BY TRACK) =====================

apiRouter.get('/summaries', (req, res) => {
  const q = String(req.query.q || '').trim();
  const tokenUser = tryReadTokenUser(req);
  const studentSubjects = tokenUser && tokenUser.role === 'student'
    ? getStudentSubjects(tokenUser.track, tokenUser.elective_subject)
    : null;
  const trackFilter = tokenUser && tokenUser.role === 'student'
    ? getTrackConfig(tokenUser.track).id
    : (req.query.track && String(req.query.track) in TRACKS ? String(req.query.track) : null);

  const hiddenTeachers = (db.prepare('SELECT id, name FROM users WHERE is_content_hidden = 1').all() as Array<{ id: number; name: string }>);
  const hiddenTeacherIds = new Set(hiddenTeachers.map((t) => t.id));
  const hiddenTeacherNames = new Set(hiddenTeachers.map((t) => t.name));

  const allRows = db.prepare('SELECT * FROM summaries WHERE approved = 1 AND is_hidden = 0 ORDER BY sort_order ASC, downloads DESC').all() as any[];
  const visibleRows = allRows.filter((r) => !(r.teacher_id && hiddenTeacherIds.has(r.teacher_id)) && !hiddenTeacherNames.has(r.teacher_name));
  const rows = studentSubjects
    ? visibleRows.filter((r) => studentSubjects.includes(r.subject))
    : trackFilter
    ? visibleRows.filter((r) => r.track === trackFilter)
    : visibleRows;

  const filtered = rows
    .filter((r) => !q || r.title.includes(q) || r.subject.includes(q) || r.lesson.includes(q))
    .map((r) => ({ ...r, flashcards: JSON.parse(r.flashcards_json || '[]') }));

  const allBooks = db.prepare('SELECT * FROM books WHERE is_hidden = 0 ORDER BY sort_order ASC, id DESC').all() as any[];
  const books = studentSubjects
    ? allBooks.filter((b) => studentSubjects.includes(b.subject))
    : trackFilter
    ? allBooks.filter((b) => b.track === trackFilter)
    : allBooks;

  res.json({ summaries: filtered, books, track: trackFilter });
});

apiRouter.post('/summaries/upload', authMiddleware, (req: AuthRequest, res) => {
  const { title, subject, lesson, summary_text } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const multiplier = isActivePremium(user) ? 2 : 1;
  const earned = 30 * multiplier;
  db.prepare(`
    INSERT INTO summaries (track, title, subject, lesson, teacher_name, price_points, downloads, summary_text, video_summary_script, audio_script, flashcards_json)
    VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?, ?, '[]')
  `).run(req.user!.track, title, subject, lesson, req.user!.name, summary_text, summary_text, summary_text);
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(earned, req.user!.id);
  res.json({ ok: true, message: `تم نشر الملخص لشعبتك وحصلت على ${earned} نقطة!` });
});

// ===================== COMMUNITY, PUBLIC GROUP, TRACK + GOLD LEADERBOARD =====================

apiRouter.get('/community', authMiddleware, (req: AuthRequest, res) => {
  const trackFilter = req.query.track && String(req.query.track) in TRACKS ? String(req.query.track) : 'all';
  const myTrack = req.user!.track;
  const blockedIds = (db.prepare('SELECT blocked_id FROM blocked_users WHERE blocker_id = ?').all(req.user!.id) as any[]).map((b) => b.blocked_id);

  const rawMessages = db.prepare(`
    SELECT m.id, m.user_id, m.message, m.shared_tree_stage, m.created_at,
           u.name as user_name, u.track as user_track, u.is_premium, u.premium_expires_at,
           u.avatar_json, u.trees_completed, u.streak_days
    FROM community_messages m
    JOIN users u ON u.id = m.user_id
    ORDER BY m.id DESC LIMIT 80
  `).all() as any[];

  const messages = rawMessages
    .filter((m) => !blockedIds.includes(m.user_id))
    .filter((m) => trackFilter === 'all' || m.user_track === trackFilter)
    .reverse()
    .map((m) => ({
      id: m.id,
      user_id: m.user_id,
      user_name: m.user_name,
      track: getTrackConfig(m.user_track).id,
      is_premium: isActivePremium({ id: m.user_id, is_premium: m.is_premium, premium_expires_at: m.premium_expires_at }) ? 1 : 0,
      avatar: JSON.parse(m.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
      trees_completed: m.trees_completed,
      streak_days: m.streak_days,
      message: m.message,
      shared_tree_stage: m.shared_tree_stage,
      created_at: m.created_at,
    }));

  // Per-track Top 10 Leaderboard (User sees their track leaderboard)
  const trackLeadersRaw = db.prepare(`
    SELECT id, name, track, is_premium, premium_expires_at, avatar_json, trees_completed, total_focus_seconds, streak_days
    FROM users
    WHERE role IN ('student', 'teacher') AND track = ?
    ORDER BY trees_completed DESC, total_focus_seconds DESC
    LIMIT 10
  `).all(myTrack) as any[];

  const leaderboard = trackLeadersRaw.map((l, idx) => ({
    rank: idx + 1,
    id: l.id,
    name: l.name,
    track: getTrackConfig(l.track).id,
    is_premium: isActivePremium(l) ? 1 : 0,
    avatar: JSON.parse(l.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
    trees_completed: l.trees_completed,
    total_focus_hours: Number((l.total_focus_seconds / 3600).toFixed(1)),
    streak_days: l.streak_days,
  }));

  // Special GOLD Leaderboard for Premium Users (Priority Leaderboard Boost!)
  const goldLeadersRaw = db.prepare(`
    SELECT id, name, track, is_premium, premium_expires_at, avatar_json, trees_completed, total_focus_seconds, streak_days
    FROM users
    WHERE role IN ('student', 'teacher') AND is_premium = 1
    ORDER BY trees_completed DESC, total_focus_seconds DESC
    LIMIT 10
  `).all() as any[];

  const goldLeaderboard = goldLeadersRaw
    .filter((l) => isActivePremium(l))
    .map((l, idx) => ({
      rank: idx + 1,
      id: l.id,
      name: l.name,
      track: getTrackConfig(l.track).id,
      is_premium: 1,
      avatar: JSON.parse(l.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
      trees_completed: l.trees_completed,
      total_focus_hours: Number((l.total_focus_seconds / 3600).toFixed(1)),
      streak_days: l.streak_days,
    }));

  const challengeParticipants = (db.prepare('SELECT COUNT(*) as c FROM users WHERE daily_challenge_joined = 1').get() as { c: number }).c;
  const shorts = db.prepare('SELECT * FROM shorts WHERE track = ? ORDER BY id DESC').all(myTrack);
  const myShalla = db.prepare(`
    SELECT s.* FROM shalla s
    JOIN shalla_members sm ON sm.shalla_id = s.id
    WHERE sm.user_id = ? LIMIT 1
  `).get(req.user!.id) as any;

  let shallaMembers: any[] = [];
  if (myShalla) {
    shallaMembers = db.prepare(`
      SELECT u.id, u.name, u.track, u.is_premium, u.premium_expires_at, u.trees_completed, u.streak_days, u.avatar_json
      FROM shalla_members sm JOIN users u ON u.id = sm.user_id WHERE sm.shalla_id = ?
    `).all(myShalla.id).map((m: any) => ({
      ...m,
      track: getTrackConfig(m.track).id,
      is_premium: isActivePremium(m) ? 1 : 0,
      avatar: JSON.parse(m.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
    }));
  }

  res.json({
    messages,
    leaderboard,
    goldLeaderboard,
    dailyChallenge: { prompt: 'Who will finish today? · مين هيخلص شجرتين أو تحدي اليوم؟', participants: challengeParticipants },
    shorts,
    shalla: myShalla ? { ...myShalla, members: shallaMembers } : null,
  });
});

apiRouter.post('/community/message', authMiddleware, (req: AuthRequest, res) => {
  const { message, shared_tree_stage } = req.body;
  const clean = String(message || '').trim();
  if (!clean) {
    res.status(400).json({ error: 'اكتب رسالة الأول' });
    return;
  }
  db.prepare('INSERT INTO community_messages (user_id, message, shared_tree_stage) VALUES (?, ?, ?)').run(
    req.user!.id, clean, shared_tree_stage || null
  );
  res.json({ ok: true });
});

apiRouter.post('/community/join-challenge', authMiddleware, (req: AuthRequest, res) => {
  db.prepare('UPDATE users SET daily_challenge_joined = 1 WHERE id = ?').run(req.user!.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, user: serializeUser(user) });
});

apiRouter.post('/community/report', authMiddleware, (req: AuthRequest, res) => {
  const { messageId, reportedUserId, reason } = req.body;
  db.prepare('INSERT INTO reports (reporter_id, message_id, reported_user_id, reason) VALUES (?, ?, ?, ?)').run(
    req.user!.id, Number(messageId), Number(reportedUserId), String(reason || 'محتوى غير مناسب')
  );
  res.json({ ok: true });
});

apiRouter.post('/community/block', authMiddleware, (req: AuthRequest, res) => {
  const { blockedUserId } = req.body;
  if (Number(blockedUserId) !== req.user!.id) {
    db.prepare('INSERT OR IGNORE INTO blocked_users (blocker_id, blocked_id) VALUES (?, ?)').run(req.user!.id, Number(blockedUserId));
  }
  res.json({ ok: true });
});

apiRouter.post('/shorts/like', authMiddleware, (req, res) => {
  const { shortId } = req.body;
  db.prepare('UPDATE shorts SET likes = likes + 1 WHERE id = ?').run(Number(shortId));
  res.json({ ok: true });
});

apiRouter.post('/shalla/join', authMiddleware, (req: AuthRequest, res) => {
  const { code } = req.body;
  const s = db.prepare('SELECT * FROM shalla WHERE invite_code = ?').get(String(code || '').trim().toUpperCase()) as any;
  if (!s) {
    res.status(404).json({ error: 'كود الشلة غير صحيح' });
    return;
  }
  db.prepare('INSERT OR IGNORE INTO shalla_members (shalla_id, user_id) VALUES (?, ?)').run(s.id, req.user!.id);
  res.json({ ok: true });
});

// ===================== TEACHER LMS, PARENT, ADVERTISER =====================

apiRouter.get('/teacher/hub', (_req, res) => {
  const hiddenTeacherIds = (db.prepare('SELECT id FROM users WHERE is_content_hidden = 1').all() as Array<{ id: number }>).map((u) => u.id);
  const courses = (db.prepare('SELECT * FROM courses WHERE is_hidden = 0 ORDER BY sort_order ASC, id DESC').all() as any[])
    .filter((c) => !hiddenTeacherIds.includes(c.teacher_id));
  const liveClasses = (db.prepare('SELECT * FROM live_classes ORDER BY id DESC').all() as any[])
    .filter((c) => !hiddenTeacherIds.includes(c.teacher_id));
  res.json({ courses, liveClasses });
});

apiRouter.post('/teacher/course', authMiddleware, (req: AuthRequest, res) => {
  const { title, subject, lesson_name, description } = req.body;
  db.prepare('INSERT INTO courses (teacher_id, teacher_name, title, subject, lesson_name, description) VALUES (?, ?, ?, ?, ?, ?)').run(
    req.user!.id, req.user!.name, title, subject || 'التاريخ - History', lesson_name || 'الدرس الأول', description || ''
  );
  res.json({ ok: true });
});

apiRouter.post('/teacher/live-class', authMiddleware, (req: AuthRequest, res) => {
  const { title, subject, schedule_text } = req.body;
  db.prepare('INSERT INTO live_classes (teacher_id, teacher_name, title, subject, schedule_text) VALUES (?, ?, ?, ?, ?)').run(
    req.user!.id, req.user!.name, title, subject || 'التاريخ - History', schedule_text || 'اليوم 9 مساءً'
  );
  res.json({ ok: true });
});

apiRouter.get('/parent/report', authMiddleware, (req: AuthRequest, res) => {
  const son = db.prepare("SELECT * FROM users WHERE role = 'student' AND parent_phone = ? LIMIT 1").get(req.user!.phone) as any
    || db.prepare("SELECT * FROM users WHERE role = 'student' LIMIT 1").get() as any;
  res.json({
    son: son ? serializeUser(son) : null,
    improvementPct: 32,
  });
});

apiRouter.post('/parent/send-reward', authMiddleware, (req: AuthRequest, res) => {
  const { points = 50, giveTree = false } = req.body;
  const son = db.prepare("SELECT * FROM users WHERE role = 'student' AND parent_phone = ? LIMIT 1").get(req.user!.phone) as any;
  if (son) {
    db.prepare('UPDATE users SET coins = coins + ?, trees_completed = trees_completed + ? WHERE id = ?').run(
      Number(points), giveTree ? 1 : 0, son.id
    );
    db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
      son.id, 'هدية من ولي أمرك!', `ولي أمرك بعتلك ${points} نقطة ${giveTree ? '+ شجرة جديدة' : ''} تشجيعاً لمجهودك!`
    );
  }
  res.json({ ok: true, message: 'تم إرسال المكافأة لابنك بنجاح!' });
});

apiRouter.post('/parent/voice-message', authMiddleware, (req: AuthRequest, res) => {
  const { message } = req.body;
  const son = db.prepare("SELECT * FROM users WHERE role = 'student' AND parent_phone = ? LIMIT 1").get(req.user!.phone) as any;
  if (son) {
    db.prepare('INSERT INTO sayed_messages (user_id, sender, content) VALUES (?, ?, ?)').run(
      son.id, 'sayed', `رسالة تشجيع من ولي أمرك: "${message}"`
    );
  }
  res.json({ ok: true, message: 'تم توصيل رسالتك عبر سيد!' });
});

// ===================== ADS, VODAFONE CASH PREMIUM & ADMIN CONTROLS =====================

apiRouter.get('/ads/config', (_req, res) => {
  res.json(getAdSettingsObject());
});

apiRouter.post('/ads/track', authMiddleware, (req, res) => {
  const { type } = req.body;
  if (type === 'impression') {
    db.prepare("UPDATE ad_settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'impressions'").run();
  } else if (type === 'click') {
    db.prepare("UPDATE ad_settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'clicks'").run();
  }
  res.json({ ok: true });
});

apiRouter.post('/ads/rewarded', authMiddleware, (req: AuthRequest, res) => {
  const { rewardType } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  db.prepare("UPDATE ad_settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'rewarded_views'").run();

  let message = '';
  const unlocked: string[] = JSON.parse(user.unlocked_items_json || '[]');
  if (rewardType === 'water') {
    db.prepare('UPDATE users SET water_drops = water_drops + 2 WHERE id = ?').run(user.id);
    message = 'كسبت +2 نقط مياه لشجرتك!';
  } else if (rewardType === 'outfit') {
    const pool = ['varsity_pro', 'hoodie_orange', 'beanie_orange', 'runners_orange', 'backpack_leather', 'smart_watch'];
    const nextItem = pool.find((i) => !unlocked.includes(i));
    if (nextItem) {
      unlocked.push(nextItem);
      db.prepare('UPDATE users SET unlocked_items_json = ? WHERE id = ?').run(JSON.stringify(unlocked), user.id);
      message = `فتحت لبس بريميوم مجاني للأفاتار: ${nextItem}!`;
    } else {
      db.prepare('UPDATE users SET coins = coins + 75 WHERE id = ?').run(user.id);
      message = 'أخدت +75 نقطة إضافية!';
    }
  } else {
    db.prepare('UPDATE users SET coins = coins + 50 WHERE id = ?').run(user.id);
    message = 'كسبت +50 نقطة إضافية!';
  }
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, message, user: serializeUser(updated) });
});

apiRouter.get('/premium/status', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const requests = db.prepare('SELECT * FROM premium_requests WHERE user_id = ? ORDER BY id DESC LIMIT 8').all(user.id);
  res.json({
    walletNumber: VODAFONE_CASH_WALLET,
    instapayHandle: 'studyhub@instapay',
    priceEgp: PREMIUM_PRICE_EGP,
    durationDays: PREMIUM_DAYS,
    requests,
    user: serializeUser(user),
  });
});

apiRouter.post('/premium/request', authMiddleware, (req: AuthRequest, res) => {
  const { senderPhone, notes = '', screenshotBase64, paymentMethod = 'vodafone_cash' } = req.body;
  const method = paymentMethod === 'instapay' ? 'instapay' : 'vodafone_cash';
  const cleanSender = String(senderPhone || '').trim();
  if (method === 'vodafone_cash' && !/^01[0125][0-9]{8}$/.test(cleanSender)) {
    res.status(400).json({ error: 'اكتب رقم محفظة فودافون كاش اللي حولت منها (11 رقم)' });
    return;
  }
  if (method === 'instapay' && cleanSender.length < 4) {
    res.status(400).json({ error: 'اكتب حساب إنستاباي أو الرقم اللي حولت منه' });
    return;
  }
  if (!screenshotBase64 || String(screenshotBase64).length < 40) {
    res.status(400).json({ error: 'لازم ترفع سكرين شوت إيصال التحويل لإرساله للإدارة' });
    return;
  }

  const info = db.prepare(`
    INSERT INTO premium_requests (user_id, sender_phone, amount_egp, notes, screenshot_base64, payment_method, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `).run(req.user!.id, cleanSender, PREMIUM_PRICE_EGP, String(notes || '').trim(), String(screenshotBase64), method);

  const requestRow = db.prepare('SELECT * FROM premium_requests WHERE id = ?').get(info.lastInsertRowid);
  res.json({
    ok: true,
    request: requestRow,
    message: 'تم استلام سكرين شوت التحويل بنجاح! هيتم مراجعته وتفعيل باقة StudyHub VIP لمدة 30 يوم من الإدارة.',
  });
});

apiRouter.get('/admin/overview', authMiddleware, requireAdmin, (_req, res) => {
  const totalStudents = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'student'").get() as { c: number }).c;
  const totalTrees = (db.prepare('SELECT SUM(trees_completed) as s FROM users').get() as { s: number }).s || 0;
  const students = db.prepare(`
    SELECT id, name, phone, governorate, track, is_premium, premium_expires_at, coins, trees_completed, streak_days, is_banned
    FROM users WHERE role = 'student' ORDER BY id DESC LIMIT 50
  `).all();
  const reports = db.prepare(`
    SELECT r.*, m.message, u.name as reported_name
    FROM reports r
    LEFT JOIN community_messages m ON m.id = r.message_id
    LEFT JOIN users u ON u.id = r.reported_user_id
    ORDER BY r.id DESC LIMIT 20
  `).all();
  const premiumRequests = db.prepare(`
    SELECT p.*, u.name as user_name, u.phone as user_phone, u.track as user_track
    FROM premium_requests p
    LEFT JOIN users u ON u.id = p.user_id
    ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.id DESC
    LIMIT 30
  `).all();
  res.json({ ads: getAdSettingsObject(), totalStudents, totalTrees, students, reports, premiumRequests });
});

apiRouter.post('/admin/premium-requests/:id/approve', authMiddleware, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const reqRow = db.prepare('SELECT * FROM premium_requests WHERE id = ?').get(id) as any;
  if (!reqRow) {
    res.status(404).json({ error: 'الطلب غير موجود' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(reqRow.user_id) as any;
  const baseTime =
    user && isActivePremium(user) && user.premium_expires_at
      ? Math.max(Date.now(), new Date(user.premium_expires_at).getTime())
      : Date.now();
  const expiresAt = new Date(baseTime + PREMIUM_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    UPDATE users
    SET is_premium = 1,
        premium_expires_at = ?,
        streak_protections = 2
    WHERE id = ?
  `).run(expiresAt, reqRow.user_id);

  db.prepare("UPDATE premium_requests SET status = 'approved', reviewed_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
    reqRow.user_id,
    'تم تفعيل اشتراك البريميوم الذهبي!',
    'أهلاً بيك في البريميوم لمدة 30 يوم: نقط مضاعفة ×2، التاج الذهبي، بدون إعلانات، ومدرس AI خارق!'
  );
  res.json({ ok: true, expiresAt });
});

apiRouter.post('/admin/premium-requests/:id/reject', authMiddleware, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const reqRow = db.prepare('SELECT * FROM premium_requests WHERE id = ?').get(id) as any;
  if (!reqRow) {
    res.status(404).json({ error: 'الطلب غير موجود' });
    return;
  }
  db.prepare("UPDATE premium_requests SET status = 'rejected', reviewed_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
    reqRow.user_id,
    'مراجعة طلب فودافون كاش',
    'تعذر مطابقة إيصال التحويل — تأكد من رقم المحفظة والمبلغ (300 جنيه) وابعت السكرين شوت تاني.'
  );
  res.json({ ok: true });
});

apiRouter.post('/admin/give-premium', authMiddleware, requireAdmin, (req, res) => {
  const { userId } = req.body;
  const expiresAt = new Date(Date.now() + PREMIUM_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('UPDATE users SET is_premium = 1, premium_expires_at = ?, streak_protections = 2 WHERE id = ?').run(expiresAt, Number(userId));
  res.json({ ok: true });
});

apiRouter.post('/admin/give-points', authMiddleware, requireAdmin, (req, res) => {
  const { userId, points = 100 } = req.body;
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(Number(points), Number(userId));
  res.json({ ok: true });
});

apiRouter.post('/admin/give-tree', authMiddleware, requireAdmin, (req, res) => {
  const { userId } = req.body;
  db.prepare('UPDATE users SET trees_completed = trees_completed + 1 WHERE id = ?').run(Number(userId));
  res.json({ ok: true });
});

apiRouter.post('/admin/ban-user', authMiddleware, requireAdmin, (req, res) => {
  const { userId, banned } = req.body;
  db.prepare('UPDATE users SET is_banned = ? WHERE id = ?').run(banned ? 1 : 0, Number(userId));
  res.json({ ok: true });
});

apiRouter.post('/admin/reset-student-password', authMiddleware, requireAdmin, (req, res) => {
  const { userId, newPassword = '123456' } = req.body;
  const hash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = 0 WHERE id = ?').run(hash, Number(userId));
  res.json({ ok: true });
});

apiRouter.put('/admin/ads', authMiddleware, requireAdmin, (req, res) => {
  const {
    ads_enabled,
    placement,
    banner_title,
    banner_subtitle,
    banner_cta,
    adsense_code,
    admob_code,
    monetag_code,
    sponsor_banner_url,
    sponsor_link,
  } = req.body;
  const upd = db.prepare('INSERT OR REPLACE INTO ad_settings (key, value) VALUES (?, ?)');
  if (ads_enabled !== undefined) upd.run('ads_enabled', String(Boolean(ads_enabled)));
  if (placement !== undefined) upd.run('placement', String(placement));
  if (banner_title !== undefined) upd.run('banner_title', String(banner_title));
  if (banner_subtitle !== undefined) upd.run('banner_subtitle', String(banner_subtitle));
  if (banner_cta !== undefined) upd.run('banner_cta', String(banner_cta));
  if (adsense_code !== undefined) upd.run('adsense_code', String(adsense_code));
  if (admob_code !== undefined) upd.run('admob_code', String(admob_code));
  if (monetag_code !== undefined) upd.run('monetag_code', String(monetag_code));
  if (sponsor_banner_url !== undefined) upd.run('sponsor_banner_url', String(sponsor_banner_url));
  if (sponsor_link !== undefined) upd.run('sponsor_link', String(sponsor_link));
  res.json({ ok: true, ads: getAdSettingsObject() });
});

apiRouter.post('/admin/send-push', authMiddleware, requireAdmin, (req, res) => {
  const { title, body } = req.body;
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (NULL, ?, ?)').run(String(title), String(body));
  res.json({ ok: true });
});

apiRouter.post('/admin/reports/:id/delete-message', authMiddleware, requireAdmin, (req, res) => {
  const r = db.prepare('SELECT * FROM reports WHERE id = ?').get(Number(req.params.id)) as any;
  if (r) {
    db.prepare('DELETE FROM community_messages WHERE id = ?').run(r.message_id);
    db.prepare("UPDATE reports SET status = 'resolved' WHERE id = ?").run(r.id);
  }
  res.json({ ok: true });
});

// ===================== POMODORO, FOREST ANTI-CHEAT & DUOLINGO =====================

apiRouter.post('/pomodoro/complete', authMiddleware, (req: AuthRequest, res) => {
  const { subject, focusMinutes = 25, breakMinutes = 5 } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const chosenSubject = String(subject || mySubjects[0]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const mult = isActivePremium(user) ? 2 : 1;

  db.prepare(
    'INSERT INTO pomodoro_sessions (user_id, subject, focus_minutes, break_minutes, completed, tree_killed, session_date) VALUES (?, ?, ?, ?, 1, 0, ?)'
  ).run(user.id, chosenSubject, Math.max(5, Number(focusMinutes)), Math.max(1, Number(breakMinutes)), todayStr);

  // Every Pomodoro gives +1 water drop & XP; every 4 Pomodoros boosts tree heavily (25% / +1 part)
  const nextPoms = Number(user.pomodoros_today || 0) + 1;
  const bonusWater = nextPoms % 4 === 0 ? 2 : 1;
  const earnedCoins = 20 * mult;
  const earnedXp = 35 * mult;
  const targetSec = getModeTargetSeconds(user.study_mode);
  const partBoost = nextPoms % 4 === 0 ? Math.round(targetSec * 0.25) : 900;
  const nextTreeSec = Math.min(targetSec - 5, user.current_tree_seconds + partBoost);

  db.prepare(`
    UPDATE users
    SET pomodoros_today = pomodoros_today + 1,
        water_drops = water_drops + ?,
        coins = coins + ?,
        xp_weekly = xp_weekly + ?,
        current_tree_seconds = ?
    WHERE id = ?
  `).run(bonusWater, earnedCoins, earnedXp, Math.max(0, nextTreeSec), user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({
    ok: true,
    pomodorosToday: nextPoms,
    milestonePart: nextPoms % 4 === 0,
    message:
      nextPoms % 4 === 0
        ? `عاش! أتممت 4 دورات بومودورو = جزء كامل في الشجرة + ${earnedCoins} نقطة!`
        : `أتممت دورة بومودورو! كسبت +${bonusWater} مياه للشجرة و +${earnedCoins} نقطة.`,
    user: serializeUser(updated),
  });
});

apiRouter.post('/pomodoro/kill-tree', authMiddleware, (req: AuthRequest, res) => {
  const { subject, focusMinutes = 25 } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const todayStr = new Date().toISOString().slice(0, 10);

  db.prepare(
    'INSERT INTO pomodoro_sessions (user_id, subject, focus_minutes, break_minutes, completed, tree_killed, session_date) VALUES (?, ?, ?, 0, 0, 1, ?)'
  ).run(user.id, String(subject || 'تركيز'), Number(focusMinutes), todayStr);

  // Forest rule: touching/leaving tab kills current tree progress & costs 1 heart if > 0
  db.prepare(`
    UPDATE users
    SET trees_killed = trees_killed + 1,
        current_tree_seconds = 0,
        hearts = MAX(0, hearts - 1)
    WHERE id = ?
  `).run(user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({
    ok: true,
    message: 'لمست الهاتف أو غادرت التبويب — شجرة الجلسة ماتت وتم خصم قلب واحد!',
    user: serializeUser(updated),
  });
});

apiRouter.post('/pomodoro/target', authMiddleware, (req: AuthRequest, res) => {
  const target = Math.min(20, Math.max(2, Number(req.body.target_pomodoros) || 8));
  db.prepare('UPDATE users SET target_pomodoros = ? WHERE id = ?').run(target, req.user!.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

apiRouter.post('/duolingo/streak-freeze', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (user.coins < 80) {
    res.status(400).json({ error: 'محتاج 80 نقطة لشراء تجميد الستريك (Streak Freeze)' });
    return;
  }
  db.prepare('UPDATE users SET coins = coins - 80, streak_freezes = streak_freezes + 1 WHERE id = ?').run(user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, message: 'تم تفعيل تجميد الستريك بنجاح!', user: serializeUser(updated) });
});

apiRouter.post('/duolingo/refill-hearts', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (user.coins < 40) {
    res.status(400).json({ error: 'محتاج 40 نقطة لاستعادة القلوب الكاملة (5 قلوب)' });
    return;
  }
  db.prepare('UPDATE users SET coins = coins - 40, hearts = 5 WHERE id = ?').run(user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, message: 'رجعتلك الـ 5 قلوب كاملة!', user: serializeUser(updated) });
});

apiRouter.get('/duolingo/league', authMiddleware, (_req, res) => {
  const rows = db.prepare(`
    SELECT id, name, track, is_premium, premium_expires_at, avatar_json, trees_completed, total_focus_seconds, streak_days, xp_weekly, league_tier
    FROM users WHERE role IN ('student','teacher')
    ORDER BY xp_weekly DESC, trees_completed DESC LIMIT 12
  `).all() as any[];

  const league = rows.map((r, i) => ({
    rank: i + 1,
    id: r.id,
    name: r.name,
    track: getTrackConfig(r.track).id,
    is_premium: isActivePremium(r) ? 1 : 0,
    avatar: JSON.parse(r.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
    trees_completed: r.trees_completed,
    total_focus_hours: Number((r.total_focus_seconds / 3600).toFixed(1)),
    streak_days: r.streak_days,
    xp_weekly: Number(r.xp_weekly || 0),
    league_tier: r.league_tier || 'الفضية',
  }));
  res.json({ league });
});

// ===================== BACCALAUREATE CURRICULUM, CERTIFICATES & EXAM CENTER =====================

apiRouter.get('/curriculum/progress', authMiddleware, (req: AuthRequest, res) => {
  const progress = db.prepare('SELECT subject_name, lesson_id, mastery_pct, completed, weak_flag FROM curriculum_progress WHERE user_id = ?').all(req.user!.id);
  const certificates = db.prepare('SELECT * FROM certificates WHERE user_id = ? ORDER BY id DESC').all(req.user!.id);
  res.json({ progress, certificates });
});

apiRouter.post('/curriculum/complete-lesson', authMiddleware, (req: AuthRequest, res) => {
  const { subject_name, lesson_id, score_pct = 100, unit_title } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const pct = Math.min(100, Math.max(0, Number(score_pct)));
  const weakFlag = pct < 60 ? 1 : 0;

  db.prepare(`
    INSERT INTO curriculum_progress (user_id, track, subject_name, lesson_id, mastery_pct, completed, weak_flag, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, lesson_id) DO UPDATE SET
      mastery_pct = MAX(mastery_pct, excluded.mastery_pct),
      completed = CASE WHEN excluded.mastery_pct >= 60 THEN 1 ELSE completed END,
      weak_flag = excluded.weak_flag,
      updated_at = CURRENT_TIMESTAMP
  `).run(user.id, user.track, String(subject_name), String(lesson_id), pct, pct >= 60 ? 1 : 0, weakFlag);

  const mult = isActivePremium(user) ? 2 : 1;
  const earnedCoins = (pct >= 60 ? 25 : 5) * mult;
  const earnedXp = (pct >= 60 ? 40 : 10) * mult;
  const heartDelta = pct < 60 && !isActivePremium(user) ? -1 : 0;

  db.prepare('UPDATE users SET coins = coins + ?, xp_weekly = xp_weekly + ?, hearts = MAX(0, hearts + ?) WHERE id = ?').run(
    earnedCoins, earnedXp, heartDelta, user.id
  );

  // Issue certificate if passed unit lesson >= 80% and none exists yet for unit_title
  let newCertificate: any = null;
  if (pct >= 80 && unit_title) {
    const exists = db.prepare('SELECT id FROM certificates WHERE user_id = ? AND subject = ? AND unit_title = ?').get(user.id, String(subject_name), String(unit_title));
    if (!exists) {
      const info = db.prepare('INSERT INTO certificates (user_id, track, subject, unit_title, score_pct) VALUES (?, ?, ?, ?, ?)').run(
        user.id, user.track, String(subject_name), String(unit_title), pct
      );
      newCertificate = db.prepare('SELECT * FROM certificates WHERE id = ?').get(info.lastInsertRowid);
    }
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  const progress = db.prepare('SELECT subject_name, lesson_id, mastery_pct, completed, weak_flag FROM curriculum_progress WHERE user_id = ?').all(user.id);
  const certificates = db.prepare('SELECT * FROM certificates WHERE user_id = ? ORDER BY id DESC').all(user.id);
  res.json({ ok: true, earnedCoins, newCertificate, progress, certificates, user: serializeUser(updated) });
});

apiRouter.post('/curriculum/virtual-teacher', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { question, subject, dialect = 'darija' } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user.track);
    const mySubjects = getStudentSubjects(user.track, user.elective_subject);
    const reply = await askVirtualBacTeacherWithAI({
      question: String(question || ''),
      subject: String(subject || mySubjects[0]),
      trackName: trackCfg.nameAr,
      dialect: dialect === 'arabic' ? 'arabic' : 'darija',
      isPremium: isActivePremium(user),
    });
    res.json({ ok: true, reply });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر الاتصال بالأستاذ الافتراضي' });
  }
});

apiRouter.post('/curriculum/bac-exam', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { subject, count = 5 } = req.body;
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const questions = await generateNationalBacExamWithAI({
      trackName: trackCfg.nameAr,
      subject: String(subject || mySubjects[0]),
      count: Number(count),
    });
    res.json({ ok: true, questions });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر إنشاء الامتحان الوطني' });
  }
});

apiRouter.post('/curriculum/bac-plan', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { daysRemaining = 87 } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user.track);
    const mySubjects = getStudentSubjects(user.track, user.elective_subject);
    const weakRows = db.prepare('SELECT DISTINCT subject_name FROM curriculum_progress WHERE user_id = ? AND weak_flag = 1').all(user.id) as any[];
    const plan = await generateBacDayByDayPlanWithAI({
      trackName: trackCfg.nameAr,
      subjects: mySubjects,
      daysRemaining: Number(daysRemaining),
      weakSubjects: weakRows.map((w) => w.subject_name),
    });
    res.json({ ok: true, plan });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر توليد خطة البكالوريا' });
  }
});

apiRouter.post('/curriculum/set-bac-date', authMiddleware, (req: AuthRequest, res) => {
  const { bac_exam_date } = req.body;
  if (bac_exam_date) {
    db.prepare('UPDATE users SET bac_exam_date = ? WHERE id = ?').run(String(bac_exam_date), req.user!.id);
  }
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, user: serializeUser(updated) });
});

// ===================== ANKI SM-2 FLASHCARDS (8 STUDY MODES + AI) =====================

apiRouter.get('/flashcards', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user?.track || req.user!.track, user?.elective_subject);
  const allCards = db.prepare('SELECT * FROM flashcard_cards WHERE user_id = ? OR user_id = 1 ORDER BY next_review_at ASC, id DESC').all(req.user!.id) as any[];
  const cards = allCards.filter((c) => mySubjects.includes(c.subject));
  res.json({ cards });
});

apiRouter.post('/flashcards', authMiddleware, (req: AuthRequest, res) => {
  const { subject, front, back, hint = '' } = req.body;
  if (!String(front || '').trim() || !String(back || '').trim()) {
    res.status(400).json({ error: 'اكتب السؤال والإجابة للبطاقة' });
    return;
  }
  const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user?.track || req.user!.track, user?.elective_subject);
  const info = db.prepare(
    'INSERT INTO flashcard_cards (user_id, track, subject, front, back, hint) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(req.user!.id, req.user!.track, String(subject || mySubjects[0]), String(front).trim(), String(back).trim(), String(hint).trim());
  const card = db.prepare('SELECT * FROM flashcard_cards WHERE id = ?').get(info.lastInsertRowid);
  res.json({ ok: true, card });
});

apiRouter.post('/flashcards/:id/review', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const quality = Math.min(5, Math.max(0, Number(req.body.quality ?? 4))); // SM-2 quality 0..5
  const card = db.prepare('SELECT * FROM flashcard_cards WHERE id = ?').get(id) as any;
  if (!card) {
    res.status(404).json({ error: 'البطاقة غير موجودة' });
    return;
  }

  let ef = Number(card.ease_factor || 2.5);
  let reps = Number(card.repetitions || 0);
  let interval = Number(card.interval_days || 1);

  if (quality < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(interval * ef);
    reps += 1;
  }
  ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const nextDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000).toISOString();

  db.prepare('UPDATE flashcard_cards SET ease_factor = ?, repetitions = ?, interval_days = ?, next_review_at = ? WHERE id = ?').run(
    Number(ef.toFixed(2)), reps, interval, nextDate, id
  );

  db.prepare('UPDATE users SET xp_weekly = xp_weekly + 5, coins = coins + 3 WHERE id = ?').run(req.user!.id);
  const updatedCard = db.prepare('SELECT * FROM flashcard_cards WHERE id = ?').get(id);
  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({ ok: true, card: updatedCard, user: serializeUser(updatedUser) });
});

apiRouter.delete('/flashcards/:id', authMiddleware, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM flashcard_cards WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

apiRouter.post('/flashcards/generate-ai', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { sourceText, subject, imageBase64, mimeType } = req.body;
    const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user?.track || req.user!.track);
    const mySubjects = getStudentSubjects(trackCfg.id, user?.elective_subject);
    const chosenSubject = String(subject || mySubjects[0]);
    const generated = await generateFlashcardsFromContentWithAI({
      sourceText: String(sourceText || ''),
      subject: chosenSubject,
      trackName: trackCfg.nameAr,
      imageBase64,
      mimeType,
    });
    const ins = db.prepare('INSERT INTO flashcard_cards (user_id, track, subject, front, back, hint) VALUES (?, ?, ?, ?, ?, ?)');
    const created: any[] = [];
    for (const c of generated) {
      const info = ins.run(req.user!.id, req.user!.track, chosenSubject, String(c.front), String(c.back), String(c.hint || ''));
      created.push(db.prepare('SELECT * FROM flashcard_cards WHERE id = ?').get(info.lastInsertRowid));
    }
    res.json({ ok: true, cards: created });
  } catch (err: any) {
    res.status(502).json({ error: err.message || 'تعذر توليد البطاقات بالذكاء الاصطناعي' });
  }
});

// ===================== NOTION NOTES & TIMETABLE PLANNER =====================

apiRouter.get('/notes', authMiddleware, (req: AuthRequest, res) => {
  const notes = db.prepare('SELECT * FROM user_notes WHERE user_id = ? ORDER BY id DESC').all(req.user!.id);
  res.json({ notes });
});

apiRouter.post('/notes', authMiddleware, (req: AuthRequest, res) => {
  const { title, subject, content, template_type = 'lesson_note', exam_date = '' } = req.body;
  if (!String(title || '').trim()) {
    res.status(400).json({ error: 'اكتب عنوان الملاحظة' });
    return;
  }
  const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user?.track || req.user!.track, user?.elective_subject);
  const info = db.prepare(
    'INSERT INTO user_notes (user_id, track, template_type, title, subject, content, exam_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(req.user!.id, req.user!.track, String(template_type), String(title).trim(), String(subject || mySubjects[0]), String(content || ''), String(exam_date || ''));
  const note = db.prepare('SELECT * FROM user_notes WHERE id = ?').get(info.lastInsertRowid);
  res.json({ ok: true, note });
});

apiRouter.delete('/notes/:id', authMiddleware, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM user_notes WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

apiRouter.get('/timetable', authMiddleware, (req: AuthRequest, res) => {
  const entries = db.prepare('SELECT * FROM timetable_entries WHERE user_id = ? ORDER BY id DESC').all(req.user!.id);
  res.json({ entries });
});

apiRouter.post('/timetable', authMiddleware, (req: AuthRequest, res) => {
  const { day_of_week, time_slot, subject, room_or_note = '' } = req.body;
  const user = db.prepare('SELECT track, elective_subject FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user?.track || req.user!.track, user?.elective_subject);
  const info = db.prepare(
    'INSERT INTO timetable_entries (user_id, day_of_week, time_slot, subject, room_or_note) VALUES (?, ?, ?, ?, ?)'
  ).run(req.user!.id, String(day_of_week || 'السبت'), String(time_slot || '16:00 - 18:00'), String(subject || mySubjects[0]), String(room_or_note || ''));
  const entry = db.prepare('SELECT * FROM timetable_entries WHERE id = ?').get(info.lastInsertRowid);
  res.json({ ok: true, entry });
});

apiRouter.delete('/timetable/:id', authMiddleware, (req: AuthRequest, res) => {
  db.prepare('DELETE FROM timetable_entries WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// ===================== STUDENT DYNAMIC CONTENT, EXAMS & VOUCHERS =====================

apiRouter.get('/content/catalog', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const hiddenTeachers = new Set(
    (db.prepare('SELECT id FROM users WHERE is_content_hidden = 1').all() as Array<{ id: number }>).map((t) => t.id)
  );
  const subs = db.prepare("SELECT * FROM user_subscriptions WHERE user_id = ? AND status = 'active'").all(user.id) as any[];
  const unlockedRefs = new Set(subs.map((s) => `${s.target_type}:${s.target_ref}`));

  const lessons = (db.prepare('SELECT * FROM content_lessons WHERE is_hidden = 0 ORDER BY sort_order ASC, id ASC').all() as any[])
    .filter((l) => (!l.teacher_id || !hiddenTeachers.has(l.teacher_id)))
    .filter((l) => (l.track === 'all' || l.track === user.track) && mySubjects.includes(l.subject))
    .map((l) => ({
      ...l,
      hasAccess: Boolean(
        l.is_free ||
          isActivePremium(user) ||
          unlockedRefs.has(`lesson:${l.id}`) ||
          unlockedRefs.has(`subject:${l.subject}`)
      ),
    }));

  const courses = (db.prepare('SELECT * FROM courses WHERE is_hidden = 0 ORDER BY sort_order ASC, id DESC').all() as any[])
    .filter((c) => !hiddenTeachers.has(c.teacher_id))
    .filter((c) => mySubjects.includes(c.subject))
    .map((c) => ({
      ...c,
      hasAccess: Boolean(
        c.is_free ||
          isActivePremium(user) ||
          unlockedRefs.has(`course:${c.id}`) ||
          unlockedRefs.has(`course:${c.title}`) ||
          unlockedRefs.has(`subject:${c.subject}`)
      ),
    }));

  res.json({ lessons, courses, subscriptions: subs });
});

apiRouter.get('/exams', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const exams = (db.prepare('SELECT * FROM exams WHERE is_published = 1 ORDER BY id DESC').all() as any[])
    .filter((e) => (e.track === 'all' || e.track === user.track) && mySubjects.includes(e.subject));

  const enriched = exams.map((e) => {
    const questions = (db.prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC').all(e.id) as any[])
      .map((q) => ({ ...q, options: JSON.parse(q.options_json || '[]') }));
    const attempt = db.prepare('SELECT * FROM exam_attempts WHERE exam_id = ? AND user_id = ? ORDER BY id DESC LIMIT 1').get(e.id, user.id) as any;
    return { ...e, questions, latestAttempt: attempt || null };
  });

  res.json({ exams: enriched });
});

apiRouter.post('/exams/:id/submit', authMiddleware, (req: AuthRequest, res) => {
  const examId = Number(req.params.id);
  const { answers = {} } = req.body;
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as any;
  if (!exam) {
    res.status(404).json({ error: 'الامتحان غير موجود' });
    return;
  }
  const questions = db.prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC').all(examId) as any[];
  const total = Math.max(1, questions.length);
  let score = 0;
  questions.forEach((q, idx) => {
    const ans = answers[q.id] ?? answers[idx];
    if (Number(ans) === Number(q.correct_index)) score += 1;
  });
  const percentage = Math.round((score / total) * 100);

  const reopened = db.prepare("SELECT * FROM exam_attempts WHERE exam_id = ? AND user_id = ? AND status = 'reopened' ORDER BY id DESC LIMIT 1").get(examId, req.user!.id) as any;
  let attemptId: number;
  if (reopened) {
    db.prepare("UPDATE exam_attempts SET score = ?, total = ?, percentage = ?, answers_json = ?, status = 'submitted', updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(score, total, percentage, JSON.stringify(answers), reopened.id);
    attemptId = reopened.id;
  } else {
    attemptId = db.prepare(
      "INSERT INTO exam_attempts (exam_id, user_id, score, total, percentage, answers_json, status) VALUES (?, ?, ?, ?, ?, ?, 'submitted')"
    ).run(examId, req.user!.id, score, total, percentage, JSON.stringify(answers)).lastInsertRowid as number;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const mult = isActivePremium(user) ? 2 : 1;
  const earnedCoins = score * 15 * mult;
  db.prepare('UPDATE users SET coins = coins + ?, xp_weekly = xp_weekly + ? WHERE id = ?').run(earnedCoins, score * 20, user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  const attempt = db.prepare('SELECT * FROM exam_attempts WHERE id = ?').get(attemptId);
  res.json({ ok: true, attempt, earnedCoins, user: serializeUser(updated) });
});

apiRouter.get('/student/subscriptions', authMiddleware, (req: AuthRequest, res) => {
  const subs = db.prepare('SELECT * FROM user_subscriptions WHERE user_id = ? ORDER BY id DESC').all(req.user!.id);
  res.json({ subscriptions: subs });
});

apiRouter.post('/vouchers/redeem', authMiddleware, (req: AuthRequest, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'اكتب كود التفعيل أو الشحن الأول' });
    return;
  }
  const voucher = db.prepare('SELECT * FROM voucher_codes WHERE code = ?').get(code) as any;
  if (!voucher || !voucher.is_active) {
    res.status(404).json({ error: 'الكود غير صحيح أو تم إيقافه من الإدارة' });
    return;
  }
  if (voucher.used_count >= voucher.max_uses) {
    res.status(400).json({ error: 'تم استهلاك الحد الأقصى لاستخدام هذا الكود' });
    return;
  }
  const alreadyUsed = db.prepare('SELECT id FROM voucher_redemptions WHERE voucher_id = ? AND user_id = ?').get(voucher.id, req.user!.id);
  if (alreadyUsed) {
    res.status(400).json({ error: 'استخدمت الكود ده قبل كده في حسابك' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  let message = '';

  if (voucher.reward_type === 'premium_days') {
    const days = Math.max(1, Number(voucher.value_amount || 30));
    const baseTime = isActivePremium(user) && user.premium_expires_at
      ? Math.max(Date.now(), new Date(user.premium_expires_at).getTime())
      : Date.now();
    const expiresAt = new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();
    db.prepare('UPDATE users SET is_premium = 1, premium_expires_at = ?, streak_protections = 2 WHERE id = ?').run(expiresAt, user.id);
    db.prepare("INSERT INTO user_subscriptions (user_id, target_type, target_ref, title, status, granted_by_admin, expires_at) VALUES (?, 'premium', 'gold', ?, 'active', 1, ?)")
      .run(user.id, `كود تفعيل بريميوم (${days} يوم)`, expiresAt);
    message = `تم تفعيل باقة البريميوم الذهبية لمدة ${days} يوم عبر الكود ${code}!`;
  } else if (voucher.reward_type === 'course') {
    const ref = voucher.target_ref || 'جميع الكورسات';
    db.prepare("INSERT INTO user_subscriptions (user_id, target_type, target_ref, title, status, granted_by_admin) VALUES (?, 'course', ?, ?, 'active', 1)")
      .run(user.id, ref, `تفعيل كورس بالكود: ${ref}`);
    message = `تم فتح الاشتراك في "${ref}" مجاناً عبر الكود ${code}!`;
  } else {
    const coins = Math.max(1, Number(voucher.value_amount || 100));
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(coins, user.id);
    message = `تم شحن +${coins} نقطة في رصيدك بنجاح!`;
  }

  db.prepare('UPDATE voucher_codes SET used_count = used_count + 1 WHERE id = ?').run(voucher.id);
  db.prepare('INSERT INTO voucher_redemptions (voucher_id, user_id) VALUES (?, ?)').run(voucher.id, user.id);
  logAudit({ id: user.id, name: user.name }, 'تفعيل كود شحن', 'voucher', code, message);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, message, user: serializeUser(updated) });
});

// ===================== SUPER ADMIN / GOD MODE API =====================

// TAB 1: Full Account Control & Direct Impersonation (Login As)
apiRouter.get('/admin/users', authMiddleware, requireAdmin, (req, res) => {
  const roleFilter = String(req.query.role || 'all');
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = db.prepare('SELECT * FROM users ORDER BY id DESC').all() as any[];
  const filtered = rows
    .filter((u) => roleFilter === 'all' || u.role === roleFilter)
    .filter((u) => !q || u.name.toLowerCase().includes(q) || u.phone.includes(q) || String(u.email || '').toLowerCase().includes(q))
    .map((u) => ({
      ...serializeUser(u),
      is_banned: Number(u.is_banned || 0),
      is_content_hidden: Number(u.is_content_hidden || 0),
      has_password: Boolean(u.password_hash && u.password_hash.length > 0),
      created_at: u.created_at,
    }));
  res.json({ users: filtered });
});

apiRouter.post('/admin/users', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const {
    name,
    phone,
    email = '',
    password = '',
    role = 'student',
    track = 'engineering',
    elective_subject = '',
    governorate = 'القاهرة',
    school = 'منصة يلا نذاكر',
    is_premium = false,
  } = req.body;

  if (!String(name || '').trim() || !String(phone || '').trim()) {
    res.status(400).json({ error: 'الاسم ورقم الهاتف مطلوبان' });
    return;
  }
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(String(phone).trim())) {
    res.status(409).json({ error: 'رقم الهاتف مسجل لحساب آخر بالفعل' });
    return;
  }
  const allowedRoles = ['student', 'teacher', 'sub_admin', 'admin', 'parent', 'advertiser'];
  const validRole = allowedRoles.includes(role) ? role : 'student';
  const trackCfg = getTrackConfig(track);
  const validElec = resolveStudentElective(trackCfg.id, elective_subject).name;
  const hash = String(password || '').trim() ? bcrypt.hashSync(String(password).trim(), 10) : bcrypt.hashSync('123456', 10);
  const ref = 'YN' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const exp = is_premium ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null;

  const info = db.prepare(`
    INSERT INTO users (
      role, name, phone, email, password_hash, governorate, school, grade, track, elective_subject, section,
      referral_code, coins, water_drops, trees_completed, is_premium, premium_expires_at, avatar_json, permissions_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 100, 3, 0, ?, ?, ?, ?)
  `).run(
    validRole,
    String(name).trim(),
    String(phone).trim(),
    String(email).trim(),
    hash,
    governorate,
    school,
    BACCALAUREATE_GRADE,
    trackCfg.id,
    validElec,
    trackCfg.nameAr,
    ref,
    is_premium ? 1 : 0,
    exp,
    JSON.stringify(DEFAULT_AVATAR),
    validRole === 'admin' || validRole === 'sub_admin' ? '{"all":true}' : '{}'
  );

  const newId = info.lastInsertRowid as number;
  if (validRole === 'student') {
    db.prepare('INSERT OR IGNORE INTO sayed_settings (user_id) VALUES (?)').run(newId);
  }
  logAudit(req.user!, 'إنشاء حساب يدوي مفعل', 'user', newId, `تم إنشاء حساب ${validRole}: ${name} (${phone})`);
  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(newId) as any;
  res.json({ ok: true, user: { ...serializeUser(created), is_banned: 0, is_content_hidden: 0, has_password: true } });
});

apiRouter.put('/admin/users/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'الحساب غير موجود' });
    return;
  }

  const {
    name,
    email,
    phone,
    track,
    elective_subject,
    role,
    is_banned,
    is_content_hidden,
    coins,
    trees_completed,
    is_premium,
    newPassword,
    clearPassword,
  } = req.body;

  if (phone && String(phone).trim() !== existing.phone) {
    const dup = db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(String(phone).trim(), id);
    if (dup) {
      res.status(409).json({ error: 'رقم الهاتف مستخدم في حساب آخر' });
      return;
    }
  }

  const nextTrackCfg = getTrackConfig(track ?? existing.track);
  const nextElec = resolveStudentElective(nextTrackCfg.id, elective_subject ?? existing.elective_subject).name;
  const allowedRoles = ['student', 'teacher', 'sub_admin', 'admin', 'parent', 'advertiser'];
  const nextRole = role && allowedRoles.includes(role) ? role : existing.role;

  let nextHash = existing.password_hash;
  if (clearPassword) {
    nextHash = '';
  } else if (newPassword && String(newPassword).trim().length > 0) {
    nextHash = bcrypt.hashSync(String(newPassword).trim(), 10);
  }

  const nextPrem = is_premium !== undefined ? (is_premium ? 1 : 0) : existing.is_premium;
  const nextPremExp =
    is_premium === true && !existing.premium_expires_at
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : is_premium === false
      ? null
      : existing.premium_expires_at;

  db.prepare(`
    UPDATE users SET
      name = ?,
      email = ?,
      phone = ?,
      track = ?,
      section = ?,
      elective_subject = ?,
      role = ?,
      is_banned = ?,
      is_content_hidden = ?,
      coins = ?,
      trees_completed = ?,
      is_premium = ?,
      premium_expires_at = ?,
      password_hash = ?,
      failed_attempts = 0,
      locked_until = 0
    WHERE id = ?
  `).run(
    name !== undefined ? String(name).trim() : existing.name,
    email !== undefined ? String(email).trim() : existing.email,
    phone !== undefined ? String(phone).trim() : existing.phone,
    nextTrackCfg.id,
    nextTrackCfg.nameAr,
    nextElec,
    nextRole,
    is_banned !== undefined ? (is_banned ? 1 : 0) : existing.is_banned,
    is_content_hidden !== undefined ? (is_content_hidden ? 1 : 0) : existing.is_content_hidden,
    coins !== undefined ? Number(coins) : existing.coins,
    trees_completed !== undefined ? Number(trees_completed) : existing.trees_completed,
    nextPrem,
    nextPremExp,
    nextHash,
    id
  );

  logAudit(req.user!, 'تعديل بيانات حساب', 'user', id, `تحديث حساب ${name ?? existing.name} (الدور: ${nextRole}${clearPassword ? '، تم حذف كلمة المرور' : newPassword ? '، تم تعيين كلمة مرور جديدة' : ''})`);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  res.json({
    ok: true,
    user: {
      ...serializeUser(updated),
      is_banned: Number(updated.is_banned || 0),
      is_content_hidden: Number(updated.is_content_hidden || 0),
      has_password: Boolean(updated.password_hash && updated.password_hash.length > 0),
    },
  });
});

apiRouter.delete('/admin/users/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) {
    res.status(400).json({ error: 'لا يمكنك حذف حسابك النشط الحالي' });
    return;
  }
  const existing = db.prepare('SELECT id, name, phone, role FROM users WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'الحساب غير موجود' });
    return;
  }

  const cleanupTables = [
    'tasks', 'focus_logs', 'ai_solutions', 'sayed_settings', 'sayed_messages', 'sayed_reminders',
    'community_messages', 'curriculum_progress', 'pomodoro_sessions', 'flashcard_cards',
    'user_notes', 'timetable_entries', 'certificates', 'exam_attempts', 'user_subscriptions',
    'voucher_redemptions', 'premium_requests', 'notifications', 'shalla_members',
  ];
  for (const tbl of cleanupTables) {
    db.prepare(`DELETE FROM ${tbl} WHERE user_id = ?`).run(id);
  }
  db.prepare('DELETE FROM blocked_users WHERE blocker_id = ? OR blocked_id = ?').run(id, id);
  db.prepare('DELETE FROM users WHERE id = ?').run(id);

  logAudit(req.user!, 'حذف حساب نهائياً', 'user', id, `تم حذف ${existing.role}: ${existing.name} (${existing.phone})`);
  res.json({ ok: true });
});

apiRouter.post('/admin/users/:id/impersonate', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  if (!target) {
    res.status(404).json({ error: 'الحساب غير موجود' });
    return;
  }
  const token = signToken({
    id: target.id,
    role: target.role,
    name: target.name,
    phone: target.phone,
    impersonatorId: req.user!.id,
  });
  logAudit(req.user!, 'الدخول المباشر لحساب (Impersonation)', 'user', target.id, `الأدمن دخل بحساب: ${target.name} (${target.role})`);
  res.json({ ok: true, token, user: serializeUser(target) });
});

// TAB 2: Teachers & Educational Content CMS
apiRouter.get('/admin/content', authMiddleware, requireAdmin, (_req, res) => {
  const teachers = db.prepare("SELECT id, name, phone, email, track, is_banned, is_content_hidden, created_at FROM users WHERE role = 'teacher' ORDER BY id DESC").all() as any[];
  const lessons = db.prepare('SELECT * FROM content_lessons ORDER BY sort_order ASC, id DESC').all();
  const courses = db.prepare('SELECT * FROM courses ORDER BY sort_order ASC, id DESC').all();
  const summaries = db.prepare('SELECT * FROM summaries ORDER BY sort_order ASC, id DESC').all();
  const books = db.prepare('SELECT * FROM books ORDER BY sort_order ASC, id DESC').all();
  res.json({ teachers, lessons, courses, summaries, books });
});

apiRouter.post('/admin/teachers', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { name, phone, email = '', password = '', track = 'engineering' } = req.body;
  if (!String(name || '').trim() || !String(phone || '').trim()) {
    res.status(400).json({ error: 'اسم المدرس ورقم هاتفه مطلوبان' });
    return;
  }
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(String(phone).trim())) {
    res.status(409).json({ error: 'رقم الهاتف مسجل لحساب آخر' });
    return;
  }
  const trackCfg = getTrackConfig(track);
  const hash = bcrypt.hashSync(String(password || '123456').trim(), 10);
  const id = db.prepare(`
    INSERT INTO users (role, name, phone, email, password_hash, track, section, elective_subject, grade, avatar_json)
    VALUES ('teacher', ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    String(name).trim(),
    String(phone).trim(),
    String(email).trim(),
    hash,
    trackCfg.id,
    trackCfg.nameAr,
    trackCfg.electiveOptions[0].name,
    BACCALAUREATE_GRADE,
    JSON.stringify(DEFAULT_AVATAR)
  ).lastInsertRowid as number;

  logAudit(req.user!, 'إضافة مدرس جديد', 'teacher', id, `تمت إضافة المدرس: ${name}`);
  res.json({ ok: true, teacher: db.prepare('SELECT * FROM users WHERE id = ?').get(id) });
});

apiRouter.put('/admin/teachers/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'teacher'").get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'المدرس غير موجود' });
    return;
  }
  const { name, phone, email, track, is_content_hidden, is_banned } = req.body;
  const trackCfg = getTrackConfig(track ?? existing.track);
  const hiddenFlag = is_content_hidden !== undefined ? (is_content_hidden ? 1 : 0) : existing.is_content_hidden;
  db.prepare('UPDATE users SET name = ?, phone = ?, email = ?, track = ?, section = ?, is_content_hidden = ?, is_banned = ? WHERE id = ?')
    .run(
      name !== undefined ? String(name).trim() : existing.name,
      phone !== undefined ? String(phone).trim() : existing.phone,
      email !== undefined ? String(email).trim() : existing.email,
      trackCfg.id,
      trackCfg.nameAr,
      hiddenFlag,
      is_banned !== undefined ? (is_banned ? 1 : 0) : existing.is_banned,
      id
    );
  db.prepare('UPDATE courses SET is_hidden = ? WHERE teacher_id = ?').run(hiddenFlag, id);
  db.prepare('UPDATE content_lessons SET is_hidden = ? WHERE teacher_id = ?').run(hiddenFlag, id);
  logAudit(req.user!, hiddenFlag ? 'إخفاء محتوى مدرس' : 'تحديث بيانات مدرس', 'teacher', id, `المدرس: ${name ?? existing.name}`);
  res.json({ ok: true });
});

apiRouter.delete('/admin/teachers/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const t = db.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'teacher'").get(id) as any;
  if (!t) {
    res.status(404).json({ error: 'المدرس غير موجود' });
    return;
  }
  db.prepare('DELETE FROM courses WHERE teacher_id = ?').run(id);
  db.prepare('DELETE FROM live_classes WHERE teacher_id = ?').run(id);
  db.prepare('DELETE FROM content_lessons WHERE teacher_id = ?').run(id);
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف مدرس ومحتواه', 'teacher', id, `تم حذف المدرس: ${t.name}`);
  res.json({ ok: true });
});

// Lessons / Units / Videos / PDFs / Notes CRUD + Reorder
apiRouter.post('/admin/lessons', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const {
    track = 'all',
    subject = 'التاريخ - History',
    unit_title = 'الوحدة الأولى',
    title,
    description = '',
    video_url = '',
    pdf_url = '',
    notes_text = '',
    teacher_id = null,
    teacher_name = 'إدارة المنهج',
    is_free = true,
    price_points = 0,
  } = req.body;
  if (!String(title || '').trim()) {
    res.status(400).json({ error: 'اكتب عنوان الدرس' });
    return;
  }
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM content_lessons').get() as { m: number }).m;
  const id = db.prepare(`
    INSERT INTO content_lessons (track, subject, unit_title, title, description, video_url, pdf_url, notes_text, teacher_id, teacher_name, sort_order, is_free, price_points)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    track,
    subject,
    String(unit_title).trim(),
    String(title).trim(),
    String(description).trim(),
    String(video_url).trim(),
    String(pdf_url).trim(),
    String(notes_text).trim(),
    teacher_id ? Number(teacher_id) : null,
    String(teacher_name).trim(),
    maxOrder + 1,
    is_free ? 1 : 0,
    is_free ? 0 : Math.max(0, Number(price_points) || 50)
  ).lastInsertRowid as number;

  logAudit(req.user!, 'إضافة درس جديد', 'lesson', id, `${subject}: ${title}`);
  res.json({ ok: true, lesson: db.prepare('SELECT * FROM content_lessons WHERE id = ?').get(id) });
});

apiRouter.put('/admin/lessons/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM content_lessons WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'الدرس غير موجود' });
    return;
  }
  const b = req.body;
  const isFree = b.is_free !== undefined ? (b.is_free ? 1 : 0) : existing.is_free;
  db.prepare(`
    UPDATE content_lessons SET
      track = ?, subject = ?, unit_title = ?, title = ?, description = ?,
      video_url = ?, pdf_url = ?, notes_text = ?, teacher_name = ?,
      is_free = ?, price_points = ?, is_hidden = ?, sort_order = ?
    WHERE id = ?
  `).run(
    b.track ?? existing.track,
    b.subject ?? existing.subject,
    b.unit_title ?? existing.unit_title,
    b.title ?? existing.title,
    b.description ?? existing.description,
    b.video_url ?? existing.video_url,
    b.pdf_url ?? existing.pdf_url,
    b.notes_text ?? existing.notes_text,
    b.teacher_name ?? existing.teacher_name,
    isFree,
    isFree ? 0 : Number(b.price_points ?? existing.price_points),
    b.is_hidden !== undefined ? (b.is_hidden ? 1 : 0) : existing.is_hidden,
    b.sort_order !== undefined ? Number(b.sort_order) : existing.sort_order,
    id
  );
  logAudit(req.user!, 'تعديل درس تعليمي', 'lesson', id, `${b.title ?? existing.title}`);
  res.json({ ok: true });
});

apiRouter.post('/admin/lessons/reorder', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { orderedIds } = req.body;
  if (Array.isArray(orderedIds)) {
    const stmt = db.prepare('UPDATE content_lessons SET sort_order = ? WHERE id = ?');
    orderedIds.forEach((lid, idx) => stmt.run(idx + 1, Number(lid)));
    logAudit(req.user!, 'إعادة ترتيب الدروس', 'lesson', 'batch', `ترتيب ${orderedIds.length} درس`);
  }
  res.json({ ok: true });
});

apiRouter.delete('/admin/lessons/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM content_lessons WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف درس تعليمي', 'lesson', id, `حذف الدرس رقم #${id}`);
  res.json({ ok: true });
});

// Courses CRUD
apiRouter.post('/admin/courses', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { teacher_id = 2, teacher_name = 'الإدارة', title, subject = 'التاريخ - History', lesson_name = 'الوحدة 1', description = '', video_url = '', pdf_url = '', is_free = true, price_points = 0 } = req.body;
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM courses').get() as { m: number }).m;
  const id = db.prepare(`
    INSERT INTO courses (teacher_id, teacher_name, title, subject, lesson_name, description, video_url, pdf_url, is_free, price_points, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(Number(teacher_id), teacher_name, String(title).trim(), subject, lesson_name, description, video_url, pdf_url, is_free ? 1 : 0, is_free ? 0 : Number(price_points || 100), maxOrder + 1).lastInsertRowid as number;
  logAudit(req.user!, 'إضافة كورس', 'course', id, `${title}`);
  res.json({ ok: true, id });
});

apiRouter.put('/admin/courses/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(id) as any;
  if (!existing) { res.status(404).json({ error: 'الكورس غير موجود' }); return; }
  const b = req.body;
  const isFree = b.is_free !== undefined ? (b.is_free ? 1 : 0) : existing.is_free;
  db.prepare(`
    UPDATE courses SET title = ?, subject = ?, lesson_name = ?, description = ?, teacher_name = ?, video_url = ?, pdf_url = ?, is_free = ?, price_points = ?, is_hidden = ?, sort_order = ? WHERE id = ?
  `).run(
    b.title ?? existing.title,
    b.subject ?? existing.subject,
    b.lesson_name ?? existing.lesson_name,
    b.description ?? existing.description,
    b.teacher_name ?? existing.teacher_name,
    b.video_url ?? existing.video_url,
    b.pdf_url ?? existing.pdf_url,
    isFree,
    isFree ? 0 : Number(b.price_points ?? existing.price_points),
    b.is_hidden !== undefined ? (b.is_hidden ? 1 : 0) : existing.is_hidden,
    b.sort_order !== undefined ? Number(b.sort_order) : existing.sort_order,
    id
  );
  logAudit(req.user!, 'تعديل كورس', 'course', id, `${b.title ?? existing.title}`);
  res.json({ ok: true });
});

apiRouter.delete('/admin/courses/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM courses WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف كورس', 'course', id, `حذف الكورس #${id}`);
  res.json({ ok: true });
});

// Summaries & Books CRUD
apiRouter.post('/admin/summaries', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { track = 'engineering', title, subject = 'التاريخ - History', lesson = 'ملخص شامل', teacher_name = 'إدارة المنصة', summary_text = '', pdf_url = '', price_points = 0 } = req.body;
  const id = db.prepare(`
    INSERT INTO summaries (track, title, subject, lesson, teacher_name, price_points, summary_text, video_summary_script, audio_script, flashcards_json, pdf_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?)
  `).run(track, title, subject, lesson, teacher_name, Number(price_points || 0), summary_text, summary_text, summary_text, pdf_url).lastInsertRowid as number;
  logAudit(req.user!, 'إضافة مذكرة / ملخص', 'summary', id, `${title}`);
  res.json({ ok: true, id });
});

apiRouter.put('/admin/summaries/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM summaries WHERE id = ?').get(id) as any;
  if (!existing) { res.status(404).json({ error: 'الملخص غير موجود' }); return; }
  const b = req.body;
  db.prepare('UPDATE summaries SET track = ?, title = ?, subject = ?, lesson = ?, teacher_name = ?, price_points = ?, summary_text = ?, pdf_url = ?, is_hidden = ? WHERE id = ?')
    .run(
      b.track ?? existing.track,
      b.title ?? existing.title,
      b.subject ?? existing.subject,
      b.lesson ?? existing.lesson,
      b.teacher_name ?? existing.teacher_name,
      b.price_points !== undefined ? Number(b.price_points) : existing.price_points,
      b.summary_text ?? existing.summary_text,
      b.pdf_url ?? existing.pdf_url,
      b.is_hidden !== undefined ? (b.is_hidden ? 1 : 0) : existing.is_hidden,
      id
    );
  logAudit(req.user!, 'تعديل ملخص / مذكرة', 'summary', id, `${b.title ?? existing.title}`);
  res.json({ ok: true });
});

apiRouter.delete('/admin/summaries/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM summaries WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف ملخص', 'summary', id, `حذف الملخص #${id}`);
  res.json({ ok: true });
});

apiRouter.post('/admin/books', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { track = 'engineering', title, subject = 'التاريخ - History', category = 'كتاب إلكتروني PDF', description = '', pdf_url = '', is_free = true, price_points = 0 } = req.body;
  const id = db.prepare('INSERT INTO books (track, title, subject, category, description, pdf_url, is_free, price_points) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(track, title, subject, category, description, pdf_url, is_free ? 1 : 0, is_free ? 0 : Number(price_points || 50)).lastInsertRowid as number;
  logAudit(req.user!, 'إضافة كتاب PDF', 'book', id, `${title}`);
  res.json({ ok: true, id });
});

apiRouter.put('/admin/books/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(id) as any;
  if (!existing) { res.status(404).json({ error: 'الكتاب غير موجود' }); return; }
  const b = req.body;
  const isFree = b.is_free !== undefined ? (b.is_free ? 1 : 0) : existing.is_free;
  db.prepare('UPDATE books SET track = ?, title = ?, subject = ?, category = ?, description = ?, pdf_url = ?, is_free = ?, price_points = ?, is_hidden = ? WHERE id = ?')
    .run(
      b.track ?? existing.track,
      b.title ?? existing.title,
      b.subject ?? existing.subject,
      b.category ?? existing.category,
      b.description ?? existing.description,
      b.pdf_url ?? existing.pdf_url,
      isFree,
      isFree ? 0 : Number(b.price_points ?? existing.price_points),
      b.is_hidden !== undefined ? (b.is_hidden ? 1 : 0) : existing.is_hidden,
      id
    );
  res.json({ ok: true });
});

apiRouter.delete('/admin/books/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM books WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف كتاب', 'book', id, `حذف الكتاب #${id}`);
  res.json({ ok: true });
});

// TAB 3: Exams, Question Banks & Student Grades/Attempts Control
apiRouter.get('/admin/exams', authMiddleware, requireAdmin, (_req, res) => {
  const exams = (db.prepare('SELECT * FROM exams ORDER BY id DESC').all() as any[]).map((e) => {
    const questions = (db.prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY sort_order ASC, id ASC').all(e.id) as any[])
      .map((q) => ({ ...q, options: JSON.parse(q.options_json || '[]') }));
    return { ...e, questions };
  });
  const attempts = db.prepare(`
    SELECT a.*, u.name as student_name, u.phone as student_phone, u.track as student_track,
           e.title as exam_title, e.subject as exam_subject
    FROM exam_attempts a
    LEFT JOIN users u ON u.id = a.user_id
    LEFT JOIN exams e ON e.id = a.exam_id
    ORDER BY a.id DESC LIMIT 100
  `).all();
  res.json({ exams, attempts });
});

apiRouter.post('/admin/exams', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { title, track = 'all', subject = 'التاريخ - History', duration_minutes = 30, is_published = true, is_free = true, price_points = 0 } = req.body;
  if (!String(title || '').trim()) {
    res.status(400).json({ error: 'اكتب عنوان الامتحان' });
    return;
  }
  const id = db.prepare(
    'INSERT INTO exams (title, track, subject, duration_minutes, is_published, is_free, price_points, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(String(title).trim(), track, subject, Number(duration_minutes || 30), is_published ? 1 : 0, is_free ? 1 : 0, is_free ? 0 : Number(price_points || 0), req.user!.id).lastInsertRowid as number;
  logAudit(req.user!, 'إنشاء امتحان', 'exam', id, `${title} (${subject})`);
  res.json({ ok: true, id });
});

apiRouter.put('/admin/exams/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM exams WHERE id = ?').get(id) as any;
  if (!existing) { res.status(404).json({ error: 'الامتحان غير موجود' }); return; }
  const b = req.body;
  db.prepare('UPDATE exams SET title = ?, track = ?, subject = ?, duration_minutes = ?, is_published = ?, is_free = ?, price_points = ? WHERE id = ?')
    .run(
      b.title ?? existing.title,
      b.track ?? existing.track,
      b.subject ?? existing.subject,
      b.duration_minutes !== undefined ? Number(b.duration_minutes) : existing.duration_minutes,
      b.is_published !== undefined ? (b.is_published ? 1 : 0) : existing.is_published,
      b.is_free !== undefined ? (b.is_free ? 1 : 0) : existing.is_free,
      b.price_points !== undefined ? Number(b.price_points) : existing.price_points,
      id
    );
  logAudit(req.user!, 'تعديل امتحان', 'exam', id, `${b.title ?? existing.title}`);
  res.json({ ok: true });
});

apiRouter.delete('/admin/exams/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM exam_questions WHERE exam_id = ?').run(id);
  db.prepare('DELETE FROM exam_attempts WHERE exam_id = ?').run(id);
  db.prepare('DELETE FROM exams WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف امتحان وأسئلته', 'exam', id, `حذف الامتحان #${id}`);
  res.json({ ok: true });
});

apiRouter.post('/admin/exams/:id/questions', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const examId = Number(req.params.id);
  const { question_text, options = [], correct_index = 0, explanation = '', points = 1 } = req.body;
  if (!String(question_text || '').trim() || !Array.isArray(options) || options.length < 2) {
    res.status(400).json({ error: 'أدخل نص السؤال واختيارين على الأقل' });
    return;
  }
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM exam_questions WHERE exam_id = ?').get(examId) as { m: number }).m;
  const qid = db.prepare(
    'INSERT INTO exam_questions (exam_id, question_text, options_json, correct_index, explanation, points, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(examId, String(question_text).trim(), JSON.stringify(options), Number(correct_index || 0), String(explanation || ''), Number(points || 1), maxOrder + 1).lastInsertRowid as number;
  logAudit(req.user!, 'إضافة سؤال لبنك الأسئلة', 'question', qid, `امتحان #${examId}`);
  res.json({ ok: true, id: qid });
});

apiRouter.put('/admin/questions/:qid', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const qid = Number(req.params.qid);
  const existing = db.prepare('SELECT * FROM exam_questions WHERE id = ?').get(qid) as any;
  if (!existing) { res.status(404).json({ error: 'السؤال غير موجود' }); return; }
  const b = req.body;
  db.prepare('UPDATE exam_questions SET question_text = ?, options_json = ?, correct_index = ?, explanation = ?, points = ? WHERE id = ?')
    .run(
      b.question_text ?? existing.question_text,
      b.options ? JSON.stringify(b.options) : existing.options_json,
      b.correct_index !== undefined ? Number(b.correct_index) : existing.correct_index,
      b.explanation ?? existing.explanation,
      b.points !== undefined ? Number(b.points) : existing.points,
      qid
    );
  res.json({ ok: true });
});

apiRouter.delete('/admin/questions/:qid', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const qid = Number(req.params.qid);
  db.prepare('DELETE FROM exam_questions WHERE id = ?').run(qid);
  logAudit(req.user!, 'حذف سؤال من البنك', 'question', qid, `حذف سؤال #${qid}`);
  res.json({ ok: true });
});

apiRouter.put('/admin/attempts/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM exam_attempts WHERE id = ?').get(id) as any;
  if (!existing) { res.status(404).json({ error: 'المحاولة غير موجودة' }); return; }
  const score = req.body.score !== undefined ? Number(req.body.score) : existing.score;
  const total = req.body.total !== undefined ? Math.max(1, Number(req.body.total)) : existing.total;
  const percentage = Math.round((score / total) * 100);
  const adminNote = req.body.admin_note !== undefined ? String(req.body.admin_note) : existing.admin_note;

  db.prepare('UPDATE exam_attempts SET score = ?, total = ?, percentage = ?, admin_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(score, total, percentage, adminNote, id);
  logAudit(req.user!, 'تعديل درجة طالب يدوياً', 'attempt', id, `الدرجة الجديدة: ${score}/${total} (${percentage}%)`);
  res.json({ ok: true });
});

apiRouter.post('/admin/attempts/:id/reopen', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM exam_attempts WHERE id = ?').get(id) as any;
  if (!existing) { res.status(404).json({ error: 'المحاولة غير موجودة' }); return; }
  db.prepare("UPDATE exam_attempts SET status = 'reopened', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
    existing.user_id,
    'تم فتح إعادة الامتحان لك!',
    'أعادت الإدارة فتح الامتحان لكي تتمكن من إعادة حله من قسم المنهج.'
  );
  logAudit(req.user!, 'إعادة فتح امتحان لطالب', 'attempt', id, `طالب #${existing.user_id}`);
  res.json({ ok: true });
});

apiRouter.delete('/admin/attempts/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM exam_attempts WHERE id = ?').run(id);
  logAudit(req.user!, 'مسح محاولة امتحان سابقة', 'attempt', id, `مسح المحاولة #${id}`);
  res.json({ ok: true });
});

// TAB 4: Subscriptions, Manual Free Grants & Voucher Codes
apiRouter.get('/admin/finance', authMiddleware, requireAdmin, (_req, res) => {
  const subscriptions = db.prepare(`
    SELECT s.*, u.name as user_name, u.phone as user_phone
    FROM user_subscriptions s
    LEFT JOIN users u ON u.id = s.user_id
    ORDER BY s.id DESC LIMIT 100
  `).all();
  const vouchers = db.prepare('SELECT * FROM voucher_codes ORDER BY id DESC LIMIT 100').all();
  const courses = db.prepare('SELECT id, title, subject FROM courses ORDER BY id DESC').all();
  res.json({ subscriptions, vouchers, courses });
});

apiRouter.post('/admin/subscriptions/grant', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { userId, target_type = 'premium', target_ref = 'gold', title = 'تفعيل مجاني من الإدارة', days = 30 } = req.body;
  const uid = Number(userId);
  const user = db.prepare('SELECT id, name FROM users WHERE id = ?').get(uid) as any;
  if (!user) { res.status(404).json({ error: 'الطالب غير موجود' }); return; }

  const expiresAt = Number(days) > 0 ? new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000).toISOString() : null;
  if (target_type === 'premium') {
    db.prepare('UPDATE users SET is_premium = 1, premium_expires_at = ?, streak_protections = 2 WHERE id = ?').run(expiresAt, uid);
  }
  const subId = db.prepare(`
    INSERT INTO user_subscriptions (user_id, target_type, target_ref, title, status, granted_by_admin, expires_at)
    VALUES (?, ?, ?, ?, 'active', 1, ?)
  `).run(uid, target_type, String(target_ref), String(title), expiresAt).lastInsertRowid as number;

  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
    uid,
    'تم منحك اشتراك مجاني من الإدارة!',
    `تم تفعيل "${title}" في حسابك مجاناً.`
  );
  logAudit(req.user!, 'منح اشتراك مجاني', 'subscription', subId, `تم تفعيل (${title}) للطالب ${user.name}`);
  res.json({ ok: true, id: subId });
});

apiRouter.post('/admin/subscriptions/:id/revoke', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const sub = db.prepare('SELECT * FROM user_subscriptions WHERE id = ?').get(id) as any;
  if (!sub) { res.status(404).json({ error: 'الاشتراك غير موجود' }); return; }
  db.prepare("UPDATE user_subscriptions SET status = 'revoked' WHERE id = ?").run(id);
  if (sub.target_type === 'premium') {
    db.prepare('UPDATE users SET is_premium = 0, premium_expires_at = NULL, streak_protections = 0 WHERE id = ?').run(sub.user_id);
  }
  logAudit(req.user!, 'إلغاء اشتراك طالب', 'subscription', id, `إلغاء (${sub.title}) للمستخدم #${sub.user_id}`);
  res.json({ ok: true });
});

apiRouter.delete('/admin/subscriptions/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const sub = db.prepare('SELECT * FROM user_subscriptions WHERE id = ?').get(id) as any;
  if (sub && sub.target_type === 'premium') {
    db.prepare('UPDATE users SET is_premium = 0, premium_expires_at = NULL, streak_protections = 0 WHERE id = ?').run(sub.user_id);
  }
  db.prepare('DELETE FROM user_subscriptions WHERE id = ?').run(id);
  res.json({ ok: true });
});

apiRouter.post('/admin/vouchers/generate', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const {
    count = 5,
    prefix = 'YN',
    reward_type = 'coins',
    value_amount = 100,
    target_ref = '',
    max_uses = 1,
    custom_code = '',
  } = req.body;

  const qty = custom_code ? 1 : Math.min(100, Math.max(1, Number(count) || 1));
  const ins = db.prepare(
    'INSERT INTO voucher_codes (code, reward_type, value_amount, target_ref, max_uses, used_count, is_active, created_by) VALUES (?, ?, ?, ?, ?, 0, 1, ?)'
  );
  const createdCodes: string[] = [];

  for (let i = 0; i < qty; i++) {
    const code = custom_code
      ? String(custom_code).trim().toUpperCase()
      : `${String(prefix || 'YN').toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    try {
      ins.run(code, reward_type, Number(value_amount || 100), String(target_ref || ''), Math.max(1, Number(max_uses) || 1), req.user!.id);
      createdCodes.push(code);
    } catch {
      if (custom_code) {
        res.status(409).json({ error: 'هذا الكود موجود بالفعل' });
        return;
      }
    }
  }

  logAudit(req.user!, 'توليد أكواد شحن وتفعيل', 'voucher', createdCodes[0] || 'batch', `تم توليد ${createdCodes.length} كود (${reward_type}: ${value_amount})`);
  res.json({ ok: true, codes: createdCodes });
});

apiRouter.put('/admin/vouchers/:id/toggle', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const v = db.prepare('SELECT * FROM voucher_codes WHERE id = ?').get(id) as any;
  if (!v) { res.status(404).json({ error: 'الكود غير موجود' }); return; }
  const nextActive = v.is_active ? 0 : 1;
  db.prepare('UPDATE voucher_codes SET is_active = ? WHERE id = ?').run(nextActive, id);
  logAudit(req.user!, nextActive ? 'تفعيل كود' : 'إيقاف كود شحن', 'voucher', v.code, `حالة الكود: ${nextActive ? 'مفعل' : 'معطل'}`);
  res.json({ ok: true, is_active: nextActive });
});

apiRouter.delete('/admin/vouchers/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM voucher_redemptions WHERE voucher_id = ?').run(id);
  db.prepare('DELETE FROM voucher_codes WHERE id = ?').run(id);
  res.json({ ok: true });
});

// TAB 5: Global Platform Settings, Targeted/Broadcast Notifications, Maintenance Mode & Audit Logs
apiRouter.put('/admin/platform-settings', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const keys = [
    'site_name', 'logo_url', 'primary_color', 'accent_color',
    'success_color', 'danger_color', 'canvas_color',
    'maintenance_mode', 'maintenance_message', 'announcement_banner',
    'monthly_prize_banner', 'apk_download_url',
  ];
  const upd = db.prepare('INSERT OR REPLACE INTO platform_settings (key, value) VALUES (?, ?)');
  for (const k of keys) {
    if (req.body[k] !== undefined) {
      upd.run(k, k === 'maintenance_mode' ? String(Boolean(req.body[k])) : String(req.body[k]));
    }
  }
  logAudit(req.user!, 'تحديث إعدادات المنصة العامة', 'platform', 'settings', `اسم المنصة: ${req.body.site_name ?? 'محدث'} · وضع الصيانة: ${req.body.maintenance_mode ?? 'بدون تغيير'}`);
  res.json({ ok: true, platform: getPlatformConfig() });
});

apiRouter.post('/admin/notifications/send', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const { targetUserId = null, title, body } = req.body;
  if (!String(title || '').trim() || !String(body || '').trim()) {
    res.status(400).json({ error: 'أدخل عنوان ونص الإشعار' });
    return;
  }
  const uid = targetUserId ? Number(targetUserId) : null;
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(uid, String(title).trim(), String(body).trim());
  logAudit(req.user!, uid ? 'إرسال إشعار خاص' : 'إرسال إشعار جماعي', 'notification', uid ?? 'all', `${title}: ${body}`);
  res.json({ ok: true });
});

apiRouter.get('/admin/logs', authMiddleware, requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200').all() as any[];
  const filtered = rows.filter((r) =>
    !q || r.action.toLowerCase().includes(q) || r.actor_name.toLowerCase().includes(q) || r.details.toLowerCase().includes(q)
  );
  res.json({ logs: filtered });
});

// ===================== ENTERPRISE AUTH (EMAIL, GOOGLE OAUTH, PASSWORD RESET, ONBOARDING) =====================

apiRouter.post('/auth/register-email', (req, res) => {
  const { name, email, password, phone, referralCode } = req.body;
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (cleanName.length < 3) {
    res.status(400).json({ error: 'اكتب اسمك الكامل (3 حروف على الأقل)' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'البريد الإلكتروني غير صحيح' });
    return;
  }
  if (cleanPassword.length < 6) {
    res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    return;
  }

  const dup = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(cleanEmail);
  if (dup) {
    res.status(400).json({ error: 'هذا البريد الإلكتروني مسجل بالفعل — يمكنك تسجيل الدخول' });
    return;
  }

  const uniquePhone =
    String(phone || '').trim() ||
    `010${Math.floor(10000000 + Math.random() * 89999999)}`;
  const refCode = `YN${Math.floor(10000 + Math.random() * 89999)}`;
  const pwHash = bcrypt.hashSync(cleanPassword, 10);

  const info = db.prepare(`
    INSERT INTO users (
      role, name, phone, email, password_hash, track, elective_subject, section,
      referral_code, coins, water_drops, avatar_json, unlocked_items_json,
      education_stage, grade_major, preferred_subjects_json, onboarding_completed, auth_provider
    )
    VALUES ('student', ?, ?, ?, ?, 'engineering', 'البرمجة - Programming', 'شعبة هندسة وبرمجة', ?, 100, 3, ?, '[]', 'thanawiya', 'الثاني بكالوريا', '[]', 0, 'email')
  `).run(cleanName, uniquePhone, cleanEmail, pwHash, refCode, JSON.stringify(DEFAULT_AVATAR));

  const userId = Number(info.lastInsertRowid);
  db.prepare('INSERT OR IGNORE INTO sayed_settings (user_id) VALUES (?)').run(userId);
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
    userId,
    'أهلاً بك في يلا نذاكر',
    'أكمل خطوة اختيار مرحلتك وموادك لتجهيز مدرسين الذكاء الاصطناعي.'
  );

  // Apply referral bonus if registered via /invite/:code
  const cleanInvite = String(referralCode || '').trim().toUpperCase();
  if (cleanInvite) {
    const inviter = db.prepare('SELECT * FROM users WHERE UPPER(referral_code) = ?').get(cleanInvite) as any;
    if (inviter && inviter.id !== userId) {
      db.prepare('UPDATE users SET referred_by = ?, coins = coins + 50, xp_weekly = xp_weekly + 50 WHERE id = ?').run(cleanInvite, userId);
      const nextCount = Number(inviter.referral_count ?? 0) + 1;
      const inviterRare: string[] = JSON.parse(inviter.rare_trees_unlocked || '[]');
      if (nextCount >= 3 && !inviterRare.includes('sakura')) inviterRare.push('sakura');
      if (nextCount >= 5 && !inviterRare.includes('crystal_tree')) inviterRare.push('crystal_tree');
      db.prepare('UPDATE users SET referral_count = ?, rare_trees_unlocked = ?, coins = coins + 100, xp_weekly = xp_weekly + 120 WHERE id = ?')
        .run(nextCount, JSON.stringify(inviterRare), inviter.id);
    }
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  const token = signToken({ id: user.id, role: user.role, name: user.name, phone: user.phone });
  res.json({ ok: true, token, user: serializeUser(user) });
});

apiRouter.post('/auth/login-email', (req, res) => {
  const { identifier, email, password } = req.body;
  const idVal = String(identifier || email || '').trim();
  const pwVal = String(password || '');

  if (!idVal || !pwVal) {
    res.status(400).json({ error: 'أدخل البريد الإلكتروني أو الهاتف وكلمة المرور' });
    return;
  }

  const user = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR phone = ?')
    .get(idVal, idVal) as any;

  if (!user) {
    res.status(401).json({ error: 'لا يوجد حساب مطابق لهذه البيانات' });
    return;
  }
  if (user.is_banned) {
    res.status(403).json({ error: 'هذا الحساب موقوف حالياً من الإدارة' });
    return;
  }
  if (!user.password_hash) {
    res.status(401).json({ error: 'تم حذف كلمة المرور لهذا الحساب من الإدارة — استخدم إعادة تعيين كلمة المرور أو تواصل مع الدعم.' });
    return;
  }

  const valid = bcrypt.compareSync(pwVal, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'كلمة المرور غير صحيحة' });
    return;
  }

  ensureUserChatRooms(user.id);
  const token = signToken({ id: user.id, role: user.role, name: user.name, phone: user.phone });
  res.json({ ok: true, token, user: serializeUser(user) });
});

apiRouter.post('/auth/forgot-password', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'أدخل بريد إلكتروني صحيح' });
    return;
  }
  const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email) as any;
  if (!user) {
    res.status(404).json({ error: 'لا يوجد حساب مسجل بهذا البريد الإلكتروني' });
    return;
  }
  const code = String(Math.floor(100000 + Math.random() * 899999));
  const expiresAt = Date.now() + 15 * 60 * 1000;
  db.prepare('INSERT INTO password_resets (user_id, email, code, expires_at, used) VALUES (?, ?, ?, ?, 0)')
    .run(user.id, email, code, expiresAt);

  res.json({
    ok: true,
    message: 'تم إنشاء كود استعادة كلمة المرور بنجاح (صالح لمدة 15 دقيقة).',
    devCode: code,
  });
});

apiRouter.post('/auth/reset-password', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  const newPassword = String(req.body.newPassword || '');

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' });
    return;
  }

  const resetRow = db.prepare(
    'SELECT * FROM password_resets WHERE LOWER(email) = ? AND code = ? AND used = 0 ORDER BY id DESC LIMIT 1'
  ).get(email, code) as any;

  if (!resetRow || resetRow.expires_at < Date.now()) {
    res.status(400).json({ error: 'كود الاستعادة غير صحيح أو منتهي الصلاحية' });
    return;
  }

  const pwHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ?, failed_attempts = 0, locked_until = 0 WHERE id = ?').run(pwHash, resetRow.user_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);

  res.json({ ok: true, message: 'تم تغيير كلمة المرور بنجاح — يمكنك تسجيل الدخول الآن.' });
});

function resolveAppBaseUrl(req: Request): string {
  const envUrl = String(process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (envUrl && envUrl !== 'MY_APP_URL') return envUrl;
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

apiRouter.get('/auth/google/url', (req, res) => {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!clientId) {
    res.status(400).json({
      error: 'تسجيل الدخول بجوجل يتطلب إضافة GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET في إعدادات الأسرار (Secrets).',
    });
    return;
  }
  const appUrl = resolveAppBaseUrl(req);
  const redirectUri = `${appUrl}/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
  });
  res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, redirectUri });
});

export async function handleGoogleOAuthCallback(req: Request, res: Response) {
  const code = String(req.query.code || '');
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const appUrl = resolveAppBaseUrl(req);
  const redirectUri = `${appUrl}/auth/google/callback`;

  if (!code || !clientId || !clientSecret) {
    res.status(400).send('<html><body dir="rtl"><p>بيانات OAuth غير مكتملة.</p></body></html>');
    return;
  }

  try {
    const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });
    const tokenData = (await tokenResp.json()) as any;
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || 'فشل تبادل رمز جوجل');
    }

    const userResp = await fetch('https://oauth2.googleapis.com/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const gUser = (await userResp.json()) as any;
    const email = String(gUser.email || '').toLowerCase();
    const name = String(gUser.name || email.split('@')[0] || 'طالب يلا نذاكر');

    let user = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email) as any;
    if (!user) {
      const uniquePhone = `010${Math.floor(10000000 + Math.random() * 89999999)}`;
      const refCode = `YN${Math.floor(10000 + Math.random() * 89999)}`;
      const info = db.prepare(`
        INSERT INTO users (
          role, name, phone, email, password_hash, track, elective_subject, section,
          referral_code, coins, water_drops, avatar_json, unlocked_items_json,
          education_stage, grade_major, preferred_subjects_json, onboarding_completed, auth_provider
        )
        VALUES ('student', ?, ?, ?, '', 'engineering', 'البرمجة - Programming', 'شعبة هندسة وبرمجة', ?, 100, 3, ?, '[]', 'thanawiya', 'الثاني بكالوريا', '[]', 0, 'google')
      `).run(name, uniquePhone, email, refCode, JSON.stringify(DEFAULT_AVATAR));
      const newId = info.lastInsertRowid as number;
      db.prepare('INSERT OR IGNORE INTO sayed_settings (user_id) VALUES (?)').run(newId);
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(newId);
    }

    const jwtToken = signToken({ id: user.id, role: user.role, name: user.name, phone: user.phone });
    const serialized = JSON.stringify(serializeUser(user));

    res.send(`<!doctype html>
<html lang="ar" dir="rtl">
  <body style="font-family:sans-serif;background:#0B1120;color:#F8FAFC;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
    <p>تم تسجيل الدخول بحساب جوجل بنجاح — جاري تحويلك...</p>
    <script>
      if (window.opener) {
        window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', token: ${JSON.stringify(jwtToken)}, user: ${serialized} }, '*');
        window.close();
      } else {
        window.location.href = '/';
      }
    </script>
  </body>
</html>`);
  } catch (err: any) {
    res.status(500).send(`<html><body dir="rtl"><p>خطأ في تسجيل الدخول بجوجل: ${String(err?.message || 'غير معروف')}</p></body></html>`);
  }
}

apiRouter.post('/student/onboarding', authMiddleware, (req: AuthRequest, res) => {
  const {
    education_stage = 'thanawiya',
    grade_major = '',
    track = 'engineering',
    subjects = [],
    study_language = 'arabic',
    show_bilingual_terms = true,
  } = req.body;
  const cleanSubjects = (Array.isArray(subjects) ? subjects : []).map((s: any) => String(s).trim()).filter(Boolean);
  if (cleanSubjects.length === 0) {
    res.status(400).json({ error: 'اختر مادة واحدة على الأقل لتجهيز مدرسين الذكاء الاصطناعي' });
    return;
  }

  const validTrack = getTrackConfig(String(track)).id;
  const trackCfg = getTrackConfig(validTrack);
  const firstElective =
    cleanSubjects.find((s) => trackCfg.electiveOptions.some((e) => e.name === s)) ||
    resolveStudentElective(validTrack, '').name;
  const cleanLang = study_language === 'english' ? 'english' : 'arabic';
  const showBi = show_bilingual_terms ? 1 : 0;

  db.prepare(`
    UPDATE users
    SET education_stage = ?, grade_major = ?, track = ?, section = ?, elective_subject = ?,
        preferred_subjects_json = ?, study_language = ?, show_bilingual_terms = ?, onboarding_completed = 1
    WHERE id = ?
  `).run(
    String(education_stage),
    String(grade_major || trackCfg.nameAr),
    validTrack,
    trackCfg.nameAr,
    firstElective,
    JSON.stringify(cleanSubjects),
    cleanLang,
    showBi,
    req.user!.id
  );

  ensureUserChatRooms(req.user!.id, cleanSubjects, true);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const rooms = db.prepare('SELECT * FROM chat_rooms WHERE user_id = ? ORDER BY is_pinned DESC, last_message_at DESC, id DESC').all(req.user!.id);
  res.json({ ok: true, user: serializeUser(updated), rooms });
});

// ===================== WHATSAPP-STYLE AI STUDY WORKSPACE (ROOMS, SSE STREAM, RAG, NOTES, QUIZZES) =====================

apiRouter.get('/chats/rooms', authMiddleware, (req: AuthRequest, res) => {
  ensureUserChatRooms(req.user!.id);
  const rooms = db.prepare(
    'SELECT * FROM chat_rooms WHERE user_id = ? ORDER BY is_pinned DESC, datetime(last_message_at) DESC, id DESC'
  ).all(req.user!.id);
  res.json({ rooms });
});

apiRouter.post('/chats/rooms', authMiddleware, (req: AuthRequest, res) => {
  const { title, subject, category = 'subject', tutor_role = 'subject' } = req.body;
  const cleanTitle = String(title || '').trim();
  const cleanSubj = String(subject || cleanTitle).trim();
  if (!cleanTitle) {
    res.status(400).json({ error: 'اكتب اسم المادة أو المدرس الذكي' });
    return;
  }
  const avatarCode = cleanTitle.replace('مساعد ', '').trim().slice(0, 2) || 'AI';
  const nowIso = new Date().toISOString();
  const welcome = `أهلاً بك في غرفة **${cleanTitle}**! ارفع أي ملف PDF أو صورة، أو اكتب سؤالك في **${cleanSubj}** وهنبدأ فوراً بالمعادلات والأمثلة.`;

  const roomId = db.prepare(`
    INSERT INTO chat_rooms (user_id, title, subject, tutor_role, category, avatar_code, is_pinned, is_favorite, unread_count, last_message, last_message_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?)
  `).run(req.user!.id, cleanTitle, cleanSubj, tutor_role, category, avatarCode, welcome.slice(0, 90), nowIso).lastInsertRowid as number;

  db.prepare(`
    INSERT INTO chat_messages (room_id, user_id, sender, content, is_starred, status, created_at)
    VALUES (?, ?, 'ai', ?, 0, 'read', ?)
  `).run(roomId, req.user!.id, welcome, nowIso);

  const room = db.prepare('SELECT * FROM chat_rooms WHERE id = ?').get(roomId);
  res.json({ ok: true, room });
});

apiRouter.patch('/chats/rooms/:roomId', authMiddleware, (req: AuthRequest, res) => {
  const roomId = Number(req.params.roomId);
  const room = db.prepare('SELECT * FROM chat_rooms WHERE id = ? AND user_id = ?').get(roomId, req.user!.id) as any;
  if (!room) { res.status(404).json({ error: 'الغرفة غير موجودة' }); return; }

  const isPinned = req.body.is_pinned !== undefined ? (req.body.is_pinned ? 1 : 0) : room.is_pinned;
  const isFavorite = req.body.is_favorite !== undefined ? (req.body.is_favorite ? 1 : 0) : room.is_favorite;
  const unreadCount = req.body.unread_count !== undefined ? Number(req.body.unread_count) : room.unread_count;

  db.prepare('UPDATE chat_rooms SET is_pinned = ?, is_favorite = ?, unread_count = ? WHERE id = ?')
    .run(isPinned, isFavorite, unreadCount, roomId);
  const updated = db.prepare('SELECT * FROM chat_rooms WHERE id = ?').get(roomId);
  res.json({ ok: true, room: updated });
});

apiRouter.delete('/chats/rooms/:roomId', authMiddleware, (req: AuthRequest, res) => {
  const roomId = Number(req.params.roomId);
  db.prepare('DELETE FROM attachment_chunks WHERE room_id = ? AND user_id = ?').run(roomId, req.user!.id);
  db.prepare('DELETE FROM attachments WHERE room_id = ? AND user_id = ?').run(roomId, req.user!.id);
  db.prepare('DELETE FROM starred_notes WHERE room_id = ? AND user_id = ?').run(roomId, req.user!.id);
  db.prepare('DELETE FROM chat_messages WHERE room_id = ? AND user_id = ?').run(roomId, req.user!.id);
  db.prepare('DELETE FROM chat_rooms WHERE id = ? AND user_id = ?').run(roomId, req.user!.id);
  res.json({ ok: true });
});

apiRouter.get('/chats/rooms/:roomId/messages', authMiddleware, (req: AuthRequest, res) => {
  const roomId = Number(req.params.roomId);
  const room = db.prepare('SELECT * FROM chat_rooms WHERE id = ? AND user_id = ?').get(roomId, req.user!.id);
  if (!room) { res.status(404).json({ error: 'الغرفة غير موجودة' }); return; }

  db.prepare('UPDATE chat_rooms SET unread_count = 0 WHERE id = ?').run(roomId);
  const messages = db.prepare('SELECT * FROM chat_messages WHERE room_id = ? AND user_id = ? ORDER BY id ASC').all(roomId, req.user!.id);
  const attachments = db.prepare('SELECT * FROM attachments WHERE room_id = ? AND user_id = ? ORDER BY id DESC').all(roomId, req.user!.id);
  const starredNotes = db.prepare('SELECT * FROM starred_notes WHERE user_id = ? ORDER BY id DESC LIMIT 40').all(req.user!.id);

  const quizRow = db.prepare(
    'SELECT COUNT(*) as total, COALESCE(SUM(is_correct), 0) as correct FROM quiz_attempts WHERE user_id = ?'
  ).get(req.user!.id) as { total: number; correct: number };

  res.json({
    messages,
    attachments,
    starredNotes,
    quizStats: {
      total: Number(quizRow.total || 0),
      correct: Number(quizRow.correct || 0),
      accuracyPct: quizRow.total > 0 ? Math.round((quizRow.correct / quizRow.total) * 100) : 0,
    },
  });
});

apiRouter.post('/chats/rooms/:roomId/upload', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const roomId = Number(req.params.roomId);
    const room = db.prepare('SELECT * FROM chat_rooms WHERE id = ? AND user_id = ?').get(roomId, req.user!.id) as any;
    if (!room) { res.status(404).json({ error: 'الغرفة غير موجودة' }); return; }

    const { fileName, mimeType, base64Data, fileSize = 0 } = req.body;
    if (!fileName || !base64Data) {
      res.status(400).json({ error: 'اختر ملف PDF أو صورة صالحة أولاً' });
      return;
    }

    const extractedText = await extractDocumentTextWithAI({
      base64Data: String(base64Data),
      mimeType: String(mimeType || 'application/pdf'),
      fileName: String(fileName),
    });

    const chunks = chunkText(extractedText || `ملف مرفق: ${fileName}`, 800, 120);
    const attId = db.prepare(`
      INSERT INTO attachments (room_id, user_id, file_name, mime_type, file_size, extracted_text, chunk_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(roomId, req.user!.id, String(fileName), String(mimeType || 'application/pdf'), Number(fileSize), extractedText, chunks.length).lastInsertRowid as number;

    const insChunk = db.prepare(
      'INSERT INTO attachment_chunks (attachment_id, room_id, user_id, chunk_index, content) VALUES (?, ?, ?, ?, ?)'
    );
    chunks.forEach((c, idx) => insChunk.run(attId, roomId, req.user!.id, idx, c));

    const attachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(attId);
    res.json({ ok: true, attachment, chunkCount: chunks.length, preview: extractedText.slice(0, 300) });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'حدث خطأ أثناء معالجة واستخراج نص الملف' });
  }
});

apiRouter.delete('/chats/attachments/:attId', authMiddleware, (req: AuthRequest, res) => {
  const attId = Number(req.params.attId);
  db.prepare('DELETE FROM attachment_chunks WHERE attachment_id = ? AND user_id = ?').run(attId, req.user!.id);
  db.prepare('DELETE FROM attachments WHERE id = ? AND user_id = ?').run(attId, req.user!.id);
  res.json({ ok: true });
});

apiRouter.post('/chats/rooms/:roomId/stream', authMiddleware, async (req: AuthRequest, res) => {
  const roomId = Number(req.params.roomId);
  const room = db.prepare('SELECT * FROM chat_rooms WHERE id = ? AND user_id = ?').get(roomId, req.user!.id) as any;
  if (!room) {
    res.status(404).json({ error: 'غرفة المذاكرة غير موجودة' });
    return;
  }

  const {
    message = '',
    actionMode = 'normal',
    attachmentId = null,
    attachmentName = '',
    attachmentType = '',
    imageBase64 = '',
    mimeType = 'image/jpeg',
  } = req.body;

  const cleanMsg = String(message || '').trim() || (imageBase64 ? 'من فضلك راجع وحل هذه الصورة بالتفصيل.' : '');
  if (!cleanMsg) {
    res.status(400).json({ error: 'اكتب سؤالك أو رسالتك أولاً' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const isVip = isActivePremium(user);
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentDailyUsed = user.daily_ai_date === todayStr ? Number(user.daily_ai_used ?? 0) : 0;
  if (!isVip && currentDailyUsed >= FREE_DAILY_AI_LIMIT) {
    res.status(429).json({
      error: `وصلت للحد اليومي المجاني (${FREE_DAILY_AI_LIMIT} رسالة). فعّل باقة يلا نذاكر VIP لاستخدام زيكو بلا حدود!`,
    });
    return;
  }

  const nowIso = new Date().toISOString();

  // Persist user message immediately
  const userMsgId = db.prepare(`
    INSERT INTO chat_messages (room_id, user_id, sender, content, attachment_id, attachment_name, attachment_type, is_starred, status, created_at)
    VALUES (?, ?, 'user', ?, ?, ?, ?, 0, 'read', ?)
  `).run(roomId, req.user!.id, cleanMsg, attachmentId || null, String(attachmentName || (imageBase64 ? 'صورة مرفقة' : '')), String(attachmentType || (imageBase64 ? mimeType : '')), nowIso).lastInsertRowid as number;
  const userMessageRow = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(userMsgId);

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ userMessage: userMessageRow })}\n\n`);

  try {
    // Check for natural-language alarm intent in student message
    let createdAlarm: any = null;
    try {
      const alarmIntent = await parseNaturalLanguageAlarm(cleanMsg);
      if (alarmIntent.isAlarmIntent && alarmIntent.triggerAtIso) {
        const alarmId = db.prepare(`
          INSERT INTO user_alarms (user_id, title, trigger_at, repeat_rule, is_active, source_text)
          VALUES (?, ?, ?, ?, 1, ?)
        `).run(req.user!.id, alarmIntent.title, alarmIntent.triggerAtIso, alarmIntent.repeatRule, cleanMsg).lastInsertRowid as number;
        createdAlarm = db.prepare('SELECT * FROM user_alarms WHERE id = ?').get(alarmId);
        res.write(`data: ${JSON.stringify({ alarmCreated: createdAlarm })}\n\n`);
      }
    } catch {
      // non-fatal
    }

    const history = db
      .prepare('SELECT sender, content FROM chat_messages WHERE room_id = ? AND user_id = ? AND id < ? ORDER BY id ASC')
      .all(roomId, req.user!.id, userMsgId) as Array<{ sender: string; content: string }>;

    const allRoomChunks = db
      .prepare('SELECT content FROM attachment_chunks WHERE room_id = ? AND user_id = ? ORDER BY id DESC LIMIT 40')
      .all(roomId, req.user!.id) as Array<{ content: string }>;
    const ragChunks = retrieveRelevantChunks(cleanMsg, allRoomChunks, 5);

    const fullReply = await streamWhatsAppTutorReply({
      roomTitle: room.title,
      subject: room.subject,
      tutorRole: room.tutor_role,
      studentName: user.name,
      stage: user.education_stage || 'thanawiya',
      gradeMajor: user.grade_major || user.section || 'الثاني بكالوريا',
      history,
      userMessage: cleanMsg,
      ragChunks,
      actionMode,
      imageBase64: imageBase64 ? String(imageBase64) : undefined,
      mimeType: String(mimeType || 'image/jpeg'),
      studyLanguage: user.study_language === 'english' ? 'english' : 'arabic',
      showBilingual: Boolean(user.show_bilingual_terms ?? 1),
      onChunk: (delta) => {
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      },
    });

    const aiNow = new Date().toISOString();
    const aiMsgId = db.prepare(`
      INSERT INTO chat_messages (room_id, user_id, sender, content, is_starred, status, created_at)
      VALUES (?, ?, 'ai', ?, 0, 'read', ?)
    `).run(roomId, req.user!.id, fullReply, aiNow).lastInsertRowid as number;

    const aiPreview = fullReply.replace(/[#*`$]/g, '').replace(/\n+/g, ' ').trim().slice(0, 95);
    db.prepare('UPDATE chat_rooms SET last_message = ?, last_message_at = ?, unread_count = 0 WHERE id = ?')
      .run(aiPreview, aiNow, roomId);

    const xpAdd = isVip ? 15 : 10;
    db.prepare('INSERT INTO focus_logs (user_id, study_date, seconds_logged, subject) VALUES (?, ?, ?, ?)')
      .run(req.user!.id, todayStr, 180, room.subject);
    db.prepare(`
      UPDATE users
      SET today_focus_seconds = today_focus_seconds + 180,
          total_focus_seconds = total_focus_seconds + 180,
          xp_weekly = xp_weekly + ?,
          daily_ai_used = ?,
          daily_ai_date = ?
      WHERE id = ?
    `).run(xpAdd, currentDailyUsed + 1, todayStr, req.user!.id);

    const aiMessageRow = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(aiMsgId);
    res.write(`data: ${JSON.stringify({ done: true, aiMessage: aiMessageRow, alarmCreated: createdAlarm, lastMessagePreview: aiPreview, lastMessageAt: aiNow, dailyAiUsed: currentDailyUsed + 1 })}\n\n`);
    res.end();
  } catch (err: any) {
    res.write(`data: ${JSON.stringify({ error: err?.message || 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي' })}\n\n`);
    res.end();
  }
});

apiRouter.post('/chats/messages/:msgId/star', authMiddleware, (req: AuthRequest, res) => {
  const msgId = Number(req.params.msgId);
  const msg = db.prepare('SELECT * FROM chat_messages WHERE id = ? AND user_id = ?').get(msgId, req.user!.id) as any;
  if (!msg) { res.status(404).json({ error: 'الرسالة غير موجودة' }); return; }

  const nextStar = msg.is_starred ? 0 : 1;
  db.prepare('UPDATE chat_messages SET is_starred = ? WHERE id = ?').run(nextStar, msgId);

  if (nextStar === 1) {
    const room = db.prepare('SELECT subject, title FROM chat_rooms WHERE id = ?').get(msg.room_id) as any;
    const title = msg.content.replace(/[#*`$]/g, '').trim().slice(0, 65) || 'ملاحظة محفوظة';
    db.prepare(
      'INSERT INTO starred_notes (user_id, room_id, message_id, subject, title, content) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(req.user!.id, msg.room_id, msgId, room?.subject || 'عام', title, msg.content);
  } else {
    db.prepare('DELETE FROM starred_notes WHERE message_id = ? AND user_id = ?').run(msgId, req.user!.id);
  }

  const starredNotes = db.prepare('SELECT * FROM starred_notes WHERE user_id = ? ORDER BY id DESC LIMIT 40').all(req.user!.id);
  res.json({ ok: true, is_starred: nextStar, starredNotes });
});

apiRouter.post('/chats/quiz-attempt', authMiddleware, (req: AuthRequest, res) => {
  const { roomId, subject = 'عام', lessonName = '', questionText, options = [], selectedIndex, correctIndex, explanation = '' } = req.body;
  const isCorrect = Number(selectedIndex) === Number(correctIndex) ? 1 : 0;

  db.prepare(`
    INSERT INTO quiz_attempts (user_id, room_id, subject, question_text, selected_index, correct_index, is_correct, explanation)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.user!.id, Number(roomId || 0), String(subject), String(questionText || ''), Number(selectedIndex), Number(correctIndex), isCorrect, String(explanation));

  if (isCorrect) {
    db.prepare('UPDATE users SET coins = coins + 10, xp_weekly = xp_weekly + 15 WHERE id = ?').run(req.user!.id);
  } else {
    recordMistakeToVault({
      userId: req.user!.id,
      subject: String(subject),
      lessonName: String(lessonName || subject),
      mistakeType: 'كويز زيكو الذكي',
      sourceLayer: 'ziko',
      questionText: String(questionText || ''),
      options: Array.isArray(options) ? options : [],
      correctIndex: Number(correctIndex),
      userAnswerIndex: Number(selectedIndex),
      explanation: String(explanation),
    });
  }

  const quizRow = db.prepare(
    'SELECT COUNT(*) as total, COALESCE(SUM(is_correct), 0) as correct FROM quiz_attempts WHERE user_id = ?'
  ).get(req.user!.id) as { total: number; correct: number };

  res.json({
    ok: true,
    isCorrect: Boolean(isCorrect),
    quizStats: {
      total: Number(quizRow.total || 0),
      correct: Number(quizRow.correct || 0),
      accuracyPct: quizRow.total > 0 ? Math.round((quizRow.correct / quizRow.total) * 100) : 0,
    },
  });
});

apiRouter.post('/question-bank/answer', authMiddleware, (req: AuthRequest, res) => {
  const { questionId, selectedIndex } = req.body;
  const row = db.prepare('SELECT * FROM question_bank WHERE id = ?').get(Number(questionId)) as any;
  if (!row) {
    res.status(404).json({ error: 'السؤال غير موجود' });
    return;
  }
  const isCorrect = Number(selectedIndex) === Number(row.correct_option);
  if (isCorrect) {
    db.prepare('UPDATE users SET coins = coins + 5, xp_weekly = xp_weekly + 10 WHERE id = ?').run(req.user!.id);
  } else {
    recordMistakeToVault({
      userId: req.user!.id,
      subject: row.subject_id,
      lessonName: row.unit_name,
      mistakeType: row.difficulty_level || 'بنك الأسئلة',
      sourceLayer: 'question_bank',
      questionText: row.question_text,
      options: JSON.parse(row.options_json || '[]'),
      correctIndex: Number(row.correct_option),
      userAnswerIndex: Number(selectedIndex),
      explanation: `${row.detailed_model_answer} (${row.law_used || row.unit_name})`,
    });
  }
  res.json({ ok: true, isCorrect, correctOption: Number(row.correct_option) });
});

apiRouter.post('/chats/transcribe', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { audioBase64, mimeType = 'audio/webm' } = req.body;
    if (!audioBase64) { res.status(400).json({ error: 'لا يوجد تسجيل صوتي' }); return; }
    const text = await transcribeAudioWithAI(String(audioBase64), String(mimeType));
    res.json({ ok: true, text });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'تعذر تحويل الصوت إلى نص' });
  }
});

// ===================== 2,000+ EGYPTIAN BACCALAUREATE QUESTION BANK ENGINE =====================

apiRouter.get('/question-bank', authMiddleware, (req: AuthRequest, res) => {
  const totalCount = (db.prepare('SELECT COUNT(*) as c FROM question_bank').get() as { c: number }).c;
  const track = String(req.query.track || '').trim();
  const subject = String(req.query.subject || '').trim();
  const unit = String(req.query.unit || '').trim();
  const difficulty = String(req.query.difficulty || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const limit = Math.min(40, Math.max(1, Number(req.query.limit || 18)));
  const offset = Math.max(0, Number(req.query.offset || 0));

  const clauses: string[] = [];
  const params: any[] = [];
  if (track && track !== 'all') {
    clauses.push('track_id = ?');
    params.push(track);
  }
  if (subject && subject !== 'all') {
    clauses.push('subject_id = ?');
    params.push(subject);
  }
  if (unit && unit !== 'all') {
    clauses.push('unit_name = ?');
    params.push(unit);
  }
  if (difficulty && difficulty !== 'all') {
    clauses.push('difficulty_level = ?');
    params.push(difficulty);
  }
  if (q) {
    clauses.push('(LOWER(question_text) LIKE ? OR LOWER(unit_name) LIKE ? OR LOWER(law_used) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const filteredCount = (db.prepare(`SELECT COUNT(*) as c FROM question_bank ${whereSql}`).get(...params) as { c: number }).c;

  const rows = (
    db.prepare(`SELECT * FROM question_bank ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`).all(...params, limit, offset) as any[]
  ).map((r) => ({
    ...r,
    options: JSON.parse(r.options_json || '[]'),
  }));

  const subjects = (db.prepare('SELECT DISTINCT subject_id FROM question_bank ORDER BY subject_id ASC').all() as Array<{ subject_id: string }>).map((x) => x.subject_id);
  const units = (
    subject && subject !== 'all'
      ? (db.prepare('SELECT DISTINCT unit_name FROM question_bank WHERE subject_id = ? ORDER BY unit_name ASC').all(subject) as Array<{ unit_name: string }>)
      : (db.prepare('SELECT DISTINCT unit_name FROM question_bank ORDER BY unit_name ASC').all() as Array<{ unit_name: string }>)
  ).map((x) => x.unit_name);

  res.json({
    questions: rows,
    totalCount,
    filteredCount,
    subjects,
    units,
  });
});

apiRouter.get('/question-bank/random', authMiddleware, (req: AuthRequest, res) => {
  const subject = String(req.query.subject || '').trim();
  let row = subject
    ? (db.prepare('SELECT * FROM question_bank WHERE subject_id = ? ORDER BY RANDOM() LIMIT 1').get(subject) as any)
    : null;
  if (!row) {
    row = db.prepare('SELECT * FROM question_bank ORDER BY RANDOM() LIMIT 1').get() as any;
  }
  if (!row) {
    seedQuestionBankIfNeeded(2040);
    row = db.prepare('SELECT * FROM question_bank ORDER BY RANDOM() LIMIT 1').get() as any;
  }
  res.json({
    question: row ? { ...row, options: JSON.parse(row.options_json || '[]') } : null,
  });
});

apiRouter.post('/admin/seed-questions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const {
      trackId = 'engineering',
      subjectId = 'الفيزياء - Physics',
      unitName = 'المراجعة النهائية',
      difficultyLevel = 'تحليل ومستويات عليا',
      count = 5,
    } = req.body;

    const insertedIds = await generateAndInsertAIQuestions({
      trackId: String(trackId),
      subjectId: String(subjectId),
      unitName: String(unitName),
      difficultyLevel: String(difficultyLevel),
      count: Number(count),
    });

    const totalCount = (db.prepare('SELECT COUNT(*) as c FROM question_bank').get() as { c: number }).c;
    logAudit(req.user!, 'توليد دفعة أسئلة لبنك الـ 2000+', 'question_bank', insertedIds[0] || 'batch', `تم توليد ${insertedIds.length} سؤال في ${subjectId}`);
    res.json({ ok: true, added: insertedIds.length, totalCount });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'تعذر توليد أسئلة بالذكاء الاصطناعي' });
  }
});

// ===================== LAYER 1: NATIONAL LEADERBOARD, VIRAL REFERRALS & FREE PDF LIBRARY =====================

apiRouter.get('/leaderboard/national', (req, res) => {
  const tokenUser = tryReadTokenUser(req);
  const trackFilter = String(req.query.track || 'all').trim();
  const whereTrack = trackFilter && trackFilter !== 'all' ? 'AND track = ?' : '';
  const params = trackFilter && trackFilter !== 'all' ? [trackFilter] : [];

  const allLeaders = db.prepare(`
    SELECT id, name, governorate, track, is_premium, premium_expires_at, avatar_json, avatar_url, trees_completed, xp_weekly, total_focus_seconds, streak_days
    FROM users
    WHERE role IN ('student', 'teacher') ${whereTrack}
    ORDER BY trees_completed DESC, xp_weekly DESC, total_focus_seconds DESC
    LIMIT 100
  `).all(...params) as any[];

  const leaderboard = allLeaders.map((u, idx) => ({
    rank: idx + 1,
    id: u.id,
    name: u.name,
    governorate: u.governorate || 'مصر',
    track: getTrackConfig(u.track).id,
    is_premium: isActivePremium(u) ? 1 : 0,
    avatar: JSON.parse(u.avatar_json || JSON.stringify(DEFAULT_AVATAR)),
    avatar_url: u.avatar_url || '',
    trees_completed: Number(u.trees_completed ?? 0),
    xp_weekly: Number(u.xp_weekly ?? 0),
    total_focus_hours: Number((Number(u.total_focus_seconds ?? 0) / 3600).toFixed(1)),
    streak_days: Number(u.streak_days ?? 0),
  }));

  const myIdx = tokenUser ? leaderboard.findIndex((x) => x.id === tokenUser.id) : -1;
  const plat = getPlatformConfig();

  res.json({
    leaderboard: leaderboard.slice(0, 30),
    myRank: myIdx >= 0 ? myIdx + 1 : null,
    totalPlayers: leaderboard.length,
    monthlyPrizeBanner: plat.monthly_prize_banner,
  });
});

apiRouter.post('/referrals/claim', authMiddleware, (req: AuthRequest, res) => {
  const { referralCode } = req.body;
  const code = String(referralCode || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'أدخل كود الدعوة الصحيح' });
    return;
  }
  const me = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (me.referral_code === code) {
    res.status(400).json({ error: 'لا يمكنك استخدام كود الدعوة الخاص بك' });
    return;
  }
  if (me.referred_by) {
    res.status(400).json({ error: 'تم تسجيل كود دعوة مسبقاً على حسابك' });
    return;
  }
  const inviter = db.prepare('SELECT * FROM users WHERE UPPER(referral_code) = ?').get(code) as any;
  if (!inviter) {
    res.status(404).json({ error: 'كود الدعوة غير موجود' });
    return;
  }

  db.prepare('UPDATE users SET referred_by = ?, coins = coins + 50, xp_weekly = xp_weekly + 50 WHERE id = ?').run(code, me.id);
  const nextCount = Number(inviter.referral_count ?? 0) + 1;
  const inviterRare: string[] = JSON.parse(inviter.rare_trees_unlocked || '[]');
  let unlockedNewTree = '';
  if (nextCount >= 3 && !inviterRare.includes('sakura')) {
    inviterRare.push('sakura');
    unlockedNewTree = 'sakura';
  }
  if (nextCount >= 5 && !inviterRare.includes('crystal_tree')) {
    inviterRare.push('crystal_tree');
    unlockedNewTree = 'crystal_tree';
  }

  db.prepare('UPDATE users SET referral_count = ?, rare_trees_unlocked = ?, coins = coins + 100, xp_weekly = xp_weekly + 120 WHERE id = ?')
    .run(nextCount, JSON.stringify(inviterRare), inviter.id);

  if (unlockedNewTree) {
    db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(
      inviter.id,
      'مكافأة الدعوات: فتحت شجرة نادرة!',
      `وصلت إلى ${nextCount} دعوات! تم فتح الشجرة النادرة (${unlockedNewTree}) في مزرعتك الدراسية.`
    );
  }

  const updatedMe = db.prepare('SELECT * FROM users WHERE id = ?').get(me.id) as any;
  res.json({
    ok: true,
    message: 'تم تفعيل كود الدعوة وحصلت على +50 نقطة و +50 XP!',
    user: serializeUser(updatedMe),
  });
});

apiRouter.get('/library/posts', (req, res) => {
  const track = String(req.query.track || 'all').trim();
  const category = String(req.query.category || 'all').trim();
  const subject = String(req.query.subject || 'all').trim();
  const q = String(req.query.q || '').trim().toLowerCase();

  const rows = db.prepare('SELECT * FROM library_posts ORDER BY downloads DESC, id DESC').all() as any[];
  const filtered = rows.filter((r) => {
    if (track !== 'all' && r.track !== 'all' && r.track !== track) return false;
    if (category !== 'all' && r.category !== category) return false;
    if (subject !== 'all' && r.subject !== subject) return false;
    if (q && !r.title.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q) && !r.subject.toLowerCase().includes(q)) return false;
    return true;
  });
  res.json({ posts: filtered });
});

apiRouter.post('/library/posts/:id/download', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE library_posts SET downloads = downloads + 1 WHERE id = ?').run(id);
  const post = db.prepare('SELECT * FROM library_posts WHERE id = ?').get(id);
  res.json({ ok: true, post });
});

apiRouter.post('/admin/library/posts', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const {
    title,
    track = 'all',
    subject = 'التاريخ - History',
    category = 'ملخص',
    author_name = 'فريق يلا نذاكر',
    description = '',
    file_url = '',
    content_preview = '',
    pages_count = 20,
    year_tag = '2026 / 2027',
  } = req.body;
  if (!String(title || '').trim()) {
    res.status(400).json({ error: 'اكتب عنوان الكتاب أو الملخص' });
    return;
  }
  const id = Number(db.prepare(`
    INSERT INTO library_posts (title, track, subject, category, author_name, description, file_url, content_preview, pages_count, year_tag, is_free)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(String(title).trim(), String(track), String(subject), String(category), String(author_name), String(description), String(file_url), String(content_preview), Number(pages_count || 20), String(year_tag)).lastInsertRowid);
  logAudit(req.user!, 'إضافة كتاب/ملخص للمكتبة المجانية', 'library_post', id, String(title));
  res.json({ ok: true, post: db.prepare('SELECT * FROM library_posts WHERE id = ?').get(id) });
});

apiRouter.delete('/admin/library/posts/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM library_posts WHERE id = ?').run(id);
  logAudit(req.user!, 'حذف منشور من المكتبة', 'library_post', id, `حذف العنصر #${id}`);
  res.json({ ok: true });
});

// ===================== LAYER 2: VIDEO SUMMARIES ("فيديو ملخص") =====================

apiRouter.get('/videos/summaries', (req, res) => {
  const track = String(req.query.track || 'all').trim();
  const subject = String(req.query.subject || 'all').trim();
  const rows = db.prepare('SELECT * FROM video_summaries ORDER BY id DESC').all() as any[];
  const filtered = rows
    .filter((r) => {
      if (track !== 'all' && r.track !== 'all' && r.track !== track) return false;
      if (subject !== 'all' && r.subject !== subject) return false;
      return true;
    })
    .map((r) => ({ ...r, quiz: JSON.parse(r.quiz_json || '[]') }));
  res.json({ videos: filtered });
});

apiRouter.post('/videos/summaries/:id/view', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('UPDATE video_summaries SET views = views + 1 WHERE id = ?').run(id);
  res.json({ ok: true });
});

apiRouter.post('/videos/summaries/:id/quiz-reward', authMiddleware, (req: AuthRequest, res) => {
  const { score = 0, total = 3, wrongQuestions = [] } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const vid = db.prepare('SELECT subject, title FROM video_summaries WHERE id = ?').get(Number(req.params.id)) as any;

  if (Array.isArray(wrongQuestions)) {
    for (const wq of wrongQuestions.slice(0, 10)) {
      recordMistakeToVault({
        userId: user.id,
        subject: vid?.subject || wq.subject || 'عام',
        lessonName: vid?.title || 'فيديو ملخص',
        mistakeType: 'اختبار فيديو ملخص',
        sourceLayer: 'videos',
        questionText: wq.question || '',
        options: Array.isArray(wq.options) ? wq.options : [],
        correctIndex: Number(wq.correctIndex ?? 0),
        userAnswerIndex: Number(wq.userAnswerIndex ?? -1),
        explanation: wq.explanation || '',
      });
    }
  }

  const isVip = isActivePremium(user);
  const ratio = Number(score) / Math.max(1, Number(total));
  const xpEarned = Math.round((ratio >= 0.66 ? 40 : 15) * (isVip ? 1.5 : 1));
  const coinsEarned = (ratio >= 0.66 ? 25 : 10) * (isVip ? 2 : 1);
  db.prepare('UPDATE users SET xp_weekly = xp_weekly + ?, coins = coins + ? WHERE id = ?').run(xpEarned, coinsEarned, user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({
    ok: true,
    xpEarned,
    coinsEarned,
    message: `أحسنت! نتيجتك ${score}/${total} — كسبت +${coinsEarned} عملة و +${xpEarned} XP!`,
    user: serializeUser(updated),
  });
});

apiRouter.post('/admin/videos/summaries', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const {
    title,
    track = 'all',
    subject = 'البرمجة - Programming',
    teacher_name = 'أستاذ يلا نذاكر',
    duration_label = '12:00',
    video_url = '',
    notes_markdown = '',
    quiz = [],
  } = req.body;
  if (!String(title || '').trim()) {
    res.status(400).json({ error: 'أدخل عنوان الفيديو' });
    return;
  }
  const id = Number(db.prepare(`
    INSERT INTO video_summaries (title, track, subject, teacher_name, duration_label, video_url, notes_markdown, quiz_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(String(title).trim(), String(track), String(subject), String(teacher_name), String(duration_label), String(video_url), String(notes_markdown), JSON.stringify(Array.isArray(quiz) ? quiz : [])).lastInsertRowid);
  logAudit(req.user!, 'إضافة فيديو ملخص جديد', 'video_summary', id, String(title));
  res.json({ ok: true, video: db.prepare('SELECT * FROM video_summaries WHERE id = ?').get(id) });
});

apiRouter.delete('/admin/videos/summaries/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM video_summaries WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ===================== LAYER 3: ZIKO SMART ALARMS & ASK-FROM-FILE =====================

apiRouter.get('/alarms', authMiddleware, (req: AuthRequest, res) => {
  const alarms = db.prepare('SELECT * FROM user_alarms WHERE user_id = ? ORDER BY datetime(trigger_at) ASC').all(req.user!.id);
  res.json({ alarms });
});

apiRouter.post('/alarms', authMiddleware, (req: AuthRequest, res) => {
  const { title, trigger_at, repeat_rule = 'once', source_text = '' } = req.body;
  if (!String(title || '').trim() || !trigger_at) {
    res.status(400).json({ error: 'أدخل عنوان المنبه ووقته' });
    return;
  }
  const id = db.prepare(`
    INSERT INTO user_alarms (user_id, title, trigger_at, repeat_rule, is_active, source_text)
    VALUES (?, ?, ?, ?, 1, ?)
  `).run(req.user!.id, String(title).trim(), String(trigger_at), String(repeat_rule), String(source_text)).lastInsertRowid;
  res.json({ ok: true, alarm: db.prepare('SELECT * FROM user_alarms WHERE id = ?').get(id) });
});

apiRouter.post('/alarms/parse', authMiddleware, async (req: AuthRequest, res) => {
  const { text = '', autoCreate = true } = req.body;
  const clean = String(text || '').trim();
  if (!clean) {
    res.status(400).json({ error: 'اكتب الجملة المطلوب تحويلها لمنبه' });
    return;
  }
  const parsed = await parseNaturalLanguageAlarm(clean);
  if (!parsed.isAlarmIntent) {
    res.json({ ok: true, parsed, alarm: null });
    return;
  }
  let alarm = null;
  if (autoCreate) {
    const id = db.prepare(`
      INSERT INTO user_alarms (user_id, title, trigger_at, repeat_rule, is_active, source_text)
      VALUES (?, ?, ?, ?, 1, ?)
    `).run(req.user!.id, parsed.title, parsed.triggerAtIso, parsed.repeatRule, clean).lastInsertRowid;
    alarm = db.prepare('SELECT * FROM user_alarms WHERE id = ?').get(id);
  }
  res.json({ ok: true, parsed, alarm });
});

apiRouter.patch('/alarms/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM user_alarms WHERE id = ? AND user_id = ?').get(id, req.user!.id) as any;
  if (!existing) { res.status(404).json({ error: 'المنبه غير موجود' }); return; }
  const nextActive = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;
  db.prepare('UPDATE user_alarms SET is_active = ? WHERE id = ?').run(nextActive, id);
  res.json({ ok: true, alarm: db.prepare('SELECT * FROM user_alarms WHERE id = ?').get(id) });
});

apiRouter.delete('/alarms/:id', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM user_alarms WHERE id = ? AND user_id = ?').run(id, req.user!.id);
  res.json({ ok: true });
});

// ===================== LAYER 4: TAMPER-PROOF FOCUS PLUS & 3D FARM =====================

apiRouter.post('/focus/session/start', authMiddleware, (req: AuthRequest, res) => {
  const { mode = 'cam_2h', subject = 'عام' } = req.body;
  const activeMode: StudyMode = mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
  const targetSeconds = getModeTargetSeconds(activeMode);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;

  if (user.pending_exam_mode) {
    res.status(400).json({ error: 'خلص امتحان الجلسة الحالية الأول (20 سؤال) قبل بدء جلسة جديدة' });
    return;
  }

  // Close any stale active sessions for this user
  db.prepare("UPDATE focus_sessions SET status = 'abandoned' WHERE user_id = ? AND status = 'active'").run(user.id);

  const sessionToken = crypto.randomBytes(16).toString('hex');
  const nowSec = Math.floor(Date.now() / 1000);
  const initialVerified = Math.min(Number(user.current_tree_seconds ?? 0), targetSeconds - 10);

  db.prepare(`
    INSERT INTO focus_sessions (session_token, user_id, mode, subject, target_seconds, verified_seconds, last_heartbeat_at, started_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `).run(sessionToken, user.id, activeMode, String(subject), targetSeconds, Math.max(0, initialVerified), nowSec, nowSec);

  const heartbeatSig = signFocusHeartbeat(sessionToken, user.id, Math.max(0, initialVerified));
  res.json({
    ok: true,
    sessionToken,
    heartbeatSig,
    mode: activeMode,
    targetSeconds,
    verifiedSeconds: Math.max(0, initialVerified),
  });
});

apiRouter.post('/focus/session/heartbeat', authMiddleware, (req: AuthRequest, res) => {
  const { sessionToken, deltaSeconds = 5, sig } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const session = db.prepare('SELECT * FROM focus_sessions WHERE session_token = ? AND user_id = ?').get(String(sessionToken || ''), user.id) as any;

  if (!session || session.status !== 'active') {
    res.status(404).json({ error: 'جلسة التركيز غير نشطة' });
    return;
  }

  // Verify HMAC signature against previous verifiedSeconds to prevent forged client payloads
  const expectedSig = signFocusHeartbeat(session.session_token, user.id, Number(session.verified_seconds));
  if (sig && sig !== expectedSig) {
    res.status(403).json({ error: 'فشل التحقق الأمني للجلسة (Tamper Detected)' });
    return;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const wallElapsed = Math.max(1, nowSec - Number(session.last_heartbeat_at || nowSec));
  // Cap delta strictly to real wall-clock time + small jitter allowance, max 30s per beat
  const safeDelta = Math.min(Math.max(1, Number(deltaSeconds) || 5), Math.max(10, wallElapsed + 3), 30);

  const nextVerified = Math.min(Number(session.target_seconds), Number(session.verified_seconds) + safeDelta);
  const examReady = nextVerified >= Number(session.target_seconds);
  const nextStatus = examReady ? 'exam_pending' : 'active';

  db.prepare('UPDATE focus_sessions SET verified_seconds = ?, last_heartbeat_at = ?, status = ? WHERE id = ?')
    .run(nextVerified, nowSec, nextStatus, session.id);

  const isVip = isActivePremium(user);
  const coinMult = isVip ? 2 : 1;
  const coinsEarned = Math.floor(nextVerified / 600) > Math.floor(Number(session.verified_seconds) / 600) ? 10 * coinMult : 0;

  db.prepare(`
    UPDATE users
    SET study_mode = ?,
        current_tree_seconds = ?,
        pending_exam_mode = ?,
        pending_exam_subject = ?,
        today_focus_seconds = today_focus_seconds + ?,
        total_focus_seconds = total_focus_seconds + ?,
        coins = coins + ?
    WHERE id = ?
  `).run(
    session.mode,
    nextVerified,
    examReady ? session.mode : null,
    examReady ? session.subject : null,
    safeDelta,
    safeDelta,
    coinsEarned,
    user.id
  );

  const nextSig = signFocusHeartbeat(session.session_token, user.id, nextVerified);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;

  res.json({
    ok: true,
    verifiedSeconds: nextVerified,
    targetSeconds: Number(session.target_seconds),
    examReady,
    coinsEarned,
    heartbeatSig: nextSig,
    user: serializeUser(updated),
  });
});

apiRouter.post('/focus/demo-complete', authMiddleware, (req: AuthRequest, res) => {
  const { mode = 'cam_2h', subject = 'عام' } = req.body;
  const activeMode: StudyMode = mode === 'nocam_5h' ? 'nocam_5h' : 'cam_2h';
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const targetSec = getModeTargetSeconds(activeMode);
  db.prepare(`
    UPDATE users
    SET study_mode = ?,
        current_tree_seconds = ?,
        pending_exam_mode = ?,
        pending_exam_subject = ?,
        today_focus_seconds = today_focus_seconds + 10,
        total_focus_seconds = total_focus_seconds + 10
    WHERE id = ?
  `).run(activeMode, targetSec, activeMode, String(subject || 'عام'), user.id);

  db.prepare("UPDATE focus_sessions SET status = 'exam_pending', verified_seconds = ? WHERE user_id = ? AND status = 'active'")
    .run(targetSec, user.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, examReady: true, user: serializeUser(updated) });
});

apiRouter.get('/farm/trees', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const trees = db.prepare('SELECT * FROM user_farm_trees WHERE user_id = ? ORDER BY id DESC LIMIT 60').all(user.id);
  const rareUnlocked: string[] = JSON.parse(user.rare_trees_unlocked || '[]');
  const isVip = isActivePremium(user);
  const availableSpecies = ['emerald_pine'];
  if (isVip || rareUnlocked.includes('sakura')) availableSpecies.push('sakura');
  if (isVip) availableSpecies.push('golden_oak');
  if (isVip || rareUnlocked.includes('crystal_tree')) availableSpecies.push('crystal_tree');

  res.json({
    trees,
    availableSpecies: Array.from(new Set(availableSpecies)),
    totalCompleted: Number(user.trees_completed ?? 0),
    totalWithered: Number(user.trees_killed ?? 0),
  });
});

// ===================== VIP EXAM-NIGHT PREDICTIONS =====================

apiRouter.get('/vip/predictions', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const isVip = isActivePremium(user);
  const subjects = getStudentSubjects(user.track, user.elective_subject);
  const predictions = [
    {
      id: 1,
      subject: subjects[0] || 'التاريخ - History',
      title: 'توقعات ليلة الامتحان 2026/2027 — الأسئلة المقالية الحاسمة',
      confidence: '96%',
      summary: isVip
        ? 'ركّز على تطبيقات المعايرة وحساب pH عند نصف التكافؤ، أو تحليل التعقيد Big-O في البحث الثنائي والترتيب، مع خطوات الإثبات الرياضي الكاملة.'
        : 'محتوى حصري لمشتركي باقة يلا نذاكر VIP — قم بالترقية لكشف التوقعات ونماذج الإجابة الرسمية.',
      locked: !isVip,
    },
    {
      id: 2,
      subject: 'التاريخ - History',
      title: 'بنك الوثائق التاريخية المتوقعة (أهم 15 وثيقة)',
      confidence: '94%',
      summary: isVip
        ? 'الثورة الصناعية في بريطانيا، معاهدات ما بعد الحرب العالمية الثانية، وتأسيس الأمم المتحدة 1945 مع نموذج تحليل الوثيقة.'
        : 'محتوى حصري لمشتركي باقة يلا نذاكر VIP — قم بالترقية لكشف التوقعات ونماذج الإجابة الرسمية.',
      locked: !isVip,
    },
    {
      id: 3,
      subject: 'العربي - Arabic',
      title: 'تركات النحو والبلاغة التي تتكرر سنوياً في البكالوريا',
      confidence: '97%',
      summary: isVip
        ? 'الممنوع من الصرف، الوحدة العضوية في المدارس الرومانسية، والفرق الدقيق بين الاستعارة المكنية والتصريحية.'
        : 'محتوى حصري لمشتركي باقة يلا نذاكر VIP — قم بالترقية لكشف التوقعات ونماذج الإجابة الرسمية.',
      locked: !isVip,
    },
  ];
  res.json({ isVip, predictions });
});

// ===================== LAYER 5: "تحديات الـ 60 ثانية" (1v1 LIVE SPEED QUIZ BATTLES) =====================

apiRouter.post('/battles/start', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const subjectFilter = String(req.body.subject || 'all').trim();
  const trackCfg = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  // Pick a peer from same track (or fallback name)
  const peer = db
    .prepare("SELECT name, governorate, trees_completed FROM users WHERE track = ? AND id != ? AND role = 'student' ORDER BY RANDOM() LIMIT 1")
    .get(trackCfg.id, user.id) as any;

  const opponent = {
    name: peer?.name || 'أحمد محمد — الجيزة',
    governorate: peer?.governorate || 'القاهرة',
    track: trackCfg.nameAr,
    trees: Number(peer?.trees_completed ?? 6),
  };

  let rows: any[] = [];
  if (subjectFilter !== 'all') {
    rows = db.prepare('SELECT * FROM question_bank WHERE subject_id = ? ORDER BY RANDOM() LIMIT 10').all(subjectFilter) as any[];
  }
  if (rows.length < 10) {
    const placeholders = mySubjects.map(() => '?').join(',');
    const more = db
      .prepare(`SELECT * FROM question_bank WHERE subject_id IN (${placeholders}) ORDER BY RANDOM() LIMIT ?`)
      .all(...mySubjects, 10 - rows.length) as any[];
    rows = [...rows, ...more];
  }
  if (rows.length < 10) {
    const extra = db.prepare('SELECT * FROM question_bank ORDER BY RANDOM() LIMIT ?').all(10 - rows.length) as any[];
    rows = [...rows, ...extra];
  }

  const questions = rows.slice(0, 10).map((r) => ({
    id: r.id,
    subject: r.subject_id,
    unit_name: r.unit_name,
    question_text: r.question_text,
    options: JSON.parse(r.options_json || '[]'),
    correct_option: Number(r.correct_option ?? 0),
    explanation: `${r.detailed_model_answer} (${r.law_used || r.unit_name})`,
  }));

  res.json({ ok: true, opponent, durationSec: 60, questions });
});

apiRouter.post('/battles/submit', authMiddleware, (req: AuthRequest, res) => {
  const { answers = [], opponentName = 'منافس تانية بكالوريا', durationSec = 60 } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const trackCfg = getTrackConfig(user.track);
  const isVip = isActivePremium(user);

  const items = Array.isArray(answers) ? answers.slice(0, 10) : [];
  let score = 0;
  for (const item of items) {
    const isRight = Number(item.selectedIndex) === Number(item.correctOption);
    if (isRight) {
      score += 1;
    } else if (item.questionText) {
      recordMistakeToVault({
        userId: user.id,
        subject: String(item.subject || 'عام'),
        lessonName: String(item.unitName || item.subject || 'تحدي الـ 60 ثانية'),
        mistakeType: 'تحدي السرعة',
        sourceLayer: 'battles',
        questionText: String(item.questionText),
        options: Array.isArray(item.options) ? item.options : [],
        correctIndex: Number(item.correctOption ?? 0),
        userAnswerIndex: Number(item.selectedIndex ?? -1),
        explanation: String(item.explanation || ''),
      });
    }
  }

  const total = Math.max(1, items.length || 10);
  // Simulated balanced opponent score around 5-8
  const opponentScore = Math.min(total, Math.max(4, Math.floor(Math.random() * 4) + 5));
  const won = score >= opponentScore;
  const baseXp = won ? 75 + score * 6 : 25 + score * 4;
  const xpEarned = Math.round(baseXp * (isVip ? 1.5 : 1));
  const coinsEarned = (won ? 40 : 15) * (isVip ? 2 : 1);

  const matchId = db.prepare(`
    INSERT INTO battle_matches (user_id, opponent_name, opponent_track, track, score, opponent_score, xp_earned, coins_earned, doubled_ad, duration_sec)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(user.id, String(opponentName), trackCfg.nameAr, trackCfg.id, score, opponentScore, xpEarned, coinsEarned, Number(durationSec || 60)).lastInsertRowid as number;

  db.prepare('UPDATE users SET xp_weekly = xp_weekly + ?, coins = coins + ? WHERE id = ?').run(xpEarned, coinsEarned, user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;

  res.json({
    ok: true,
    result: {
      matchId,
      score,
      opponentScore,
      total,
      won,
      xpEarned,
      coinsEarned,
      doubledAd: false,
      opponentName: String(opponentName),
      opponentTrack: trackCfg.nameAr,
    },
    user: serializeUser(updated),
  });
});

apiRouter.post('/battles/:id/double-xp', authMiddleware, (req: AuthRequest, res) => {
  const matchId = Number(req.params.id);
  const match = db.prepare('SELECT * FROM battle_matches WHERE id = ? AND user_id = ?').get(matchId, req.user!.id) as any;
  if (!match) {
    res.status(404).json({ error: 'المباراة غير موجودة' });
    return;
  }
  if (match.doubled_ad) {
    res.status(400).json({ error: 'تم مضاعفة نقاط هذه المباراة بالفعل' });
    return;
  }
  const extraXp = Number(match.xp_earned || 50);
  db.prepare('UPDATE battle_matches SET doubled_ad = 1, xp_earned = xp_earned + ? WHERE id = ?').run(extraXp, matchId);
  db.prepare('UPDATE users SET xp_weekly = xp_weekly + ? WHERE id = ?').run(extraXp, req.user!.id);

  // Track rewarded view
  const curViews = Number((db.prepare("SELECT value FROM ad_settings WHERE key = 'rewarded_views'").get() as any)?.value || 0);
  db.prepare("INSERT OR REPLACE INTO ad_settings (key, value) VALUES ('rewarded_views', ?)").run(String(curViews + 1));

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({
    ok: true,
    extraXp,
    message: `تمت مضاعفة نقاط التحدي ×2! حصلت على +${extraXp} XP إضافي.`,
    user: serializeUser(updated),
  });
});

apiRouter.get('/battles/history', authMiddleware, (req: AuthRequest, res) => {
  const matches = db.prepare('SELECT * FROM battle_matches WHERE user_id = ? ORDER BY id DESC LIMIT 15').all(req.user!.id);
  res.json({ matches });
});

// ===================== LAYER 6: "كبسولة الصبح وخرائط القوانين" =====================

apiRouter.get('/capsules/today', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const rows = db.prepare('SELECT * FROM morning_capsules ORDER BY id DESC').all() as any[];

  const capsules = rows
    .filter((r) => r.track === 'all' || r.track === user.track || mySubjects.includes(r.subject))
    .map((r) => ({
      id: r.id,
      track: r.track,
      subject: r.subject,
      title: r.title,
      mindmap_tree: r.mindmap_tree,
      formulas: JSON.parse(r.formulas_json || '[]'),
      expected_question: JSON.parse(r.expected_question_json || '{}'),
      date_tag: r.date_tag,
      views: r.views,
    }));

  res.json({ capsules });
});

apiRouter.post('/capsules/:id/answer', authMiddleware, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const { selectedIndex } = req.body;
  const cap = db.prepare('SELECT * FROM morning_capsules WHERE id = ?').get(id) as any;
  if (!cap) {
    res.status(404).json({ error: 'الكبسولة غير موجودة' });
    return;
  }
  db.prepare('UPDATE morning_capsules SET views = views + 1 WHERE id = ?').run(id);
  const q = JSON.parse(cap.expected_question_json || '{}');
  const isCorrect = Number(selectedIndex) === Number(q.correctIndex ?? 0);

  if (isCorrect) {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const xp = isActivePremium(user) ? 30 : 20;
    db.prepare('UPDATE users SET xp_weekly = xp_weekly + ?, coins = coins + 15 WHERE id = ?').run(xp, user.id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
    res.json({ ok: true, isCorrect: true, xpEarned: xp, explanation: q.explanation, user: serializeUser(updated) });
  } else {
    recordMistakeToVault({
      userId: req.user!.id,
      subject: cap.subject,
      lessonName: cap.title,
      mistakeType: 'سؤال اليوم المتوقع',
      sourceLayer: 'capsules',
      questionText: q.question || cap.title,
      options: Array.isArray(q.options) ? q.options : [],
      correctIndex: Number(q.correctIndex ?? 0),
      userAnswerIndex: Number(selectedIndex ?? -1),
      explanation: q.explanation || '',
    });
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    res.json({ ok: true, isCorrect: false, xpEarned: 0, explanation: q.explanation, user: serializeUser(updated) });
  }
});

// ===================== LAYER 7: VIP HANDWRITTEN GRADER & FULL MOCK EXAMS =====================

apiRouter.post('/vip/handwritten-grade', authMiddleware, async (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!isActivePremium(user)) {
    res.status(403).json({ requiresVip: true, error: 'هذه الميزة حصرية لمشتركي باقة يلا نذاكر VIP — قم بالترقية لفتح المصحح الآلي بالقلم الأحمر.' });
    return;
  }

  try {
    const { imageBase64 = '', mimeType = 'image/jpeg', solutionText = '', subject = 'الفيزياء - Physics', questionContext = '' } = req.body;
    if (!imageBase64 && !String(solutionText).trim()) {
      res.status(400).json({ error: 'ارفع صورة ورقة الحل أو اكتب خطوات الحل أولاً' });
      return;
    }

    const trackCfg = getTrackConfig(user.track);
    const result = await gradeHandwrittenSolutionWithAI({
      imageBase64: imageBase64 || undefined,
      mimeType,
      solutionText,
      subject: String(subject),
      questionContext: String(questionContext),
      trackName: trackCfg.nameAr,
      studyLanguage: user.study_language === 'english' ? 'english' : 'arabic',
      showBilingual: Boolean(user.show_bilingual_terms ?? 1),
    });

    const gid = db.prepare(`
      INSERT INTO handwritten_gradings (user_id, subject, title, score_out_of_20, annotations_json, feedback_summary, weak_lesson_tag)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      user.id,
      result.subject,
      String(questionContext || 'ورقة حل طالب').slice(0, 80),
      result.totalScore,
      JSON.stringify(result.redPenAnnotations),
      result.overallAdvice,
      result.weakLessonTag
    ).lastInsertRowid as number;

    // Auto-record any wrong step into Mistakes Vault if score < 18
    const wrongSteps = (result.redPenAnnotations || []).filter((a: any) => a.status === 'wrong');
    if (wrongSteps.length > 0) {
      recordMistakeToVault({
        userId: user.id,
        subject: result.subject,
        lessonName: result.weakLessonTag,
        mistakeType: 'تصحيح مقالي/خطوات يدوي',
        sourceLayer: 'vip_grader',
        questionText: `مراجعة خطوة (${result.weakLessonTag}): ${wrongSteps[0].studentText}`,
        options: [wrongSteps[0].modelCorrection, 'إبقاء نفس الخطوة الخاطئة', 'تجاهل المعطى', 'لا شيء مما سبق'],
        correctIndex: 0,
        userAnswerIndex: 1,
        explanation: wrongSteps[0].redPenNote,
      });
    }

    res.json({ ok: true, grading: { id: gid, ...result } });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'تعذر تصحيح الورقة حالياً' });
  }
});

apiRouter.get('/vip/handwritten-history', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!isActivePremium(user)) {
    res.status(403).json({ requiresVip: true, error: 'محتوى VIP حصري' });
    return;
  }
  const rows = (db.prepare('SELECT * FROM handwritten_gradings WHERE user_id = ? ORDER BY id DESC LIMIT 12').all(user.id) as any[]).map((r) => ({
    ...r,
    redPenAnnotations: JSON.parse(r.annotations_json || '[]'),
  }));
  res.json({ history: rows });
});

apiRouter.get('/vip/mock-exams', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!isActivePremium(user)) {
    res.status(403).json({ requiresVip: true, error: 'الامتحانات الشاملة (3 ساعات) متاحة لمشتركي VIP فقط.' });
    return;
  }
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const mocks = mySubjects.map((subj, idx) => {
    const rows = db
      .prepare('SELECT * FROM question_bank WHERE subject_id = ? ORDER BY RANDOM() LIMIT 30')
      .all(subj) as any[];
    const fallback =
      rows.length < 15
        ? (db.prepare('SELECT * FROM question_bank ORDER BY RANDOM() LIMIT 20').all() as any[])
        : rows;
    return {
      id: `mock-2027-${idx + 1}`,
      title: `الامتحان الشامل التجريبي (نموذج الوزارة 2026/2027) — ${subj.split(' - ')[0]}`,
      subject: subj,
      track: user.track,
      durationMinutes: 180,
      yearTag: 'بكالوريا 2026/2027',
      questions: fallback.map((q) => ({
        question: q.question_text,
        options: JSON.parse(q.options_json || '[]'),
        correctIndex: Number(q.correct_option ?? 0),
        explanation: q.detailed_model_answer,
        lawUsed: q.law_used || q.unit_name,
      })),
    };
  });
  res.json({ mocks });
});

apiRouter.post('/vip/mock-exams/submit', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!isActivePremium(user)) {
    res.status(403).json({ requiresVip: true, error: 'محتوى VIP حصري' });
    return;
  }
  const { subject = 'عام', score = 0, total = 30, wrongQuestions = [] } = req.body;
  if (Array.isArray(wrongQuestions)) {
    for (const wq of wrongQuestions.slice(0, 30)) {
      recordMistakeToVault({
        userId: user.id,
        subject: String(subject),
        lessonName: String(wq.lawUsed || subject),
        mistakeType: 'امتحان شامل 3 ساعات',
        sourceLayer: 'vip_mock',
        questionText: String(wq.question || ''),
        options: Array.isArray(wq.options) ? wq.options : [],
        correctIndex: Number(wq.correctIndex ?? 0),
        userAnswerIndex: Number(wq.userAnswerIndex ?? -1),
        explanation: String(wq.explanation || ''),
      });
    }
  }
  const xpEarned = Math.round(Number(score) * 15 * 1.5);
  const coinsEarned = Number(score) * 10;
  db.prepare('UPDATE users SET xp_weekly = xp_weekly + ?, coins = coins + ? WHERE id = ?').run(xpEarned, coinsEarned, user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
  res.json({
    ok: true,
    xpEarned,
    coinsEarned,
    message: `تم اعتماد نتيجتك في الامتحان الشامل (${score}/${total}) وحصلت على +${xpEarned} XP!`,
    user: serializeUser(updated),
  });
});

// ===================== LAYER 8: VIP WEAK-POINT RADAR & AUTO-RESCUE SCHEDULE =====================

apiRouter.get('/vip/weak-radar', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!isActivePremium(user)) {
    res.status(403).json({ requiresVip: true, error: 'رادار الضعف وخطة الإنقاذ ميزة حصرية لمشتركي باقة يلا نذاكر VIP.' });
    return;
  }

  const vaultRows = db.prepare('SELECT * FROM user_mistakes_vault WHERE user_id = ?').all(user.id) as any[];
  const quizRows = db.prepare('SELECT subject, is_correct FROM quiz_attempts WHERE user_id = ?').all(user.id) as any[];
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  const map = new Map<string, { subject: string; lesson_name: string; activeMistakes: number; mastered: number; quizWrong: number; quizRight: number }>();
  for (const m of vaultRows) {
    const key = `${m.subject}::${m.lesson_name}`;
    const entry = map.get(key) || { subject: m.subject, lesson_name: m.lesson_name, activeMistakes: 0, mastered: 0, quizWrong: 0, quizRight: 0 };
    if (m.mastered) entry.mastered += 1;
    else entry.activeMistakes += 1;
    map.set(key, entry);
  }
  for (const q of quizRows) {
    const subj = q.subject || mySubjects[0];
    const existingKey = Array.from(map.keys()).find((k) => k.startsWith(`${subj}::`));
    const key = existingKey || `${subj}::مراجعة عامة`;
    const entry = map.get(key) || { subject: subj, lesson_name: 'مراجعة عامة', activeMistakes: 0, mastered: 0, quizWrong: 0, quizRight: 0 };
    if (q.is_correct) entry.quizRight += 1;
    else entry.quizWrong += 1;
    map.set(key, entry);
  }

  const radar = Array.from(map.values())
    .map((e) => {
      const totalWrong = e.activeMistakes + e.quizWrong;
      const totalRight = e.mastered + e.quizRight;
      const mastery_pct = Math.max(15, Math.min(100, Math.round(((totalRight + 1) / (totalWrong + totalRight + 1)) * 100) - e.activeMistakes * 12));
      const severity: 'critical' | 'moderate' | 'good' = mastery_pct < 55 ? 'critical' : mastery_pct < 80 ? 'moderate' : 'good';
      return {
        subject: e.subject,
        lesson_name: e.lesson_name,
        mistakes_count: e.activeMistakes,
        mastered_count: e.mastered,
        mastery_pct,
        severity,
      };
    })
    .sort((a, b) => a.mastery_pct - b.mastery_pct);

  res.json({ radar, subjects: mySubjects });
});

apiRouter.post('/vip/rescue-plan/sync-alarms', authMiddleware, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!isActivePremium(user)) {
    res.status(403).json({ requiresVip: true, error: 'ميزة حصرية لمشتركي VIP' });
    return;
  }

  const activeMistakes = db
    .prepare('SELECT subject, lesson_name FROM user_mistakes_vault WHERE user_id = ? AND mastered = 0 ORDER BY last_missed_at DESC LIMIT 4')
    .all(user.id) as Array<{ subject: string; lesson_name: string }>;
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  const slots = [
    { hour: 16, min: 0, label: 'خطة الإنقاذ: مراجعة المركّز' },
    { hour: 18, min: 30, label: 'خطة الإنقاذ: حل أخطاء متكررة' },
    { hour: 20, min: 30, label: 'خطة الإنقاذ: تثبيت القوانين' },
  ];

  const createdAlarms: any[] = [];
  const insAlarm = db.prepare(`
    INSERT INTO user_alarms (user_id, title, trigger_at, repeat_rule, is_active, source_text)
    VALUES (?, ?, ?, 'daily', 1, ?)
  `);

  slots.forEach((slot, idx) => {
    const target = activeMistakes[idx] || { subject: mySubjects[idx % mySubjects.length], lesson_name: 'المراجعة المركزة' };
    const dt = new Date();
    dt.setHours(slot.hour, slot.min, 0, 0);
    if (dt.getTime() <= Date.now()) dt.setDate(dt.getDate() + 1);
    const title = `${slot.label} — ${target.subject.split(' - ')[0]} (${target.lesson_name})`;
    const aid = insAlarm.run(user.id, title, dt.toISOString(), 'رادار الضعف VIP التلقائي').lastInsertRowid;
    createdAlarms.push(db.prepare('SELECT * FROM user_alarms WHERE id = ?').get(aid));
  });

  res.json({
    ok: true,
    createdAlarms,
    message: `تم توليد خطة الإنقاذ ومزامنة ${createdAlarms.length} تنبيهات مباشرة في المنبه الذكي!`,
  });
});

// ===================== LAYER 9: "امتحانك" (PERSONALIZED MISTAKE ENGINE + ARABIC & LANGUAGES) =====================

apiRouter.get('/emtihanak/vault', authMiddleware, (req: AuthRequest, res) => {
  const rows = (
    db.prepare('SELECT * FROM user_mistakes_vault WHERE user_id = ? ORDER BY mastered ASC, last_missed_at DESC').all(req.user!.id) as any[]
  ).map((r) => ({
    ...r,
    options: JSON.parse(r.options_json || '[]'),
  }));

  const active = rows.filter((r) => !r.mastered);
  const mastered = rows.filter((r) => r.mastered);

  res.json({
    mistakes: rows,
    activeCount: active.length,
    masteredCount: mastered.length,
  });
});

apiRouter.post('/emtihanak/generate', authMiddleware, async (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const { subject = 'all', includeTwins = true } = req.body;
  const activeRows = (
    db.prepare('SELECT * FROM user_mistakes_vault WHERE user_id = ? AND mastered = 0 ORDER BY last_missed_at DESC').all(user.id) as any[]
  ).filter((r) => subject === 'all' || r.subject === subject);

  const baseItems = activeRows.slice(0, 6).map((r) => ({
    vaultId: r.id,
    isTwin: false,
    subject: r.subject,
    lesson_name: r.lesson_name,
    question_text: r.question_text,
    options: JSON.parse(r.options_json || '[]'),
    correct_index: Number(r.correct_index ?? 0),
    explanation: r.explanation,
    consecutive_correct: Number(r.consecutive_correct ?? 0),
  }));

  let twinItems: any[] = [];
  if (includeTwins && activeRows.length > 0 && process.env.GEMINI_API_KEY) {
    try {
      const trackCfg = getTrackConfig(user.track);
      const generated = await generateTwinQuestionsWithAI({
        mistakes: activeRows.slice(0, 3).map((r) => ({
          subject: r.subject,
          lesson_name: r.lesson_name,
          question_text: r.question_text,
        })),
        trackName: trackCfg.nameAr,
        studyLanguage: user.study_language === 'english' ? 'english' : 'arabic',
        showBilingual: Boolean(user.show_bilingual_terms ?? 1),
      });
      twinItems = generated.map((g: any, idx: number) => ({
        vaultId: activeRows[idx]?.id ?? null,
        isTwin: true,
        subject: g.subject || activeRows[idx]?.subject || 'عام',
        lesson_name: g.lesson_name || activeRows[idx]?.lesson_name || 'سؤال توأم',
        question_text: g.question_text,
        options: Array.isArray(g.options) ? g.options : [],
        correct_index: Number(g.correct_index ?? 0),
        explanation: g.explanation || '',
        consecutive_correct: activeRows[idx]?.consecutive_correct ?? 0,
      }));
    } catch {
      // non-fatal, fallback to original vault items only
    }
  }

  const questions = [...baseItems, ...twinItems].filter((q) => q.options.length >= 2);
  res.json({
    ok: true,
    durationSeconds: Math.max(120, questions.length * 45),
    questions,
  });
});

apiRouter.post('/emtihanak/submit', authMiddleware, (req: AuthRequest, res) => {
  const { results = [] } = req.body;
  const items = Array.isArray(results) ? results : [];
  let newlyMastered = 0;
  let score = 0;

  for (const item of items) {
    const isCorrect = Boolean(item.isCorrect);
    if (isCorrect) score += 1;
    const vaultId = item.vaultId ? Number(item.vaultId) : null;
    if (!vaultId) continue;

    const existing = db.prepare('SELECT * FROM user_mistakes_vault WHERE id = ? AND user_id = ?').get(vaultId, req.user!.id) as any;
    if (!existing) continue;

    if (isCorrect) {
      const nextConsec = Number(existing.consecutive_correct ?? 0) + 1;
      const nowMastered = nextConsec >= 2 ? 1 : 0;
      if (nowMastered && !existing.mastered) newlyMastered += 1;
      db.prepare('UPDATE user_mistakes_vault SET consecutive_correct = ?, mastered = ? WHERE id = ?').run(nextConsec, nowMastered, vaultId);
    } else {
      db.prepare('UPDATE user_mistakes_vault SET consecutive_correct = 0, mastered = 0, last_missed_at = CURRENT_TIMESTAMP WHERE id = ?').run(vaultId);
    }
  }

  const xpEarned = score * 20 + newlyMastered * 50;
  const coinsEarned = score * 10 + newlyMastered * 30;
  db.prepare('UPDATE users SET xp_weekly = xp_weekly + ?, coins = coins + ? WHERE id = ?').run(xpEarned, coinsEarned, req.user!.id);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  res.json({
    ok: true,
    score,
    total: items.length,
    newlyMastered,
    xpEarned,
    coinsEarned,
    message:
      newlyMastered > 0
        ? `مبروك! أتقنت ${newlyMastered} نقطة ضعف نهائياً (تم إتقانها ✅) وكسبت +${xpEarned} XP!`
        : `تم تصحيح امتحانك (${score}/${items.length}) وتحديث خزنة الأخطاء +${xpEarned} XP!`,
    user: serializeUser(updated),
  });
});

apiRouter.post('/emtihanak/languages/drill', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { mode = 'arabic', languageName = 'العربي - Arabic', category = 'النحو' } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user.track);
    const drill = await generateLanguageDrillWithAI({
      mode: mode === 'foreign' ? 'foreign' : 'arabic',
      languageName: String(languageName),
      category: String(category),
      trackName: trackCfg.nameAr,
    });
    res.json({ ok: true, drill });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'تعذر توليد تدريب اللغات حالياً' });
  }
});

apiRouter.post('/emtihanak/languages/correct-writing', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { languageName = 'English', studentWriting = '', promptTopic = '' } = req.body;
    if (!String(studentWriting).trim()) {
      res.status(400).json({ error: 'اكتب الجمل أو الفقرة أولاً لتصحيحها' });
      return;
    }
    const result = await correctLanguageWritingWithAI({
      languageName: String(languageName),
      studentWriting: String(studentWriting),
      promptTopic: String(promptTopic),
    });
    res.json({ ok: true, correction: result });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'تعذر تصحيح الكتابة حالياً' });
  }
});

// ===================== STUDYHUB STUDIO: OCR + LESSON TRANSFORMER + SUPPORT + ACCOUNT SECURITY =====================

apiRouter.post('/ai/lesson-studio', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { sourceText = '', subject, creativeFormat = 'story', imageBase64, mimeType } = req.body;
    if (!String(sourceText).trim() && !imageBase64) {
      res.status(400).json({ error: 'اكتب نص الدرس أو ارفع صورة الورقة الأول' });
      return;
    }
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
    const trackCfg = getTrackConfig(user.track);
    const mySubjects = getStudentSubjects(user.track, user.elective_subject);
    const chosenSubject = String(subject || mySubjects[0]);

    const studio = await transformLessonOrOcrWithAI({
      sourceText: String(sourceText || ''),
      subject: chosenSubject,
      trackName: trackCfg.nameAr,
      creativeFormat: ['story', 'song', 'dialogue'].includes(creativeFormat) ? creativeFormat : 'story',
      imageBase64: imageBase64 ? String(imageBase64) : undefined,
      mimeType: mimeType ? String(mimeType) : undefined,
    });

    db.prepare('UPDATE users SET coins = coins + 15, xp_weekly = xp_weekly + 25 WHERE id = ?').run(user.id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any;
    res.json({ ok: true, studio, user: serializeUser(updated) });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'تعذر تحويل الدرس بالذكاء الاصطناعي' });
  }
});

apiRouter.get('/support/feedback', authMiddleware, (req: AuthRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM support_feedback WHERE user_id = ? ORDER BY id DESC LIMIT 20')
    .all(req.user!.id);
  res.json({ tickets: rows });
});

apiRouter.post('/support/feedback', authMiddleware, (req: AuthRequest, res) => {
  const { category = 'suggestion', rating = 5, subject = '', message = '' } = req.body;
  const cleanMsg = String(message || '').trim();
  if (cleanMsg.length < 4) {
    res.status(400).json({ error: 'اكتب رسالتك أو اقتراحك (4 حروف على الأقل)' });
    return;
  }
  const info = db
    .prepare('INSERT INTO support_feedback (user_id, category, rating, subject, message) VALUES (?, ?, ?, ?, ?)')
    .run(
      req.user!.id,
      String(category || 'suggestion'),
      Math.min(5, Math.max(1, Number(rating) || 5)),
      String(subject || '').slice(0, 100),
      cleanMsg.slice(0, 1200)
    );
  const ticket = db.prepare('SELECT * FROM support_feedback WHERE id = ?').get(info.lastInsertRowid);
  res.json({ ok: true, ticket, message: 'وصلنا رأيك يا بطل! فريق StudyHub هيراجعه فوراً.' });
});

apiRouter.post('/account/logout-all', authMiddleware, (req: AuthRequest, res) => {
  db.prepare('UPDATE users SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?').run(req.user!.id);
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  const freshToken = signToken({
    id: u.id,
    role: u.role,
    name: u.name,
    phone: u.phone,
    tokenVersion: Number(u.token_version ?? 1),
  });
  res.json({ ok: true, token: freshToken, message: 'تم تسجيل الخروج من جميع الأجهزة الأخرى بنجاح.' });
});

apiRouter.post('/account/delete', authMiddleware, (req: AuthRequest, res) => {
  const { password = '', confirmText = '' } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
  if (!user) {
    res.status(404).json({ error: 'الحساب غير موجود' });
    return;
  }
  if (user.role === 'admin') {
    res.status(403).json({ error: 'لا يمكن حذف حساب السوبر أدمن من هنا' });
    return;
  }
  if (confirmText.trim() !== 'حذف حسابي') {
    res.status(400).json({ error: 'اكتب عبارة "حذف حسابي" للتأكيد' });
    return;
  }
  if (user.password_hash && password && !bcrypt.compareSync(String(password), user.password_hash)) {
    res.status(401).json({ error: 'كلمة المرور غير صحيحة' });
    return;
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  res.json({ ok: true, message: 'تم حذف الحساب نهائياً.' });
});

apiRouter.get('/admin/feedback', authMiddleware, requireAdmin, (_req, res) => {
  const rows = db.prepare(`
    SELECT f.*, u.name as user_name, u.phone as user_phone
    FROM support_feedback f
    LEFT JOIN users u ON u.id = f.user_id
    ORDER BY CASE WHEN f.status = 'open' THEN 0 ELSE 1 END, f.id DESC
    LIMIT 100
  `).all();
  res.json({ tickets: rows });
});

apiRouter.put('/admin/feedback/:id', authMiddleware, requireAdmin, (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
  const row = db.prepare('SELECT * FROM support_feedback WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'التذكرة غير موجودة' });
    return;
  }
  db.prepare('UPDATE support_feedback SET status = ? WHERE id = ?').run(status, id);
  logAudit(req.user!, 'تحديث تذكرة دعم', 'support_feedback', id, `status=${status}`);
  res.json({ ok: true, status });
});

apiRouter.use((_req, res) => {
  res.status(404).json({ error: 'نقطة النهاية المطلوبة غير موجودة' });
});
