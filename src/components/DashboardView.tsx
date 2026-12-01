import React from 'react';
import {
  Camera, Brain, FileText, Video, Droplets, Flame, Trees, Coins,
  Gift, Sparkles, ArrowLeft, ExternalLink, Crown, AlertTriangle,
  Shield, BookOpen, Layers, NotebookPen, Play, CheckCircle2,
} from 'lucide-react';
import { AdSettings, TaskItem, UserProfile, WeeklyStat } from '../types';
import { getStudentSubjectDetails, getTrackConfig } from '../constants/tracks';
import { FocusTree3D, getTreeStage } from './three/FocusTree3D';
import { AvatarBadge } from './three/Avatar3D';
import { TasksSection } from './TasksSection';
import { apiFetch } from '../utils/api';

interface DashboardViewProps {
  user: UserProfile;
  tasks: TaskItem[];
  weeklyStats: WeeklyStat[];
  ads: AdSettings | null;
  onNavigate: (tab: string) => void;
  onStartSubjectFocus: (subject: string) => void;
  onTasksChange: (tasks: TaskItem[]) => void;
  onUserUpdate: (u: UserProfile) => void;
  onWatchRewardedAd: (reward: 'water' | 'coins' | 'outfit') => void;
}

function formatHoursMinutes(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}س ${m}د`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  tasks,
  weeklyStats,
  ads,
  onNavigate,
  onStartSubjectFocus,
  onTasksChange,
  onUserUpdate,
  onWatchRewardedAd,
}) => {
  const isPremium = Boolean(user.is_premium);
  const track = getTrackConfig(user.track);
  // STRICTLY 4 SUBJECTS ONLY: 3 Fixed + 1 Chosen Elective
  const myFourSubjects = getStudentSubjectDetails(user.track, user.elective_subject);
  const targetSec = user.study_mode === 'nocam_5h' ? 18000 : 7200;
  const pct = Math.min(100, Math.round((user.current_tree_seconds / targetSec) * 100));
  const stage = getTreeStage(pct);
  const maxDayHours = Math.max(2, ...weeklyStats.map((w) => w.hours));
  const totalHours = (user.total_focus_seconds / 3600).toFixed(1);

  const bacDaysLeft = Math.max(
    1,
    Math.ceil((new Date(user.bac_exam_date || '2027-06-15').getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const showDashboardAd =
    Boolean(ads?.ads_enabled) && ads?.placement === 'dashboard_bottom' && !isPremium;

  const handleAdClick = async () => {
    await apiFetch('/ads/track', { method: 'POST', body: JSON.stringify({ type: 'click' }) }).catch(() => {});
  };

  return (
    <div className="space-y-6">
      {/* PENDING TREE EXAM ALERT */}
      {user.pending_exam_mode && (
        <div className="p-4 rounded-2xl bg-[#FFC91F] border-2 border-[#111111]/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-[#FF2E4D] shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-[#111111]">
                وصلت 100%! باقيلك خطوة أخيرة لاستلام شجرتك رقم {user.trees_completed + 1}
              </h3>
              <p className="text-xs text-[#111111]/85 font-bold">
                {user.pending_exam_mode === 'nocam_5h'
                  ? 'امتحان إثبات مذاكرة قوي (سؤالين) — لو نجحت تاخد الشجرة والمكافأة، ولو سقطت التقدم هيتصفر!'
                  : 'امتحان إثبات مذاكرة خفيف (سؤال واحد) — نجاحك فيه يثبت شجرتك ومكافأتك!'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('focus')}
            className="px-4 py-2.5 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer whitespace-nowrap"
          >
            دخول امتحان الشجرة الآن
          </button>
        </div>
      )}

      {/* SECTION 1: TODAY'S FOCUS + BASSTHALK HERO */}
      <section className="yn-hero-blue p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] text-[#111111]">1. تركيز النهاردة</span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FFC91F] text-[#111111]">{track.nameAr}</span>
            <span className="px-2.5 py-1 rounded-lg bg-[#6ED95B] text-[#111111]">باقي {bacDaysLeft} يوم للامتحان</span>
            {isPremium && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFC91F] text-[#111111]">
                <Crown className="w-3.5 h-3.5 text-[#FF2E4D]" />
                GOLD بريميوم (×2)
              </span>
            )}
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight text-[#FFFFFF]">
            أهلاً يا {user.name.split(' ')[0]}! تركيز النهاردة:{' '}
            <span className="tabular-nums underline decoration-[#FFC91F] decoration-4 underline-offset-4">
              {formatHoursMinutes(user.today_focus_seconds)}
            </span>
          </h2>

          <p className="text-sm text-[#FFFFFF]/95 font-semibold">
            موادك الـ 4 فقط: التاريخ + الانجليزي + العربي + <strong>{myFourSubjects[3]?.name}</strong> · فاضلك{' '}
            <span className="tabular-nums font-extrabold text-[#FFC91F]">{100 - pct}%</span> وتكمل شجرتك رقم{' '}
            <span className="tabular-nums font-extrabold">{user.trees_completed + 1}</span>.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('focus')}
              className="p-3 rounded-2xl yn-btn-red text-right flex flex-col justify-between gap-2 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span className="text-xs font-extrabold">ابدأ المذاكرة</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('curriculum')}
              className="p-3 rounded-2xl yn-btn-green text-right flex flex-col justify-between gap-2 cursor-pointer"
            >
              <BookOpen className="w-5 h-5" />
              <span className="text-xs font-extrabold">منهجي (4 مواد)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="p-3 rounded-2xl bg-[#FFFFFF] text-[#111111] hover:bg-[#FFF8E7] text-right flex flex-col justify-between gap-2 cursor-pointer"
            >
              <Layers className="w-5 h-5 text-[#2EA5E8]" />
              <span className="text-xs font-extrabold">بطاقات SM-2</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sayed')}
              className="p-3 rounded-2xl yn-btn-yellow text-right flex flex-col justify-between gap-2 cursor-pointer"
            >
              <Video className="w-5 h-5 text-[#111111]" />
              <span className="text-xs font-extrabold">اسأل {user.sayed?.custom_name || 'سيد'}</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-[#111111]">
          <div className="p-4 rounded-2xl bg-[#FFFFFF]">
            <div className="flex items-center justify-between text-xs text-[#444444] font-extrabold mb-1">
              <span>أيام الالتزام</span>
              <Flame className="w-4 h-4 text-[#FF2E4D]" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#111111]">{user.streak_days} يوم</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FFC91F]">
            <div className="flex items-center justify-between text-xs text-[#111111] font-extrabold mb-1">
              <span>رصيد النقط</span>
              <Coins className="w-4 h-4 text-[#FF2E4D]" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#111111]">{user.coins}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FFFFFF]">
            <div className="flex items-center justify-between text-xs text-[#444444] font-extrabold mb-1">
              <span>أشجاري الكاملة</span>
              <Trees className="w-4 h-4 text-[#6ED95B]" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#111111]">{user.trees_completed}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FFFFFF]">
            <div className="flex items-center justify-between text-xs text-[#444444] font-extrabold mb-1">
              <span>بومودورو اليوم</span>
              <Droplets className="w-4 h-4 text-[#2EA5E8]" />
            </div>
            <p className="text-2xl font-extrabold tabular-nums text-[#111111]">
              {user.pomodoros_today ?? 0} / {user.target_pomodoros ?? 8}
            </p>
          </div>
        </div>
      </section>

      {/* 100 STUDY FEATURES & BACCALAUREATE PROOF AI SHORTCUT */}
      <section className="yn-card p-4 sm:p-5 border-2 border-[#38BDF8] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FFC91F] text-[#FF2E4D] flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#111111]">
              موسوعة الـ 100 ميزة + الذكاء الخارق لمنهج تانية بكالوريا (حل بالدليل 100%)
            </h3>
            <p className="text-xs text-[#444444]">
              اسأل في أي حرف في الـ 4 مواد بتوعك مع البرهان العلمي، أو استخدم ملخصات القوانين وطريقة فاينمان والاسترجاع النشط.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('features100')}
          className="px-5 py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer shrink-0"
        >
          فتح مركز الـ 100 ميزة والـ AI
        </button>
      </section>

      {/* STRICTLY 4 SUBJECTS GRID (3 FIXED + 1 ELECTIVE ONLY) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#111111]">موادك الدراسية (4 مواد فقط)</h3>
            <p className="text-xs text-[#444444]">
              3 مواد ثابتة للجميع + مادتك الاختيارية لشعبة {track.shortLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="px-3.5 py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer"
          >
            فتح المنهج وتبديل الاختيارية
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {myFourSubjects.map((subj) => (
            <div
              key={subj.id}
              className="yn-card p-5 flex flex-col justify-between gap-3 border-t-4"
              style={{ borderTopColor: subj.colorHex }}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                      subj.isFixed ? 'bg-[#E0F4FE] text-[#111111]' : 'bg-[#6ED95B] text-[#111111]'
                    }`}
                  >
                    {subj.isFixed ? 'مادة ثابتة' : 'مادتك الاختيارية'}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-[#6ED95B]" />
                </div>
                <h4 className="font-extrabold text-base text-[#111111]">{subj.name}</h4>
                <p className="text-xs text-[#444444] line-clamp-2">{subj.unitTitle}</p>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onStartSubjectFocus(subj.name)}
                  className="flex-1 py-2 rounded-xl yn-btn-blue text-[11px] font-extrabold cursor-pointer"
                >
                  ذاكرها الآن
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('curriculum')}
                  className="px-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/12 text-[11px] font-extrabold text-[#111111] cursor-pointer"
                >
                  الدروس
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MIDDLE GRID: SECTION 2. MY TREE + SECTION 3. TASKS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SECTION 2: MY TREE */}
        <section className="lg:col-span-5 yn-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold text-[#444444]">
                2. شجرتي {isPremium ? '· الشجرة الذهبية 👑' : ''}
              </span>
              <h3 className="text-lg font-extrabold text-[#111111]">المرحلة: {stage}</h3>
              <p className="text-xs text-[#444444]">
                التقدم {pct}% من هدف {user.study_mode === 'nocam_5h' ? '5 ساعات بدون كاميرا' : 'ساعتين بالكاميرا'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tree')}
              className="px-3 py-1.5 rounded-xl yn-btn-green text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>الغابة</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <FocusTree3D progressPercent={pct} heightClass="h-64" isPremium={isPremium} />

          <div className="w-full h-3 rounded-full bg-[#FFF2D1] overflow-hidden">
            <div className={`h-full ${isPremium ? 'bg-[#FFC91F]' : 'bg-[#6ED95B]'}`} style={{ width: `${pct}%` }} />
          </div>

          {!isPremium ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onWatchRewardedAd('water')}
                className="flex-1 py-2.5 px-3 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4 text-[#FF2E4D]" />
                <span>إعلان هدية (+2 مياه)</span>
              </button>
              <button
                type="button"
                onClick={() => onWatchRewardedAd('outfit')}
                className="flex-1 py-2.5 px-3 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>لبس أفاتار مجاني</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('avatar')}
                className="flex-1 py-2.5 px-3 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-4 h-4 text-[#FF2E4D]" />
                <span>دولاب الأفاتار مفتوح بالكامل</span>
              </button>
              <div className="px-3 py-2.5 rounded-xl bg-[#E0F4FE] text-[#111111] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap">
                <Shield className="w-4 h-4 text-[#FF2E4D]" />
                <span>حماية: {user.streak_protections}</span>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 3: TASKS */}
        <section className="lg:col-span-7">
          <TasksSection
            tasks={tasks}
            trackId={user.track}
            electiveSubject={user.elective_subject}
            isPremium={isPremium}
            onTasksChange={onTasksChange}
            onUserUpdate={onUserUpdate}
            compact
          />
        </section>
      </div>

      {/* SECTION 4: STATS + BASSTHALK LESSONS & TEACHERS */}
      <section className="yn-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold text-[#444444]">4. الإحصائيات</span>
            <h3 className="text-lg font-extrabold text-[#111111]">ساعات التركيز الأسبوعية</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('workspace')}
              className="px-3 py-1.5 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span>الجدول والملاحظات</span>
            </button>
            <span className="px-3 py-1.5 rounded-xl bg-[#FFC91F] text-sm font-extrabold tabular-nums text-[#111111]">
              إجمالي المذاكرة: {totalHours} ساعة
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
          {weeklyStats.map((item, idx) => {
            const barH = Math.max(8, Math.round((item.hours / maxDayHours) * 100));
            return (
              <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[11px] tabular-nums font-bold text-[#444444]">{item.hours}س</span>
                <div className="w-full max-w-[44px] flex-1 bg-[#FFF8E7] border border-[#111111]/10 rounded-xl flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-xl transition-all duration-300 ${
                      idx === weeklyStats.length - 1 ? 'bg-[#FFC91F]' : 'bg-[#38BDF8]'
                    }`}
                    style={{ height: `${barH}%` }}
                  />
                </div>
                <span className="text-xs font-extrabold text-[#444444]">{item.day}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* BASSTHALK LESSONS & CIRCULAR TEACHERS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 yn-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-[#111111]">دروس سريعة من موادك الـ 4</h3>
            <button
              type="button"
              onClick={() => onNavigate('homework')}
              className="text-xs font-extrabold text-[#2EA5E8] hover:underline cursor-pointer"
            >
              حل الواجب بالـ AI ←
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {myFourSubjects.map((s) => {
              const lesson = s.lessons[0];
              if (!lesson) return null;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onNavigate('curriculum')}
                  className="p-3.5 rounded-2xl yn-subtle text-right hover:border-[#2EA5E8] transition cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#2EA5E8]">
                    <span>{s.name.split(' - ')[0]}</span>
                    <span className="inline-flex items-center gap-1 text-[#FF2E4D]">
                      <Play className="w-3 h-3" /> {lesson.durationMin} د
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-[#111111] line-clamp-1">{lesson.title}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 yn-card p-6 space-y-4">
          <h3 className="text-lg font-extrabold text-[#111111]">أساتذة شعبة {track.shortLabel}</h3>
          <div className="grid grid-cols-2 gap-3">
            {track.teachers.slice(0, 4).map((t) => (
              <div key={t.id} className="p-3 rounded-2xl yn-subtle flex items-center gap-2.5">
                <AvatarBadge config={t.avatar} size={44} />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#111111] truncate">{t.name}</p>
                  <p className="text-[10px] font-bold text-[#444444] truncate">{t.subject}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DASHBOARD-ONLY NON-INTRUSIVE BOTTOM AD BANNER */}
      {showDashboardAd && ads && (
        <div className="yn-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-dashed border-[#111111]/25">
          <div>
            <span className="text-[11px] font-extrabold text-[#444444]">إعلان مدعوم · أسفل الرئيسية فقط</span>
            <h4 className="font-extrabold text-sm sm:text-base mt-0.5 text-[#111111]">{ads.banner_title}</h4>
            <p className="text-xs text-[#444444]">{ads.banner_subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('premium')}
              className="px-3.5 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5 text-[#FF2E4D]" />
              <span>إزالة الإعلانات — بريميوم (300 ج.م)</span>
            </button>
            <button
              type="button"
              onClick={handleAdClick}
              className="px-4 py-2 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>{ads.banner_cta}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
