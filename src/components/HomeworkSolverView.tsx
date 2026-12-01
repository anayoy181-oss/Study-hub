import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Crop,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Wand2,
} from 'lucide-react';
import { HomeworkSolutionResult, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { RichMessageRenderer } from './RichMessageRenderer';
import { useToast } from './ToastProvider';

interface HomeworkSolverViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

interface LessonStudioPackage {
  extractedText: string;
  summaryPoints: string[];
  mindmapTree: string;
  creativePiece: string;
  easyQuestions: Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>;
  hardQuestions: Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>;
  flashcards: Array<{ front: string; back: string; hint: string }>;
}

export const HomeworkSolverView: React.FC<HomeworkSolverViewProps> = ({ user, onUserUpdate }) => {
  const { showToast } = useToast();
  const isPremium = Boolean(user.is_premium);
  const track = getTrackConfig(user.track);
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);

  const [modeTab, setModeTab] = useState<'solver' | 'lesson_studio'>('solver');
  const [subject, setSubject] = useState(mySubjects[0]);
  const [questionText, setQuestionText] = useState('');
  const [rawImageDataUrl, setRawImageDataUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [cropMode, setCropMode] = useState(false);
  const [cropZoom, setCropZoom] = useState(1);
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [adCountdown, setAdCountdown] = useState(0);
  const [solving, setSolving] = useState(false);
  const [solution, setSolution] = useState<HomeworkSolutionResult | null>(null);
  const [revealedStepsCount, setRevealedStepsCount] = useState(0);
  const [simpleLevels, setSimpleLevels] = useState<string[]>([]);
  const [generatedQuiz, setGeneratedQuiz] = useState<any[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [studentAttempt, setStudentAttempt] = useState('');
  const [correctionFeedback, setCorrectionFeedback] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [rated, setRated] = useState<'up' | 'down' | null>(null);

  // Lesson Studio + OCR state
  const [studioText, setStudioText] = useState('');
  const [creativeFormat, setCreativeFormat] = useState<'story' | 'song' | 'dialogue'>('story');
  const [studioLoading, setStudioLoading] = useState(false);
  const [studioResult, setStudioResult] = useState<LessonStudioPackage | null>(null);
  const [studioQAnswers, setStudioQAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!mySubjects.includes(subject)) setSubject(mySubjects[0]);
  }, [user.track, user.elective_subject, mySubjects, subject]);

  useEffect(() => {
    apiFetch('/ai/history').then((d) => setHistory(d.history || [])).catch(() => {});
  }, []);

  // Step-by-step typing reveal animation for solution
  useEffect(() => {
    if (!solution?.steps?.length) {
      setRevealedStepsCount(0);
      return;
    }
    setRevealedStepsCount(0);
    let idx = 0;
    const iv = setInterval(() => {
      idx += 1;
      setRevealedStepsCount(idx);
      if (idx >= solution.steps.length) clearInterval(iv);
    }, 260);
    return () => clearInterval(iv);
  }, [solution]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      setRawImageDataUrl(res);
      setImageBase64(res.split(',')[1] || '');
      setCropMode(true);
      setCropZoom(1);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!cropMode || !rawImageDataUrl || !cropCanvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = cropCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = 480;
      canvas.height = 300;
      ctx.fillStyle = '#0F0F1A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height) * cropZoom;
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    };
    img.src = rawImageDataUrl;
  }, [cropMode, rawImageDataUrl, cropZoom]);

  const applyCrop = () => {
    if (!cropCanvasRef.current) {
      setCropMode(false);
      return;
    }
    const cropped = cropCanvasRef.current.toDataURL('image/jpeg', 0.9);
    setRawImageDataUrl(cropped);
    setImageBase64(cropped.split(',')[1] || '');
    setCropMode(false);
    showToast('تم قص وتجهيز الصورة للذكاء الاصطناعي', 'success');
  };

  const executeSolve = async () => {
    setSolving(true);
    setSimpleLevels([]);
    setCorrectionFeedback('');
    setGeneratedQuiz([]);
    setRated(null);
    try {
      const res = await apiFetch('/ai/solve', {
        method: 'POST',
        body: JSON.stringify({ questionText, subject, imageBase64: imageBase64 || undefined, mimeType }),
      });
      setSolution(res.solution);
      if (res.user) onUserUpdate(res.user);
      playChime(false);
      showToast('تم حل المسألة بالـ 7 خطوات النموذجية!', 'xp', res.coinsEarned || 10);
      apiFetch('/ai/history').then((d) => setHistory(d.history || [])).catch(() => {});
    } catch (err: any) {
      showToast(err.message || 'تعذر حل المسألة حالياً', 'error');
    } finally {
      setSolving(false);
    }
  };

  const handleSolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() && !imageBase64) {
      showToast('اكتب المسألة أو ارفع صورتها الأول', 'error');
      return;
    }
    playSoftClick();
    if (user.is_premium) {
      executeSolve();
      return;
    }
    setAdCountdown(3);
    const iv = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          executeSolve();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleNotUnderstood = async () => {
    playSoftClick();
    try {
      const res = await apiFetch('/ai/explain', {
        method: 'POST',
        body: JSON.stringify({ questionText: questionText || solution?.finalAnswer || 'هذه المسألة', subject }),
      });
      setSimpleLevels(res.levels || []);
      showToast('جهزنا لك شرح أبسط بـ 3 طرق مختلفة', 'success');
    } catch (err: any) {
      showToast(err.message || 'تعذر التبسيط', 'error');
    }
  };

  const handleMakeQuizFromSolution = async () => {
    playSoftClick();
    try {
      const res = await apiFetch('/ai/make-quiz', {
        method: 'POST',
        body: JSON.stringify({ subject, lesson: solution?.weakLessonTag || questionText.slice(0, 40) || 'المسألة', count: 3 }),
      });
      setGeneratedQuiz(res.questions || []);
      setQuizAnswers({});
      showToast('تم إنشاء 3 أسئلة تدريبية على نفس الفكرة!', 'success');
    } catch (err: any) {
      showToast(err.message || 'تعذر إنشاء الاختبار', 'error');
    }
  };

  const handleSaveAsFlashcard = async () => {
    if (!solution) return;
    playSoftClick();
    try {
      await apiFetch('/flashcards', {
        method: 'POST',
        body: JSON.stringify({
          subject,
          front: questionText || `قانون: ${solution.lawAndWhy.slice(0, 60)}`,
          back: solution.finalAnswer,
          hint: solution.commonMistake,
        }),
      });
      showToast('تم حفظ المسألة في الفلاش كاردز بنجاح!', 'success');
    } catch (err: any) {
      showToast(err.message || 'تعذر الحفظ', 'error');
    }
  };

  const handleCopySolution = () => {
    if (!solution) return;
    const text = `حل StudyHub (${subject}):\nالمعطيات: ${solution.given.join(' - ')}\nالقانون: ${solution.lawAndWhy}\nالخطوات:\n${solution.steps.join('\n')}\nالناتج النهائي: ${solution.finalAnswer}\nتنبيه مهم: ${solution.commonMistake}`;
    navigator.clipboard?.writeText(text);
    showToast('تم نسخ الحل بالكامل!', 'success');
  };

  const handleShareWhatsApp = () => {
    if (!solution) return;
    const msg = encodeURIComponent(`شوف حل المسألة دي على StudyHub (${subject}):\nالناتج النهائي: ${solution.finalAnswer}\nالقانون: ${solution.lawAndWhy}`);
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const handleCorrectMySolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentAttempt.trim()) return;
    try {
      const res = await apiFetch('/ai/correct', {
        method: 'POST',
        body: JSON.stringify({ questionText, studentAttempt, subject }),
      });
      setCorrectionFeedback(res.result?.feedback || 'تم التقييم');
      showToast('تم تصحيح محاولتك بنجاح', 'success');
    } catch (err: any) {
      showToast(err.message || 'تعذر التصحيح', 'error');
    }
  };

  const handleRunLessonStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studioText.trim() && !imageBase64) {
      showToast('اكتب نص الدرس أو ارفع صورة الورقة المكتوبة بخط اليد', 'error');
      return;
    }
    setStudioLoading(true);
    try {
      const res = await apiFetch('/ai/lesson-studio', {
        method: 'POST',
        body: JSON.stringify({
          sourceText: studioText,
          subject,
          creativeFormat,
          imageBase64: imageBase64 || undefined,
          mimeType,
        }),
      });
      setStudioResult(res.studio);
      if (res.user) onUserUpdate(res.user);
      playChime(true);
      showToast('تم تحويل الدرس بالذكاء الاصطناعي بنجاح!', 'xp', 25);
    } catch (err: any) {
      showToast(err.message || 'تعذر تحويل الدرس', 'error');
    } finally {
      setStudioLoading(false);
    }
  };

  const handleSaveStudioFlashcards = async () => {
    if (!studioResult?.flashcards?.length) return;
    playSoftClick();
    try {
      for (const card of studioResult.flashcards) {
        await apiFetch('/flashcards', {
          method: 'POST',
          body: JSON.stringify({ subject, front: card.front, back: card.back, hint: card.hint }),
        });
      }
      showToast(`تم حفظ ${studioResult.flashcards.length} بطاقات فلاش كاردز في حسابك!`, 'success');
    } catch {
      showToast('تم حفظ البطاقات المتاحة', 'info');
    }
  };

  const subjTheme = getSubjectTheme(subject);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Mode Switcher + Subject Chips */}
      <section className="sh-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-extrabold flex items-center gap-2">
              <Brain className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>أستوديو حل الواجبات وتحويل الدروس · {track.shortLabel}</span>
            </h1>
            <p className="text-xs text-[var(--sh-muted)] mt-0.5">
              حل خطوة بخطوة بـ 7 صناديق ثابتة أو حوّل أي درس أو ورقة بخط اليد إلى ملخص و10 أسئلة وفلاش كاردز.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
            <button
              type="button"
              onClick={() => setModeTab('solver')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                modeTab === 'solver' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
              }`}
            >
              حل الواجب (7 خطوات)
            </button>
            <button
              type="button"
              onClick={() => setModeTab('lesson_studio')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                modeTab === 'lesson_studio' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
              }`}
            >
              أستوديو الدروس & OCR
            </button>
          </div>
        </div>

        {/* Fixed Subject Chips */}
        <div className="flex flex-wrap gap-2">
          {mySubjects.map((s) => {
            const t = getSubjectTheme(s);
            const Icon = t.icon;
            const active = subject === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => {
                  playSoftClick();
                  setSubject(s);
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  active ? `bg-gradient-to-l ${t.gradient} text-white border-transparent shadow-sm` : t.badgeClass
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{s}</span>
              </button>
            );
          })}
        </div>
      </section>

      {modeTab === 'solver' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            <form onSubmit={handleSolveSubmit} className="sh-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold ${subjTheme.badgeClass}`}>
                  المادة: {subject}
                </span>
                <span className="text-[11px] font-bold text-[var(--sh-muted)]">
                  {isPremium ? 'VIP: تحليل متقدم بدون انتظار' : '+10 نقاط على كل حل'}
                </span>
              </div>

              <textarea
                rows={3}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="اكتب المسألة أو السؤال هنا... أو صوّر السؤال بالكاميرا أو ارفع الصورة"
                className="w-full p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm focus:outline-none focus:border-[#6D28D9]"
              />

              {/* Image Upload + Camera + Crop Preview */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] hover:border-[#6D28D9] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                    <Camera className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                    <span>تصوير بالكاميرا</span>
                    <input type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />
                  </label>
                  <label className="px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] hover:border-[#6D28D9] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{imageBase64 ? 'تغيير الصورة ✓' : 'رفع من الجاليري'}</span>
                    <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
                  </label>
                  {rawImageDataUrl && (
                    <button
                      type="button"
                      onClick={() => setCropMode((c) => !c)}
                      className="px-3 py-2 rounded-xl border border-[var(--sh-border)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5" /> قص الصورة
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={solving || adCountdown > 0}
                  className="btn-3d btn-3d-primary px-6 py-2.5 text-xs sm:text-sm font-extrabold flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-[#A3E635]" />
                  <span>
                    {adCountdown > 0 ? `جاري التجهيز (${adCountdown})...` : solving ? 'جاري الحل...' : 'حل المسألة في 7 خطوات'}
                  </span>
                </button>
              </div>

              {cropMode && rawImageDataUrl && (
                <div className="p-4 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>قص وضبط تركيز المسألة قبل الحل</span>
                    <div className="flex items-center gap-2">
                      <span>تكبير:</span>
                      <input
                        type="range"
                        min={1}
                        max={2.4}
                        step={0.1}
                        value={cropZoom}
                        onChange={(e) => setCropZoom(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <canvas ref={cropCanvasRef} className="w-full max-w-md mx-auto rounded-xl border border-[var(--sh-border)]" />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setCropMode(false)} className="btn-3d btn-3d-ghost px-3 py-1.5 text-xs font-bold">
                      إلغاء
                    </button>
                    <button type="button" onClick={applyCrop} className="btn-3d btn-3d-lime px-4 py-1.5 text-xs font-extrabold">
                      تأكيد القص
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* FIXED 7-BOX ANSWER TEMPLATE */}
            {solution && (
              <div className="sh-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--sh-border)]">
                  <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                    قالب الحل النموذجي (7 خطوات ثابتة)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={handleCopySolution} className="btn-icon-sm px-2.5 py-1.5 rounded-lg bg-[var(--sh-elevated)] text-xs font-bold flex items-center gap-1 cursor-pointer">
                      <Copy className="w-3.5 h-3.5" /> نسخ
                    </button>
                    <button type="button" onClick={handleShareWhatsApp} className="btn-icon-sm px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer">
                      <Share2 className="w-3.5 h-3.5" /> مشاركة واتساب
                    </button>
                  </div>
                </div>

                {/* Box 1: المعطيات */}
                <div className="p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
                  <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635] mb-1.5">1. المعطيات المستخرجة:</p>
                  <ul className="list-disc list-inside text-xs space-y-1">
                    {(solution.given || []).map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>

                {/* Box 2: القانون وليه اخترناه */}
                <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25">
                  <p className="text-xs font-extrabold text-blue-700 dark:text-blue-300 mb-1">2. القانون المستخدم وليه اخترناه:</p>
                  <RichMessageRenderer content={solution.lawAndWhy || ''} />
                </div>

                {/* Box 3: خطوات مرقمة متحركة */}
                <div className="p-4 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2">
                  <p className="text-xs font-extrabold">3. خطوات الحل المرقمة:</p>
                  {(solution.steps || []).slice(0, revealedStepsCount).map((st, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-xs flex gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#6D28D9] text-[#F5F3FF] flex items-center justify-center text-[10px] font-extrabold shrink-0">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <RichMessageRenderer content={st} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Box 4: الناتج النهائي في بوكس */}
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40">
                  <p className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 mb-1">4. الناتج النهائي:</p>
                  <div className="text-sm font-extrabold">
                    <RichMessageRenderer content={solution.finalAnswer || ''} />
                  </div>
                </div>

                {/* Box 5: خطأ شائع في بوكس أحمر */}
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/35 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-extrabold text-red-600 dark:text-red-300">5. احذر الخطأ الشائع في الامتحان:</p>
                    <p className="mt-0.5">{solution.commonMistake}</p>
                  </div>
                </div>

                {/* Box 6: مثال من الحياة المصرية */}
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                  <p className="font-extrabold text-amber-700 dark:text-amber-300 mb-1">6. مثال بسيط من حياتنا المصرية:</p>
                  <p>{solution.proofAndVerification || `تطبيق عملي مباشر على ${subject}: تخيل الفكرة زي حساب استهلاك الكهرباء أو توزيع المهام اليومي بدقة.`}</p>
                </div>

                {/* Box 7: سؤال فهمت؟ + أزرار التفاعل */}
                <div className="p-4 rounded-xl bg-[#6D28D9]/10 border border-[#6D28D9]/25 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold">7. ها يا بطل.. فهمت المسألة كويس؟</p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRated('up');
                          showToast('شكراً لتقييمك الإيجابي! استمر 💪', 'success');
                        }}
                        className={`btn-icon-sm px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                          rated === 'up' ? 'bg-emerald-500 text-white border-emerald-500' : 'border-[var(--sh-border)]'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" /> مفيد
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRated('down');
                          handleNotUnderstood();
                        }}
                        className={`btn-icon-sm px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                          rated === 'down' ? 'bg-red-500 text-white border-red-500' : 'border-[var(--sh-border)]'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" /> محتاج توضيح
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={handleNotUnderstood} className="btn-3d btn-3d-danger px-3.5 py-2 text-xs font-extrabold flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" /> مش فاهم — اشرح تاني أسهل
                    </button>
                    <button type="button" onClick={handleMakeQuizFromSolution} className="btn-3d btn-3d-primary px-3.5 py-2 text-xs font-extrabold flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5" /> اعملي امتحان على الفكرة
                    </button>
                    <button type="button" onClick={handleSaveAsFlashcard} className="btn-3d btn-3d-lime px-3.5 py-2 text-xs font-extrabold flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" /> احفظ فلاش كاردز
                    </button>
                  </div>
                </div>

                {simpleLevels.length > 0 && (
                  <div className="p-4 rounded-xl bg-[var(--sh-elevated)] space-y-2">
                    <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">شرح أبسط بـ 3 طرق:</p>
                    {simpleLevels.map((lvl, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-[var(--sh-surface-solid)] text-xs">
                        {lvl}
                      </div>
                    ))}
                  </div>
                )}

                {generatedQuiz.length > 0 && (
                  <div className="p-4 rounded-xl bg-[var(--sh-elevated)] space-y-3">
                    <p className="text-xs font-extrabold">اختبار سريع على نفس الفكرة:</p>
                    {generatedQuiz.map((q, qi) => (
                      <div key={qi} className="p-3 rounded-xl bg-[var(--sh-surface-solid)] space-y-2 text-xs">
                        <p className="font-bold">{qi + 1}. {q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {(q.options || []).map((opt: string, oi: number) => {
                            const picked = quizAnswers[qi];
                            const right = q.correctIndex === oi;
                            return (
                              <button
                                key={oi}
                                type="button"
                                onClick={() => setQuizAnswers((p) => ({ ...p, [qi]: oi }))}
                                className={`p-2 rounded-lg border text-right cursor-pointer ${
                                  picked === undefined
                                    ? 'border-[var(--sh-border)]'
                                    : right
                                    ? 'bg-emerald-500/15 border-emerald-500 font-bold'
                                    : picked === oi
                                    ? 'bg-red-500/15 border-red-500'
                                    : 'opacity-70'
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
                )}

                <form onSubmit={handleCorrectMySolution} className="pt-2 border-t border-[var(--sh-border)] space-y-2">
                  <p className="text-xs font-extrabold">اكتب حلك بإيدك وزيكو هيصححهولك بالدرجة:</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={studentAttempt}
                      onChange={(e) => setStudentAttempt(e.target.value)}
                      placeholder="اكتب خطوتك أو إجابتك هنا..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
                    />
                    <button type="submit" className="btn-3d btn-3d-emerald px-4 text-xs font-extrabold">
                      صححلي
                    </button>
                  </div>
                  {correctionFeedback && (
                    <p className="p-2.5 rounded-xl bg-emerald-500/10 text-xs font-bold">{correctionFeedback}</p>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* Sidebar: Recent Solutions History */}
          <aside className="lg:col-span-4 sh-card p-5 space-y-3">
            <h3 className="font-display text-base font-extrabold flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>آخر مسائل حليتها</span>
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-[var(--sh-muted)]">لسه محليتش مسائل، جرب تحل أول مسألة دلوقتي!</p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {history.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setSubject(h.subject || mySubjects[0]);
                      setQuestionText(h.question_text || '');
                      setSolution(h.solution || null);
                    }}
                    className="w-full p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] hover:border-[#6D28D9] text-right cursor-pointer"
                  >
                    <p className="text-[11px] font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{h.subject}</p>
                    <p className="text-xs font-bold line-clamp-2 mt-0.5">{h.question_text}</p>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* LESSON STUDIO & HANDWRITING OCR TAB */
        <div className="space-y-6">
          <form onSubmit={handleRunLessonStudio} className="sh-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>حوّل أي درس أو صورة ورق بخط اليد لحزمة مذاكرة كاملة (OCR)</span>
              </h2>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold">
                {[
                  { id: 'story', label: 'قصة قصيرة' },
                  { id: 'song', label: 'أغنية حفظ' },
                  { id: 'dialogue', label: 'حوار مسرحي' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCreativeFormat(f.id as any)}
                    className={`px-3 py-1 rounded-lg cursor-pointer ${
                      creativeFormat === f.id ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              value={studioText}
              onChange={(e) => setStudioText(e.target.value)}
              placeholder="اكتب عنوان أو نص الدرس هنا... أو ارفع صورة كشكولك بخط اليد لقراءتها بالـ OCR وتحويلها فوراً!"
              className="w-full p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="px-4 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer">
                <ImageIcon className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                <span>{imageBase64 ? 'تم إرفاق الصورة للـ OCR ✓' : 'رفع صورة ورق أو كشكول (OCR)'}</span>
                <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              </label>

              <button type="submit" disabled={studioLoading} className="btn-3d btn-3d-lime px-6 py-2.5 text-xs sm:text-sm font-extrabold">
                {studioLoading ? 'جاري التحليل والتحويل...' : 'حوّل الدرس (ملخص + خريطة + 10 أسئلة + كاردز)'}
              </button>
            </div>
          </form>

          {studioResult && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="sh-card p-5 space-y-2">
                  <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">النص المستخرج (OCR):</p>
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{studioResult.extractedText}</p>
                </div>

                <div className="sh-card p-5 space-y-2">
                  <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">6 نقاط تلخيصية مركزة:</p>
                  <ul className="space-y-1.5 text-xs">
                    {studioResult.summaryPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="sh-card p-5 space-y-2">
                  <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">خريطة ذهنية للدرس:</p>
                  <pre className="p-3 rounded-xl bg-[var(--sh-elevated)] text-xs whitespace-pre-wrap font-sans leading-relaxed">
                    {studioResult.mindmapTree}
                  </pre>
                </div>
                <div className="sh-card p-5 space-y-2">
                  <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400">الدرس بطريقة إبداعية ممتعة:</p>
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{studioResult.creativePiece}</p>
                </div>
              </div>

              {/* 5 Easy + 5 Hard Questions */}
              <div className="sh-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold">بنك أسئلة الدرس (5 سهل + 5 صعب)</h3>
                  <button type="button" onClick={handleSaveStudioFlashcards} className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold">
                    احفظ الـ {studioResult.flashcards.length} فلاش كاردز في حسابك
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { title: '5 أسئلة تأسيسية (سهل)', list: studioResult.easyQuestions, keyPrefix: 'easy' },
                    { title: '5 أسئلة متفوقين (صعب)', list: studioResult.hardQuestions, keyPrefix: 'hard' },
                  ].map((group) => (
                    <div key={group.keyPrefix} className="space-y-2.5">
                      <p className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{group.title}</p>
                      {group.list.map((q, qi) => {
                        const qKey = `${group.keyPrefix}-${qi}`;
                        const picked = studioQAnswers[qKey];
                        return (
                          <div key={qKey} className="p-3 rounded-xl bg-[var(--sh-elevated)] space-y-1.5 text-xs">
                            <p className="font-bold">{qi + 1}. {q.question}</p>
                            <div className="space-y-1">
                              {q.options.map((opt, oi) => (
                                <button
                                  key={oi}
                                  type="button"
                                  onClick={() => setStudioQAnswers((p) => ({ ...p, [qKey]: oi }))}
                                  className={`w-full p-2 rounded-lg border text-right cursor-pointer ${
                                    picked === undefined
                                      ? 'border-[var(--sh-border)]'
                                      : q.correctIndex === oi
                                      ? 'bg-emerald-500/15 border-emerald-500 font-bold'
                                      : picked === oi
                                      ? 'bg-red-500/15 border-red-500'
                                      : 'opacity-70'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
