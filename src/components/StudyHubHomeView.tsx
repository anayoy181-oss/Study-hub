import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BellOff,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Crown,
  Flame,
  GraduationCap,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Swords,
  Timer,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AdSettings, NationalLeaderEntry, PlatformConfig, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import {
  EGYPTIAN_MOTIVATIONS,
  getEgyptianDateString,
  getEgyptianGreeting,
  getSubjectTheme,
} from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { AdBannerSlot } from './AdBannerSlot';
import { playChime, playPomodoroBell, playSoftClick } from '../utils/sound';
import { useToast } from './ToastProvider';

export type MainWorkspaceTab =
  | 'home'
  | 'ai_solver'
  | 'videos'
  | 'books'
  | 'exams'
  | 'focus_plus'
  | 'community'
  | 'account';

interface StudyHubHomeViewProps {
  user: UserProfile;
  platform: PlatformConfig;
  ads: AdSettings | null;
  onNavigateTab: (tab: MainWorkspaceTab) => void;
  onOpenExamsModal: () => void;
  onOpenZiko: () => void;
}

interface FeaturedTeacher {
  id: string;
  name: string;
  subject: string;
  title: string;
  studentsCount: string;
  rating: string;
  summariesCount: number;
  badge: string;
  bio: string;
}

const FEATURED_TEACHERS: FeaturedTeacher[] = [
  {
    id: 't-ahmed',
    name: 'د. أحمد الديب',
    subject: 'الفيزياء',
    title: 'معسكر ليلة الامتحان — 40 مسألة كيرشوف وحث',
    studentsCount: '18,400',
    rating: '4.9',
    summariesCount: 28,
    badge: 'أستاذ معتمد',
    bio: 'مراجعة نهائية مركزة لقوانين الدوائر المغلقة والفيزياء الحديثة مع اختبارات تصحيح فوري.',
  },
  {
    id: 't-hanaa',
    name: 'د. هناء الزيني',
    subject: 'الكيمياء',
    title: 'خريطة تفاعلات العضوية كاملة في 3 محاضرات',
    studentsCount: '15,200',
    rating: '4.9',
    summariesCount: 22,
    badge: 'الأكثر اشتراكاً',
    bio: 'ربط كل معادلات الأسترة والمعايرة بطريقة بصرية مختصرة تضمن الدرجة النهائية.',
  },
  {
    id: 't-karim',
    name: 'أ. كريم العدل',
    subject: 'الرياضيات',
    title: 'بنك أفكار التفاضل والتكامل المتدرج',
    studentsCount: '14,800',
    rating: '4.8',
    summariesCount: 31,
    badge: 'تانية بكالوريا',
    bio: 'تدريب عملي على مسائل النهايات والتكامل والهندسة الفراغية بأسرع خطوات الحل.',
  },
  {
    id: 't-tariq',
    name: 'م. طارق المنصور',
    subject: 'البرمجة',
    title: 'تأسيس Python وهياكل البيانات للمسارات التقنية',
    studentsCount: '11,600',
    rating: '4.9',
    summariesCount: 19,
    badge: 'مسار عملي',
    bio: 'شرح عملي للخوارزميات وتحليل Big-O وحل تحديات البرمجة التنافسية.',
  },
];

const FRIENDS_ACTIVITY = [
  { name: 'سارة محمود', action: 'أنهت جلسة تركيز 50 دقيقة في الفيزياء', time: 'منذ 5 دقائق', xp: '+40 XP' },
  { name: 'عمر طارق', action: 'حصل على 10/10 في تحدي السرعة الكيمياء', time: 'منذ 18 دقيقة', xp: '+60 XP' },
  { name: 'ندى حسن', action: 'راجعت 25 بطاقة فلاش كاردز البرمجة', time: 'منذ 35 دقيقة', xp: '+30 XP' },
];

