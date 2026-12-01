import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  Flag,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { AdSettings, QuestionBankItem, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { EmtihanakView } from './EmtihanakView';
import { SpeedBattlesView } from './SpeedBattlesView';
import { AdBannerSlot } from './AdBannerSlot';
import { playChime, playPauseAlert, playSoftClick } from '../utils/sound';
import { SkeletonGrid, useToast } from './ToastProvider';

interface ExamsHubViewProps {
  user: UserProfile;
  ads: AdSettings | null;
  onUserUpdate: (u: UserProfile) => void;
  onOpenVip: () => void;
  onAskZikoQuestion?: (q: QuestionBankItem) => void;
}

export const ExamsHubView: React.FC<ExamsHubViewProps> = ({
  user,
  ads,
  onUserUpdate,
  onOpenVip,
  onAskZikoQuestion,
}) => {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'qbank' | 'mock_runner' | 'emtihanak' | 'battle'>('qbank');

  const track = getTrackConfig(user.track);
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);

  // Question Bank state
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [totalCount, setTotalCount] = useState(2040);
  const [filteredCount, setFilteredCount] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [expandedExplain, setExpandedExplain] = useState<Record<number, boolean>>({});

  // Full Timed Mock Exam Runner state
  const [mockStarted, setMockStarted] = useState(false);
  const [mockSubmitted, setMockSubmitted] = useState(false);
  const [mockConfirmOpen, setMockConfirmOpen] = useState(false);
  const [mockQuestions, setMockQuestions] = useState<QuestionBankItem[]>([]);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<Record<number, number>>({});
  const [mockFlagged, setMockFlagged] = useState<number[]>([]);
  const [mockTimeLeft, setMockTimeLeft] = useState(20 * 60);

  const loadQuestions = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        track: user.track || 'all',
        subject: subjectFilter,
        unit: 'all',
        q: searchQuery,
        limit: '12',
        offset: String(targetPage * 12),
      });
      const res = await apiFetch(`/question-bank?${params.toString()}`);
      setQuestions(res.questions || []);
      setTotalCount(Number(res.totalCount || 2040));
      setFilteredCount(Number(res.filteredCount || 0));
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
    loadQuestions(0);
  }, [subjectFilter, searchQuery, user.track]);

  useEffect(() => {
    if (!mockStarted || mockSubmitted) return;
    const iv = setInterval(() => {
      setMockTimeLeft((s) => {
        if (s <= 1) {
          setMockSubmitted(true);
          playChime(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [mockStarted, mockSubmitted]);

  const startMockExam = async () => {
    playSoftClick();
    try {
      const res = await apiFetch(`/question-bank?track=${encodeURIComponent(user.track || 'all')}&limit=20&offset=0`);
      const list = (res.questions || []).slice(0, 20);
      if (list.length === 0) {
        showToast('تعذر تحميل أسئلة الامتحان الآن', 'error');
        return;
      }
      setMockQuestions(list);
      setMockIdx(0);
      setMockAnswers({});
      setMockFlagged([]);
      setMockTimeLeft(list.length * 60);
      setMockSubmitted(false);
      setMockStarted(true);
    } catch {
      showToast('تعذر بدء الامتحان التجريبي', 'error');
    }
  };

  const handleSelectOption = async (q: QuestionBankItem, optionIdx: number) => {
    if (selectedAnswers[q.id] !== undefined) return;
    playSoftClick();
    setSelectedAnswers((prev) => ({ ...prev, [q.id]: optionIdx }));
    setExpandedExplain((prev) => ({ ...prev, [q.id]: true }));
    try {
      const res = await apiFetch('/question-bank/answer', {
        method: 'POST',
        body: JSON.stringify({ questionId: q.id, selectedIndex: optionIdx }),
      });
      if (res.isCorrect) playChime(true);
      else playPauseAlert();
    } catch {
      // ignore
    }
  };

  const mockScore = useMemo(() => {
    return mockQuestions.reduce((acc, q, idx) => (mockAnswers[idx] === q.correct_option ? acc + 1 : acc), 0);
  }, [mockQuestions, mockAnswers]);

  const letters = ['أ', 'ب', 'ج', 'د'];
  const totalPages = Math.max(1, Math.ceil(filteredCount / 12));

  return (
    <div className="space-y-5" dir="rtl">
      {/* Sub-Tabs Navigation Bar */}
      <section className="sh-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-extrabold">امتحاناتي وبنك الأسئلة الشامل</h1>
          <p className="text-xs text-[var(--sh-muted)] mt-0.5">
            {track.nameAr} · {user.study_language === 'english' ? 'لغات EN (التاريخ والعربي بالعربية)' : 'عربي AR'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[var(--sh-border)] bg-[var(--sh-elevated)]">
          {[
            { id: 'qbank', label: `بنك الأسئلة (${totalCount}+)`, icon: Database },
            { id: 'mock_runner', label: 'امتحان شامل بمؤقت', icon: ClipboardCheck },
            { id: 'emtihanak', label: 'امتحانك من أخطائك', icon: Target },
            { id: 'battle', label: 'تحدي 60 ثانية', icon: Swords },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSoftClick();
                  setSubTab(tab.id as any);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                  subTab === tab.id ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)] hover:text-[var(--sh-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {subTab === 'qbank' && (
        <div className="space-y-4">
          <div className="sh-card p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--sh-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث داخل +2,040 سؤال..."
                className="w-full pr-9 pl-8 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold outline-none focus:border-[#6D28D9]"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="btn-icon-sm absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sh-muted)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSubjectFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                  subjectFilter === 'all' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                }`}
              >
                كل المواد
              </button>
              {mySubjects.map((s) => {
                const t = getSubjectTheme(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubjectFilter(s)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer ${
                      subjectFilter === s ? `bg-gradient-to-l ${t.gradient} text-white border-transparent` : t.badgeClass
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <SkeletonGrid count={4} columns={2} />
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const chosen = selectedAnswers[q.id];
                const answered = chosen !== undefined;
                const t = getSubjectTheme(q.subject_id);
                return (
                  <article key={q.id} className="sh-card p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                      <span className={`px-2.5 py-0.5 rounded-lg border ${t.badgeClass}`}>
                        {q.subject_id} · {q.unit_name}
                      </span>
                      <span className="text-[var(--sh-muted)]">سؤال #{page * 12 + idx + 1}</span>
                    </div>
                    <div className="text-sm font-extrabold">
                      <RichMessageRenderer content={q.question_text} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => {
                        const isChosen = chosen === oi;
                        const isRight = q.correct_option === oi;
                        let cls = 'bg-[var(--sh-elevated)] border-[var(--sh-border)]';
                        if (answered) {
                          if (isRight) cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-extrabold';
                          else if (isChosen) cls = 'bg-red-500/15 border-red-500 text-red-600 dark:text-red-300';
                        }
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={answered}
                            onClick={() => handleSelectOption(q, oi)}
                            className={`p-3 rounded-xl border text-right text-xs flex items-center justify-between gap-2 cursor-pointer ${cls}`}
                          >
                            <span><strong className="ml-1">{letters[oi]}.</strong> {opt}</span>
                            {answered && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                            {answered && isChosen && !isRight && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {expandedExplain[q.id] && (
                      <div className="p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] space-y-2 text-xs">
                        <p className="font-extrabold text-[#6D28D9] dark:text-[#A3E635]">القانون والتعليل: {q.law_used}</p>
                        <RichMessageRenderer content={q.detailed_model_answer} />
                        {onAskZikoQuestion && (
                          <button type="button" onClick={() => onAskZikoQuestion(q)} className="btn-3d btn-3d-primary px-3 py-1.5 text-[11px] font-extrabold inline-flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" /> اشرحلي يا زيكو
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => {
                    const p = Math.max(0, page - 1);
                    setPage(p);
                    loadQuestions(p);
                  }}
                  className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold disabled:opacity-40"
                >
                  السابق
                </button>
                <span className="text-xs font-bold">صفحة {page + 1} من {totalPages}</span>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => {
                    const p = page + 1;
                    setPage(p);
                    loadQuestions(p);
                  }}
                  className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold disabled:opacity-40"
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'mock_runner' && (
        <section className="sh-card p-5 sm:p-6 space-y-5">
          {!mockStarted ? (
            <div className="text-center space-y-4 py-6">
              <ClipboardCheck className="w-12 h-12 text-[#6D28D9] dark:text-[#A3E635] mx-auto" />
              <h2 className="font-display text-xl font-extrabold">محاكي الامتحان الشامل (20 سؤال بمؤقت)</h2>
              <p className="text-xs text-[var(--sh-muted)] max-w-md mx-auto">
                نظام امتحان متكامل بعدّاد دائري، خريطة أرقام الأسئلة، وضع علامة "مراجعة لاحقاً"، وتوقّع نتيجتك النهائية.
              </p>
              <button type="button" onClick={startMockExam} className="btn-3d btn-3d-lime px-8 py-3 text-sm font-extrabold">
                ابدأ الامتحان الشامل الآن
              </button>
            </div>
          ) : mockSubmitted ? (
            <div className="space-y-5">
              <div className="p-6 rounded-2xl bg-[#6D28D9] text-[#F5F3FF] text-center space-y-2">
                <p className="text-xs font-bold text-[#A3E635]">نتيجتك وتوقع مستواك في الامتحان النهائي</p>
                <p className="font-mono-nums text-4xl font-extrabold">{mockScore} / {mockQuestions.length}</p>
                <p className="text-xs font-bold">
                  التقدير المتوقع: {Math.round((mockScore / mockQuestions.length) * 100)}% —{' '}
                  {mockScore / mockQuestions.length >= 0.8 ? 'ممتاز ومنافس على الأوائل 🏆' : 'محتاج مراجعة سريعة للأخطاء بالأسفل'}
                </p>
                <button type="button" onClick={startMockExam} className="btn-3d btn-3d-lime px-5 py-2 text-xs font-extrabold mt-2 inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" /> إعادة الامتحان
                </button>
              </div>

              <div className="space-y-3">
                {mockQuestions.map((q, idx) => {
                  const ans = mockAnswers[idx];
                  const ok = ans === q.correct_option;
                  return (
                    <div key={q.id} className={`p-4 rounded-xl border text-xs space-y-1.5 ${ok ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-red-500/40 bg-red-500/5'}`}>
                      <p className="font-extrabold">{idx + 1}. {q.question_text}</p>
                      <p className="font-bold">إجابتك: {ans !== undefined ? q.options[ans] : 'لم يُجب'} · الصحيح: {q.options[q.correct_option]}</p>
                      <p className="text-[var(--sh-muted)]">{q.detailed_model_answer}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Top Timer & Progress Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--sh-border)]">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1.5 rounded-xl bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635] font-mono-nums text-xs font-extrabold flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {String(Math.floor(mockTimeLeft / 60)).padStart(2, '0')}:{String(mockTimeLeft % 60).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-extrabold">سؤال {mockIdx + 1} من {mockQuestions.length}</span>
                </div>
                <button type="button" onClick={() => setMockConfirmOpen(true)} className="btn-3d btn-3d-danger px-4 py-2 text-xs font-extrabold">
                  إنهاء وتسليم الامتحان
                </button>
              </div>

              {/* Numbered Grid Navigation */}
              <div className="flex flex-wrap gap-1.5">
                {mockQuestions.map((_, i) => {
                  const answered = mockAnswers[i] !== undefined;
                  const flagged = mockFlagged.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setMockIdx(i)}
                      className={`btn-icon-sm w-8 h-8 rounded-lg text-xs font-extrabold border cursor-pointer ${
                        mockIdx === i
                          ? 'bg-[#6D28D9] text-[#F5F3FF] border-[#6D28D9]'
                          : flagged
                          ? 'bg-amber-500/20 border-amber-500 text-amber-600'
                          : answered
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-600'
                          : 'bg-[var(--sh-elevated)] border-[var(--sh-border)]'
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              {/* Active Question */}
              {mockQuestions[mockIdx] && (
                <div className="p-5 rounded-2xl bg-[var(--sh-elevated)] space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{mockQuestions[mockIdx].subject_id}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMockFlagged((p) => (p.includes(mockIdx) ? p.filter((x) => x !== mockIdx) : [...p, mockIdx]))
                      }
                      className={`btn-icon-sm px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        mockFlagged.includes(mockIdx) ? 'bg-amber-500 text-white' : 'bg-[var(--sh-surface-solid)]'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" /> علامة مراجعة
                    </button>
                  </div>

                  <div className="text-sm sm:text-base font-extrabold">
                    <RichMessageRenderer content={mockQuestions[mockIdx].question_text} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {mockQuestions[mockIdx].options.map((opt, oi) => (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => setMockAnswers((p) => ({ ...p, [mockIdx]: oi }))}
                        className={`p-3.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                          mockAnswers[mockIdx] === oi
                            ? 'bg-[#6D28D9] text-[#F5F3FF] border-[#6D28D9]'
                            : 'bg-[var(--sh-surface-solid)] border-[var(--sh-border)]'
                        }`}
                      >
                        <strong className="ml-1">{letters[oi]}.</strong> {opt}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      disabled={mockIdx === 0}
                      onClick={() => setMockIdx((i) => Math.max(0, i - 1))}
                      className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold disabled:opacity-40"
                    >
                      السابق
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mockIdx + 1 < mockQuestions.length ? setMockIdx((i) => i + 1) : setMockConfirmOpen(true)
                      }
                      className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold"
                    >
                      {mockIdx + 1 < mockQuestions.length ? 'السؤال التالي' : 'تسليم الامتحان'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {mockConfirmOpen && (
            <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4" onClick={() => setMockConfirmOpen(false)}>
              <div onClick={(e) => e.stopPropagation()} className="max-w-sm w-full sh-card p-6 text-center space-y-4">
                <h3 className="font-display text-lg font-extrabold">تأكيد تسليم الامتحان؟</h3>
                <p className="text-xs text-[var(--sh-muted)]">
                  جاوبت على {Object.keys(mockAnswers).length} من أصل {mockQuestions.length} سؤال.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMockConfirmOpen(false);
                      setMockSubmitted(true);
                      playChime(true);
                    }}
                    className="flex-1 btn-3d btn-3d-primary text-xs font-extrabold"
                  >
                    نعم، احسب درجتي
                  </button>
                  <button type="button" onClick={() => setMockConfirmOpen(false)} className="btn-3d btn-3d-ghost px-4 text-xs font-bold">
                    رجوع
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {subTab === 'emtihanak' && <EmtihanakView user={user} onUserUpdate={onUserUpdate} />}
      {subTab === 'battle' && <SpeedBattlesView user={user} ads={ads} onUserUpdate={onUserUpdate} onOpenVip={onOpenVip} />}
      <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />
    </div>
  );
};
