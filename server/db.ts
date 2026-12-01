import Database from 'better-sqlite3';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import {
  BACCALAUREATE_GRADE,
  getStarterTasksForStudent,
  resolveStudentElective,
  TRACKS,
} from '../src/constants/tracks.ts';
import { TrackId } from '../src/types/index.ts';
import { seedQuestionBankIfNeeded } from './questionBankSeeder.ts';

function openDatabaseSafe(): Database.Database {
  const dbFiles = ['yalla_nezakr.db', 'yalla_nezakr.db-wal', 'yalla_nezakr.db-shm'];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const instance = new Database('yalla_nezakr.db');
      instance.pragma('journal_mode = WAL');
      instance.prepare('SELECT count(*) as c FROM sqlite_master').get();
      return instance;
    } catch (err: any) {
      const msg = String(err?.message || err?.code || '');
      if (attempt === 0 && (msg.includes('SQLITE_CORRUPT') || msg.includes('malformed') || msg.includes('disk image'))) {
        console.warn('[DB Recovery] Corrupt SQLite detected, recreating clean database...', msg);
        for (const f of dbFiles) {
          try {
            if (fs.existsSync(f)) fs.unlinkSync(f);
          } catch {
            // ignore unlink errors
          }
        }
        continue;
      }
      throw err;
    }
  }
  return new Database('yalla_nezakr.db');
}

export const db = openDatabaseSafe();