export const StudyHubHomeView: React.FC<StudyHubHomeViewProps> = ({
  user,
  platform,
  ads,
  onNavigateTab,
  onOpenZiko,
}) => {
  const { showToast } = useToast();
  const trackCfg = getTrackConfig(user.track);
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);
  const firstName = user.name.split(' ')[0] || user.name;
  const dailyQuote = EGYPTIAN_MOTIVATIONS[new Date().getDate() % EGYPTIAN_MOTIVATIONS.length];

  const [leaders, setLeaders] = useState<NationalLeaderEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [rankScope, setRankScope] = useState<'all' | 'track' | 'gov' | 'school' | 'friends'>('all');
  const [activeTeacher, setActiveTeacher] = useState<FeaturedTeacher | null>(null);
  const [followedTeachers, setFollowedTeachers] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('studyhub_followed_teachers') || '[]');
    } catch {
      return [];
    }
  });
  const [teacherQuestion, setTeacherQuestion] = useState('');

  // Embedded Pomodoro 25/5 Circle Widget
  const [pomoMode, setPomoMode] = useState<'focus' | 'break'>('focus');
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSessionsDone, setPomoSessionsDone] = useState<number>(user.pomodoros_today || 1);
  const [dndEnabled, setDndEnabled] = useState(false);

  useEffect(() => {
    if (!pomoRunning) return;
    const iv = setInterval(() => {
      setPomoSec((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          playPomodoroBell();
          if (pomoMode === 'focus') {
            setPomoSessionsDone((c) => c + 1);
            setPomoMode('break');
            showToast('عاش! خلصت جلسة 25 دقيقة — خد 5 دقايق راحة', 'xp', 25);
            return 5 * 60;
          } else {
            setPomoMode('focus');
            showToast('الراحة خلصت — يلا نرجع للتركيز!', 'info');
            return 25 * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [pomoRunning, pomoMode, showToast]);

  const lastVideo = useMemo(() => {
    try {
      const raw = localStorage.getItem('studyhub_last_video_v1');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const lastBook = useMemo(() => {
    try {
      const raw = localStorage.getItem('studyhub_last_book_v1');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const scopeParam = rankScope === 'track' ? user.track : 'all';
    apiFetch(`/leaderboard/national?track=${encodeURIComponent(scopeParam)}`)
      .then((res) => {
        let rows: NationalLeaderEntry[] = res.leaderboard || [];
        if (rankScope === 'gov' && user.governorate) {
          const sameGov = rows.filter((r) => r.governorate === user.governorate);
          if (sameGov.length > 0) rows = sameGov;
        }
        setLeaders(rows);
        setMyRank(res.myRank ?? null);
      })
      .catch(() => {});
  }, [rankScope, user.track, user.governorate]);

  const toggleFollowTeacher = (teacherId: string) => {
    playSoftClick();
    setFollowedTeachers((prev) => {
      const next = prev.includes(teacherId) ? prev.filter((x) => x !== teacherId) : [...prev, teacherId];
      try {
        localStorage.setItem('studyhub_followed_teachers', JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(next.includes(teacherId) ? 'تمت متابعة المدرس بنجاح' : 'تم إلغاء المتابعة', 'success');
      return next;
    });
  };

  const todayMinutes = Math.round((user.today_focus_seconds || 2700) / 60);
  const dailyGoalMinutes = 120;
  const dailyProgressPct = Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100));
  const bacDaysLeft = Math.max(
    1,
    Math.ceil((new Date(user.bac_exam_date || '2027-06-15').getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const strongestSubject = mySubjects[0] || 'الفيزياء';
  const weakestSubject = mySubjects[mySubjects.length - 1] || 'الكيمياء';
  const pomoTotal = pomoMode === 'focus' ? 25 * 60 : 5 * 60;
  const pomoPct = Math.round(((pomoTotal - pomoSec) / pomoTotal) * 100);
  const pomoMinStr = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const pomoSecStr = String(pomoSec % 60).padStart(2, '0');

  const podium = leaders.slice(0, 3);
  const nextRankGap = leaders.length > 1 ? Math.max(15, (leaders[0]?.xp_weekly || 300) - (user.xp_weekly || 120)) : 45;

  return (
    <div className="space-y-6" dir="rtl">
      {/* 1. EGYPTIAN GREETING + DATE + MOTIVATION + QUICK HOMEWORK CTA */}
      <section className="sh-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-l from-[#6D28D9] to-[#A3E635]" />
        <div className="flex items-center gap-4 min-w-0">
          <AvatarBadge config={user.avatar} avatarUrl={user.avatar_url} name={user.name} size={60} isPremium={Boolean(user.is_premium)} />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sh-muted)] font-bold">
              <Calendar className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>{getEgyptianDateString()}</span>
              <span>·</span>
              <span className="text-[#6D28D9] dark:text-[#A3E635] font-extrabold">{trackCfg.nameAr}</span>
              <span>·</span>
              <span>باقي {bacDaysLeft} يوم على الامتحان</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold truncate">{getEgyptianGreeting(firstName)}</h1>
            <p className="text-xs text-[var(--sh-muted)] max-w-2xl">«{dailyQuote}»</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSoftClick();
              onNavigateTab('ai_solver');
            }}
            className="btn-3d btn-3d-lime px-4 py-2.5 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Brain className="w-4 h-4" />
            <span>حل واجب دلوقتي</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftClick();
              onOpenZiko();
            }}
            className="btn-3d btn-3d-primary px-4 py-2.5 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>اسأل زيكو</span>
          </button>
        </div>
      </section>

      {platform.monthly_prize_banner && (
        <div className="p-3.5 rounded-2xl bg-[#6D28D9]/10 dark:bg-[#8B5CF6]/15 border border-[#6D28D9]/25 text-xs font-extrabold flex items-center gap-2.5">
          <Trophy className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635] shrink-0" />
          <span>{platform.monthly_prize_banner}</span>
        </div>
      )}

      {/* 2. TODAY'S 4 METRICS + STRONGEST/WEAKEST SUBJECT */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sh-card sh-card-hover p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--sh-muted)]">
            <span>ساعات تركيز النهاردة</span>
            <Timer className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
          </div>
          <p className="font-mono-nums text-2xl font-extrabold">{(todayMinutes / 60).toFixed(1)} س</p>
          <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">هدفك: ساعتين ({dailyProgressPct}%)</p>
        </div>

        <div className="sh-card sh-card-hover p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--sh-muted)]">
            <span>الستريك والنقاط</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono-nums text-2xl font-extrabold">{user.streak_days || 1} يوم 🔥</p>
          <p className="text-[11px] font-bold text-[var(--sh-muted)]">{user.coins || 0} نقطة · {user.xp_weekly || 120} XP</p>
        </div>

        <div className="sh-card sh-card-hover p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--sh-muted)]">
            <span>نسبة التحسن الأسبوعية</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-mono-nums text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">+18%</p>
          <p className="text-[11px] font-bold text-[var(--sh-muted)]">{user.trees_completed || 0} شجرة مكتملة</p>
        </div>

        <div className="sh-card sh-card-hover p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--sh-muted)]">
            <span>أقوى vs أضعف مادة</span>
            <Layers className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
          </div>
          <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 truncate">أقوى: {strongestSubject}</p>
          <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 truncate">تحتاج تركيز: {weakestSubject}</p>
        </div>
      </section>

      {/* 3. CONTINUE WHERE YOU LEFT OFF + SUBJECT CHIPS (FIXED COLORS) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 sh-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold">كمّل منين ما وقفت</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('exams')}
              className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635] hover:underline cursor-pointer"
            >
              افتح بنك الأسئلة ←
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('videos')}
              className="p-4 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] hover:border-[#6D28D9] text-right flex items-center justify-between gap-3 cursor-pointer transition"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold text-[#6D28D9] dark:text-[#A3E635]">آخر فيديو شرح</p>
                <p className="text-xs font-extrabold truncate mt-0.5">{lastVideo?.title || 'كيرشوف والدوائر الكهربائية'}</p>
              </div>
              <Play className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('books')}
              className="p-4 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] hover:border-[#6D28D9] text-right flex items-center justify-between gap-3 cursor-pointer transition"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">آخر كتاب / ملخص</p>
                <p className="text-xs font-extrabold truncate mt-0.5">{lastBook?.title || 'ملخص قوانين التفاضل والتكامل'}</p>
              </div>
              <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </button>
          </div>

          <div className="pt-2">
            <p className="text-xs font-bold text-[var(--sh-muted)] mb-2">مواد شعبتك بألوانها الثابتة:</p>
            <div className="flex flex-wrap gap-2">
              {mySubjects.map((s) => {
                const t = getSubjectTheme(s);
                const Icon = t.icon;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onNavigateTab('ai_solver')}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition hover:-translate-y-0.5 ${t.badgeClass}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{s}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* EMBEDDED POMODORO 25/5 WIDGET + DND */}
        <div className="lg:col-span-5 sh-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-extrabold">تايمر بومودورو السريع (25/5)</h2>
              <p className="text-[11px] text-[var(--sh-muted)]">خلصت {pomoSessionsDone} / 4 جلسات النهاردة</p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                setDndEnabled((d) => !d);
                showToast(!dndEnabled ? 'تم تفعيل وضع عدم الإزعاج أثناء التركيز' : 'تم إيقاف وضع عدم الإزعاج', 'info');
              }}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                dndEnabled
                  ? 'bg-[#6D28D9] text-[#F5F3FF] border-[#6D28D9]'
                  : 'bg-[var(--sh-elevated)] border-[var(--sh-border)] text-[var(--sh-muted)]'
              }`}
            >
              <BellOff className="w-3.5 h-3.5" />
              <span>DND</span>
            </button>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-[var(--sh-elevated)]" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={pomoMode === 'focus' ? '#6D28D9' : '#A3E635'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="263.8"
                  strokeDashoffset={263.8 - (263.8 * pomoPct) / 100}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-nums text-lg font-extrabold">{pomoMinStr}:{pomoSecStr}</span>
                <span className="text-[10px] font-bold text-[var(--sh-muted)]">{pomoMode === 'focus' ? 'تركيز' : 'راحة'}</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick();
                    setPomoRunning((r) => !r);
                  }}
                  className="flex-1 btn-3d btn-3d-primary text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  {pomoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{pomoRunning ? 'إيقاف مؤقت' : 'ابدأ الجلسة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPomoRunning(false);
                    setPomoMode('focus');
                    setPomoSec(25 * 60);
                  }}
                  className="btn-3d btn-3d-ghost px-3"
                  aria-label="إعادة ضبط التايمر"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('focus_plus')}
                className="w-full py-2 rounded-xl border border-[var(--sh-border)] text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635] hover:bg-[var(--sh-elevated)] cursor-pointer"
              >
                افتح مذاكرة بلس (بالكاميرا + المزرعة 3D) ←
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WEEKLY CHART + FRIENDS ACTIVITY */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 sh-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold">إحصائيات مذاكرتك الأسبوعية (ساعات)</h2>
            <span className="text-xs font-bold text-[#6D28D9] dark:text-[#A3E635]">السبت — الجمعة</span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
            {[
              { day: 'السبت', hrs: 2.2 },
              { day: 'الأحد', hrs: 3.1 },
              { day: 'الاثنين', hrs: 2.5 },
              { day: 'الثلاثاء', hrs: 4.0 },
              { day: 'الأربعاء', hrs: 3.4 },
              { day: 'الخميس', hrs: 4.6 },
              { day: 'الجمعة', hrs: 2.8 },
            ].map((bar) => (
              <div key={bar.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono-nums text-[10px] font-bold text-[var(--sh-muted)]">{bar.hrs}س</span>
                <div
                  className="w-full max-w-[34px] rounded-t-xl bg-gradient-to-t from-[#6D28D9] to-[#A3E635] transition-all"
                  style={{ height: `${Math.round((bar.hrs / 5) * 100)}%` }}
                />
                <span className="text-[10px] font-bold">{bar.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 sh-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold flex items-center gap-2">
              <Users className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>أصحابك بيعملوا إيه دلوقتي</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('community')}
              className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635] cursor-pointer"
            >
              المجتمع ←
            </button>
          </div>
          <div className="space-y-2.5">
            {FRIENDS_ACTIVITY.map((f) => (
              <div key={f.name} className="p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold truncate">{f.name}</p>
                  <p className="text-[11px] text-[var(--sh-muted)] truncate">{f.action} · {f.time}</p>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-[#A3E635] text-[#1A1625] text-[10px] font-extrabold shrink-0">
                  {f.xp}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURED TEACHERS WITH REAL PROFILE MODAL */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
            <span>أشهر مدرسين StudyHub</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_TEACHERS.map((teacher) => {
            const theme = getSubjectTheme(teacher.subject);
            const isFollowing = followedTeachers.includes(teacher.id);
            return (
              <div key={teacher.id} className="sh-card sh-card-hover p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${theme.badgeClass}`}>
                      {teacher.subject}
                    </span>
                    <span className="text-[11px] font-extrabold text-amber-500 flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-current" /> {teacher.rating}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-extrabold">{teacher.name}</h3>
                  <p className="text-xs text-[var(--sh-muted)] line-clamp-2">{teacher.title}</p>
                  <p className="text-[11px] font-bold text-[var(--sh-muted)]">
                    {teacher.studentsCount} طالب · {teacher.summariesCount} ملخص
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick();
                    setActiveTeacher(teacher);
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                    isFollowing ? 'btn-3d btn-3d-emerald' : 'btn-3d btn-3d-ghost'
                  }`}
                >
                  {isFollowing ? '✓ متابَع · عرض الملف' : 'ملف المدرس والمتابعة'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. LEADERBOARD PODIUM WITH SCOPES (مصر / شعبتي / محافظتي / مدرستي / أصحابي) */}
      <section className="sh-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>لوحة شرف StudyHub</span>
            </h2>
            <p className="text-xs text-[var(--sh-muted)]">
              ترتيبك: {myRank ? `#${myRank}` : 'ضمن المتنافسين'} · فرقك عن الصدارة: {nextRankGap} XP
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Top 100 مصر' },
              { id: 'track', label: 'شعبتي' },
              { id: 'gov', label: 'محافظتي' },
              { id: 'school', label: 'مدرستي' },
              { id: 'friends', label: 'أصحابي' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  playSoftClick();
                  setRankScope(s.id as any);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  rankScope === s.id
                    ? 'bg-[#6D28D9] text-[#F5F3FF]'
                    : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {podium.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {podium.map((entry, idx) => (
              <div
                key={entry.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                  idx === 0
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-[var(--sh-elevated)] border-[var(--sh-border)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-nums text-base font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                    #{entry.rank}
                  </span>
                  <AvatarBadge config={entry.avatar} avatarUrl={entry.avatar_url} name={entry.name} size={38} isPremium={Boolean(entry.is_premium)} />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{entry.name}</p>
                    <p className="text-[11px] text-[var(--sh-muted)] truncate">{entry.governorate}</p>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <p className="font-mono-nums text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    {entry.xp_weekly} XP
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      showToast(`تم إرسال تحدي 60 ثانية لـ ${entry.name.split(' ')[0]}!`, 'info');
                      onNavigateTab('exams');
                    }}
                    className="btn-icon-sm text-[10px] font-extrabold text-[#6D28D9] dark:text-[#A3E635] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Swords className="w-3 h-3" /> تحدّاه
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AdBannerSlot user={user} ads={ads} onUpgradeVip={() => onNavigateTab('account')} />

      {/* TEACHER PROFILE MODAL */}
      {activeTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setActiveTeacher(null)}>
          <div className="max-w-md w-full sh-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-extrabold ${getSubjectTheme(activeTeacher.subject).badgeClass}`}>
                  {activeTeacher.subject} · {activeTeacher.badge}
                </span>
                <h3 className="font-display text-xl font-extrabold mt-2">{activeTeacher.name}</h3>
                <p className="text-xs text-[var(--sh-muted)] mt-0.5">
                  ⭐ {activeTeacher.rating} · {activeTeacher.studentsCount} متابع · {activeTeacher.summariesCount} ملخص وفيديو
                </p>
              </div>
              <button type="button" onClick={() => setActiveTeacher(null)} className="btn-icon-sm p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--sh-muted)]">{activeTeacher.bio}</p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleFollowTeacher(activeTeacher.id)}
                className={`flex-1 btn-3d text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                  followedTeachers.includes(activeTeacher.id) ? 'btn-3d-emerald' : 'btn-3d-primary'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>{followedTeachers.includes(activeTeacher.id) ? 'متابَع ✓' : 'متابعة المدرس'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTeacher(null);
                  onNavigateTab('videos');
                }}
                className="btn-3d btn-3d-ghost px-4 text-xs font-extrabold"
              >
                فيديوهات المدرس
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!teacherQuestion.trim()) return;
                playChime(false);
                showToast(`تم إرسال سؤالك إلى ${activeTeacher.name} وهيرد عليك قريب!`, 'success');
                setTeacherQuestion('');
              }}
              className="pt-2 border-t border-[var(--sh-border)] flex gap-2"
            >
              <input
                type="text"
                value={teacherQuestion}
                onChange={(e) => setTeacherQuestion(e.target.value)}
                placeholder={`اسأل ${activeTeacher.name} سؤال...`}
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
              />
              <button type="submit" className="btn-3d btn-3d-lime px-4 text-xs font-extrabold">
                إرسال
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
