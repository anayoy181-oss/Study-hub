import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  FileCheck2,
  Lock,
  PenTool,
  Play,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  HandwrittenGradeResult,
  MockExamPackage,
  UserProfile,
} from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playPauseAlert, playSoftClick } from '../utils/sound';

interface VipGraderMockViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onOpenVip: () => void;
}

function formatHMS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const VipGraderMockView: React.FC<VipGraderMockViewProps> = ({
  user,
  onUserUpdate,
  onOpenVip,
}) => {
  const isVip = Boolean(user.is_premium);
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  const [tab, setTab] = useState<'grader' | 'mocks'>('grader');

  // Handwritten Grader state
  const [subject, setSubject] = useState(mySubjects[0]);
  const [questionContext, setQuestionContext] = useState('');
  const [solutionText, setSolutionText] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [gradingLoading, setGradingLoading] = useState(false);
  const [gradingResult, setGradingResult] = useState<HandwrittenGradeResult | null>(null);
  const [history, setHistory] = useState<HandwrittenGradeResult[]>([]);
  const [error, setError] = useState('');

  // Mock Exams state
  const [mocks, setMocks] = useState<MockExamPackage[]>([]);
  const [activeMock, setActiveMock] = useState<MockExamPackage | null>(null);
  const [mockAnswers, setMockAnswers] = useState<Record<number, number>>({});
  const [mockSecondsLeft, setMockSecondsLeft] = useState(180 * 60);
  const [mockResultMsg, setMockResultMsg] = useState('');
  const [mockSubmitting, setMockSubmitting] = useState(false);

  const loadVipData = async () => {
    if (!isVip) return;
    try {
      const [hRes, mRes] = await Promise.all([
        apiFetch('/vip/handwritten-history'),
        apiFetch('/vip/mock-exams'),
      ]);
      setHistory(hRes.history || []);
      setMocks(mRes.mocks || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadVipData();
  }, [isVip]);

  useEffect(() => {
    if (!activeMock) return;
    const iv = setInterval(() => {
      setMockSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(iv);
  }, [activeMock]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setMimeType(f.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const cleanB64 = res.includes(',') ? res.split(',')[1] : res;
      setImageBase64(cleanB64);
    };
    reader.readAsDataURL(f);
  };

  const handleSubmitGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setError('');
    setGradingLoading(true);
    try {
      const res = await apiFetch('/vip/handwritten-grade', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64,
          mimeType,
          solutionText,
          subject,
          questionContext,
        }),
      });
      setGradingResult(res.grading);
      await loadVipData();
      playChime(true);
    } catch (err: any) {
      setError(err.message || 'تعذر تصحيح ورقة الإجابة');
    } finally {
      setGradingLoading(false);
    }
  };

  const handleStartMock = (mock: MockExamPackage) => {
    playSoftClick();
    setActiveMock(mock);
    setMockAnswers({});
    setMockResultMsg('');
    setMockSecondsLeft((mock.durationMinutes || 180) * 60);
  };

  const handleSubmitMock = async () => {
    if (!activeMock) return;
    playSoftClick();
    setMockSubmitting(true);
    let score = 0;
    const wrongQuestions: any[] = [];
    activeMock.questions.forEach((q, idx) => {
      const chosen = mockAnswers[idx];
      if (chosen === q.correctIndex) {
        score += 1;
      } else {
        wrongQuestions.push({
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          userAnswerIndex: chosen ?? -1,
          explanation: q.explanation,
          lawUsed: q.lawUsed,
        });
      }
    });

    try {
      const res = await apiFetch('/vip/mock-exams/submit', {
        method: 'POST',
        body: JSON.stringify({
          subject: activeMock.subject,
          score,
          total: activeMock.questions.length,
          wrongQuestions,
        }),
      });
      if (res.user) onUserUpdate(res.user);
      setMockResultMsg(res.message || `نتيجتك ${score}/${activeMock.questions.length}`);
      setActiveMock(null);
      if (score >= activeMock.questions.length * 0.6) playChime(true);
      else playPauseAlert();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setMockSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
            <Crown className="w-4 h-4" />
            <span>باقة يلا نذاكر VIP الحصرية</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            المصحح الآلي بالقلم الأحمر + الامتحانات الشاملة (3 ساعات)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            ارفع صورة حلّك اليدوي ليراجعه زيكو AI خطوة بخطوة بالقلم الأحمر ويحدد الدرجات المفقودة، أو خض محاكاة امتحان الوزارة الكامل.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120]">
          <button
            type="button"
            onClick={() => setTab('grader')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'grader'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            المصحح بالقلم الأحمر
          </button>
          <button
            type="button"
            onClick={() => setTab('mocks')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'mocks'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            امتحانات الـ 3 ساعات ({mocks.length})
          </button>
        </div>
      </section>

      {/* VIP LOCK OVERLAY FOR FREE USERS */}
      {!isVip && (
        <div className="rounded-2xl border border-amber-500/40 bg-white dark:bg-[#111827] p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            المصحح الآلي بالقلم الأحمر والامتحانات الشاملة متاحة لمشتركي VIP
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            احصل على تصحيح فوري لخطوات المسائل المقالية المكتوبة بخط اليد مع رصد كل نصف درجة مفقودة، وافتح نماذج محاكاة الوزارة 2026/2027 لمدة 3 ساعات + مضاعفة الـ XP بنسبة 1.5x.
          </p>
          <button
            type="button"
            onClick={onOpenVip}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Crown className="w-4 h-4" />
            <span>ترقية إلى VIP لفتح الميزة</span>
          </button>
        </div>
      )}

      {isVip && error && (
        <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-bold text-rose-500">
          {error}
        </div>
      )}

      {/* TAB 1: HANDWRITTEN GRADER */}
      {isVip && tab === 'grader' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitGrade}
            className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 space-y-4"
          >
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <PenTool className="w-4 h-4 text-rose-500" />
              <span>رفع ورقة الحل للتصحيح بالقلم الأحمر</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">المادة</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-xs font-bold"
                >
                  {mySubjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رأس المسألة / المطلوب (اختياري)</label>
                <input
                  type="text"
                  value={questionContext}
                  onChange={(e) => setQuestionContext(e.target.value)}
                  placeholder="مثال: مسألة معايرة أو إثبات رياضي..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">صورة ورقة الإجابة (اختياري إذا كتبت الخطوات)</label>
              <label className="w-full p-4 rounded-xl border border-dashed border-indigo-500/50 bg-slate-50 dark:bg-[#0B1120] flex flex-col items-center justify-center gap-1.5 cursor-pointer text-xs">
                <Upload className="w-5 h-5 text-indigo-500" />
                <span className="font-bold">
                  {imageBase64 ? 'تم إرفاق صورة ورقة الحل ✓' : 'اضغط لرفع صورة حلك بخط اليد'}
                </span>
                <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">أو اكتب خطوات الحل نصياً هنا</label>
              <textarea
                rows={4}
                value={solutionText}
                onChange={(e) => setSolutionText(e.target.value)}
                placeholder="اكتب خطواتك أو معادلاتك هنا ليتم مراجعتها خطوة بخطوة..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] text-xs leading-relaxed"
              />
            </div>

            <button
              type="submit"
              disabled={gradingLoading}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{gradingLoading ? 'زيكو بيصحح بالقلم الأحمر...' : 'تصحيح الورقة وإخراج التقرير'}</span>
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            {gradingResult ? (
              <div className="rounded-2xl border border-rose-500/30 bg-white dark:bg-[#111827] p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-rose-500">تقرير القلم الأحمر · {gradingResult.weakLessonTag}</span>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                      الدرجة النهائية: <span className="tabular-nums text-emerald-500">{gradingResult.totalScore} / {gradingResult.maxScore}</span>
                    </h3>
                  </div>
                  <Award className="w-7 h-7 text-amber-500 shrink-0" />
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed p-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-white/10">
                  {gradingResult.overallAdvice}
                </p>

                <div className="space-y-2.5">
                  {gradingResult.redPenAnnotations.map((ann, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                        ann.status === 'correct'
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : ann.status === 'partial'
                          ? 'border-amber-500/30 bg-amber-500/5'
                          : 'border-rose-500/30 bg-rose-500/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span>خطوة {ann.stepNumber}: {ann.studentText}</span>
                        <span className={ann.status === 'correct' ? 'text-emerald-500' : ann.status === 'partial' ? 'text-amber-500' : 'text-rose-500'}>
                          {ann.status === 'correct' ? 'صحيحة ✓' : ann.marksLost > 0 ? `خصم ${ann.marksLost}` : 'تحتاج تعديل'}
                        </span>
                      </div>
                      <p className="text-rose-600 dark:text-rose-300 font-semibold">{ann.redPenNote}</p>
                      {ann.modelCorrection && (
                        <p className="text-emerald-600 dark:text-emerald-300">
                          <strong>التصحيح النموذجي: </strong>{ann.modelCorrection}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 text-xs text-slate-500 dark:text-slate-400">
                ارفع ورقة الحل على اليمين ليظهر هنا تقرير القلم الأحمر التفصيلي لكل خطوة.
              </div>
            )}

            {history.length > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">أحدث الأوراق المصححة</h3>
                {history.slice(0, 4).map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setGradingResult(h)}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] flex items-center justify-between text-xs cursor-pointer hover:border-indigo-500"
                  >
                    <span className="font-bold truncate">{h.subject} · {h.weakLessonTag}</span>
                    <span className="tabular-nums font-extrabold text-emerald-500">{(h as any).score_out_of_20 ?? h.totalScore}/20</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 3-HOUR MOCK EXAMS */}
      {isVip && tab === 'mocks' && (
        <div className="space-y-4">
          {mockResultMsg && (
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{mockResultMsg}</span>
            </div>
          )}

          {!activeMock ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mocks.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-indigo-500 font-bold">
                      <FileCheck2 className="w-4 h-4" />
                      <span>{m.yearTag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{m.durationMinutes} دقيقة</span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{m.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {m.questions.length} سؤال مطابق لمواصفات الورقة الامتحانية · يغذي رادار الضعف وخزنة الأخطاء تلقائياً
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartMock(m)}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>بدء الامتحان الشامل (3 ساعات)</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{activeMock.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    أجبت {Object.keys(mockAnswers).length} من {activeMock.questions.length} سؤال
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3.5 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-500 text-sm font-extrabold tabular-nums inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {formatHMS(mockSecondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveMock(null)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {activeMock.questions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] space-y-3"
                  >
                    <div className="text-xs font-bold text-indigo-500 tabular-nums">
                      سؤال {qIdx + 1} · {q.lawUsed || activeMock.subject}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      <RichMessageRenderer content={q.question} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const chosen = mockAnswers[qIdx] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setMockAnswers({ ...mockAnswers, [qIdx]: oIdx })}
                            className={`p-3 rounded-xl border text-right text-xs font-semibold cursor-pointer ${
                              chosen
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={mockSubmitting}
                onClick={handleSubmitMock}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {mockSubmitting ? 'جاري تصحيح الامتحان الشامل...' : 'تسليم الامتحان الشامل واستلام النتيجة'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
