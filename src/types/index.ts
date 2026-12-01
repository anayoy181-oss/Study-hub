export type UserRole = 'student' | 'teacher' | 'parent' | 'advertiser' | 'admin' | 'sub_admin';

export type TrackId = 'engineering' | 'medicine' | 'literature' | 'business';

export type StudyMode = 'nocam_5h' | 'cam_2h';

export type ThemeId = 'default' | 'dark' | 'ahly' | 'zamalek' | 'ramadan' | 'exam';

export type AvatarState = 'focusing' | 'celebrating' | 'sleeping' | 'resting' | 'idle';

export type TreeStage = 'بذرة' | 'برعم' | 'شجرة صغيرة' | 'شجرة كبيرة' | 'شجرة كاملة';

export type FocusStatus = 'بتذاكر دلوقتي' | 'موقف مؤقتاً' | 'مش موجود' | 'في استراحة' | 'جاهز';

export interface AvatarConfig {
  faceShape: 'oval' | 'square' | 'round';
  skinColor: string;
  hairStyle: 'short_fade' | 'curly' | 'spiky' | 'long_wave' | 'bob' | 'bun' | 'hijab' | 'bald';
  hairColor: string;
  eyes: 'focused' | 'friendly' | 'chill' | 'bright';
  eyebrows: 'natural' | 'arched' | 'bold';
  nose: 'classic' | 'button' | 'sharp';
  mouth: 'smile' | 'smirk' | 'focused' | 'grin';
  glasses: 'none' | 'round_gold' | 'wayfarer' | 'rimmed';
  beard: 'none' | 'stubble' | 'trimmed' | 'full';
  top: 'tee_cream' | 'tee_sage' | 'hoodie_forest' | 'hoodie_orange' | 'sweater_knit' | 'varsity_pro';
  pants: 'chinos_beige' | 'denim_indigo' | 'joggers_charcoal' | 'trousers_olive';
  shoes: 'sneakers_white' | 'boots_tan' | 'runners_orange' | 'loafers_dark';
  hat: 'none' | 'cap_forest' | 'beanie_orange' | 'bucket_cream';
  accessory: 'none' | 'backpack_leather' | 'smart_watch' | 'headband';
}

export interface SayedSettings {
  custom_name: string;
  avatar_style: 'egyptian_cap' | 'robot' | 'girl' | 'anime' | 'sheikh';
  personality_style: 'funny' | 'motivating' | 'serious' | 'calm';
  wake_time: string;
  sleep_time: string;
}

export interface UserProfile {
  id: number;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  governorate: string;
  school: string;
  grade: string;
  track: TrackId;
  elective_subject: string;
  section: string;
  gender: string;
  parent_phone: string;
  referral_code: string;
  streak_days: number;
  streak_protections: number;
  streak_freezes: number;
  hearts: number;
  xp_weekly: number;
  league_tier: string;
  pomodoros_today: number;
  target_pomodoros: number;
  bac_exam_date: string;
  coins: number;
  water_drops: number;
  trees_completed: number;
  trees_killed: number;
  current_tree_seconds: number;
  study_mode: StudyMode;
  pending_exam_mode: StudyMode | null;
  pending_exam_subject: string | null;
  today_focus_seconds: number;
  total_focus_seconds: number;
  is_premium: number;
  premium_expires_at: string | null;
  theme: ThemeId;
  low_data_mode: number;
  hide_from_parents: number;
  study_hours_limit: number;
  avatar: AvatarConfig;
  unlocked_items: string[];
  daily_challenge_joined: number;
  education_stage?: 'thanawiya' | 'university' | 'courses' | string;
  grade_major?: string;
  preferred_subjects?: string[];
  onboarding_completed?: number;
  auth_provider?: string;
  daily_ai_used?: number;
  daily_ai_limit?: number;
  referral_count?: number;
  rare_trees_unlocked?: string[];
  study_language?: 'arabic' | 'english';
  show_bilingual_terms?: number;
  avatar_url?: string;
  sayed: SayedSettings;
}

export type ChatRoomCategory = 'all' | 'favorite' | 'exam' | 'summary' | 'subject';

export interface ChatRoomItem {
  id: number;
  user_id: number;
  title: string;
  subject: string;
  tutor_role: string;
  category: ChatRoomCategory;
  avatar_code: string;
  is_pinned: number;
  is_favorite: number;
  unread_count: number;
  last_message: string;
  last_message_at: string;
  created_at: string;
}

export interface ChatMessageItem {
  id: number;
  room_id: number;
  user_id: number;
  sender: 'user' | 'ai' | 'system';
  content: string;
  attachment_id?: number | null;
  attachment_name?: string;
  attachment_type?: string;
  is_starred: number;
  status: 'sent' | 'read';
  created_at: string;
}

export interface ChatAttachmentItem {
  id: number;
  room_id: number;
  user_id: number;
  file_name: string;
  mime_type: string;
  file_size: number;
  extracted_text: string;
  chunk_count: number;
  created_at: string;
}

