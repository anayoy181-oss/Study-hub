import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Database,
  Search,
  Sparkles,
  Swords,
  Target,
  XCircle,
} from 'lucide-react';
import { AdSettings, QuestionBankItem, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { EmtihanakView } from './EmtihanakView';
import { SpeedBattlesView } from './SpeedBattlesView';
import { AdBannerSlot } from './AdBannerSlot';
import { playChime, playPauseAlert, playSoftClick } from '../utils/sound';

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
  const [subTab, setSubTab] = useState<'qbank' | 'emtihanak' | 'battle'>('qbank');

  const track = getTrackConfig(user.track);
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  // Question Bank state
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [totalCount, setTotalCount] = useState(2040);
  const [filteredCount, setFilteredCount] = useState(0);
  const [units, setUnits] = useState<string[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);

  // Per-question user selection state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [expandedExplain, setExpandedExplain] = useState<Record<number, boolean>>({});

  const loadQuestions = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        track: user.track || 'all',
        subject: subjectFilter,
        unit: unitFilter,
        q: searchQuery,
        limit: '12',
        offset: String(targetPage * 12),
      });
      const res = await apiFetch(`/question-bank?${params.toString()}`);
      setQuestions(res.questions || []);
      setTotalCount(Number(res.totalCount || 2040));
      setFilteredCount(Number(res.filteredCount || 0));
      if (Array.isArray(res.units)) setUnits(res.units);
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
    loadQuestions(0);
  }, [subjectFilter, unitFilter, searchQuery, user.track]);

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
      if (res.isCorrect) {
        playChime(true);
      } else {
        playPauseAlert();
      }
    } catch {
      // ignore
    }
  };

  const letters = ['أ', 'ب', 'ج', 'د'];
  const totalPages = Math.max(1, Math.ceil(filteredCount / 12));

  return (
    <div className="space-y-5" dir="rtl">
      {/* Sub-Tabs Navigation Bar */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#1A1A1A]">
            امتحاناتي والتدريبات الذكية
          </h1>
          <p className="text-xs text-[#666666] mt-0.5">
            {track.nameAr} · {user.study_language === 'english' ? 'لغات EN (التاريخ والعربي بالعربية)' : 'عربي AR'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7]">
          <button
            type="button"
            onClick={() => setSubTab('qbank')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              subTab === 'qbank'
                ? 'bg-[#E60000] text-white'
                : 'text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>بنك الأسئلة ({totalCount.toLocaleString('ar-EG')}+)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('emtihanak')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              subTab === 'emtihanak'
                ? 'bg-[#E60000] text-white'
                : 'text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>امتحانك من أخطائك</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('battle')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              subTab === 'battle'
                ? 'bg-[#E60000] text-white'
                : 'text-[#666666] hover:text-[#1A1A1A]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>تحدي الـ 60 ثانية</span>
          </button>
        </div>
      </section>

      {/* SUB-TAB 1: QUESTION BANK */}
      {subTab === 'qbank' && (
        <div className="space-y-5">
          {/* Filters Bar */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-[#666666] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن سؤال، درس، أو قانون..."
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-semibold text-[#1A1A1A] focus:outline-none focus:border-[#E60000]"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setUnitFilter('all');
              }}
              className="px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A]"
            >
              <option value="all">كل موادي الـ 4</option>
              {mySubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A]"
            >
              <option value="all">كل الوحدات والدروس</option>
              {units.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </section>

          {/* Questions List */}
          {loading ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-xs font-bold text-[#666666]">
              جاري تحميل أسئلة البنك...
            </div>
          ) : questions.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-[#666666] mx-auto" />
              <p className="text-sm font-bold text-[#1A1A1A]">لا توجد أسئلة مطابقة لبحثك</p>
              <button
                type="button"
                onClick={() => {
                  setSubjectFilter('all');
                  setUnitFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-[#E60000] text-white text-xs font-bold cursor-pointer"
              >
                عرض جميع الأسئلة
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {questions.map((q) => {
                const chosen = selectedAnswers[q.id];
                const answered = chosen !== undefined;
                const isRight = answered && chosen === q.correct_option;

                return (
                  <article
                    key={q.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#E60000]">
                        {q.subject_id} · {q.unit_name}
                      </span>
                      {answered && (
                        <span
                          className={`font-bold inline-flex items-center gap-1 ${
                            isRight ? 'text-[#009900]' : 'text-[#CC0000]'
                          }`}
                        >
                          {isRight ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> إجابة صحيحة (+5 نقاط)
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" /> حُفظ في امتحانك للمراجعة
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="text-sm sm:text-base font-bold text-[#1A1A1A] leading-relaxed">
                      <RichMessageRenderer content={q.question_text} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, idx) => {
                        const isCorrectOpt = idx === q.correct_option;
                        const isChosenOpt = chosen === idx;
                        let style =
                          'border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A] hover:border-[#E60000]';
                        if (answered) {
                          if (isCorrectOpt) {
                            style = 'border-[#009900] bg-emerald-50 text-[#007A00] font-bold';
                          } else if (isChosenOpt) {
                            style = 'border-[#CC0000] bg-red-50 text-[#CC0000]';
                          } else {
                            style = 'border-[#E5E7EB] bg-white text-[#666666]';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered}
                            onClick={() => handleSelectOption(q, idx)}
                            className={`p-3 rounded-xl border text-right text-xs flex items-center gap-2 transition ${
                              answered ? 'cursor-default' : 'cursor-pointer'
                            } ${style}`}
                          >
                            <span className="w-5 h-5 rounded bg-white border border-[#E5E7EB] text-[11px] font-bold flex items-center justify-center shrink-0">
                              {letters[idx] || idx + 1}
                            </span>
                            <span className="flex-1 leading-snug">
                              <RichMessageRenderer content={opt} />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExplain((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="text-xs font-bold text-[#E60000] hover:underline cursor-pointer"
                      >
                        {expandedExplain[q.id] ? 'إخفاء الحل النموذجي' : 'عرض الحل النموذجي والقانون'}
                      </button>

                      {onAskZikoQuestion && (
                        <button
                          type="button"
                          onClick={() => onAskZikoQuestion(q)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1A1A1A] hover:text-[#E60000] cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#E60000]" />
                          <span>اسأل زيكو في السؤال</span>
                        </button>
                      )}
                    </div>

                    {expandedExplain[q.id] && (
                      <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] space-y-1.5 text-xs text-[#1A1A1A]">
                        <p className="font-bold text-[#007A00]">
                          الإجابة الصحيحة: {q.options[q.correct_option]}
                        </p>
                        {q.law_used && (
                          <p className="font-semibold text-[#E60000]">القانون المستخدم: {q.law_used}</p>
                        )}
                        <div className="text-[#1A1A1A] leading-relaxed">
                          <RichMessageRenderer content={q.detailed_model_answer} />
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {filteredCount > 12 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-xs font-bold">
              <button
                type="button"
                disabled={page <= 0}
                onClick={() => {
                  const next = Math.max(0, page - 1);
                  setPage(next);
                  loadQuestions(next);
                }}
                className="px-4 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A] disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <span className="tabular-nums text-[#666666]">
                صفحة {page + 1} من {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  loadQuestions(next);
                }}
                className="px-4 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A] disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          )}

          <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />
        </div>
      )}

      {/* SUB-TAB 2: EMTIHANAK VAULT & LANGUAGES */}
      {subTab === 'emtihanak' && (
        <EmtihanakView user={user} onUserUpdate={onUserUpdate} />
      )}

      {/* SUB-TAB 3: 60s SPEED BATTLES */}
      {subTab === 'battle' && (
        <SpeedBattlesView
          user={user}
          ads={ads}
          onUserUpdate={onUserUpdate}
          onOpenVip={onOpenVip}
        />
      )}
    </div>
  );
};
