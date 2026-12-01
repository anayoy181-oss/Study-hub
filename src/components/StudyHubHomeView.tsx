import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  Crown,
  Database,
  Flame,
  GraduationCap,
  Play,
  Sparkles,
  Swords,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import { AdSettings, NationalLeaderEntry, PlatformConfig, UserProfile } from '../types';
import { getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { AdBannerSlot } from './AdBannerSlot';
import { playChime, playSoftClick } from '../utils/sound';

interface StudyHubHomeViewProps {
  user: UserProfile;
  platform: PlatformConfig;
  ads: AdSettings | null;
  onNavigateTab: (tab: 'home' | 'videos' | 'books' | 'focus_plus' | 'account') => void;
  onOpenExamsModal: () => void;
  onOpenZiko: () => void;
}

interface FeaturedTeacher {
  id: string;
  name: string;
  subject: string;
  title: string;
  studentsCount: string;
  badge: string;
  accent: string;
  bio: string;
}

const FEATURED_TEACHERS: FeaturedTeacher[] = [
  {
    id: 't-ahmed',
    name: 'د. أحمد الديب',
    subject: 'الفيزياء الحديثة والكهربائية',
    title: 'معسكر ليلة الامتحان — 40 مسألة كيرشوف وحث',
    studentsCount: '18,400 طالب',
    badge: 'أستاذ معتمد',
    accent: 'from-[#4F46E5] to-[#06B6D4]',
    bio: 'مراجعة نهائية مركزة لقوانين الدوائر المغلقة والفيزياء الحديثة مع اختبارات تصحيح فوري.',
  },
  {
    id: 't-hanaa',
    name: 'د. هناء الزيني',
    subject: 'الكيمياء العضوية والتحليلية',
    title: 'خريطة تفاعلات العضوية كاملة في 3 محاضرات',
    studentsCount: '15,200 طالب',
    badge: 'الأكثر اشتراكاً',
    accent: 'from-[#10B981] to-[#06B6D4]',
    bio: 'ربط كل معادلات الأسترة والمعايرة بطريقة بصرية مختصرة تضمن الدرجة النهائية.',
  },
  {
    id: 't-karim',
    name: 'أ. كريم العدل',
    subject: 'الرياضيات البحتة والتطبيقية',
    title: 'بنك أفكار التفاضل والتكامل المتدرج',
    studentsCount: '14,800 طالب',
    badge: 'تانية بكالوريا',
    accent: 'from-[#F59E0B] to-[#EF4444]',
    bio: 'تدريب عملي على مسائل النهايات والتكامل والهندسة الفراغية بأسرع خطوات الحل.',
  },
  {
    id: 't-tariq',
    name: 'م. طارق المنصور',
    subject: 'البرمجة والخوارزميات',
    title: 'تأسيس Python وهياكل البيانات للمسارات التقنية',
    studentsCount: '11,600 طالب',
    badge: 'مسار عملي',
    accent: 'from-[#6366F1] to-[#10B981]',
    bio: 'شرح عملي للخوارزميات وتحليل Big-O وحل تحديات البرمجة التنافسية.',
  },
];

export const StudyHubHomeView: React.FC<StudyHubHomeViewProps> = ({
  user,
  platform,
  ads,
  onNavigateTab,
  onOpenExamsModal,
  onOpenZiko,
}) => {
  const trackCfg = getTrackConfig(user.track);
  const firstName = user.name.split(' ')[0] || user.name;

  const [leaders, setLeaders] = useState<NationalLeaderEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [rankScope, setRankScope] = useState<'all' | string>('all');
  const [activeTeacher, setActiveTeacher] = useState<FeaturedTeacher | null>(null);
  const [subscribedTeachers, setSubscribedTeachers] = useState<string[]>([]);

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
    apiFetch(`/leaderboard/national?track=${encodeURIComponent(rankScope)}`)
      .then((res) => {
        setLeaders(res.leaderboard || []);
        setMyRank(res.myRank ?? null);
      })
      .catch(() => {});
  }, [rankScope]);

  const podium = leaders.slice(0, 3);

  return (
    <div className="space-y-6" dir="rtl">
      {/* 1. CLEAN GREETING & QUICK TELEMETRY HEADER */}
      <section className="glass-card-3d p-5 sm:p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <AvatarBadge
            config={user.avatar}
            avatarUrl={user.avatar_url}
            name={user.name}
            size={60}
            isPremium={Boolean(user.is_premium)}
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#475569] dark:text-slate-400">
              <span className="text-[#4F46E5] dark:text-[#22D3EE] font-extrabold">{trackCfg.nameAr}</span>
              <span aria-hidden="true">·</span>
              <span>{user.elective_subject}</span>
              <span aria-hidden="true">·</span>
              <span>{user.governorate || 'القاهرة'}</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold truncate">
              أهلاً بعودتك، يا {firstName}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#F59E0B]" />
            <div>
              <span className="text-[10px] font-bold text-[#475569] dark:text-slate-400 block">سلسلة التركيز</span>
              <span className="text-sm font-extrabold tabular-nums">{user.streak_days || 1} يوم</span>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#10B981]" />
            <div>
              <span className="text-[10px] font-bold text-[#475569] dark:text-slate-400 block">نقاط الخبرة</span>
              <span className="text-sm font-extrabold text-[#10B981] tabular-nums">{user.xp_weekly || 0} XP</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftClick();
              onNavigateTab('focus_plus');
            }}
            className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Trees className="w-4 h-4" />
            <span>ابدأ جلسة تركيز</span>
          </button>
        </div>
      </section>

      {/* 2. FEATURED TEACHERS SHOWCASE (إعلانات المدرسين المعتمدين) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE] inline-flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>إعلانات المدرسين المعتمدين</span>
            </p>
            <h2 className="font-display text-lg sm:text-xl font-extrabold mt-0.5">
              انضم لأقوى المراجعات المباشرة والمسجلة
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playSoftClick();
              onNavigateTab('videos');
            }}
            className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE] hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            <span>كل الشروحات</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
          {FEATURED_TEACHERS.map((t) => {
            const isSub = subscribedTeachers.includes(t.id);
            return (
              <div
                key={t.id}
                className="min-w-[270px] sm:min-w-[300px] snap-start card-3d p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${t.accent} text-white font-display font-extrabold text-base flex items-center justify-center shadow-md`}>
                      {t.name.split(' ')[1]?.[0] || t.name[0]}
                    </div>
                    <span className="text-[11px] font-extrabold text-[#10B981]">
                      {t.badge} · {t.studentsCount}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-[#4F46E5] dark:text-[#22D3EE]">{t.subject}</p>
                    <h3 className="font-display text-base font-extrabold mt-0.5">{t.name}</h3>
                    <p className="text-xs text-[#475569] dark:text-slate-400 mt-1 leading-relaxed line-clamp-2">
                      {t.title}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSoftClick();
                    setActiveTeacher(t);
                  }}
                  className={`btn-3d w-full py-2.5 text-xs font-extrabold ${
                    isSub ? 'btn-3d-emerald' : 'btn-3d-primary'
                  }`}
                >
                  {isSub ? 'مشترك في المراجعة ✓' : 'اشترك / تصفح'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. QUICK RESUME & DAILY PROGRESS + EXAM SHORTCUTS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Resume Cards (7 cols) */}
        <div className="lg:col-span-7 glass-card-3d p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base sm:text-lg font-extrabold">استكمال المذاكرة السريع</h2>
            <span className="text-xs font-bold text-[#10B981] tabular-nums">
              {user.trees_completed} شجرة في واحتك
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onNavigateTab('videos');
              }}
              className="p-4 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 hover:border-[#4F46E5] text-right transition cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                <span className="inline-flex items-center gap-1.5">
                  <Play className="w-4 h-4" /> آخر فيديو مراجعة
                </span>
                <span className="tabular-nums">{lastVideo?.progress ?? 68}%</span>
              </div>
              <p className="text-xs sm:text-sm font-extrabold line-clamp-1">
                {lastVideo?.title || 'قوانين كيرشوف والدوائر الكهربائية'}
              </p>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#4F46E5]"
                  style={{ width: `${lastVideo?.progress ?? 68}%` }}
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onNavigateTab('books');
              }}
              className="p-4 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 hover:border-[#10B981] text-right transition cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-[#10B981]">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" /> آخر كتاب أو ملخص
                </span>
                <span className="tabular-nums">{lastBook?.pages ?? 142} ص</span>
              </div>
              <p className="text-xs sm:text-sm font-extrabold line-clamp-1">
                {lastBook?.title || 'كتاب الفيزياء الشامل — الفصل الأول'}
              </p>
              <p className="text-[11px] text-[#475569] dark:text-slate-400">
                اضغط لفتح القارئ الداخلي أو سؤال زيكو
              </p>
            </button>
          </div>
        </div>

        {/* Exam & Ziko Shortcuts (5 cols) */}
        <div className="lg:col-span-5 glass-card-3d p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">أدوات التفوق الفورية</p>
            <h2 className="font-display text-base sm:text-lg font-extrabold mt-0.5">
              بنك الأسئلة وتحديات السرعة
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onOpenExamsModal();
              }}
              className="btn-3d btn-3d-primary p-3.5 text-right flex flex-col gap-1"
            >
              <Database className="w-5 h-5" />
              <span className="text-xs font-extrabold">بنك الأسئلة (+2,040)</span>
              <span className="text-[10px] opacity-85">حل وتحدي 60 ثانية</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onOpenZiko();
              }}
              className="btn-3d btn-3d-emerald p-3.5 text-right flex flex-col gap-1"
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-xs font-extrabold">اسأل زيكو الآن</span>
              <span className="text-[10px] opacity-85">تصحيح صور وصوت وملفات</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. 3D PODIUM LEADERBOARD */}
      <section className="glass-card-3d p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#F59E0B]">
              <Trophy className="w-4 h-4" />
              <span>لوحة أوائل الجمهورية · StudyHub</span>
            </div>
            <h2 className="font-display text-lg font-extrabold mt-0.5">
              ترتيبك الآن: <span className="text-[#4F46E5] dark:text-[#22D3EE] tabular-nums">#{myRank ?? 1}</span>
              <span className="mx-2 text-slate-300 dark:text-slate-700">|</span>
              <span className="text-xs text-[#475569] dark:text-slate-400">
                {platform.monthly_prize_banner || 'جوائز شهرية لأكثر الطلاب زراعة لأشجار التركيز!'}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setRankScope('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                rankScope === 'all' ? 'bg-[#4F46E5] text-white' : 'text-[#475569] dark:text-slate-300'
              }`}
            >
              كل الجمهورية
            </button>
            <button
              type="button"
              onClick={() => setRankScope(user.track)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                rankScope === user.track ? 'bg-[#4F46E5] text-white' : 'text-[#475569] dark:text-slate-300'
              }`}
            >
              شعبتي
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {podium.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-slate-400 col-span-3">
              ابدأ جلسة تركيز في "مذاكرة بلس" لتظهر في صدارة لوحة الشرف!
            </p>
          ) : (
            podium.map((entry, idx) => (
              <div
                key={entry.id}
                className={`card-3d p-4 flex items-center justify-between gap-3 ${
                  idx === 0 ? 'ring-2 ring-[#F59E0B]/60' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl text-xs font-black flex items-center justify-center shrink-0 tabular-nums ${
                      idx === 0
                        ? 'bg-[#F59E0B] text-slate-950'
                        : idx === 1
                        ? 'bg-[#4F46E5] text-white'
                        : 'bg-[#10B981] text-white'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <AvatarBadge
                    config={entry.avatar}
                    avatarUrl={entry.avatar_url}
                    name={entry.name}
                    size={42}
                    isPremium={entry.is_premium}
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold truncate">{entry.name}</h3>
                    <p className="text-[11px] text-[#475569] dark:text-slate-400 truncate">{entry.governorate}</p>
                  </div>
                </div>
                <div className="text-left shrink-0 tabular-nums">
                  <span className="text-sm font-extrabold text-[#10B981] block">
                    {entry.trees_completed} شجرة
                  </span>
                  <span className="text-[10px] font-bold text-[#475569] dark:text-slate-400">
                    {entry.xp_weekly} XP
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <AdBannerSlot user={user} ads={ads} onUpgradeVip={() => onNavigateTab('account')} />

      {/* TEACHER DETAILS / SUBSCRIBE MODAL */}
      {activeTeacher && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveTeacher(null)}
        >
          <div
            className="max-w-md w-full card-3d p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">{activeTeacher.subject}</p>
                <h3 className="font-display text-lg font-extrabold mt-0.5">{activeTeacher.name}</h3>
              </div>
              <button type="button" onClick={() => setActiveTeacher(null)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm font-bold">{activeTeacher.title}</p>
            <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">{activeTeacher.bio}</p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  playChime(true);
                  setSubscribedTeachers((p) => (p.includes(activeTeacher.id) ? p : [...p, activeTeacher.id]));
                  setActiveTeacher(null);
                  onNavigateTab('videos');
                }}
                className="btn-3d btn-3d-emerald flex-1 py-2.5 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Crown className="w-4 h-4" />
                <span>تأكيد الاشتراك وفتح الشروحات</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTeacher(null)}
                className="btn-3d btn-3d-ghost px-4 py-2.5 text-xs font-extrabold"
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