export interface StarredNoteItem {
  id: number;
  user_id: number;
  room_id: number;
  message_id: number;
  subject: string;
  title: string;
  content: string;
  created_at: string;
}

export interface QuizAttemptStats {
  total: number;
  correct: number;
  accuracyPct: number;
}

export interface QuestionBankItem {
  id: number;
  track_id: string;
  subject_id: string;
  unit_name: string;
  difficulty_level: string;
  question_text: string;
  options: string[];
  correct_option: number;
  detailed_model_answer: string;
  law_used: string;
  exam_year_tag: string;
  created_at?: string;
}

export interface TaskItem {
  id: number;
  user_id: number;
  title: string;
  subject: string;
  estimated_minutes: number;
  priority: 'عالية' | 'متوسطة' | 'هادئة';
  completed: number;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  user_id: number;
  user_name: string;
  track: TrackId;
  is_premium: number;
  avatar: AvatarConfig;
  trees_completed: number;
  streak_days: number;
  message: string;
  shared_tree_stage?: string | null;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: number;
  name: string;
  track: TrackId;
  is_premium: number;
  avatar: AvatarConfig;
  trees_completed: number;
  total_focus_hours: number;
  streak_days: number;
  xp_weekly?: number;
  league_tier?: string;
}

export interface WeeklyStat {
  day: string;
  hours: number;
  pomodoros?: number;
}

export interface AdSettings {
  ads_enabled: boolean;
  placement: 'dashboard_bottom' | 'disabled';
  banner_title: string;
  banner_subtitle: string;
  banner_cta: string;
  adsense_code?: string;
  admob_code?: string;
  monetag_code?: string;
  sponsor_banner_url?: string;
  sponsor_link?: string;
  impressions: number;
  clicks: number;
  rewarded_views: number;
  estimated_earnings_usd: number;
}

export interface CameraVerifyResult {
  personSitting: boolean;
  bookOpen: boolean;
  cameraCovered: boolean;
  confidence: number;
  reason: string;
}

export interface HomeworkSolutionResult {
  subjectDetected?: string;
  weakLessonTag?: string;
  curriculumReference?: string;
  given: string[];
  lawAndWhy: string;
  steps: string[];
  proofAndVerification?: string;
  finalAnswer: string;
  commonMistake: string;
}

export interface AIProofResult {
  exactAnswer: string;
  scientificProof: string;
  curriculumUnit: string;
  stepByStep: string[];
  verificationCheck: string;
  examTrapWarning: string;
  confidencePercent: number;
}

export interface VerificationExamQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface PremiumRequest {
  id: number;
  user_id: number;
  user_name?: string;
  user_phone?: string;
  user_track?: TrackId;
  sender_phone: string;
  amount_egp: number;
  notes: string;
  screenshot_base64: string;
  payment_method?: 'vodafone_cash' | 'instapay' | string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string | null;
}

export interface FlashcardItem {
  id: number;
  user_id: number;
  track: TrackId;
  subject: string;
  front: string;
  back: string;
  hint: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
}

export interface CurriculumProgressRow {
  subject_name: string;
  lesson_id: string;
  mastery_pct: number;
  completed: number;
  weak_flag: number;
}

export interface UserNote {
  id: number;
  track: TrackId;
  template_type: string;
  title: string;
  subject: string;
  content: string;
  exam_date: string;
  updated_at: string;
}

export interface TimetableEntry {
  id: number;
  day_of_week: string;
  time_slot: string;
  subject: string;
  room_or_note: string;
}

export interface CertificateItem {
  id: number;
  track: TrackId;
  subject: string;
  unit_title: string;
  score_pct: number;
  issued_at: string;
}

export interface PlatformConfig {
  site_name: string;
  logo_url: string;
  primary_color: string;
  accent_color: string;
  success_color: string;
  danger_color: string;
  canvas_color: string;
  maintenance_mode: boolean;
  maintenance_message: string;
  announcement_banner: string;
  monthly_prize_banner?: string;
  apk_download_url?: string;
}

export interface AdminUserRow extends UserProfile {
  is_banned: number;
  is_content_hidden: number;
  has_password: boolean;
  created_at?: string;
}

export interface ContentLessonItem {
  id: number;
  track: string;
  subject: string;
  unit_title: string;
  title: string;
  description: string;
  video_url: string;
  pdf_url: string;
  notes_text: string;
  teacher_id: number | null;
  teacher_name: string;
  sort_order: number;
  is_free: number;
  price_points: number;
  is_hidden: number;
  hasAccess?: boolean;
}

export interface ExamQuestionItem {
  id: number;
  exam_id: number;
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
  points: number;
  sort_order: number;
}

export interface ExamItem {
  id: number;
  title: string;
  track: string;
  subject: string;
  duration_minutes: number;
  is_published: number;
  is_free: number;
  price_points: number;
  questions: ExamQuestionItem[];
  latestAttempt?: ExamAttemptRow | null;
}

