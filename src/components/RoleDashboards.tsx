import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Download,
  Flame,
  Gift,
  Plus,
  Printer,
  Send,
  Sparkles,
  Target,
  Trees,
  Users,
  Video,
} from 'lucide-react';
import { AdSettings, UserProfile } from '../types';
import { ALL_VALID_SUBJECT_NAMES, getTrackConfig } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { playChime, playSoftClick } from '../utils/sound';
import { useToast } from './ToastProvider';

export const TeacherDashboardView: React.FC<{ user: UserProfile }> = ({ user }) => {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<any[]>([]);
  const [liveClasses, setLiveClasses] = useState<any[]>([]);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(ALL_VALID_SUBJECT_NAMES[0]);
  const [lesson, setLesson] = useState('');
  const [summaryText, setSummaryText] = useState('');
  const [liveTitle, setLiveTitle] = useState('');
  const [schedule, setSchedule] = useState('النهاردة 9 مساءً');

  const load = async () => {
    const data = await apiFetch('/teacher/hub');
    setCourses(data.courses || []);
    setLiveClasses(data.liveClasses || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const addCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/teacher/course', {
      method: 'POST',
      body: JSON.stringify({
        title,
        subject,
        lesson_name: lesson || 'ملخص شامل',
        description: summaryText || 'شرح وحل أسئلة',
      }),
    });
    setTitle('');
    setLesson('');
    setSummaryText('');
    setWizardStep(1);
    playChime(true);
    showToast('تم نشر الكورس والملخص بنجاح!', 'success');
    await load();
  };

  const addLive = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/teacher/live-class', {
      method: 'POST',
      body: JSON.stringify({ title: liveTitle, subject, schedule_text: schedule }),
    });
    setLiveTitle('');
    playChime(true);
    showToast('تم جدولة الحصة المباشرة بنجاح', 'success');
    await load();
  };

  const totalStudents = courses.reduce((sum, c) => sum + Number(c.students_count || 0), 0);
  const estEarnings = totalStudents * 35;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="sh-card p-4">
          <span className="text-xs font-bold text-[var(--sh-muted)]">أهلاً أستاذ</span>
          <p className="text-lg font-extrabold mt-0.5">{user.name}</p>
        </div>
        <div className="sh-card p-4">
          <span className="text-xs font-bold text-[var(--sh-muted)] flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#6D28D9]" /> إجمالي الطلاب والتحميلات
          </span>
          <p className="text-2xl font-extrabold mt-1 text-[#6D28D9] dark:text-[#A3E635]">{totalStudents}</p>
        </div>
        <div className="sh-card p-4">
          <span className="text-xs font-bold text-[var(--sh-muted)] flex items-center gap-1">
            <Download className="w-3.5 h-3.5 text-[#10B981]" /> العائد التقديري للملخصات
          </span>
          <p className="text-2xl font-extrabold mt-1 text-[#10B981]">{estEarnings} ج.م</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 3-Step Course Wizard with Live Card Preview */}
        <form onSubmit={addCourse} className="lg:col-span-7 sh-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>إنشاء كورس / ملخص (خطوة {wizardStep} من 3)</span>
            </h3>
            <div className="flex gap-1">
              {([1, 2, 3] as const).map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setWizardStep(step)}
                  className={`w-7 h-7 rounded-lg text-xs font-extrabold cursor-pointer ${
                    wizardStep === step ? 'bg-[#6D28D9] text-white' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                  }`}
                >
                  {step}
                </button>
              ))}
            </div>
          </div>

          {wizardStep === 1 && (
            <div className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الكورس أو المذكرة..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
                >
                  {ALL_VALID_SUBJECT_NAMES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={lesson}
                  onChange={(e) => setLesson(e.target.value)}
                  placeholder="اسم الدرس / الوحدة"
                  className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold"
              >
                التالي: المحتوى والوصف
              </button>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={summaryText}
                onChange={(e) => setSummaryText(e.target.value)}
                placeholder="اكتب وصف الدرس وأهم النقاط اللي هيستفيد منها الطالب..."
                className="w-full p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setWizardStep(1)} className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-bold">
                  السابق
                </button>
                <button type="button" onClick={() => setWizardStep(3)} className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold">
                  التالي: المعاينة والنشر
                </button>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl border border-[#6D28D9]/30 bg-[var(--sh-elevated)] space-y-1.5">
                <span className="text-[11px] font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                  معاينة بطاقة الطالب · {subject}
                </span>
                <p className="text-base font-extrabold">{title || 'عنوان الكورس سيظهر هنا'}</p>
                <p className="text-xs text-[var(--sh-muted)]">{lesson || 'الوحدة الأولى'} — {summaryText || 'شرح وافٍ وتدريبات محلولة'}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setWizardStep(2)} className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-bold">
                  تعديل
                </button>
                <button type="submit" className="btn-3d btn-3d-lime px-6 py-2 text-xs font-extrabold inline-flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> نشر الآن للطلاب
                </button>
              </div>
            </div>
          )}
        </form>

        <form onSubmit={addLive} className="lg:col-span-5 sh-card p-5 space-y-3">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <Video className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> جدولة حصة لايف
          </h3>
          <input
            type="text"
            required
            value={liveTitle}
            onChange={(e) => setLiveTitle(e.target.value)}
            placeholder="عنوان الحصة المباشرة"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm"
          />
          <input
            type="text"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            placeholder="الميعاد"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm"
          />
          <button type="submit" className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> حفظ الميعاد
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sh-card p-5 space-y-3">
          <h4 className="font-extrabold text-base">الكورسات المنشورة ({courses.length})</h4>
          {courses.map((c) => {
            const st = getSubjectTheme(c.subject);
            return (
              <div key={c.id} className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-extrabold" style={{ color: st.hex }}>
                    {c.subject} · {c.students_count} طالب
                  </span>
                  <p className="font-bold text-sm">{c.title}</p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="sh-card p-5 space-y-3">
          <h4 className="font-extrabold text-base">جدول الحصص اللايف ({liveClasses.length})</h4>
          {liveClasses.map((lc) => (
            <div key={lc.id} className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between">
              <div>
                <p className="font-bold text-sm">{lc.title}</p>
                <span className="text-xs text-[var(--sh-muted)]">{lc.subject}</span>
              </div>
              <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{lc.schedule_text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ParentDashboardView: React.FC = () => {
  const { showToast } = useToast();
  const [report, setReport] = useState<any>(null);
  const [voiceMsg, setVoiceMsg] = useState('');

  const load = async () => {
    const data = await apiFetch('/parent/report');
    setReport(data);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const sendReward = async (giveTree: boolean) => {
    const res = await apiFetch('/parent/send-reward', {
      method: 'POST',
      body: JSON.stringify({ points: 50, giveTree }),
    });
    playChime(true);
    showToast(res.message || 'تم إرسال المكافأة للطالب!', 'success');
    await load();
  };

  const sendVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceMsg.trim()) return;
    const res = await apiFetch('/parent/voice-message', {
      method: 'POST',
      body: JSON.stringify({ message: voiceMsg.trim() }),
    });
    setVoiceMsg('');
    showToast(res.message || 'وصلت رسالة التشجيع للطالب!', 'success');
  };

  if (!report?.son) {
    return <div className="sh-card p-8 text-center text-sm font-bold text-[var(--sh-muted)]">جاري تحميل تقرير الطالب...</div>;
  }

  const son: UserProfile = report.son;

  return (
    <div className="space-y-6" dir="rtl">
      <div className="sh-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AvatarBadge name={son.name} avatarUrl={son.avatar_url} size={52} isPremium={Boolean(son.is_premium)} />
          <div>
            <h2 className="text-xl font-extrabold">{son.name}</h2>
            <p className="text-xs text-[var(--sh-muted)]">
              {son.grade} · {getTrackConfig(son.track).nameAr} · اختياري: {son.elective_subject}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums font-extrabold">
          <span className="px-3 py-2 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center gap-1.5">
            <Trees className="w-4 h-4" /> {son.trees_completed} شجرة
          </span>
          <span className="px-3 py-2 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center gap-1.5">
            <Flame className="w-4 h-4" /> {son.streak_days} يوم التزام
          </span>
          <span className="px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
            تحسن أسبوعي: +{report.improvementPct}%
          </span>
          <button
            type="button"
            onClick={() => {
              playSoftClick();
              window.print();
            }}
            className="btn-3d btn-3d-ghost px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-[#6D28D9]" /> طباعة التقرير
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="sh-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> تشجيع ومكافأة فورية
          </h3>
          <p className="text-xs text-[var(--sh-muted)]">ابعت لابنك نقط أو شجرة هدية على مجهوده في المذاكرة.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => sendReward(false)} className="btn-3d btn-3d-ghost flex-1 py-2.5 text-xs font-extrabold">
              إرسال +50 نقطة
            </button>
            <button type="button" onClick={() => sendReward(true)} className="btn-3d btn-3d-primary flex-1 py-2.5 text-xs font-extrabold">
              إرسال +50 نقطة وشجرة
            </button>
          </div>
        </div>

        <form onSubmit={sendVoice} className="sh-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold">رسالة تشجيع توصل عبر زيكو</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={voiceMsg}
              onChange={(e) => setVoiceMsg(e.target.value)}
              placeholder="عاش يا بطل كمل مذاكرة..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
            />
            <button type="submit" className="btn-3d btn-3d-lime px-4 py-2.5 text-xs font-extrabold flex items-center gap-1">
              <Send className="w-4 h-4" /> إرسال
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AdvertiserDashboardView: React.FC<{ ads: AdSettings | null }> = ({ ads }) => {
  const { showToast } = useToast();
  const [campTitle, setCampTitle] = useState('مراجعات الفيزياء والرياضيات — خصم الطلاب');
  const [campGov, setCampGov] = useState('كل المحافظات');
  const [campSubject, setCampSubject] = useState(ALL_VALID_SUBJECT_NAMES[0]);
  const [campBudget, setCampBudget] = useState(500);

  const estimatedReach = Math.round(campBudget * 28);

  return (
    <div className="space-y-6" dir="rtl">
      <div className="sh-card p-6 space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> لوحة المعلنين — إحصائيات الحملة التعليمية
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
          <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
            <span className="text-xs text-[var(--sh-muted)] font-bold">مرات الظهور</span>
            <p className="text-2xl font-extrabold mt-1">{ads?.impressions || 0}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
            <span className="text-xs text-[var(--sh-muted)] font-bold">النقرات</span>
            <p className="text-2xl font-extrabold mt-1">{ads?.clicks || 0}</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#6D28D9]/10 border border-[#6D28D9]/30">
            <span className="text-xs text-[#6D28D9] dark:text-[#A3E635] font-bold">مشاهدات الهدايا</span>
            <p className="text-2xl font-extrabold mt-1">{ads?.rewarded_views || 0}</p>
          </div>
        </div>
      </div>

      {/* Interactive Ad Targeting Campaign Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 sh-card p-5 space-y-3">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <Target className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" /> منشئ الحملات والاستهداف التعليمي
          </h3>
          <input
            type="text"
            value={campTitle}
            onChange={(e) => setCampTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={campGov}
              onChange={(e) => setCampGov(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
            >
              <option value="كل المحافظات">كل المحافظات</option>
              <option value="القاهرة والجيزة">القاهرة والجيزة</option>
              <option value="الإسكندرية والدلتا">الإسكندرية والدلتا</option>
              <option value="صعيد مصر">صعيد مصر</option>
            </select>
            <select
              value={campSubject}
              onChange={(e) => setCampSubject(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
            >
              {ALL_VALID_SUBJECT_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <label className="block text-xs font-bold space-y-1">
            <span>الميزانية اليومية: {campBudget} ج.م (وصول تقديري: {estimatedReach.toLocaleString('ar-EG')} طالب)</span>
            <input
              type="range"
              min={200}
              max={5000}
              step={100}
              value={campBudget}
              onChange={(e) => setCampBudget(Number(e.target.value))}
              className="w-full accent-[#6D28D9]"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              playChime(true);
              showToast('تم حفظ مسودة الحملة وإرسالها لمراجعة الإدارة', 'success');
            }}
            className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold"
          >
            إرسال طلب الحملة
          </button>
        </div>

        <div className="lg:col-span-5 sh-card p-5 space-y-3">
          <span className="text-[11px] font-extrabold text-[var(--sh-muted)]">معاينة ظهور الإعلان للطلاب</span>
          <div className="p-4 rounded-2xl border border-dashed border-[#6D28D9]/40 bg-[var(--sh-elevated)] space-y-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
              <Sparkles className="w-3 h-3" /> إعلان موجه لطلاب {campSubject} · {campGov}
            </span>
            <p className="text-sm font-extrabold">{campTitle}</p>
            <p className="text-xs text-[var(--sh-muted)]">اضغط لمعرفة تفاصيل المراجعات والخصومات المتاحة على StudyHub.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
