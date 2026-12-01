import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  Languages,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import {
  LanguageDrillPackage,
  MistakeVaultItem,
  UserProfile,
} from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playPauseAlert, playSoftClick } from '../utils/sound';

interface EmtihanakViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

const ARABIC_CATEGORIES = [
  'النحو',
  'البلاغة',
  'الأدب',
  'النصوص المتحررة',
  'القراءة المتحررة',
  'التعبير',
];

const FOREIGN_LANGUAGES = ['English', 'French', 'German', 'Italian'];
const FOREIGN_CATEGORIES = [
  'Grammar',
  'Vocabulary & Idioms',
  'Reading Comprehension',
  'Translation',
  'Writing & Essay',
];

interface GeneratedExamQuestion {
  vaultId: number | null;
  isTwin: boolean;
  subject: string;
  lesson_name: string;
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
  consecutive_correct: number;
}

export const EmtihanakView: React.FC<EmtihanakViewProps> = ({ user, onUserUpdate }) => {
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  const [tab, setTab] = useState<'vault' | 'languages'>('vault');

  // Vault & Custom Exam state
  const [mistakes, setMistakes] = useState<MistakeVaultItem[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [masteredCount, setMasteredCount] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [includeTwins, setIncludeTwins] = useState(true);

  const [examQuestions, setExamQuestions] = useState<GeneratedExamQuestion[] | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examSecondsLeft, setExamSecondsLeft] = useState(0);
  const [examSummary, setExamSummary] = useState('');
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Arabic & Foreign Languages Trainer state
  const [langMode, setLangMode] = useState<'arabic' | 'foreign'>('arabic');
  const [foreignLang, setForeignLang] = useState('English');
  const [langCategory, setLangCategory] = useState('النحو');
  const [drill, setDrill] = useState<LanguageDrillPackage | null>(null);
  const [drillLoading, setDrillLoading] = useState(false);
  const [flippedCard, setFlippedCard] = useState<Record<number, boolean>>({});
  const [drillAnswers, setDrillAnswers] = useState<Record<number, number>>({});

  // Writing Corrector state
  const [writingTopic, setWritingTopic] = useState('');
  const [writingText, setWritingText] = useState('');
  const [writingResult, setWritingResult] = useState<{
    score: number;
    maxScore: number;
    correctedText: string;
    grammarNotes: string[];
    styleFeedback: string;
  } | null>(null);
  const [writingLoading, setWritingLoading] = useState(false);

  const loadVault = async () => {
    try {
      const res = await apiFetch('/emtihanak/vault');
      setMistakes(res.mistakes || []);
      setActiveCount(Number(res.activeCount || 0));
      setMasteredCount(Number(res.masteredCount || 0));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadVault();
  }, []);

  useEffect(() => {
    if (!examQuestions || examSecondsLeft <= 0) return;
    const iv = setInterval(() => {
      setExamSecondsLeft((p) => (p <= 1 ? 0 : p - 1));
    }, 1000);
    return () => clearInterval(iv);
  }, [examQuestions]);

  const filteredMistakes = useMemo(() => {
    if (subjectFilter === 'all') return mistakes;
    return mistakes.filter((m) => m.subject === subjectFilter);
  }, [mistakes, subjectFilter]);

  const handleGenerateExam = async () => {
    playSoftClick();
    setGenerating(true);
    setError('');
    setExamSummary('');
    try {
      const res = await apiFetch('/emtihanak/generate', {
        method: 'POST',
        body: JSON.stringify({ subject: subjectFilter, includeTwins }),
      });
      const qs = res.questions || [];
      if (qs.length === 0) {
        setError('لا توجد أخطاء نشطة حالياً لهذه المادة — ممتاز! كل النقاط متقنة.');
        return;
      }
      setExamQuestions(qs);
      setExamAnswers({});
      setExamSecondsLeft(Number(res.durationSeconds || 300));
    } catch (err: any) {
      setError(err.message || 'تعذر صناعة امتحانك');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examQuestions) return;
    playSoftClick();
    setSubmitting(true);
    try {
      const results = examQuestions.map((q, idx) => ({
        vaultId: q.vaultId,
        isCorrect: examAnswers[idx] === q.correct_index,
      }));
      const res = await apiFetch('/emtihanak/submit', {
        method: 'POST',
        body: JSON.stringify({ results }),
      });
      if (res.user) onUserUpdate(res.user);
      setExamSummary(res.message);
      setExamQuestions(null);
      await loadVault();
      if ((res.newlyMastered || 0) > 0 || res.score >= Math.ceil(res.total / 2)) {
        playChime(true);
      } else {
        playPauseAlert();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDrill = async (modeArg?: 'arabic' | 'foreign', catArg?: string, langArg?: string) => {
    playSoftClick();
    const useMode = modeArg || langMode;
    const useCat = catArg || langCategory;
    const useLang = useMode === 'arabic' ? 'العربي - Arabic' : langArg || foreignLang;
    setDrillLoading(true);
    setError('');
    setFlippedCard({});
    setDrillAnswers({});
    try {
      const res = await apiFetch('/emtihanak/languages/drill', {
        method: 'POST',
        body: JSON.stringify({ mode: useMode, languageName: useLang, category: useCat }),
      });
      setDrill(res.drill);
    } catch (err: any) {
      setError(err.message || 'تعذر توليد التدريب');
    } finally {
      setDrillLoading(false);
    }
  };

  const handleCorrectWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writingText.trim()) return;
    playSoftClick();
    setWritingLoading(true);
    setError('');
    try {
      const targetLanguage = langMode === 'arabic' ? 'العربية (التعبير والنحو)' : foreignLang;
      const res = await apiFetch('/emtihanak/languages/correct-writing', {
        method: 'POST',
        body: JSON.stringify({
          languageName: targetLanguage,
          studentWriting: writingText,
          promptTopic: writingTopic,
        }),
      });
      setWritingResult(res.correction);
      playChime(true);
    } catch (err: any) {
      setError(err.message || 'تعذر تصحيح الكتابة');
    } finally {
      setWritingLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#E60000]">
            <Target className="w-4 h-4" />
            <span>امتحانك الشخصي + تأسيس العربي واللغات</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1A1A]">
            حول أخطائك إلى نقاط قوة مضمونة (2x إتقان متتالي)
          </h2>
          <p className="text-xs sm:text-sm text-[#666666]">
            كل خطأ يتسجل تلقائياً — حله صح مرتين متتاليتين مع أسئلة توأم AI ليصبح متقناً بالكامل.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7]">
          <button
            type="button"
            onClick={() => setTab('vault')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'vault' ? 'bg-[#E60000] text-white' : 'text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            خزنة الأخطاء ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('languages')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'languages' ? 'bg-[#E60000] text-white' : 'text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            تأسيس وتدريب العربي واللغات
          </button>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-[#CC0000]">
          {error}
        </div>
      )}

      {/* TAB 1: MISTAKES VAULT & CUSTOM EXAM */}
      {tab === 'vault' && (
        <div className="space-y-5">
          {examSummary && (
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-[#007A00] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{examSummary}</span>
            </div>
          )}

          {/* Controls */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums text-[#666666]">
              <span>
                أخطاء قيد التدريب: <strong className="text-[#CC0000]">{activeCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                نقاط تم إتقانها: <strong className="text-[#009900]">{masteredCount}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A]"
              >
                <option value="all">كل المواد</option>
                {mySubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1.5 text-xs font-bold text-[#1A1A1A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTwins}
                  onChange={(e) => setIncludeTwins(e.target.checked)}
                />
                <span>توليد أسئلة توأم AI</span>
              </label>

              <button
                type="button"
                disabled={generating}
                onClick={handleGenerateExam}
                className="px-4 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>{generating ? 'زيكو يجهز امتحانك...' : 'اصنع امتحانك الآن'}</span>
              </button>
            </div>
          </div>

          {/* Exam Runner */}
          {examQuestions && (
            <form
              onSubmit={handleSubmitExam}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
                <div>
                  <h3 className="text-base font-extrabold text-[#1A1A1A]">
                    امتحانك الشخصي المولّد من أخطائك ({examQuestions.length} سؤال)
                  </h3>
                  <p className="text-xs text-[#666666]">
                    الإجابة الصحيحة تقربك من إتقان نقطة الضعف نهائياً (2/2).
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-[#E60000] text-xs font-bold tabular-nums inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.floor(examSecondsLeft / 60)}:{String(examSecondsLeft % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="space-y-4">
                {examQuestions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#E60000]">
                        {q.isTwin ? 'سؤال توأم ذكي AI' : 'من خزنة أخطائك'} · {q.subject} ({q.lesson_name})
                      </span>
                      <span className="tabular-nums text-[#666666]">
                        تقدم الإتقان: {q.consecutive_correct}/2
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#1A1A1A]">
                      <RichMessageRenderer content={q.question_text} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setExamAnswers({ ...examAnswers, [qIdx]: oIdx })}
                          className={`p-3 rounded-xl border text-right text-xs font-semibold cursor-pointer transition ${
                            examAnswers[qIdx] === oIdx
                              ? 'border-[#E60000] bg-red-50 text-[#B80000]'
                              : 'border-[#E5E7EB] bg-white text-[#1A1A1A] hover:border-[#E60000]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting || Object.keys(examAnswers).length < examQuestions.length}
                  className="flex-1 py-3 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'جاري التقييم وتحديث الإتقان...' : 'تسليم امتحانك وتحديث الخزنة'}
                </button>
                <button
                  type="button"
                  onClick={() => setExamQuestions(null)}
                  className="px-4 py-3 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#1A1A1A] cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          {/* Mistakes Vault List */}
          {filteredMistakes.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-xs text-[#666666]">
              لا توجد أخطاء مسجلة حالياً في هذا التصنيف — استمر في التفوق.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMistakes.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#E60000]">
                      {m.subject} · {m.lesson_name}
                    </span>
                    {m.mastered ? (
                      <span className="font-bold text-[#009900] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> تم إتقانها
                      </span>
                    ) : (
                      <span className="font-bold text-[#666666] tabular-nums">
                        إتقان ({m.consecutive_correct}/2)
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-bold text-[#1A1A1A] leading-relaxed">
                    {m.question_text}
                  </p>

                  <p className="text-xs text-[#009900] font-semibold">
                    الإجابة الصحيحة: {m.options[m.correct_index] || '—'}
                  </p>

                  {m.explanation && (
                    <p className="text-xs text-[#666666] leading-relaxed">
                      {m.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ARABIC & FOREIGN LANGUAGES TRAINER */}
      {tab === 'languages' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLangMode('arabic');
                    setLangCategory(ARABIC_CATEGORIES[0]);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    langMode === 'arabic'
                      ? 'bg-[#E60000] text-white'
                      : 'border border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A]'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>العربي (100% باللغة العربية)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLangMode('foreign');
                    setLangCategory(FOREIGN_CATEGORIES[0]);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    langMode === 'foreign'
                      ? 'bg-[#E60000] text-white'
                      : 'border border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A]'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>اللغات الأجنبية (English / French / German / Italian)</span>
                </button>
              </div>

              {langMode === 'foreign' && (
                <select
                  value={foreignLang}
                  onChange={(e) => setForeignLang(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A]"
                >
                  {FOREIGN_LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Category Buttons */}
            <div className="flex flex-wrap gap-2">
              {(langMode === 'arabic' ? ARABIC_CATEGORIES : FOREIGN_CATEGORIES).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setLangCategory(cat);
                    handleLoadDrill(langMode, cat, foreignLang);
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    langCategory === cat
                      ? 'border-[#E60000] bg-red-50 text-[#E60000]'
                      : 'border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A] hover:border-[#E60000]'
                  }`}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                disabled={drillLoading}
                onClick={() => handleLoadDrill()}
                className="px-4 py-2 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{drillLoading ? 'جاري التوليد...' : 'توليد تدريب وبطاقات الآن'}</span>
              </button>
            </div>
          </section>

          {drill && (
            <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
              <div>
                <span className="text-xs font-bold text-[#E60000]">
                  {drill.languageName} · {drill.category}
                </span>
                <div className="mt-2 p-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs sm:text-sm leading-relaxed">
                  <RichMessageRenderer content={drill.ruleSummary} />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1A1A1A]">
                  بطاقات حفظ القواعد والكلمات (اضغط للقلب)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {drill.flashcards.map((fc, idx) => {
                    const flipped = Boolean(flippedCard[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setFlippedCard({ ...flippedCard, [idx]: !flipped })}
                        className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-right space-y-2 cursor-pointer hover:border-[#E60000]"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#666666]">
                          <span>{flipped ? 'المعنى / القاعدة' : 'المصطلح / القاعدة'}</span>
                          <RotateCcw className="w-3.5 h-3.5" />
                        </div>
                        <p className="text-sm font-bold text-[#1A1A1A]">
                          {flipped ? fc.back : fc.front}
                        </p>
                        {fc.hint && <p className="text-[11px] text-[#E60000]">{fc.hint}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[#1A1A1A]">تدريب تفاعلي فوري</h3>
                {drill.questions.map((q, qIdx) => {
                  const chosen = drillAnswers[qIdx];
                  const answered = chosen !== undefined;
                  return (
                    <div
                      key={qIdx}
                      className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] space-y-2.5"
                    >
                      <p className="text-sm font-bold text-[#1A1A1A]">{q.question}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const isRight = answered && oIdx === q.correctIndex;
                          const isWrong = answered && chosen === oIdx && oIdx !== q.correctIndex;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => setDrillAnswers({ ...drillAnswers, [qIdx]: oIdx })}
                              className={`p-3 rounded-xl border text-right text-xs font-semibold cursor-pointer ${
                                isRight
                                  ? 'border-[#009900] bg-emerald-50 text-[#007A00]'
                                  : isWrong
                                  ? 'border-[#CC0000] bg-red-50 text-[#CC0000]'
                                  : 'border-[#E5E7EB] bg-white text-[#1A1A1A]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p className="text-xs text-[#666666] pt-1">
                          <strong className="text-[#1A1A1A]">الشرح: </strong>
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Writing & Essay AI Corrector */}
          <form
            onSubmit={handleCorrectWriting}
            className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#1A1A1A]">
              <Languages className="w-4 h-4 text-[#E60000]" />
              <span>مصحح التعبير والـ Essay الفوري ({langMode === 'arabic' ? 'العربية' : foreignLang})</span>
            </div>

            <input
              type="text"
              value={writingTopic}
              onChange={(e) => setWritingTopic(e.target.value)}
              placeholder={
                langMode === 'arabic'
                  ? 'موضوع التعبير (مثال: دور الشباب في بناء المستقبل)'
                  : 'Essay Topic (e.g. Clean Energy and Technology)'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs text-[#1A1A1A]"
            />

            <textarea
              rows={4}
              value={writingText}
              onChange={(e) => setWritingText(e.target.value)}
              placeholder={
                langMode === 'arabic'
                  ? 'اكتب فقرة التعبير هنا ليقوم زيكو بتصحيح النحو والإملاء والأسلوب...'
                  : 'Write your paragraph or essay here for instant AI grammar & vocabulary correction...'
              }
              dir={langMode === 'arabic' ? 'rtl' : 'ltr'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs leading-relaxed text-[#1A1A1A]"
            />

            <button
              type="submit"
              disabled={writingLoading || !writingText.trim()}
              className="px-5 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{writingLoading ? 'جاري التصحيح اللغوي...' : 'صحح كتابتي الآن'}</span>
            </button>

            {writingResult && (
              <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] space-y-3 text-xs">
                <div className="flex items-center justify-between font-extrabold">
                  <span className="text-[#E60000]">التقييم اللغوي</span>
                  <span className="tabular-nums text-base text-[#1A1A1A]">
                    {writingResult.score} / {writingResult.maxScore}
                  </span>
                </div>
                <p className="text-[#666666]">{writingResult.styleFeedback}</p>
                <div className="p-3 rounded-xl bg-white border border-[#E5E7EB]">
                  <strong className="block mb-1 text-[#009900]">النص المصحح المحسّن:</strong>
                  <p className="leading-relaxed text-[#1A1A1A]" dir={langMode === 'arabic' ? 'rtl' : 'ltr'}>
                    {writingResult.correctedText}
                  </p>
                </div>
                {writingResult.grammarNotes?.length > 0 && (
                  <ul className="list-disc pr-4 space-y-1 text-[#666666]">
                    {writingResult.grammarNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