// If an incompatible legacy schema exists (missing avatar_json on users or creator_name on shorts), reset tables cleanly
const existingUserCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
if (existingUserCols.length > 0 && !existingUserCols.some((c) => c.name === 'avatar_json')) {
  db.pragma('foreign_keys = OFF');
  db.exec(`
    DROP TABLE IF EXISTS premium_requests;
    DROP TABLE IF EXISTS ad_settings;
    DROP TABLE IF EXISTS otps;
    DROP TABLE IF EXISTS blocked_users;
    DROP TABLE IF EXISTS reports;
    DROP TABLE IF EXISTS ai_solutions;
    DROP TABLE IF EXISTS focus_logs;
    DROP TABLE IF EXISTS notifications;
    DROP TABLE IF EXISTS sayed_reminders;
    DROP TABLE IF EXISTS sayed_settings;
    DROP TABLE IF EXISTS sayed_messages;
    DROP TABLE IF EXISTS community_messages;
    DROP TABLE IF EXISTS tasks;
    DROP TABLE IF EXISTS shalla_members;
    DROP TABLE IF EXISTS shalla;
    DROP TABLE IF EXISTS live_classes;
    DROP TABLE IF EXISTS courses;
    DROP TABLE IF EXISTS shorts;
    DROP TABLE IF EXISTS books;
    DROP TABLE IF EXISTS summaries;
    DROP TABLE IF EXISTS users;
  `);
  db.pragma('foreign_keys = ON');
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL DEFAULT 'student',
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    governorate TEXT DEFAULT 'الجيزة - 6 أكتوبر',
    school TEXT DEFAULT 'مدرسة المتفوقين بكالوريا',
    grade TEXT DEFAULT 'الثاني بكالوريا',
    track TEXT NOT NULL DEFAULT 'engineering',
    section TEXT DEFAULT 'شعبة هندسة وبرمجة',
    gender TEXT DEFAULT 'ولد',
    parent_phone TEXT DEFAULT '',
    referral_code TEXT DEFAULT '',
    referred_by TEXT DEFAULT '',
    is_banned INTEGER NOT NULL DEFAULT 0,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    permissions_json TEXT DEFAULT '{}',
    streak_days INTEGER NOT NULL DEFAULT 1,
    streak_protections INTEGER NOT NULL DEFAULT 0,
    coins INTEGER NOT NULL DEFAULT 50,
    water_drops INTEGER NOT NULL DEFAULT 3,
    trees_completed INTEGER NOT NULL DEFAULT 0,
    current_tree_seconds INTEGER NOT NULL DEFAULT 0,
    study_mode TEXT NOT NULL DEFAULT 'cam_2h',
    pending_exam_mode TEXT DEFAULT NULL,
    pending_exam_subject TEXT DEFAULT NULL,
    today_focus_seconds INTEGER NOT NULL DEFAULT 0,
    total_focus_seconds INTEGER NOT NULL DEFAULT 0,
    is_premium INTEGER NOT NULL DEFAULT 0,
    premium_expires_at TEXT DEFAULT NULL,
    theme TEXT NOT NULL DEFAULT 'default',
    low_data_mode INTEGER NOT NULL DEFAULT 0,
    hide_from_parents INTEGER NOT NULL DEFAULT 0,
    study_hours_limit INTEGER NOT NULL DEFAULT 6,
    avatar_json TEXT NOT NULL,
    unlocked_items_json TEXT NOT NULL DEFAULT '[]',
    daily_challenge_joined INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS otps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL,
    code TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT 'register',
    expires_at INTEGER NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sayed_settings (
    user_id INTEGER PRIMARY KEY,
    custom_name TEXT NOT NULL DEFAULT 'سيد',
    avatar_style TEXT NOT NULL DEFAULT 'egyptian_cap',
    personality_style TEXT NOT NULL DEFAULT 'funny',
    wake_time TEXT NOT NULL DEFAULT '06:30',
    sleep_time TEXT NOT NULL DEFAULT '23:30'
  );

  CREATE TABLE IF NOT EXISTS sayed_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sender TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sayed_reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    time_str TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT 'الرياضيات الهندسية',
    estimated_minutes INTEGER NOT NULL DEFAULT 45,
    priority TEXT NOT NULL DEFAULT 'متوسطة',
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS focus_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    study_date TEXT NOT NULL,
    seconds_logged INTEGER NOT NULL DEFAULT 0,
    subject TEXT NOT NULL DEFAULT 'مذاكرة مركزة'
  );

  CREATE TABLE IF NOT EXISTS ai_solutions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    question_text TEXT NOT NULL,
    solution_json TEXT NOT NULL,
    helpful INTEGER DEFAULT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS summaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track TEXT NOT NULL DEFAULT 'engineering',
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    lesson TEXT NOT NULL,
    teacher_name TEXT NOT NULL,
    price_points INTEGER NOT NULL DEFAULT 0,
    downloads INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 4.8,
    summary_text TEXT NOT NULL,
    video_summary_script TEXT NOT NULL,
    audio_script TEXT NOT NULL,
    flashcards_json TEXT NOT NULL,
    approved INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track TEXT NOT NULL DEFAULT 'engineering',
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS community_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    shared_tree_stage TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS blocked_users (
    blocker_id INTEGER NOT NULL,
    blocked_id INTEGER NOT NULL,
    PRIMARY KEY (blocker_id, blocked_id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_id INTEGER NOT NULL,
    message_id INTEGER NOT NULL,
    reported_user_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS shalla (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    invite_code TEXT NOT NULL UNIQUE,
    creator_id INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shalla_members (
    shalla_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (shalla_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS shorts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track TEXT NOT NULL DEFAULT 'engineering',
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    creator_name TEXT NOT NULL,
    script TEXT NOT NULL,
    likes INTEGER NOT NULL DEFAULT 120
  );

  CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    teacher_name TEXT NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    lesson_name TEXT NOT NULL,
    description TEXT NOT NULL,
    students_count INTEGER NOT NULL DEFAULT 48
  );

  CREATE TABLE IF NOT EXISTS live_classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    teacher_name TEXT NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    schedule_text TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ad_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS premium_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sender_phone TEXT NOT NULL,
    amount_egp INTEGER NOT NULL DEFAULT 300,
    notes TEXT DEFAULT '',
    screenshot_base64 TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TEXT DEFAULT NULL
  );

  CREATE TABLE IF NOT EXISTS curriculum_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    track TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    mastery_pct INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    weak_flag INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, lesson_id)
  );

  CREATE TABLE IF NOT EXISTS pomodoro_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    focus_minutes INTEGER NOT NULL DEFAULT 25,
    break_minutes INTEGER NOT NULL DEFAULT 5,
    completed INTEGER NOT NULL DEFAULT 1,
    tree_killed INTEGER NOT NULL DEFAULT 0,
    session_date TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS flashcard_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    track TEXT NOT NULL,
    subject TEXT NOT NULL,
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    hint TEXT DEFAULT '',
    ease_factor REAL NOT NULL DEFAULT 2.5,
    interval_days INTEGER NOT NULL DEFAULT 1,
    repetitions INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    track TEXT NOT NULL,
    template_type TEXT NOT NULL DEFAULT 'lesson_note',
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    exam_date TEXT DEFAULT '',
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS timetable_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    day_of_week TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    subject TEXT NOT NULL,
    room_or_note TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    track TEXT NOT NULL,
    subject TEXT NOT NULL,
    unit_title TEXT NOT NULL,
    score_pct INTEGER NOT NULL DEFAULT 100,
    issued_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS platform_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id INTEGER,
    actor_name TEXT NOT NULL DEFAULT 'النظام',
    action TEXT NOT NULL,
    target_type TEXT NOT NULL DEFAULT 'system',
    target_id TEXT DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS content_lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track TEXT NOT NULL DEFAULT 'engineering',
    subject TEXT NOT NULL,
    unit_title TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    video_url TEXT NOT NULL DEFAULT '',
    pdf_url TEXT NOT NULL DEFAULT '',
    notes_text TEXT NOT NULL DEFAULT '',
    teacher_id INTEGER DEFAULT NULL,
    teacher_name TEXT NOT NULL DEFAULT 'إدارة المنهج',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_free INTEGER NOT NULL DEFAULT 1,
    price_points INTEGER NOT NULL DEFAULT 0,
    is_hidden INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    track TEXT NOT NULL DEFAULT 'engineering',
    subject TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 30,
    is_published INTEGER NOT NULL DEFAULT 1,
    is_free INTEGER NOT NULL DEFAULT 1,
    price_points INTEGER NOT NULL DEFAULT 0,
    created_by INTEGER DEFAULT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS exam_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_index INTEGER NOT NULL DEFAULT 0,
    explanation TEXT NOT NULL DEFAULT '',
    points INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS exam_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 1,
    percentage INTEGER NOT NULL DEFAULT 0,
    answers_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'submitted',
    admin_note TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    target_type TEXT NOT NULL DEFAULT 'course',
    target_ref TEXT NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    granted_by_admin INTEGER NOT NULL DEFAULT 1,
    expires_at TEXT DEFAULT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS voucher_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    reward_type TEXT NOT NULL DEFAULT 'coins',
    value_amount INTEGER NOT NULL DEFAULT 100,
    target_ref TEXT NOT NULL DEFAULT '',
    max_uses INTEGER NOT NULL DEFAULT 1,
    used_count INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_by INTEGER DEFAULT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS voucher_redemptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    voucher_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    redeemed_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS chat_rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    tutor_role TEXT NOT NULL DEFAULT 'subject',
    category TEXT NOT NULL DEFAULT 'subject',
    avatar_code TEXT NOT NULL DEFAULT 'AI',
    is_pinned INTEGER NOT NULL DEFAULT 0,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    unread_count INTEGER NOT NULL DEFAULT 0,
    last_message TEXT NOT NULL DEFAULT '',
    last_message_at TEXT DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    sender TEXT NOT NULL DEFAULT 'user',
    content TEXT NOT NULL,
    attachment_id INTEGER DEFAULT NULL,
    attachment_name TEXT NOT NULL DEFAULT '',
    attachment_type TEXT NOT NULL DEFAULT '',
    is_starred INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'read',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL DEFAULT 0,
    extracted_text TEXT NOT NULL DEFAULT '',
    chunk_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS attachment_chunks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attachment_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    chunk_index INTEGER NOT NULL DEFAULT 0,
    content TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS starred_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    message_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    question_text TEXT NOT NULL,
    selected_index INTEGER NOT NULL,
    correct_index INTEGER NOT NULL,
    is_correct INTEGER NOT NULL DEFAULT 0,
    explanation TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS question_bank (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track_id TEXT NOT NULL DEFAULT 'general',
    subject_id TEXT NOT NULL,
    unit_name TEXT NOT NULL,
    difficulty_level TEXT NOT NULL DEFAULT 'تطبيق',
    question_text TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_option INTEGER NOT NULL DEFAULT 0,
    detailed_model_answer TEXT NOT NULL,
    law_used TEXT NOT NULL DEFAULT '',
    exam_year_tag TEXT NOT NULL DEFAULT 'البكالوريا المصرية',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_alarms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    trigger_at TEXT NOT NULL,
    repeat_rule TEXT NOT NULL DEFAULT 'once',
    is_active INTEGER NOT NULL DEFAULT 1,
    source_text TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS library_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    track TEXT NOT NULL DEFAULT 'all',
    subject TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'ملخص',
    author_name TEXT NOT NULL DEFAULT 'فريق يلا نذاكر',
    description TEXT NOT NULL DEFAULT '',
    file_url TEXT NOT NULL DEFAULT '',
    content_preview TEXT NOT NULL DEFAULT '',
    downloads INTEGER NOT NULL DEFAULT 0,
    pages_count INTEGER NOT NULL DEFAULT 24,
    year_tag TEXT NOT NULL DEFAULT '2026 / 2027',
    is_free INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS video_summaries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    track TEXT NOT NULL DEFAULT 'all',
    subject TEXT NOT NULL,
    teacher_name TEXT NOT NULL DEFAULT 'أستاذ يلا نذاكر',
    duration_label TEXT NOT NULL DEFAULT '12:30',
    video_url TEXT NOT NULL DEFAULT '',
    thumbnail_url TEXT NOT NULL DEFAULT '',
    notes_markdown TEXT NOT NULL DEFAULT '',
    quiz_json TEXT NOT NULL DEFAULT '[]',
    views INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_farm_trees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    tree_species TEXT NOT NULL DEFAULT 'emerald_pine',
    subject TEXT NOT NULL DEFAULT 'عام',
    mode TEXT NOT NULL DEFAULT 'cam_2h',
    focus_seconds INTEGER NOT NULL DEFAULT 7200,
    exam_score INTEGER NOT NULL DEFAULT 20,
    exam_total INTEGER NOT NULL DEFAULT 20,
    passed INTEGER NOT NULL DEFAULT 1,
    planted_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS focus_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_token TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL,
    mode TEXT NOT NULL DEFAULT 'cam_2h',
    subject TEXT NOT NULL DEFAULT 'عام',
    target_seconds INTEGER NOT NULL DEFAULT 7200,
    verified_seconds INTEGER NOT NULL DEFAULT 0,
    last_heartbeat_at INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_mistakes_vault (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    lesson_name TEXT NOT NULL DEFAULT 'مراجعة عامة',
    mistake_type TEXT NOT NULL DEFAULT 'مفاهيم وتطبيق',
    source_layer TEXT NOT NULL DEFAULT 'quiz',
    question_text TEXT NOT NULL,
    options_json TEXT NOT NULL DEFAULT '[]',
    correct_index INTEGER NOT NULL DEFAULT 0,
    user_answer_index INTEGER NOT NULL DEFAULT -1,
    explanation TEXT NOT NULL DEFAULT '',
    consecutive_correct INTEGER NOT NULL DEFAULT 0,
    mastered INTEGER NOT NULL DEFAULT 0,
    last_missed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS battle_matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    opponent_name TEXT NOT NULL,
    opponent_track TEXT NOT NULL,
    track TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    opponent_score INTEGER NOT NULL DEFAULT 0,
    xp_earned INTEGER NOT NULL DEFAULT 0,
    coins_earned INTEGER NOT NULL DEFAULT 0,
    doubled_ad INTEGER NOT NULL DEFAULT 0,
    duration_sec INTEGER NOT NULL DEFAULT 60,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS morning_capsules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track TEXT NOT NULL DEFAULT 'all',
    subject TEXT NOT NULL,
    title TEXT NOT NULL,
    mindmap_tree TEXT NOT NULL,
    formulas_json TEXT NOT NULL DEFAULT '[]',
    expected_question_json TEXT NOT NULL DEFAULT '{}',
    date_tag TEXT NOT NULL DEFAULT 'اليوم',
    views INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS handwritten_gradings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    title TEXT NOT NULL,
    score_out_of_20 REAL NOT NULL DEFAULT 0,
    annotations_json TEXT NOT NULL DEFAULT '[]',
    feedback_summary TEXT NOT NULL DEFAULT '',
    weak_lesson_tag TEXT NOT NULL DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS support_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    category TEXT NOT NULL DEFAULT 'suggestion',
    rating INTEGER NOT NULL DEFAULT 5,
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// Safe migrations for pre-existing SQLite databases
function ensureColumn(table: string, col: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${definition}`);
  }
}

ensureColumn('users', 'token_version', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('users', 'track', "TEXT NOT NULL DEFAULT 'engineering'");
ensureColumn('users', 'elective_subject', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'streak_protections', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'study_mode', "TEXT NOT NULL DEFAULT 'cam_2h'");
ensureColumn('users', 'pending_exam_mode', 'TEXT DEFAULT NULL');
ensureColumn('users', 'pending_exam_subject', 'TEXT DEFAULT NULL');
ensureColumn('users', 'premium_expires_at', 'TEXT DEFAULT NULL');
ensureColumn('users', 'hearts', 'INTEGER NOT NULL DEFAULT 5');
ensureColumn('users', 'xp_weekly', 'INTEGER NOT NULL DEFAULT 120');
ensureColumn('users', 'league_tier', "TEXT NOT NULL DEFAULT 'الفضية'");
ensureColumn('users', 'streak_freezes', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('users', 'pomodoros_today', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'target_pomodoros', 'INTEGER NOT NULL DEFAULT 8');
ensureColumn('users', 'bac_exam_date', "TEXT DEFAULT '2027-06-15'");
ensureColumn('users', 'trees_killed', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'is_content_hidden', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'education_stage', "TEXT NOT NULL DEFAULT 'thanawiya'");
ensureColumn('users', 'grade_major', "TEXT NOT NULL DEFAULT 'الثاني بكالوريا — هندسة وبرمجة'");
ensureColumn('users', 'preferred_subjects_json', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('users', 'onboarding_completed', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('users', 'auth_provider', "TEXT NOT NULL DEFAULT 'local'");
ensureColumn('summaries', 'track', "TEXT NOT NULL DEFAULT 'engineering'");
ensureColumn('summaries', 'is_hidden', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('summaries', 'teacher_id', 'INTEGER DEFAULT NULL');
ensureColumn('summaries', 'pdf_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('summaries', 'sort_order', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('books', 'track', "TEXT NOT NULL DEFAULT 'engineering'");
ensureColumn('books', 'is_hidden', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('books', 'pdf_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('books', 'is_free', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('books', 'price_points', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('books', 'sort_order', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('shorts', 'track', "TEXT NOT NULL DEFAULT 'engineering'");
ensureColumn('courses', 'is_hidden', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('courses', 'is_free', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('courses', 'price_points', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('courses', 'sort_order', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('courses', 'video_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('courses', 'pdf_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('users', 'daily_ai_used', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'daily_ai_date', "TEXT DEFAULT ''");
ensureColumn('users', 'referral_count', 'INTEGER NOT NULL DEFAULT 0');
ensureColumn('users', 'rare_trees_unlocked', "TEXT NOT NULL DEFAULT '[]'");
ensureColumn('users', 'study_language', "TEXT NOT NULL DEFAULT 'arabic'");
ensureColumn('users', 'show_bilingual_terms', 'INTEGER NOT NULL DEFAULT 1');
ensureColumn('users', 'avatar_url', "TEXT NOT NULL DEFAULT ''");
ensureColumn('premium_requests', 'payment_method', "TEXT NOT NULL DEFAULT 'vodafone_cash'");

// Safe fallback only if grade is empty
db.exec(`UPDATE users SET grade = '${BACCALAUREATE_GRADE}' WHERE grade IS NULL OR grade = ''`);
db.exec(`UPDATE users SET track = 'engineering', section = 'شعبة هندسة وبرمجة' WHERE track NOT IN ('engineering','medicine','literature','business') OR section = 'علمي'`);

// Ensure every user has a valid elective_subject fallback for their track
const allUsersForElec = db.prepare('SELECT id, track, elective_subject FROM users').all() as Array<{ id: number; track: string; elective_subject: string }>;
for (const u of allUsersForElec) {
  const validElec = resolveStudentElective(u.track, u.elective_subject).name;
  if (!u.elective_subject) {
    db.prepare('UPDATE users SET elective_subject = ? WHERE id = ?').run(validElec, u.id);
  }
}

export const DEFAULT_AVATAR = {
  faceShape: 'oval',
  skinColor: '#e0a986',
  hairStyle: 'short_fade',
  hairColor: '#1b1817',
  eyes: 'focused',
  eyebrows: 'natural',
  nose: 'classic',
  mouth: 'smile',
  glasses: 'none',
  beard: 'none',
  top: 'hoodie_forest',
  pants: 'chinos_beige',
  shoes: 'sneakers_white',
  hat: 'none',
  accessory: 'backpack_leather',
};

export function seedDatabase() {
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const futureExpiry = new Date(Date.now() + 26 * 24 * 60 * 60 * 1000).toISOString();

  if (userCount === 0) {
    const pwHash = bcrypt.hashSync('123456', 10);

    // IMPORTANT: Do NOT seed any 'admin' user so /admin/setup works ONE TIME ONLY!
    const demoUsers: Array<{
      role: string;
      name: string;
      phone: string;
      email: string;
      gov: string;
      school: string;
      track: TrackId;
      gender: string;
      parentPhone: string;
      ref: string;
      streak: number;
      streakProt: number;
      coins: number;
      water: number;
      trees: number;
      curSec: number;
      todaySec: number;
      totalSec: number;
      isPremium: number;
      premiumExp: string | null;
      avatar: any;
      challenge: number;
    }> = [
      {
        role: 'student',
        name: 'عبدالرحمن احمد محمد علي',
        phone: '01012345678',
        email: 'abdelrahman@yallanezakr.eg',
        gov: 'الجيزة - 6 أكتوبر',
        school: 'مدرسة 6 أكتوبر بكالوريا',
        track: 'engineering',
        gender: 'ولد',
        parentPhone: '01098765432',
        ref: 'YNABDO1',
        streak: 14,
        streakProt: 0,
        coins: 480,
        water: 5,
        trees: 15,
        curSec: 4900, // 68% of 2h cam mode
        todaySec: 5400,
        totalSec: 15 * 7200 + 4900,
        isPremium: 0,
        premiumExp: null,
        avatar: { ...DEFAULT_AVATAR, hat: 'cap_forest', glasses: 'wayfarer' },
        challenge: 1,
      },
      {
        role: 'teacher',
        name: 'أ. كريم محمود حسن',
        phone: '01511223344',
        email: 'karim.teacher@yallanezakr.eg',
        gov: 'الجيزة - 6 أكتوبر',
        school: 'أكاديمية يلا نذاكر',
        track: 'engineering',
        gender: 'ولد',
        parentPhone: '',
        ref: 'YNPROF1',
        streak: 25,
        streakProt: 2,
        coins: 1200,
        water: 10,
        trees: 24,
        curSec: 3600,
        todaySec: 7200,
        totalSec: 24 * 7200 + 3600,
        isPremium: 1,
        premiumExp: futureExpiry,
        avatar: { ...DEFAULT_AVATAR, beard: 'trimmed', glasses: 'round_gold', top: 'sweater_knit' },
        challenge: 1,
      },
      {
        role: 'parent',
        name: 'احمد محمد علي (ولي أمر)',
        phone: '01098765432',
        email: 'parent@yallanezakr.eg',
        gov: 'الجيزة - 6 أكتوبر',
        school: '',
        track: 'engineering',
        gender: 'ولد',
        parentPhone: '',
        ref: '',
        streak: 0,
        streakProt: 0,
        coins: 0,
        water: 0,
        trees: 0,
        curSec: 0,
        todaySec: 0,
        totalSec: 0,
        isPremium: 0,
        premiumExp: null,
        avatar: { ...DEFAULT_AVATAR },
        challenge: 0,
      },
      {
        role: 'advertiser',
        name: 'مؤسسة النور التعليمية',
        phone: '01055667788',
        email: 'ads@alnour.eg',
        gov: 'القاهرة - مدينة نصر',
        school: '',
        track: 'business',
        gender: 'ولد',
        parentPhone: '',
        ref: '',
        streak: 0,
        streakProt: 0,
        coins: 0,
        water: 0,
        trees: 0,
        curSec: 0,
        todaySec: 0,
        totalSec: 0,
        isPremium: 0,
        premiumExp: null,
        avatar: { ...DEFAULT_AVATAR },
        challenge: 0,
      },
      {
        role: 'student',
        name: 'سلمى طارق ابراهيم حسن',
        phone: '01122334455',
        email: 'salma@yallanezakr.eg',
        gov: 'القاهرة - المعادي',
        school: 'مدرسة المعادي بكالوريا',
        track: 'medicine',
        gender: 'بنت',
        parentPhone: '01199887766',
        ref: 'YNSALMA',
        streak: 19,
        streakProt: 2,
        coins: 1280,
        water: 6,
        trees: 21,
        curSec: 5800,
        todaySec: 7200,
        totalSec: 21 * 7200 + 5800,
        isPremium: 1,
        premiumExp: futureExpiry,
        avatar: { ...DEFAULT_AVATAR, hairStyle: 'hijab', top: 'varsity_pro', glasses: 'round_gold' },
        challenge: 1,
      },
      {
        role: 'student',
        name: 'يوسف خالد مصطفى عمر',
        phone: '01233445566',
        email: 'youssef@yallanezakr.eg',
        gov: 'الإسكندرية - سموحة',
        school: 'مدرسة سموحة بكالوريا',
        track: 'engineering',
        gender: 'ولد',
        parentPhone: '01299887766',
        ref: 'YNYOUF',
        streak: 16,
        streakProt: 2,
        coins: 1060,
        water: 4,
        trees: 18,
        curSec: 3200,
        todaySec: 6000,
        totalSec: 18 * 7200 + 3200,
        isPremium: 1,
        premiumExp: futureExpiry,
        avatar: { ...DEFAULT_AVATAR, hairStyle: 'curly', top: 'hoodie_orange', beard: 'stubble' },
        challenge: 1,
      },
      {
        role: 'student',
        name: 'مريم وليد سعيد حسن',
        phone: '01066778899',
        email: 'mariam@yallanezakr.eg',
        gov: 'الدقهلية - المنصورة',
        school: 'المنصورة فنون وآداب',
        track: 'literature',
        gender: 'بنت',
        parentPhone: '01077665544',
        ref: 'YNMARY',
        streak: 11,
        streakProt: 0,
        coins: 390,
        water: 3,
        trees: 13,
        curSec: 3000,
        todaySec: 4200,
        totalSec: 13 * 7200 + 3000,
        isPremium: 0,
        premiumExp: null,
        avatar: { ...DEFAULT_AVATAR, hairStyle: 'long_wave', top: 'tee_sage', glasses: 'rimmed' },
        challenge: 1,
      },
      {
        role: 'student',
        name: 'عمر شريف عادل كمال',
        phone: '01544556677',
        email: 'omar@yallanezakr.eg',
        gov: 'الشرقية - الزقازيق',
        school: 'الزقازيق بكالوريا',
        track: 'business',
        gender: 'ولد',
        parentPhone: '01588776655',
        ref: 'YNOMAR',
        streak: 9,
        streakProt: 2,
        coins: 620,
        water: 3,
        trees: 11,
        curSec: 2500,
        todaySec: 5400,
        totalSec: 11 * 7200 + 2500,
        isPremium: 1,
        premiumExp: futureExpiry,
        avatar: { ...DEFAULT_AVATAR, hairStyle: 'spiky', hat: 'beanie_orange' },
        challenge: 1,
      },
      {
        role: 'student',
        name: 'نور محمد سمير فؤاد',
        phone: '01155667788',
        email: 'nour@yallanezakr.eg',
        gov: 'الغربية - طنطا',
        school: 'طنطا علوم حياة',
        track: 'medicine',
        gender: 'بنت',
        parentPhone: '01144332211',
        ref: 'YNNOUR',
        streak: 8,
        streakProt: 0,
        coins: 270,
        water: 2,
        trees: 9,
        curSec: 1800,
        todaySec: 3600,
        totalSec: 9 * 7200 + 1800,
        isPremium: 0,
        premiumExp: null,
        avatar: { ...DEFAULT_AVATAR, hairStyle: 'bun', top: 'sweater_knit' },
        challenge: 1,
      },
    ];

    const insUser = db.prepare(`
      INSERT INTO users (
        role, name, phone, email, password_hash, governorate, school, grade, track, elective_subject, section, gender,
        parent_phone, referral_code, streak_days, streak_protections, coins, water_drops, trees_completed,
        current_tree_seconds, today_focus_seconds, total_focus_seconds, is_premium, premium_expires_at,
        avatar_json, unlocked_items_json, daily_challenge_joined
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const u of demoUsers) {
      const defElec = u.track === 'engineering' ? 'البرمجة - Programming' : resolveStudentElective(u.track, '').name;
      insUser.run(
        u.role, u.name, u.phone, u.email, pwHash, u.gov, u.school,
        BACCALAUREATE_GRADE, u.track, defElec, TRACKS[u.track].nameAr, u.gender,
        u.parentPhone, u.ref, u.streak, u.streakProt, u.coins, u.water, u.trees,
        u.curSec, u.todaySec, u.totalSec, u.isPremium, u.premiumExp,
        JSON.stringify(u.avatar),
        JSON.stringify(['tee_cream', 'tee_sage', 'hoodie_forest', 'chinos_beige', 'sneakers_white']),
        u.challenge
      );
    }

    // Sayed settings & welcome message for student id=1
    db.prepare('INSERT INTO sayed_settings (user_id, custom_name, avatar_style, personality_style) VALUES (1, ?, ?, ?)').run(
      'سيد', 'egyptian_cap', 'funny'
    );
    db.prepare('INSERT INTO sayed_messages (user_id, sender, content) VALUES (1, ?, ?)').run(
      'sayed',
      'أهلاً يا عبدالرحمن في تانية بكالوريا — شعبة هندسة وبرمجة! معاك الـ 4 مواد بتوعك: التاريخ، الانجليزي، العربي، والبرمجة. اختار نظام الـ 5 ساعات بدون كاميرا + امتحان قوي، أو ساعتين بالكاميرا + امتحان خفيف وابدأ!'
    );
    db.prepare('INSERT INTO sayed_reminders (user_id, title, time_str) VALUES (1, ?, ?)').run(
      'مراجعة التاريخ + حل 10 مسائل برمجة', '19:30'
    );

    // Seed clean structured Tasks for student id=1 (Engineering & Programming, Programming elective)
    const insTask = db.prepare('INSERT INTO tasks (user_id, title, subject, estimated_minutes, priority, completed) VALUES (?, ?, ?, ?, ?, ?)');
    for (const t of getStarterTasksForStudent('engineering', 'البرمجة - Programming')) {
      insTask.run(1, t.title, t.subject, t.estimated_minutes, t.priority, 0);
    }

    // Seed 7 days focus logs for student id=1
    const insLog = db.prepare('INSERT INTO focus_logs (user_id, study_date, seconds_logged, subject) VALUES (?, ?, ?, ?)');
    const now = new Date();
    const dailySeconds = [7200, 10800, 7200, 14400, 9000, 10800, 5400];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      insLog.run(1, d.toISOString().slice(0, 10), dailySeconds[6 - i], 'مذاكرة بكالوريا');
    }

    // Seed Public Group Chat across all 4 tracks
    const insChat = db.prepare('INSERT INTO community_messages (user_id, message, shared_tree_stage) VALUES (?, ?, ?)');
    insChat.run(5, 'خلصت ساعتين أحياء طبية بالكاميرا وعديت الامتحان الخفيف! شجرتي الذهبية رقم 21 نورت المزرعة!', 'شجرة كاملة');
    insChat.run(6, 'حاسس بفرق كبير في نظام الـ 5 ساعات بدون كاميرا مع امتحان الهندسة الصعب — التاج الذهبي بيضاعف النقط!', null);
    insChat.run(1, 'أنا عندي 15 شجرة في شعبة هندسة وبرمجة، وشجرتي رقم 16 في مرحلة شجرة كبيرة!', 'شجرة كبيرة');
    insChat.run(7, 'مين في شعبة أدب وفنون جميلة خلص ملخص تاريخ الفن والعمارة النهاردة؟', null);
    insChat.run(8, 'شعبة إدارة أعمال جامدة! خلصت تحليل الميزانية العمومية وكسبت نقط مضاعفة بالبريميوم.', 'شجرة كاملة');

    // Seed Shalla
    db.prepare('INSERT INTO shalla (name, invite_code, creator_id) VALUES (?, ?, 1)').run('شلة أوائل البكالوريا', 'BAC2026', 1);
    db.prepare('INSERT INTO shalla_members (shalla_id, user_id) VALUES (1, 1), (1, 5), (1, 6)').run();

    // Seed Notifications
    db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (NULL, ?, ?)').run(
      'تحدي البكالوريا اليومي',
      'اختار وضع الـ 5 ساعات بدون كاميرا أو الساعتين بالكاميرا واكسب شجرة جديدة النهاردة!'
    );

    // Seed 1 pending Vodafone Cash request so Admin Panel immediately displays the review queue
    const sampleSvg =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220"><rect width="420" height="220" rx="16" fill="#FEF2F2"/><rect x="20" y="20" width="380" height="180" rx="12" fill="#FFFDF8" stroke="#DC2626" stroke-width="2"/><text x="210" y="65" text-anchor="middle" font-size="20" font-weight="bold" fill="#DC2626">Vodafone Cash Receipt</text><text x="210" y="105" text-anchor="middle" font-size="18" font-weight="bold" fill="#0F2B46">300.00 EGP · Yalla Nzaker Premium</text><text x="210" y="145" text-anchor="middle" font-size="14" fill="#536475">From: 01155667788 · Ref #VF902184</text><text x="210" y="175" text-anchor="middle" font-size="12" fill="#536475">30 Days Subscription</text></svg>`
      );
    db.prepare(
      'INSERT INTO premium_requests (user_id, sender_phone, amount_egp, notes, screenshot_base64, status) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(9, '01155667788', 300, 'تحويل فودافون كاش — نور محمد (طب وعلوم حياة)', sampleSvg, 'pending');
  }

  // Ensure Summaries, Books, and Shorts exist for ALL 4 Baccalaureate tracks using ONLY the valid 4-subject system
  const summaryCount = (db.prepare('SELECT COUNT(*) as c FROM summaries').get() as { c: number }).c;
  const hasAllTracksSummaries =
    summaryCount >= 8 &&
    (db.prepare('SELECT COUNT(DISTINCT track) as c FROM summaries').get() as { c: number }).c >= 4;

  if (!hasAllTracksSummaries) {
    db.exec('DELETE FROM summaries');
    const insSum = db.prepare(`
      INSERT INTO summaries (track, title, subject, lesson, teacher_name, price_points, downloads, rating, summary_text, video_summary_script, audio_script, flashcards_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insSum.run(
      'engineering',
      'ملخص الخوارزميات والبحث الثنائي Binary Search',
      'البرمجة - Programming',
      'التعقيد الزمني Big-O وهياكل البيانات',
      'م. طارق المنصور',
      0,
      1940,
      4.9,
      'البحث الخطي تعقيده O(n)، بينما البحث الثنائي Binary Search على مصفوفة مرتبة تعقيده O(log n). المكدس Stack يعتمد LIFO والطابور Queue يعتمد FIFO.',
      'شرح سريع لأهم خوارزميات البحث وهياكل البيانات باللغة العربية والمصرية.',
      'ملخص صوتي لمادة البرمجة شعبة هندسة وبرمجة.',
      JSON.stringify([
        { q: 'ما التعقيد الزمني للبحث الثنائي Binary Search؟', a: 'O(log n)' },
        { q: 'على أي مبدأ يعمل المكدس Stack؟', a: 'LIFO — آخر عنصر يدخل يخرج أولاً' },
      ])
    );
    insSum.run(
      'engineering',
      'ملخص المعايرة الحمضية والقاعدية والكيمياء العضوية',
      'الكيمياء - Chemistry',
      'حساب pH ونقطة التكافؤ والاسترة',
      'د. هناء الزيني',
      0,
      1680,
      4.9,
      'عند نقطة التكافؤ Ca·Va = Cb·VbE. وتفاعل حمض كربوكسيلي مع كحول ينتج إستر وماء في وسط حمضي.',
      'شرح خطوات مسائل المعايرة والاسترة بأسهل طريقة.',
      'ملخص صوتي لمادة الكيمياء شعبة هندسة وبرمجة.',
      JSON.stringify([
        { q: 'متى يهيمن الشكل القاعدي A⁻؟', a: 'عندما يكون pH > pKa' },
        { q: 'ما ناتج تفاعل الاسترة؟', a: 'إستر + ماء' },
      ])
    );
    insSum.run(
      'medicine',
      'ملخص الدوائر الكهربائية RC وقوانين نيوتن',
      'الفيزياء - Physics',
      'ثابت الزمن τ = R·C وقوانين الحركة',
      'د. أحمد الديب',
      0,
      1820,
      4.9,
      'في شحن المكثف uC(t) = E(1 - e^(-t/τ)) حيث τ = R·C. والقانون الثاني لنيوتن: ΣF = m·a.',
      'ملخص مركز لأهم قوانين الكهرباء والميكانيك في الفيزياء.',
      'ملخص صوتي لمادة الفيزياء شعبة طب وعلوم حياة.',
      JSON.stringify([
        { q: 'ما قيمة ثابت الزمن τ لثنائي القطب RC؟', a: 'τ = R · C' },
        { q: 'ما علاقة سرعة الموجة بالطول الموجي والتردد؟', a: 'v = λ · f' },
      ])
    );
    insSum.run(
      'medicine',
      'الخلاصة في النهايات واللوغاريتم والاحتمالات',
      'الرياضيات - Math',
      'الدوال الأسية واللوغاريتمية والاحتمالات الشرطية',
      'أ. كريم محمود',
      0,
      1510,
      4.8,
      'مشتقة ln(u) هي u\'/u، ومشتقة e^u هي u\'·e^u. الاحتمال الشرطي P_A(B) = P(A∩B) / P(A).',
      'مراجعة سريعة لقواعد الاشتقاق والاحتمالات.',
      'ملخص صوتي لمادة الرياضيات شعبة طب وعلوم حياة.',
      JSON.stringify([
        { q: 'ما مشتقة ln(x²+1)؟', a: '2x / (x²+1)' },
        { q: 'ما صيغة الاحتمال الشرطي P_A(B)؟', a: 'P(A ∩ B) / P(A)' },
      ])
    );
    insSum.run(
      'literature',
      'ملخص نظريات التعلم والذكاء المتعدد',
      'علم النفس - Psychology',
      'التعلم بالاستبصار والذاكرة والانتباه',
      'د. حسام زهران',
      0,
      1390,
      4.9,
      'التعلم بالاستبصار عند كوهلر يعتمد على الإدراك الكلي للموقف، والذكاءات المتعددة لجاردنر تؤكد تنوع قدرات الإنسان.',
      'تبسيط نظريات التعلم ومراحل الذاكرة.',
      'ملخص صوتي لعلم النفس شعبة أدب وفنون جميلة.',
      JSON.stringify([
        { q: 'من صاحب نظرية الذكاءات المتعددة؟', a: 'هوارد جاردنر' },
        { q: 'ما مراحل الذاكرة؟', a: 'الانتباه والترميز والتخزين والاسترجاع' },
      ])
    );
    insSum.run(
      'literature',
      'قواعد ومواقف اللغة الثانية (ألماني / فرنسي / إيطالي)',
      'اللغة الثانية (ألماني / فرنسي / إيطالي) - Second Language',
      'الروابط المنطقية وكتابة البريد الإلكتروني',
      'أ. سلمى البحيري',
      0,
      1150,
      4.8,
      'تغطية أهم الروابط المنطقية في الفرنسية والألمانية والإيطالية مع نماذج جاهزة لأسئلة المواقف والبريد.',
      'مراجعة سريعة لأهم قواعد اللغة الثانية.',
      'ملخص صوتي للغة الثانية شعبة أدب وفنون جميلة.',
      JSON.stringify([
        { q: 'أين يقع الفعل المصرف في الجملة الخبرية الألمانية؟', a: 'في المركز الثاني' },
        { q: 'ما الرابط الفرنسي الدال على السبب؟', a: 'Parce que / Car' },
      ])
    );
    insSum.run(
      'business',
      'توازن السوق والمرونة السعرية والتضخم',
      'الاقتصاد - Economics',
      'العرض والطلب والسياسة النقدية',
      'د. رانيا فؤاد',
      0,
      1620,
      4.9,
      'يتوازن السوق عند تقاطع العرض والطلب. ورفع سعر الفائدة يحد من السيولة والتضخم.',
      'شرح مبسط لتوازن السوق والمرونة والسياسة النقدية.',
      'ملخص صوتي للاقتصاد شعبة إدارة أعمال.',
      JSON.stringify([
        { q: 'متى يكون الطلب مرناً سعرياً؟', a: 'عندما يكون |Ed| > 1' },
        { q: 'ما أثر رفع الفائدة على التضخم؟', a: 'كبح التضخم وتقليل السيولة' },
      ])
    );
    insSum.run(
      'business',
      'الارتباط لبيرسون ومعادلة الانحدار الخطي',
      'الإحصاء - Statistics',
      'تحليل الارتباط والتوزيع الطبيعي',
      'د. شريف علام',
      0,
      1410,
      4.8,
      'معامل الارتباط r ينحصر بين -1 و +1، وخط الانحدار يتنبأ بقيمة y بدلالة x.',
      'خطوات حساب معامل الارتباط والانحدار بدون أخطاء.',
      'ملخص صوتي للإحصاء شعبة إدارة أعمال.',
      JSON.stringify([
        { q: 'ماذا يعني r = -0.92؟', a: 'ارتباط عكسي قوي' },
        { q: 'ما مجموع احتمالات المتغير العشوائي؟', a: '1' },
      ])
    );
    // Fixed common summaries accessible across tracks
    insSum.run(
      'engineering',
      'الثورة الصناعية والحرب العالمية الثانية — خلاصة الوثائق',
      'التاريخ - History',
      'تاريخ العالم الحديث وتحليل الوثائق',
      'أ. نادية الشريف',
      0,
      1740,
      4.9,
      'بدأت الثورة الصناعية في بريطانيا، وأسفرت الحرب العالمية الثانية عن تأسيس الأمم المتحدة وبروز القطبية الثنائية.',
      'خريطة ذهنية للأحداث التاريخية الكبرى.',
      'ملخص صوتي للتاريخ.',
      JSON.stringify([{ q: 'متى تأسست الأمم المتحدة؟', a: '1945' }])
    );
  }

  const bookCount = (db.prepare('SELECT COUNT(*) as c FROM books').get() as { c: number }).c;
  const hasAllTracksBooks =
    bookCount >= 4 &&
    (db.prepare('SELECT COUNT(DISTINCT track) as c FROM books').get() as { c: number }).c >= 4;

  if (!hasAllTracksBooks) {
    db.exec('DELETE FROM books');
    const insBook = db.prepare('INSERT INTO books (track, title, subject, category, description) VALUES (?, ?, ?, ?, ?)');
    insBook.run('engineering', 'المرجع الشامل في البرمجة والخوارزميات Python & C++', 'البرمجة - Programming', 'كتاب الوزارة', 'تطبيقات ومسائل الخوارزميات وهياكل البيانات.');
    insBook.run('engineering', 'الدليل الكامل في الكيمياء التحليلية والعضوية', 'الكيمياء - Chemistry', 'كتاب خارجي', 'مسائل المعايرة وحساب pH والاسترة.');
    insBook.run('medicine', 'موسوعة الفيزياء الكهربائية والميكانيك', 'الفيزياء - Physics', 'كتاب الوزارة', 'دوائر RC والموجات وقوانين نيوتن.');
    insBook.run('medicine', 'المعاصر في الرياضيات والتحليل والاحتمالات', 'الرياضيات - Math', 'كتاب خارجي', 'مسائل متدرجة للدوال والتكامل والاحتمالات.');
    insBook.run('literature', 'المدخل إلى علم النفس ونظريات التعلم', 'علم النفس - Psychology', 'كتاب الوزارة', 'تطبيقات على الذكاءات المتعددة والذاكرة.');
    insBook.run('literature', 'أطلس اللغات الثانية (ألماني / فرنسي / إيطالي)', 'اللغة الثانية (ألماني / فرنسي / إيطالي) - Second Language', 'مرجع لغوي', 'قواعد ومواقف وموضوعات كتابة شاملة.');
    insBook.run('business', 'أصول الاقتصاد الكلي والجزئي والأسواق', 'الاقتصاد - Economics', 'كتاب الوزارة', 'دراسات السوق والمرونة والتضخم.');
    insBook.run('business', 'الوافي في الإحصاء والاحتمالات والانحدار', 'الإحصاء - Statistics', 'كتاب خارجي', 'مسائل محلولة على بيرسون والتوزيع الطبيعي.');
  }

  const shortsCount = (db.prepare('SELECT COUNT(*) as c FROM shorts').get() as { c: number }).c;
  const hasAllTracksShorts =
    shortsCount >= 4 &&
    (db.prepare('SELECT COUNT(DISTINCT track) as c FROM shorts').get() as { c: number }).c >= 4;

  if (!hasAllTracksShorts) {
    db.exec('DELETE FROM shorts');
    const insShort = db.prepare('INSERT INTO shorts (track, title, subject, creator_name, script, likes) VALUES (?, ?, ?, ?, ?, ?)');
    insShort.run('engineering', 'الفرق بين O(n) و O(log n) في 35 ثانية', 'البرمجة - Programming', 'م. طارق المنصور', 'لو بتدور في مليون اسم: البحث الخطي يلف مليون مرة، البحث الثنائي يخلصها في 20 خطوة بس!', 410);
    insShort.run('medicine', 'ثابت الزمن τ = R·C في 30 ثانية', 'الفيزياء - Physics', 'د. أحمد الديب', 'شحن المكثف يوصل 63% من قيمته العظمى عند اللحظة t = τ = R·C!', 380);
    insShort.run('literature', 'مراحل الذاكرة الأربعة في 30 ثانية', 'علم النفس - Psychology', 'د. حسام زهران', 'انتباه ثم ترميز ثم تخزين ثم استرجاع — كل ما تربط المعلومة بمعنى تتخزن أسرع!', 295);
    insShort.run('business', 'قراءة معامل بيرسون r في 25 ثانية', 'الإحصاء - Statistics', 'د. شريف علام', 'إشارة موجبة = طردي، سالبة = عكسي، وقربه من 1 معناه ارتباط قوي جداً!', 350);
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM courses').get() as { c: number }).c === 0) {
    db.prepare('INSERT INTO courses (teacher_id, teacher_name, title, subject, lesson_name, description) VALUES (2, ?, ?, ?, ?, ?)').run(
      'م. طارق المنصور', 'كورس البرمجة والخوارزميات الشامل', 'البرمجة - Programming', 'البحث الثنائي Big-O', 'شرح مبسط بالمسائل المتوقعة وامتحانات إلكترونية.'
    );
    db.prepare('INSERT INTO live_classes (teacher_id, teacher_name, title, subject, schedule_text) VALUES (2, ?, ?, ?, ?)').run(
      'أ. نادية الشريف', 'حصة لايف: مراجعة التاريخ والعربي بالخرائط الذهبية', 'التاريخ - History', 'النهاردة الساعة 8:00 مساءً'
    );
  }

  // Ad settings
  const defaultAds: Record<string, string> = {
    ads_enabled: 'true',
    placement: 'dashboard_bottom',
    banner_title: 'مكتبة النور — خصم 25% لطلاب الثاني بكالوريا',
    banner_subtitle: 'أفضل المراجع والملخصات للمواد الأساسية والاختيارية بتوصيل مجاني.',
    banner_cta: 'شوف العرض',
    adsense_code: '',
    admob_code: '',
    monetag_code: '',
    sponsor_banner_url: '',
    sponsor_link: '',
    impressions: '2450',
    clicks: '138',
    rewarded_views: '92',
    water_bottle_price: '20',
    water_jerrycan_price: '50',
    water_golden_price: '100',
  };
  const insAd = db.prepare('INSERT OR IGNORE INTO ad_settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultAds)) {
    insAd.run(k, v);
  }

  // Seed starter Flashcards (SM-2), Pomodoro history, Timetable & Notes using ONLY valid 4-subject names
  if ((db.prepare('SELECT COUNT(*) as c FROM flashcard_cards').get() as { c: number }).c === 0) {
    const insCard = db.prepare('INSERT INTO flashcard_cards (user_id, track, subject, front, back, hint) VALUES (?, ?, ?, ?, ?, ?)');
    insCard.run(1, 'engineering', 'التاريخ - History', 'في أي دولة بدأت الثورة الصناعية الأولى؟', 'بريطانيا في القرن الثامن عشر', 'الفحم والحديد');
    insCard.run(1, 'engineering', 'الانجليزي - English', 'Which connector expresses contrast?', 'Although / However', 'تستخدم للتعارض');
    insCard.run(1, 'engineering', 'العربي - Arabic', 'ما علامة رفع جمع المذكر السالم؟', 'الواو', 'مثال: المسلمون / المتفوقون');
    insCard.run(1, 'engineering', 'البرمجة - Programming', 'ما التعقيد الزمني لخوارزمية البحث الثنائي Binary Search؟', 'O(log n)', 'تقسيم المصفوفة للنصف كل خطوة');
    insCard.run(1, 'engineering', 'الكيمياء - Chemistry', 'عند أي حالة يهيمن الشكل القاعدي A⁻؟', 'عندما يكون pH > pKa', 'علاقة هندرسون');
    insCard.run(1, 'medicine', 'الفيزياء - Physics', 'ما قيمة ثابت الزمن τ لثنائي القطب RC؟', 'τ = R · C', 'المقاومة × السعة');
    insCard.run(1, 'medicine', 'الرياضيات - Math', 'ما مشتقة الدالة ln(u(x))؟', "u'(x) / u(x)", 'المشتقة على الدالة');
    insCard.run(1, 'literature', 'علم النفس - Psychology', 'من صاحب نظرية الذكاءات المتعددة؟', 'هوارد جاردنر', 'رفض فكرة الذكاء الواحد');
    insCard.run(1, 'business', 'الاقتصاد - Economics', 'متى يوصف الطلب بأنه مرن سعرياً؟', 'عندما يكون |Ed| > 1', 'تغير الكمية أكبر من السعر');
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM pomodoro_sessions').get() as { c: number }).c === 0) {
    const insPom = db.prepare('INSERT INTO pomodoro_sessions (user_id, subject, focus_minutes, break_minutes, completed, session_date) VALUES (?, ?, ?, ?, 1, ?)');
    const today = new Date();
    const counts = [2, 3, 2, 4, 3, 5, 4];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      for (let c = 0; c < counts[6 - i]; c++) {
        insPom.run(1, 'البرمجة - Programming', 25, 5, iso);
      }
    }
    db.prepare('UPDATE users SET pomodoros_today = 4, xp_weekly = 460 WHERE id = 1').run();
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM timetable_entries').get() as { c: number }).c === 0) {
    const insTt = db.prepare('INSERT INTO timetable_entries (user_id, day_of_week, time_slot, subject, room_or_note) VALUES (?, ?, ?, ?, ?)');
    insTt.run(1, 'السبت', '09:00 - 11:00', 'البرمجة - Programming', 'تطبيقات Python و Binary Search');
    insTt.run(1, 'الأحد', '16:00 - 18:00', 'التاريخ - History', 'الثورة الصناعية والحرب العالمية الثانية');
    insTt.run(1, 'الاثنين', '18:00 - 19:30', 'الانجليزي - English', 'Reported Speech & Essay Writing');
    insTt.run(1, 'الأربعاء', '17:00 - 19:00', 'العربي - Arabic', 'المدارس الشعرية والإعراب');
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM user_notes').get() as { c: number }).c === 0) {
    db.prepare('INSERT INTO user_notes (user_id, track, template_type, title, subject, content, exam_date) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      1, 'engineering', 'formula_sheet', 'ملخص خوارزميات البحث وهياكل البيانات', 'البرمجة - Programming',
      '• البحث الخطي: O(n)\n• البحث الثنائي Binary Search: O(log n) ويتطلب مصفوفة مرتبة\n• Stack: LIFO | Queue: FIFO.',
      '2027-06-15'
    );
  }

  if ((db.prepare('SELECT COUNT(*) as c FROM curriculum_progress').get() as { c: number }).c === 0) {
    const insProg = db.prepare('INSERT OR IGNORE INTO curriculum_progress (user_id, track, subject_name, lesson_id, mastery_pct, completed, weak_flag) VALUES (?, ?, ?, ?, ?, ?, ?)');
    insProg.run(1, 'engineering', 'التاريخ - History', 'fixed-history-1', 85, 1, 0);
    insProg.run(1, 'engineering', 'الانجليزي - English', 'fixed-english-1', 70, 1, 0);
    insProg.run(1, 'engineering', 'العربي - Arabic', 'fixed-arabic-1', 42, 0, 1);
    insProg.run(1, 'engineering', 'البرمجة - Programming', 'elec-programming-1', 90, 1, 0);
  }
  if ((db.prepare('SELECT COUNT(*) as c FROM tasks').get() as { c: number }).c === 0) {
    const insTask = db.prepare('INSERT INTO tasks (user_id, title, subject, estimated_minutes, priority, completed) VALUES (?, ?, ?, ?, ?, ?)');
    for (const t of getStarterTasksForStudent('engineering', 'البرمجة - Programming')) {
      insTask.run(1, t.title, t.subject, t.estimated_minutes, t.priority, 0);
    }
  }

  // Platform settings defaults
  const defaultPlatform: Record<string, string> = {
    site_name: 'يلا نذاكر',
    logo_url: '/logo.jpg',
    primary_color: '#10B981',
    accent_color: '#6366F1',
    success_color: '#10B981',
    danger_color: '#EF4444',
    canvas_color: '#0B1120',
    maintenance_mode: 'false',
    maintenance_message: 'المنصة في وضع الصيانة المؤقت للتطوير والتحديث — سنعود خلال دقائق.',
    announcement_banner: '',
    monthly_prize_banner: 'جائزة الشهر الكبرى: تابلت ومكافآت مالية لأعلى 3 أبطال في لوحة شرف الجمهورية!',
    apk_download_url: '',
  };
  const insPlat = db.prepare('INSERT OR IGNORE INTO platform_settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultPlatform)) {
    insPlat.run(k, v);
  }

  // Seed structured CMS lessons for God Mode curriculum manager
  if ((db.prepare('SELECT COUNT(*) as c FROM content_lessons').get() as { c: number }).c === 0) {
    const insLesson = db.prepare(`
      INSERT INTO content_lessons (track, subject, unit_title, title, description, video_url, pdf_url, notes_text, teacher_id, teacher_name, sort_order, is_free, price_points)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insLesson.run(
      'engineering',
      'البرمجة - Programming',
      'الوحدة الأولى: الخوارزميات وهياكل البيانات',
      'تحليل التعقيد الزمني Big-O والبحث الثنائي',
      'شرح عملي للفرق بين البحث الخطي O(n) والبحث الثنائي O(log n) مع أمثلة Python.',
      'https://www.youtube.com/watch?v=Mo4vesaut8g',
      'https://yallanzaker.eg/pdfs/binary-search.pdf',
      'يشترط في البحث الثنائي أن تكون المصفوفة مرتبة تصاعدياً أو تنازلياً.',
      2,
      'أ. كريم محمود حسن',
      1,
      1,
      0
    );
    insLesson.run(
      'engineering',
      'الكيمياء - Chemistry',
      'الوحدة الثانية: الاتزان الكيميائي والأحماض',
      'حسابات pH والمعايرة الحجمية',
      'ملخص قوانين التركيز والمولارية وحساب نقطة التعادل في المعايرة.',
      'https://www.youtube.com/watch?v=LS67vS10O5Y',
      'https://yallanzaker.eg/pdfs/titration-notes.pdf',
      'عند نقطة التعادل: (Ma × Va) / na = (Mb × Vb) / nb.',
      2,
      'أ. كريم محمود حسن',
      2,
      0,
      50
    );
    insLesson.run(
      'medicine',
      'الفيزياء - Physics',
      'الوحدة الأولى: الكهرباء والمكثفات',
      'شحن وتفريغ المكثف وثابت الزمن RC',
      'دراسة منحنى التوتر الكهربائي وحساب الطاقة المخزنة في المكثف.',
      'https://www.youtube.com/watch?v=X4EUwTwZ110',
      '',
      'ثابت الزمن τ = R × C ويبلغ الشحن 63% عند اللحظة t = τ.',
      2,
      'أ. كريم محمود حسن',
      3,
      1,
      0
    );
    insLesson.run(
      'all',
      'التاريخ - History',
      'الوحدة الأولى: التاريخ الحديث',
      'الثورة الصناعية والتحولات العالمية',
      'أسباب قيام الثورة الصناعية في بريطانيا وتأثيرها على الخريطة الدولية.',
      '',
      '',
      'تحليل الوثائق التاريخية يبدأ بتحديد الإطار الزماني والمكاني للوثيقة.',
      2,
      'أ. نادية الشريف',
      4,
      1,
      0
    );
  }

  // Seed starter exams, question banks, and sample attempts
  if ((db.prepare('SELECT COUNT(*) as c FROM exams').get() as { c: number }).c === 0) {
    const ex1 = db.prepare(
      'INSERT INTO exams (title, track, subject, duration_minutes, is_published, is_free, price_points) VALUES (?, ?, ?, ?, 1, 1, 0)'
    ).run('اختبار الخوارزميات والبحث الثنائي — نموذج 1', 'engineering', 'البرمجة - Programming', 20).lastInsertRowid as number;

    const insQ = db.prepare(
      'INSERT INTO exam_questions (exam_id, question_text, options_json, correct_index, explanation, points, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)'
    );
    insQ.run(
      ex1,
      'ما هو التعقيد الزمني لخوارزمية البحث الثنائي Binary Search في أسوأ الحالات؟',
      JSON.stringify(['O(n)', 'O(log n)', 'O(n^2)', 'O(1)']),
      1,
      'لأن نطاق البحث ينقسم إلى النصف في كل خطوة.',
      1
    );
    insQ.run(
      ex1,
      'أي بنية بيانات تعمل بمبدأ LIFO (الأخير دخولاً هو الأول خروجاً)؟',
      JSON.stringify(['Queue', 'Stack', 'Linked List', 'Binary Tree']),
      1,
      'المكدس Stack يعتمد على مبدأ LIFO.',
      2
    );

    const ex2 = db.prepare(
      'INSERT INTO exams (title, track, subject, duration_minutes, is_published, is_free, price_points) VALUES (?, ?, ?, ?, 1, 1, 0)'
    ).run('امتحان التاريخ الحديث الشامل', 'all', 'التاريخ - History', 25).lastInsertRowid as number;
    insQ.run(
      ex2,
      'في أي دولة انطلقت الثورة الصناعية الأولى في القرن الثامن عشر؟',
      JSON.stringify(['فرنسا', 'بريطانيا', 'ألمانيا', 'إيطاليا']),
      1,
      'بدأت الثورة الصناعية الأولى في بريطانيا بفضل الفحم والحديد والأسطول التجاري.',
      1
    );
    insQ.run(
      ex2,
      'متى تأسست هيئة الأمم المتحدة؟',
      JSON.stringify(['1919', '1939', '1945', '1956']),
      2,
      'تأسست الأمم المتحدة عام 1945 عقب نهاية الحرب العالمية الثانية.',
      2
    );

    db.prepare(
      'INSERT INTO exam_attempts (exam_id, user_id, score, total, percentage, answers_json, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(ex1, 1, 2, 2, 100, JSON.stringify({ 0: 1, 1: 1 }), 'submitted');
    db.prepare(
      'INSERT INTO exam_attempts (exam_id, user_id, score, total, percentage, answers_json, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(ex2, 1, 1, 2, 50, JSON.stringify({ 0: 1, 1: 0 }), 'submitted');
  }

  // Seed starter voucher codes
  if ((db.prepare('SELECT COUNT(*) as c FROM voucher_codes').get() as { c: number }).c === 0) {
    const insV = db.prepare(
      'INSERT INTO voucher_codes (code, reward_type, value_amount, target_ref, max_uses, used_count, is_active) VALUES (?, ?, ?, ?, ?, 0, 1)'
    );
    insV.run('YN-GOLD-30D', 'premium_days', 30, 'باقة البريميوم الذهبية', 25);
    insV.run('YN-COIN-250', 'coins', 250, 'شحن 250 نقطة', 50);
  }

  // Seed initial audit log if empty
  if ((db.prepare('SELECT COUNT(*) as c FROM audit_logs').get() as { c: number }).c === 0) {
    db.prepare(
      'INSERT INTO audit_logs (actor_id, actor_name, action, target_type, target_id, details) VALUES (NULL, ?, ?, ?, ?, ?)'
    ).run('النظام', 'تأسيس قاعدة البيانات', 'system', '0', 'تم تجهيز جداول الإدارة المطلقة (God Mode) وبنك الامتحانات والأكواد.');
  }

  // Seed Free Open-Access PDF Library ("كتابك وملخصه")
  if ((db.prepare('SELECT COUNT(*) as c FROM library_posts').get() as { c: number }).c === 0) {
    const insLib = db.prepare(`
      INSERT INTO library_posts (title, track, subject, category, author_name, description, file_url, content_preview, downloads, pages_count, year_tag, is_free)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insLib.run(
      'كتاب الوزارة الرسمي — الفيزياء الكهربية والميكانيك (تانية بكالوريا 2026/2027)',
      'medicine',
      'الفيزياء - Physics',
      'كتاب وزارة',
      'وزارة التربية والتعليم',
      'النسخة الرسمية الكاملة لمنهج الفيزياء: دوائر التيار المتردد والمستمر RC و RL والموجات الميكانيكية.',
      'https://moe.gov.eg/media/physics-bac2.pdf',
      'الفصل الأول: ثنائي القطب RC و RL\n• ثابت الزمن τ = R · C ويقاس بالثانية.\n• عند شحن المكثف uC(t) = E(1 - e^(-t/τ)) وعند t = τ تصل الشحنة إلى 63.2%.\n• الطاقة المخزنة في المكثف E_c = 1/2 C · uC^2.',
      3420,
      184,
      '2026 / 2027'
    );
    insLib.run(
      'كتاب الامتحان والوافي الشامل — البرمجة والخوارزميات Python & C++',
      'engineering',
      'البرمجة - Programming',
      'كتاب خارجي',
      'م. طارق المنصور',
      'أقوى شرح وتدريبات متدرجة على تحليل التعقيد Big-O والبحث الثنائي والترتيب وهياكل البيانات.',
      'https://yallanezaker.com/library/programming-2027.pdf',
      'الوحدة الأولى: التعقيد الزمني وهياكل البيانات\n• البحث الخطي O(n) والبحث الثنائي Binary Search O(log n) على مصفوفة مرتبة.\n• المكدس Stack يعمل بنظام LIFO (push/pop) والطابور Queue يعمل بنظام FIFO.\n• الاستدعاء الذاتي Recursion يحتاج دائماً Base Case لمنع Stack Overflow.',
      2890,
      142,
      '2026 / 2027'
    );
    insLib.run(
      'ملخص كبسولة القوانين — الكيمياء العضوية والمعايرة الحجمية',
      'engineering',
      'الكيمياء - Chemistry',
      'ملخص',
      'د. هناء الزيني',
      'ملخص مركز في 18 صفحة يجمع كل معادلات المعايرة وحساب pH وتفاعلات الأسترة والمردود الكيميائي.',
      'https://yallanezaker.com/library/chemistry-capsule.pdf',
      'قوانين المعايرة الحجمية:\n• عند التكافؤ: n(H3O+)/a = n(OH-)/b أو Ca·Va = Cb·VbE.\n• علاقة هندرسون: pH = pKa + log([A-]/[AH]).\n• تفاعل الأسترة: حمض كربوكسيلي + كحول ⇌ إستر + ماء (تفاعل بطيء وعكسي).',
      2140,
      18,
      '2026 / 2027'
    );
    insLib.run(
      'مراجعة ليلة الامتحان — اللغة العربية (النحو والبلاغة والمدارس الشعرية)',
      'all',
      'العربي - Arabic',
      'مراجعة مدرس',
      'أ. مصطفى الهواري',
      'أهم تريكات الإعراب والنحو وأسئلة البلاغة المتوقعة ونماذج تحليل النصوص الشعرية للثاني بكالوريا.',
      'https://yallanezaker.com/library/arabic-final-rev.pdf',
      'أهم قواعد النحو والبلاغة:\n• المدارس الرومانسية (الديوان، أبولو، المهاجر) تتميز بالوحدة العضوية والذاتية.\n• الاستعارة المكنية: حذف المشبه به مع الإبقاء على صفة من لوازمه.\n• جمع المذكر السالم يُرفع بالواو ويُنصب ويُجر بالياء.',
      4180,
      36,
      '2026 / 2027'
    );
    insLib.run(
      'ملخص التاريخ الحديث وتحليل الوثائق — الثورة الصناعية والحرب العالمية الثانية',
      'all',
      'التاريخ - History',
      'ملخص',
      'أ. نادية الشريف',
      'خط زمني متكامل وخرائط ذهنية ومنهجية مضمونة لحل سؤال الوثيقة التاريخية بالدرجة النهائية.',
      'https://yallanezaker.com/library/history-docs.pdf',
      'منهجية تحليل الوثيقة التاريخية:\n1) الإطار الزمني والمكاني.\n2) التعريف بصاحب الوثيقة ونوعها.\n3) الفكرة العامة والأفكار الفرعية.\n4) الاستنتاج التاريخي المدعوم بأدلة النص.',
      1950,
      28,
      '2026 / 2027'
    );
    insLib.run(
      'كراسة القواعد والمقال — اللغة الإنجليزية (Reported Speech & Essay)',
      'all',
      'الانجليزي - English',
      'مراجعة مدرس',
      'Mr. Karim Nabil',
      'ملزمة تفاعلية شاملة لأزمنة Reported Speech و Passive Voice وأسلوب كتابة المقال الإقناعي.',
      'https://yallanezaker.com/library/english-grammar.pdf',
      'English Key Grammar:\n• Reported Speech shifts tenses one step back when reporting verb is in the past.\n• Contrast Connectors: Although + Clause | Despite / In spite of + Noun/V-ing.\n• Essay Structure: Hook -> Thesis Statement -> Topic Sentences -> Evidence -> Conclusion.',
      2670,
      32,
      '2026 / 2027'
    );
    insLib.run(
      'الخلاصة في الاقتصاد والإحصاء — توازن السوق ومعامل بيرسون',
      'business',
      'الاقتصاد - Economics',
      'ملخص',
      'د. رانيا فؤاد',
      'شرح مبسط لقوانين المرونة السعرية والتضخم والسياسة النقدية والانحدار الخطي مع مسائل محلولة.',
      'https://yallanezaker.com/library/business-summary.pdf',
      'نقاط أساسية في الاقتصاد والإحصاء:\n• الطلب المرن: |Ed| > 1، وغير المرن: |Ed| < 1.\n• رفع سعر الفائدة يقلل السيولة ويكبح التضخم.\n• معامل ارتباط بيرسون r يقع دائماً بين -1 و +1.',
      1520,
      24,
      '2026 / 2027'
    );
    insLib.run(
      'الموسوعة التفاعلية في علم النفس ونظريات التعلم والذكاءات المتعددة',
      'literature',
      'علم النفس - Psychology',
      'كتاب خارجي',
      'د. حسام زهران',
      'مقارنات واضحة بين بافلوف وثورندايك وسكينر وكوهلر ونظرية الذكاءات المتعددة لجاردنر.',
      'https://yallanezaker.com/library/psychology-guide.pdf',
      'ملخص نظريات التعلم:\n• الاشتراط الكلاسيكي (بافلوف): ربط المثير الشرطي بالطبيعي.\n• المحاولة والخطأ (ثورندايك): قانون الأثر والتمرين.\n• الاستبصار (كوهلر/الجشطالت): الفهم المفاجئ الكلي للموقف.',
      1380,
      44,
      '2026 / 2027'
    );
  }

  // Seed Layer 2: Video Summaries Hub ("فيديو ملخص")
  if ((db.prepare('SELECT COUNT(*) as c FROM video_summaries').get() as { c: number }).c === 0) {
    const insVid = db.prepare(`
      INSERT INTO video_summaries (title, track, subject, teacher_name, duration_label, video_url, thumbnail_url, notes_markdown, quiz_json, views)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insVid.run(
      'ملخص الخوارزميات والبحث الثنائي Big-O في 12 دقيقة',
      'engineering',
      'البرمجة - Programming',
      'م. طارق المنصور',
      '12:15',
      'https://www.youtube.com/embed/Mo4vesaut8g',
      '',
      '### أهم نقاط الدرس:\n- **البحث الخطي (Linear Search):** يمر على العناصر بالترتيب، تعقيده $O(n)$.\n- **البحث الثنائي (Binary Search):** يقسم المصفوفة المرتبة لنصفين في كل خطوة، تعقيده $O(\\log_2 n)$.\n- **هياكل البيانات:** Stack = LIFO | Queue = FIFO.',
      JSON.stringify([
        { question: 'ما شرط تطبيق البحث الثنائي Binary Search؟', options: ['أن تكون المصفوفة مرتبة', 'أن يكون طولها زوجياً', 'أن تحتوي أرقاماً سالبة', 'لا يوجد شروط'], correctIndex: 0, explanation: 'البحث الثنائي يعتمد على مقارنة العنصر بالمنتصف وتحديد النصف الصحيح، وهذا يتطلب ترتيب المصفوفة.' },
        { question: 'ما التعقيد الزمني للبحث الثنائي في أسوأ الحالات؟', options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], correctIndex: 1, explanation: 'كل خطوة تقلص حجم البحث إلى النصف، لذا عدد الخطوات هو log2(n).' },
        { question: 'أي هيكل بيانات يعمل بمبدأ LIFO؟', options: ['Queue', 'Stack', 'Graph', 'Hash Map'], correctIndex: 1, explanation: 'المكدس Stack يخرج آخر عنصر دخل إليه أولاً (LIFO).' }
      ]),
      1420
    );
    insVid.run(
      'ثنائي القطب RC وشحن وتفريغ المكثف بالكامل في 15 دقيقة',
      'medicine',
      'الفيزياء - Physics',
      'د. أحمد الديب',
      '15:40',
      'https://www.youtube.com/embed/X4EUwTwZ110',
      '',
      '### القوانين الأساسية:\n- ثابت الزمن: $\\tau = R \\cdot C$ ووحدته الثانية.\n- معادلة الشحن: $u_C(t) = E(1 - e^{-t/\\tau})$.\n- عند $t = \\tau$ يصل التوتر إلى $63.2\\%$ من قيمته العظمى $E$.',
      JSON.stringify([
        { question: 'عند t = τ أثناء شحن المكثف، كم تصل نسبة شحن المكثف من E؟', options: ['37%', '50%', '63.2%', '100%'], correctIndex: 2, explanation: '1 - e^(-1) ≈ 0.632 أي 63.2% من القيمة العظمى.' },
        { question: 'إذا تضاعفت المقاومة R والمكثف C ثابت، ماذا يحدث لثابت الزمن τ؟', options: ['يقل للنصف', 'يتضاعف', 'يبقى ثابتاً', 'يزداد 4 مرات'], correctIndex: 1, explanation: 'بما أن τ = R·C فالتناسب طردي مع المقاومة R.' },
        { question: 'ما وحدة قياس حاصل ضرب R × C؟', options: ['فولت', 'أمبير', 'ثانية', 'واط'], correctIndex: 2, explanation: 'ثابت الزمن τ يقاس بالثانية في النظام الدولي.' }
      ]),
      1890
    );
    insVid.run(
      'أسرار الإعراب والبلاغة والمدارس الشعرية — مراجعة شاملة',
      'all',
      'العربي - Arabic',
      'أ. مصطفى الهواري',
      '14:05',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
      '',
      '### نقاط لا تخرج عنها الأسئلة:\n- **الوحدة العضوية:** وحدة الموضوع + وحدة الجو النفسي + ترابط الأفكار.\n- **الاستعارة المكنية:** يُحذف المشبه به ويُرمز له بشيء من لوازمه.\n- **الممنوع من الصرف:** يُجر بالفتحة إذا خُلي من أل والإضافة.',
      JSON.stringify([
        { question: 'من أبرز سمات المدارس الرومانسية في الشعر الحديث:', options: ['التصريع في كل بيت', 'الوحدة العضوية والذاتية', 'شعر المناسبات فقط', 'وحدة الوزن والقافية دائماً'], correctIndex: 1, explanation: 'المدارس الرومانسية (الديوان وأبولو والمهاجر) جعلت القصيدة كائناً حياً ذا وحدة عضوية.' },
        { question: 'في جملة "ابتسم الأمل"، نوع الصورة البيانية:', options: ['تشبيه بليغ', 'استعارة مكنية', 'استعارة تصريحية', 'كناية'], correctIndex: 1, explanation: 'شبه الأمل بإنسان يبتسم وحذف المشبه به مع إبقاء صفة الابتسام.' },
        { question: 'علامة نصب جمع المذكر السالم هي:', options: ['الفتحة', 'الألف', 'الياء', 'الكسرة'], correctIndex: 2, explanation: 'جمع المذكر السالم يُنصب ويُجر بالياء، ويُرفع بالواو.' }
      ]),
      2310
    );
    insVid.run(
      'منهجية تحليل الوثيقة التاريخية والثورة الصناعية في 10 دقائق',
      'all',
      'التاريخ - History',
      'أ. نادية الشريف',
      '10:20',
      'https://www.youtube.com/embed/Mo4vesaut8g',
      '',
      '### خطوات الدرجة النهائية في الوثيقة:\n1. تحديد الإطار الزماني والمكاني بدقة.\n2. استخراج نوع الوثيقة (معاهدة، خطاب، تقرير...).\n3. استخلاص الفكرة العامة والأدلة المباشرة من النص.',
      JSON.stringify([
        { question: 'في أي دولة بدأت الثورة الصناعية الأولى؟', options: ['فرنسا', 'بريطانيا', 'ألمانيا', 'روسيا'], correctIndex: 1, explanation: 'توافرت في بريطانيا رواسب الفحم والحديد والاستقرار والأسطول التجاري.' },
        { question: 'متى تأسست هيئة الأمم المتحدة؟', options: ['1919', '1939', '1945', '1952'], correctIndex: 2, explanation: 'تأسست عام 1945 بعد نهاية الحرب العالمية الثانية.' },
        { question: 'أولى خطوات تحليل الوثيقة التاريخية هي:', options: ['كتابة الخاتمة', 'تحديد الإطار الزمني والمكاني ونوع الوثيقة', 'تخمين النتيجة', 'نسخ النص كاملاً'], correctIndex: 1, explanation: 'الوضع في الإطار التاريخي والزمني يفتح فهم الوثيقة.' }
      ]),
      1150
    );
    insVid.run(
      'قواعد Reported Speech & Passive Voice وكتابة المقال في 11 دقيقة',
      'all',
      'الانجليزي - English',
      'Mr. Karim Nabil',
      '11:10',
      'https://www.youtube.com/embed/Mo4vesaut8g',
      '',
      '### Summary Notes:\n- **Passive Voice:** Object + verb to be (in tense) + V3.\n- **Connectors:** `Although` + subject + verb | `Despite` + noun / gerund.\n- **Essay:** Start with a clear Thesis Statement.',
      JSON.stringify([
        { question: 'Choose the correct connector: "_____ the heavy rain, we went to school."', options: ['Although', 'Despite', 'Because', 'However'], correctIndex: 1, explanation: 'Despite is followed by a noun phrase ("the heavy rain").' },
        { question: 'Which tense is used in Passive Voice after "will be"?', options: ['V1', 'V-ing', 'Past Participle (V3)', 'To + inf'], correctIndex: 2, explanation: 'Future passive uses will be + V3.' },
        { question: 'Where does the Thesis Statement usually appear in an essay?', options: ['End of introduction', 'Middle of conclusion', 'Title only', 'Appendix'], correctIndex: 0, explanation: 'The thesis statement anchors the end of the introductory paragraph.' }
      ]),
      1680
    );
  }

  // Seed Sample 3D Farm Trees for user #1
  if ((db.prepare('SELECT COUNT(*) as c FROM user_farm_trees').get() as { c: number }).c === 0) {
    const insTree = db.prepare(`
      INSERT INTO user_farm_trees (user_id, tree_species, subject, mode, focus_seconds, exam_score, exam_total, passed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insTree.run(1, 'emerald_pine', 'البرمجة - Programming', 'cam_2h', 7200, 19, 20, 1);
    insTree.run(1, 'sakura', 'التاريخ - History', 'cam_2h', 7200, 20, 20, 1);
    insTree.run(1, 'golden_oak', 'العربي - Arabic', 'nocam_5h', 18000, 18, 20, 1);
    insTree.run(1, 'crystal_tree', 'الانجليزي - English', 'nocam_5h', 18000, 20, 20, 1);
  }

  // Seed Sample Smart Alarm for user #1
  if ((db.prepare('SELECT COUNT(*) as c FROM user_alarms').get() as { c: number }).c === 0) {
    const tomorrowMorning = new Date();
    tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
    tomorrowMorning.setHours(6, 0, 0, 0);
    db.prepare(`
      INSERT INTO user_alarms (user_id, title, trigger_at, repeat_rule, is_active, source_text)
      VALUES (1, ?, ?, 'daily', 1, ?)
    `).run('مراجعة الفجر — حل 20 سؤال برمجة وتاريخ', tomorrowMorning.toISOString(), 'منبه تلقائي من زيكو الساعة 6 الصبح');
  }

  // Seed Layer 6: Morning Capsules & Mind Maps ("كبسولة الصبح وخرائط القوانين")
  if ((db.prepare('SELECT COUNT(*) as c FROM morning_capsules').get() as { c: number }).c === 0) {
    const insCap = db.prepare(`
      INSERT INTO morning_capsules (track, subject, title, mindmap_tree, formulas_json, expected_question_json, date_tag, views)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insCap.run(
      'engineering',
      'البرمجة - Programming',
      'كبسولة الخوارزميات وهياكل البيانات — Big-O في 5 دقائق',
      'هياكل البيانات والخوارزميات\n├── البحث (Searching)\n│   ├── Linear Search -> O(n) [أي مصفوفة]\n│   └── Binary Search -> O(log n) [مصفوفة مرتبة فقط]\n├── الترتيب (Sorting)\n│   ├── Merge / Quick -> O(n log n)\n│   └── Bubble / Insertion -> O(n²)\n└── هياكل البيانات (Data Structures)\n    ├── Stack -> LIFO (آخر داخل أول خارج)\n    └── Queue -> FIFO (أول داخل أول خارج)',
      JSON.stringify([
        { name: 'البحث الثنائي Binary Search', latex: 'T(n) = O(\\log_2 n)', note: 'يشترط ترتيب المصفوفة تصاعدياً أو تنازلياً' },
        { name: 'البحث الخطي Linear Search', latex: 'T(n) = O(n)', note: 'يمر على العناصر عنصراً بعنصر' },
        { name: 'Merge Sort', latex: 'T(n) = O(n \\log n)', note: 'خوارزمية فرق تسد مستقرة' },
        { name: 'دالة عودية Recursion', latex: '\\text{Base Case} + \\text{Recursive Step}', note: 'بدون شرط التوقف يحدث Stack Overflow' },
        { name: 'المكدس Stack', latex: '\\text{LIFO}: \\text{push()}, \\text{pop()} \\to O(1)', note: 'يُستخدم في تتبع الاستدعاءات والأقواس' },
      ]),
      JSON.stringify({
        question: 'إذا كان لدينا مصفوفة مرتبة من 1024 عنصر، ما أقصى عدد مقارنات يحتاجه البحث الثنائي Binary Search؟',
        options: ['10 مقارنات تقريباً', '512 مقارنة', '1024 مقارنة', '100 مقارنة'],
        correctIndex: 0,
        explanation: 'لأن log2(1024) = 10، فيقسم البحث الثنائي النطاق إلى النصف في كل خطوة.',
      }),
      'كبسولة اليوم',
      1280
    );
    insCap.run(
      'medicine',
      'الفيزياء - Physics',
      'كبسولة الكهرباء RC وقوانين نيوتن — خريطة ذهنية مركزة',
      'الكهرباء والميكانيكا (تانية بكالوريا)\n├── ثنائي القطب RC\n│   ├── ثابت الزمن τ = R · C (بالثانية)\n│   ├── الشحن: uC(t) = E(1 - e^(-t/τ))\n│   └── التفريغ: uC(t) = E · e^(-t/τ)\n└── الميكانيكا والموجات\n    ├── القانون الثاني لنيوتن: ΣF = m · a\n    └── سرعة الموجة: v = λ · f',
      JSON.stringify([
        { name: 'ثابت الزمن RC', latex: '\\tau = R \\cdot C', note: 'يصل الشحن إلى 63.2% عند t = τ' },
        { name: 'معادلة شحن المكثف', latex: 'u_C(t) = E(1 - e^{-t/\\tau})', note: 'في النظام الدائم uC = E' },
        { name: 'الطاقة المخزنة في المكثف', latex: 'E_c = \\frac{1}{2} C u_C^2', note: 'تُقاس بوحدة الجول (J)' },
        { name: 'القانون الثاني لنيوتن', latex: '\\sum \\vec{F} = m \\cdot \\vec{a}', note: 'حركة مركز القصور في مرجع غاليلي' },
        { name: 'سرعة انتشار الموجة', latex: 'v = \\lambda \\cdot f', note: 'λ الطول الموجي بالمتر و f التردد بالهرتز' },
      ]),
      JSON.stringify({
        question: 'في دائرة RC شحنها E = 10V ومقاومتها 2kΩ وسعتها 500µF، ما قيمة ثابت الزمن τ؟',
        options: ['1 ثانية', '0.1 ثانية', '10 ثوانٍ', '100 ثانية'],
        correctIndex: 0,
        explanation: 'τ = R · C = (2 × 10³ Ω) × (500 × 10⁻⁶ F) = 1 ثانية.',
      }),
      'كبسولة اليوم',
      1640
    );
    insCap.run(
      'all',
      'التاريخ - History',
      'كبسولة تحليل الوثيقة التاريخية والثورة الصناعية في 5 دقائق',
      'التاريخ الحديث (منهج 100% عربي)\n├── الثورة الصناعية في بريطانيا\n│   ├── العوامل: الفحم + الحديد + الآلة البخارية\n│   └── النتائج: ظهور الطبقة العاملة + التوسع الاستعماري\n├── الحرب العالمية الثانية (1939 - 1945)\n│   ├── نهاية الحرب: تأسيس الأمم المتحدة 1945\n│   └── النظام الدولي: القطبية الثنائية والحرب الباردة\n└── منهجية الوثيقة\n    └── الزمن + المكان + نوع الوثيقة + الفكرة + الدليل النصي',
      JSON.stringify([
        { name: 'خطوة 1: الإطار التاريخي', latex: '\\text{الزمن} + \\text{المكان} + \\text{السياق}', note: 'تُحدد في السطر الأول من الإجابة' },
        { name: 'خطوة 2: الفكرة العامة', latex: '\\text{الموضوع الرئيسي للوثيقة}', note: 'تُصاغ بأسلوبك من النص' },
        { name: 'خطوة 3: الأدلة النصية', latex: '\\text{اقتباس مباشر} + \\text{تفسير}', note: 'لا تترك ادعاءً بدون دليل من الوثيقة' },
        { name: 'محطة 1945', latex: '1945 \\to \\text{تأسيس هيئة الأمم المتحدة}', note: 'لحفظ السلم والأمن الدوليين' },
        { name: 'محطة الثورة الصناعية', latex: '\\text{بريطانيا} \\to \\text{الفحم والحديد والآلة البخارية}', note: 'القرن الثامن عشر' },
      ]),
      JSON.stringify({
        question: 'ما هي أول خطوة منهجية عند تحليل أي وثيقة تاريخية في امتحان تانية بكالوريا؟',
        options: ['تحديد الإطار الزمني والمكاني ونوع الوثيقة', 'كتابة الخاتمة مباشرة', 'تخمين آراء الكاتب دون نص', 'حفظ التواريخ فقط'],
        correctIndex: 0,
        explanation: 'تحديد نوع الوثيقة وإطارها الزمني والمكاني يفتح فهم الأحداث والأدلة بدقة.',
      }),
      'كبسولة اليوم',
      1410
    );
    insCap.run(
      'all',
      'العربي - Arabic',
      'كبسولة النحو والبلاغة والمدارس الشعرية — ثوابت الامتحان',
      'ثوابت اللغة العربية\n├── البلاغة\n│   ├── التشبيه البليغ = مشبه + مشبه به\n│   ├── الاستعارة المكنية = حذف المشبه به وبقاء لازمه\n│   └── الاستعارة التصريحية = تصريح بالمشبه به\n├── المدارس الشعرية\n│   ├── الإحياء والبعث: التمسك بالوزن والقافية\n│   └── الرومانسية (الديوان/أبولو/المهاجر): الوحدة العضوية والذاتية\n└── ثوابت النحو\n    └── الممنوع من الصرف + الأفعال الخمسة + جمع المذكر السالم',
      JSON.stringify([
        { name: 'جمع المذكر السالم', latex: '\\text{رفع: الواو} \\mid \\text{نصب وجر: الياء}', note: 'مثل: المتفوقون / المتفوقين' },
        { name: 'الاستعارة المكنية', latex: '\\text{تشبيه بليغ حُذف منه المشبه به}', note: 'سر جمالها التشخيص أو التجسيم' },
        { name: 'الوحدة العضوية', latex: '\\text{وحدة الموضوع} + \\text{وحدة الجو النفسي}', note: 'أبرز سمات المدارس الرومانسية' },
        { name: 'الممنوع من الصرف', latex: '\\text{يُجر بالفتحة إذا تجرد من أل والإضافة}', note: 'مثل: مررتُ بمساجدَ أثرية' },
        { name: 'الأفعال الخمسة', latex: '\\text{رفع: ثبوت النون} \\mid \\text{نصب وجزم: حذفها}', note: 'كل فعل مضارع اتصلت به واو الجماعة أو ألف الاثنين أو ياء المخاطبة' },
      ]),
      JSON.stringify({
        question: 'في عبارة "ضحكَ الربيعُ في حدائقِ مصر"، ما نوع الصورة البيانية وما سر جمالها؟',
        options: ['استعارة مكنية وسر جمالها التشخيص', 'تشبيه مفصل', 'استعارة تصريحية', 'مجاز مرسل'],
        correctIndex: 0,
        explanation: 'شبه الربيع بإنسان يضحك وحذف المشبه به وأبقى صفة الضحك، لذا فهي استعارة مكنية للتشخيص.',
      }),
      'كبسولة اليوم',
      1790
    );
  }

  // Seed starter Mistakes Vault for user #1 so Layer 8 Radar & Layer 9 Emtihanak are rich on first load
  if ((db.prepare('SELECT COUNT(*) as c FROM user_mistakes_vault').get() as { c: number }).c === 0) {
    const insMis = db.prepare(`
      INSERT INTO user_mistakes_vault (
        user_id, subject, lesson_name, mistake_type, source_layer, question_text, options_json, correct_index, user_answer_index, explanation, consecutive_correct, mastered
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);
    insMis.run(
      1,
      'البرمجة - Programming',
      'البحث الثنائي Binary Search',
      'تعقيد زمني Big-O',
      'quiz',
      'ما هو الشرط الأساسي لصحة عمل خوارزمية البحث الثنائي Binary Search على مصفوفة؟',
      JSON.stringify(['أن تكون المصفوفة مرتبة مسبقاً', 'أن يكون عدد العناصر زوجياً', 'أن تكون جميع العناصر موجبة', 'لا يشترط أي ترتيب']),
      0,
      2,
      'البحث الثنائي يعتمد على استبعاد نصف المصفوفة في كل مقارنة، وذلك لا يصح إلا إذا كانت مرتبة.',
      0
    );
    insMis.run(
      1,
      'العربي - Arabic',
      'النحو',
      'النحو',
      'quiz',
      'علامة جر الاسم الممنوع من الصرف إذا جاء مجرداً من (أل) والإضافة هي:',
      JSON.stringify(['الفتحة نيابة عن الكسرة', 'الكسرة دائماً', 'الياء', 'الألف']),
      0,
      1,
      'الممنوع من الصرف يُجر بالفتحة نيابة عن الكسرة ما لم يُعرف بـ (أل) أو يُضف.',
      1
    );
    insMis.run(
      1,
      'الانجليزي - English',
      'Grammar',
      'Grammar',
      'quiz',
      'Choose the correct connector: "_____ the heavy rain, the students arrived on time."',
      JSON.stringify(['Although', 'Despite', 'Because', 'Whereas']),
      1,
      0,
      '"Despite" is followed by a noun phrase ("the heavy rain"), whereas "Although" is followed by a full clause.',
      0
    );
    insMis.run(
      1,
      'التاريخ - History',
      'الحرب العالمية الثانية والأمم المتحدة',
      'تواريخ وتحليل وثائق',
      'quiz',
      'تأسست هيئة الأمم المتحدة لحفظ السلم الدولي في عام:',
      JSON.stringify(['1919', '1939', '1945', '1956']),
      2,
      0,
      'تأسست هيئة الأمم المتحدة سنة 1945 فور انتهاء الحرب العالمية الثانية.',
      0
    );
  }

  // Seed realistic WhatsApp-style AI study rooms for user #1 (Ziko AI!)
  ensureUserChatRooms(1, ['البرمجة - Programming', 'التاريخ - History', 'الانجليزي - English', 'العربي - Arabic']);
  // Seed 2,040+ solved Egyptian Baccalaureate questions across all tracks
  seedQuestionBankIfNeeded(2040);

  // Ensure default Admin account exists with password 123456780
  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!existingAdmin) {
    const adminHash = bcrypt.hashSync('123456780', 10);
    db.prepare(`
      INSERT INTO users (role, name, phone, email, password_hash, permissions_json, avatar_json, onboarding_completed)
      VALUES ('admin', 'مدير منصة StudyHub', '01000000000', 'admin@studyhub.eg', ?, '{"all":true}', ?, 1)
    `).run(adminHash, JSON.stringify(DEFAULT_AVATAR));
  }
}

export function ensureUserChatRooms(userId: number, subjectsList?: string[], rebuildFromOnboarding = false) {
  const existingCount = (db.prepare('SELECT COUNT(*) as c FROM chat_rooms WHERE user_id = ?').get(userId) as { c: number }).c;
  if (existingCount > 0 && !rebuildFromOnboarding) return;

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
  const userNameFirst = String(user?.name || 'بطل').split(' ')[0];
  let subjects: string[] = Array.isArray(subjectsList) && subjectsList.length > 0 ? subjectsList : [];
  if (subjects.length === 0) {
    try {
      const parsed = JSON.parse(user?.preferred_subjects_json || '[]');
      if (Array.isArray(parsed) && parsed.length > 0) subjects = parsed;
    } catch {
      // ignore
    }
  }
  if (subjects.length === 0) {
    const elec = resolveStudentElective(user?.track || 'engineering', user?.elective_subject || '').name;
    subjects = [elec, 'التاريخ - History', 'الانجليزي - English', 'العربي - Arabic'];
  }

  const insRoom = db.prepare(`
    INSERT INTO chat_rooms (user_id, title, subject, tutor_role, category, avatar_code, is_pinned, is_favorite, unread_count, last_message, last_message_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insMsg = db.prepare(`
    INSERT INTO chat_messages (room_id, user_id, sender, content, is_starred, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'read', ?)
  `);

  const nowIso = new Date().toISOString();

  // Only add core specialist tutors if user has no rooms yet
  if (existingCount === 0) {
    const genRoomId = insRoom.run(
      userId,
      'زيكو — المدرس الذكي الشامل',
      'عام وشامل',
      'general',
      'all',
      'ZK',
      1,
      1,
      1,
      'أهلاً يا بطل معاك زيكو! اسألني في منهج 2026/2027 أو قولي أعملك منبه مذاكرة.',
      nowIso
    ).lastInsertRowid as number;

    insMsg.run(
      genRoomId,
      userId,
      'ai',
      `أهلاً بك يا **${userNameFirst}**! معاك **زيكو** — مدرسك الذكي الشامل لمنهج تانية بكالوريا المصرية 2026/2027!\n\nتقدر تسألني في أي مسألة، ترفع **ملف PDF** أو **صورة كتاب**، تختبر نفسك من **بنك الـ 2,040+ سؤال**، أو تقولي مثلاً: *"يا زيكو اعمل منبه الساعة 6 الصبح للمراجعة"* وهظبطلك المنبه فوراً!\n\n### مثال سريع على قدرات الشرح:\nلما نحسب سرعة موجة ميكانيكية بنستخدم العلاقة:\n\n$$v = \\lambda \\cdot f = \\frac{\\lambda}{T}$$\n\n| الرمز | المعنى الفيزيائي | وحدة القياس |\n| :--- | :--- | :--- |\n| $v$ | سرعة الانتشار | $\\text{m/s}$ |\n| $\\lambda$ | الطول الموجي | $\\text{m}$ |\n| $f$ | التردد | $\\text{Hz}$ |\n\n:::steps\nعنوان: خطوات الحل النموذجي وفق معايير الوزارة\n1. استخرج المعطيات من السؤال ووحدها حسب النظام الدولي (SI).\n2. حدد القانون الأساسي من كراسة المفاهيم.\n3. عوّض بالأرقام وتأكد من صحة الوحدة النهائية.\n:::\n\nجرب تضغط على أي زر من الاختصارات فوق أو تحل الكويز التفاعلي ده:\n\n:::quiz\n{"question":"إذا زاد تردد موجة إلى الضعف مع ثبوت سرعة الانتشار، ماذا يحدث للطول الموجي؟","options":["يزداد للضعف","يقل للنصف","يبقى ثابتاً","يزداد أربع مرات"],"correctIndex":1,"explanation":"بما أن v = λ · f والسرعة ثابتة، فإن العلاقة عكسية بين التردد والطول الموجي، فيقل الطول الموجي للنصف."}\n:::`,
      1,
      nowIso
    );

    insRoom.run(
      userId,
      'ملخص المحاضرات والـ PDF',
      'تلخيص ذكي',
      'summarizer',
      'summary',
      'PDF',
      0,
      1,
      0,
      'اسحب وأفلت أي ملف PDF أو صورة صفحة لتحويلها إلى ملخص منظم وبطاقات.',
      nowIso
    );

    insRoom.run(
      userId,
      'محاكي الامتحانات وبنك الأسئلة (2000+)',
      'اختبارات تفاعلية',
      'quiz_master',
      'exam',
      'QZ',
      0,
      0,
      0,
      'بنك يضم أكثر من 2,040 سؤال مجاب بالخطوات — جاهز أختبرك حالاً!',
      nowIso
    );

    insRoom.run(
      userId,
      'مصحح الواجبات والخطوات',
      'تصحيح الواجب',
      'homework_grader',
      'subject',
      'HW',
      0,
      0,
      0,
      'ابعت صورة خطوات حلك وهقولك إيه الصح وفين التعديل المطلوب.',
      nowIso
    );
  }

  // Add Subject Rooms based on selected subjects (skip duplicates)
  const existingSubjects = new Set(
    (db.prepare('SELECT subject FROM chat_rooms WHERE user_id = ?').all(userId) as Array<{ subject: string }>).map((r) => r.subject)
  );

  for (const rawSubj of subjects) {
    const cleanName = String(rawSubj || '').trim();
    if (!cleanName || existingSubjects.has(cleanName)) continue;
    const shortTitle = cleanName.split(' - ')[0];
    const tutorTitle = `مساعد ${shortTitle}`;
    const avatarCode = shortTitle.slice(0, 2);

    const welcomeMsg = cleanName.includes('برمجة') || cleanName.toLowerCase().includes('program')
      ? `أهلاً يا **${userNameFirst}** في غرفة **${shortTitle}**! بنغطي الخوارزميات وهياكل البيانات بالتفصيل.\n\n\`\`\`python\ndef binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n\`\`\`\n\nالتعقيد الزمني هنا هو $O(\\log_2 n)$. اكتب أي كود أو مسألة نراجعها سوا!`
      : cleanName.includes('فيزياء') || cleanName.toLowerCase().includes('phys')
      ? `أهلاً يا **${userNameFirst}** في غرفة **${shortTitle}**! جاهزين لأي مسألة في الكهرباء، المكثفات، أو الميكانيكا:\n\n$$u_C(t) = E\\left(1 - e^{-t/\\tau}\\right), \\quad \\tau = R \\cdot C$$\n\nابعت مسألتك أو صورة من الكتاب وهنحلها بالدليل خطوة بخطوة.`
      : cleanName.includes('رياض') || cleanName.toLowerCase().includes('math')
      ? `أهلاً يا **${userNameFirst}** في غرفة **${shortTitle}**! من النهايات والتكامل إلى الاحتمالات:\n\n$$\\int_{a}^{b} f'(x)\\,dx = f(b) - f(a)$$\n\nاكتب أي معادلة أو ارفع صورة المسألة نبدأ فيها حالاً!`
      : `أهلاً يا **${userNameFirst}** في غرفة **${shortTitle}**! اسألني في أي درس أو ارفع ملف المادة لتحليله وتلخيصه وعمل اختبارات فورية عليه.`;

    const rId = insRoom.run(
      userId,
      tutorTitle,
      cleanName,
      'subject',
      'subject',
      avatarCode,
      0,
      0,
      0,
      `أهلاً بك في ${tutorTitle} — اسألني في أي جزء من المنهج!`,
      nowIso
    ).lastInsertRowid as number;

    insMsg.run(rId, userId, 'ai', welcomeMsg, 0, nowIso);
  }
}

seedDatabase();