export interface ExamAttemptRow {
  id: number;
  exam_id: number;
  user_id: number;
  student_name?: string;
  student_phone?: string;
  student_track?: string;
  exam_title?: string;
  exam_subject?: string;
  score: number;
  total: number;
  percentage: number;
  status: 'submitted' | 'reopened';
  admin_note: string;
  created_at: string;
}

export interface SubscriptionRow {
  id: number;
  user_id: number;
  user_name?: string;
  user_phone?: string;
  target_type: 'premium' | 'course' | 'subject';
  target_ref: string;
  title: string;
  status: 'active' | 'revoked';
  granted_by_admin: number;
  expires_at: string | null;
  created_at: string;
}

export interface VoucherCodeRow {
  id: number;
  code: string;
  reward_type: 'coins' | 'premium_days' | 'course';
  value_amount: number;
  target_ref: string;
  max_uses: number;
  used_count: number;
  is_active: number;
  created_at: string;
}

export interface AuditLogRow {
  id: number;
  actor_id: number | null;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}

export interface UserAlarmItem {
  id: number;
  user_id: number;
  title: string;
  trigger_at: string;
  repeat_rule: 'once' | 'daily' | 'weekly' | string;
  is_active: number;
  source_text: string;
  created_at: string;
}

export interface LibraryPostItem {
  id: number;
  title: string;
  track: string;
  subject: string;
  category: 'كتاب وزارة' | 'كتاب خارجي' | 'ملخص' | 'مراجعة مدرس' | string;
  author_name: string;
  description: string;
  file_url: string;
  content_preview: string;
  downloads: number;
  pages_count: number;
  year_tag: string;
  is_free: number;
  created_at: string;
}

export interface VideoSummaryQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VideoSummaryItem {
  id: number;
  title: string;
  track: string;
  subject: string;
  teacher_name: string;
  duration_label: string;
  video_url: string;
  thumbnail_url: string;
  notes_markdown: string;
  quiz: VideoSummaryQuizQuestion[];
  views: number;
  created_at: string;
}

export type FarmTreeSpecies = 'emerald_pine' | 'sakura' | 'golden_oak' | 'crystal_tree' | 'withered';

export interface FarmTreeItem {
  id: number;
  user_id: number;
  tree_species: FarmTreeSpecies;
  subject: string;
  mode: StudyMode;
  focus_seconds: number;
  exam_score: number;
  exam_total: number;
  passed: number;
  planted_at: string;
}

export interface FocusSessionItem {
  sessionToken: string;
  heartbeatSig: string;
  mode: StudyMode;
  targetSeconds: number;
  verifiedSeconds: number;
}

export interface NationalLeaderEntry {
  rank: number;
  id: number;
  name: string;
  governorate: string;
  track: TrackId;
  is_premium: number;
  avatar: AvatarConfig;
  avatar_url?: string;
  trees_completed: number;
  xp_weekly: number;
  total_focus_hours: number;
  streak_days: number;
}

export interface VipPredictionItem {
  id: number;
  subject: string;
  title: string;
  confidence: string;
  summary: string;
  locked: boolean;
}

export interface BattleQuestion {
  id: number;
  subject: string;
  unit_name: string;
  question_text: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

export interface BattleMatchResult {
  matchId: number;
  score: number;
  opponentScore: number;
  total: number;
  won: boolean;
  xpEarned: number;
  coinsEarned: number;
  doubledAd: boolean;
  opponentName: string;
  opponentTrack: string;
}

export interface MorningCapsuleItem {
  id: number;
  track: string;
  subject: string;
  title: string;
  mindmap_tree: string;
  formulas: Array<{ name: string; latex: string; note: string }>;
  expected_question: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  date_tag: string;
  views: number;
}

export interface HandwrittenAnnotation {
  stepNumber: number;
  studentText: string;
  status: 'correct' | 'partial' | 'wrong';
  marksLost: number;
  redPenNote: string;
  modelCorrection: string;
}

export interface HandwrittenGradeResult {
  id?: number;
  subject: string;
  totalScore: number;
  maxScore: number;
  weakLessonTag: string;
  overallAdvice: string;
  redPenAnnotations: HandwrittenAnnotation[];
}

export interface MockExamPackage {
  id: string;
  title: string;
  subject: string;
  track: string;
  durationMinutes: number;
  yearTag: string;
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    lawUsed?: string;
  }>;
}

export interface WeakPointRadarEntry {
  subject: string;
  lesson_name: string;
  mistakes_count: number;
  mastered_count: number;
  mastery_pct: number;
  severity: 'critical' | 'moderate' | 'good';
}

export interface MistakeVaultItem {
  id: number;
  user_id: number;
  subject: string;
  lesson_name: string;
  mistake_type: string;
  source_layer: string;
  question_text: string;
  options: string[];
  correct_index: number;
  user_answer_index: number;
  explanation: string;
  consecutive_correct: number;
  mastered: number;
  last_missed_at: string;
  created_at: string;
}

export interface LanguageDrillPackage {
  mode: 'arabic' | 'foreign';
  languageName: string;
  category: string;
  ruleSummary: string;
  flashcards: Array<{ front: string; back: string; hint: string }>;
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}
