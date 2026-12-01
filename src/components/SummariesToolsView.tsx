import React, { useEffect, useState } from 'react';
import {
  FileText, Volume2, BookOpen, Calculator, FlaskConical, Search, Sparkles, CheckCircle2,
} from 'lucide-react';
import { UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface SummariesToolsViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

const ELEMENTS = [
  { num: 1, sym: 'H', name: 'هيدروجين', mass: '1.008' },
  { num: 6, sym: 'C', name: 'كربون', mass: '12.01' },
  { num: 7, sym: 'N', name: 'نيتروجين', mass: '14.01' },
  { num: 8, sym: 'O', name: 'أكسجين', mass: '16.00' },
  { num: 11, sym: 'Na', name: 'صوديوم', mass: '22.99' },
  { num: 12, sym: 'Mg', name: 'ماغنسيوم', mass: '24.31' },
  { num: 17, sym: 'Cl', name: 'كلور', mass: '35.45' },
  { num: 19, sym: 'K', name: 'بوتاسيوم', mass: '39.10' },
  { num: 20, sym: 'Ca', name: 'كالسيوم', mass: '40.08' },
  { num: 26, sym: 'Fe', name: 'حديد', mass: '55.85' },
  { num: 29, sym: 'Cu', name: 'نحاس', mass: '63.55' },
  { num: 47, sym: 'Ag', name: 'فضة', mass: '107.9' },
];

export const SummariesToolsView: React.FC<SummariesToolsViewProps> = ({ user, onUserUpdate }) => {
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  const [subTab, setSubTab] = useState<'summaries' | 'books' | 'quiz' | 'tools'>('summaries');
  const [query, setQuery] = useState('');
  const [summaries, setSummaries] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [selectedSummary, setSelectedSummary] = useState<any>(null);

  const [quizSubject, setQuizSubject] = useState(mySubjects[0]);
  const [quizLesson, setQuizLesson] = useState('مراجعة شاملة');
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<string>('');
  const [quizLoading, setQuizLoading] = useState(false);

  const [calcExpr, setCalcExpr] = useState('');
  const [calcOut, setCalcOut] = useState('');

  useEffect(() => {
    if (!mySubjects.includes(quizSubject)) {
      setQuizSubject(mySubjects[0]);
    }
  }, [user.track, user.elective_subject]);

  const loadData = async (q = '') => {
    const data = await apiFetch(`/summaries?q=${encodeURIComponent(q)}`);
    setSummaries(data.summaries || []);
    setBooks(data.books || []);
    if (data.summaries?.length) setSelectedSummary(data.summaries[0]);
    else setSelectedSummary(null);
  };

  useEffect(() => {
    loadData('').catch(() => {});
  }, [user.track, user.elective_subject]);

  const speakText = (txt: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = 'ar-EG';
      window.speechSynthesis.speak(u);
    }
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    setQuizLoading(true);
    setQuizResult('');
    setAnswers({});
    try {
      const res = await apiFetch('/ai/make-quiz', {
        method: 'POST',
        body: JSON.stringify({ subject: quizSubject, lesson: quizLesson, count: 4 }),
      });
      setQuestions(res.questions || []);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score++;
    });
    const res = await apiFetch('/exam/submit', {
      method: 'POST',
      body: JSON.stringify({ score, total: questions.length }),
    });
    if (res.user) onUserUpdate(res.user);
    playChime(score === questions.length);
    setQuizResult(`درجتك: ${score}/${questions.length} (${res.percentage}%) — كسبت +${res.earned} نقطة!`);
  };

  const evaluateCalc = () => {
    try {
      const sanitized = calcExpr.replace(/[^0-9+\-*/(). ]/g, '');
      if (!sanitized) return;
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${sanitized})`)();
      setCalcOut(String(val));
    } catch {
      setCalcOut('صيغة غير صحيحة');
    }
  };

  return (
    <div className="space-y-6">
      <div className="yn-card p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'summaries', label: 'الملخصات والفلاش كاردز', icon: FileText },
            { id: 'books', label: 'الكتب الدراسية', icon: BookOpen },
            { id: 'quiz', label: 'امتحانات ذكية بالـ AI', icon: Sparkles },
            { id: 'tools', label: 'الآلة الحاسبة والجدول الدوري', icon: Calculator },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  subTab === tab.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        <span className="px-3 py-1 rounded-xl bg-[#6ED95B] text-xs font-extrabold text-[#111111]">
          موادك الـ 4 فقط · {track.shortLabel}
        </span>
      </div>

      {subTab === 'summaries' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 yn-card p-5 space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  loadData(e.target.value);
                }}
                placeholder="ابحث في ملخصات موادك الـ 4..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
              />
              <Search className="w-5 h-5 text-[#444444] my-auto" />
            </div>

            <div className="space-y-2">
              {summaries.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSummary(s)}
                  className={`w-full p-3.5 rounded-2xl border text-right cursor-pointer ${
                    selectedSummary?.id === s.id
                      ? 'yn-btn-blue border-[#2EA5E8]'
                      : 'bg-[#FFF8E7] border-[#111111]/10'
                  }`}
                >
                  <span className="text-[11px] font-bold opacity-85">{s.subject} · {s.teacher_name}</span>
                  <h4 className="font-extrabold text-sm mt-0.5">{s.title}</h4>
                </button>
              ))}
            </div>
          </div>

          {selectedSummary && (
            <div
              onContextMenu={(e) => e.preventDefault()}
              className="lg:col-span-8 yn-card p-6 space-y-5 protected-content relative overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold text-[#FF2E4D]">{selectedSummary.subject} — {selectedSummary.lesson}</span>
                  <h3 className="text-xl font-extrabold text-[#111111]">{selectedSummary.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(selectedSummary.audio_script || selectedSummary.summary_text)}
                  className="px-4 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>اسمع الملخص صوت</span>
                </button>
              </div>

              <div className="p-2 rounded-xl bg-[#E0F4FE] text-[11px] font-extrabold text-[#111111] text-center">
                نسخة محمية باسم الطالب: {user.name} ({user.phone}) — ممنوع النسخ أو التصوير
              </div>

              <div className="p-5 rounded-2xl bg-[#FFF8E7] border border-[#111111]/10 text-sm leading-loose whitespace-pre-wrap text-[#111111]">
                {selectedSummary.summary_text}
              </div>

              {selectedSummary.video_summary_script && (
                <div className="p-4 rounded-2xl yn-subtle space-y-1">
                  <h4 className="text-xs font-extrabold text-[#2EA5E8]">خلاصة الـ 5 دقائق السريعة</h4>
                  <p className="text-xs leading-relaxed text-[#444444]">{selectedSummary.video_summary_script}</p>
                </div>
              )}

              {(selectedSummary.flashcards || []).length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-extrabold text-[#111111]">بطاقات المراجعة السريعة</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedSummary.flashcards.map((fc: any, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-[#E0F4FE]">
                        <p className="text-xs font-extrabold text-[#111111]">{fc.q}</p>
                        <p className="text-xs text-[#444444] mt-1">{fc.a}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === 'books' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {books.map((b) => (
            <div key={b.id} className="yn-card-blue p-5 space-y-2">
              <span className="text-[11px] font-extrabold text-[#FF2E4D]">{b.category} · {b.subject}</span>
              <h4 className="font-extrabold text-base text-[#111111]">{b.title}</h4>
              <p className="text-xs text-[#444444] leading-relaxed">{b.description}</p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'quiz' && (
        <div className="yn-card p-6 space-y-5">
          <form onSubmit={handleGenerateQuiz} className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs font-extrabold text-[#444444] mb-1">المادة (من موادك الـ 4 فقط)</label>
              <select
                value={quizSubject}
                onChange={(e) => setQuizSubject(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
              >
                {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-extrabold text-[#444444] mb-1">اسم الدرس</label>
              <input
                type="text"
                value={quizLesson}
                onChange={(e) => setQuizLesson(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
              />
            </div>
            <button type="submit" disabled={quizLoading} className="px-5 py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer">
              {quizLoading ? 'بيجهز الامتحان...' : 'اعمل امتحان جديد'}
            </button>
          </form>

          {questions.length > 0 && (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div key={idx} className="p-4 rounded-2xl yn-subtle space-y-2">
                  <p className="font-extrabold text-sm text-[#111111]">{idx + 1}. {q.question}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt: string, oIdx: number) => (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setAnswers({ ...answers, [idx]: oIdx })}
                        className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                          answers[idx] === oIdx
                            ? 'yn-btn-blue border-[#2EA5E8]'
                            : 'bg-[#FFFFFF] border-[#111111]/15'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" onClick={handleSubmitQuiz} className="px-6 py-3 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">
                تصحيح الامتحان وحساب النقط
              </button>
            </div>
          )}

          {quizResult && (
            <div className="p-4 rounded-xl bg-[#FFC91F] text-sm font-extrabold text-[#111111] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#FF2E4D]" />
              <span>{quizResult}</span>
            </div>
          )}
        </div>
      )}

      {subTab === 'tools' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 yn-card p-5 space-y-4">
            <h3 className="text-lg font-extrabold flex items-center gap-2 text-[#111111]">
              <Calculator className="w-5 h-5 text-[#FF2E4D]" />
              <span>الآلة الحاسبة السريعة</span>
            </h3>
            <input
              type="text"
              dir="ltr"
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
              placeholder="(12.5 * 9.8) / 2"
              className="w-full px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 tabular-nums text-base"
            />
            <button type="button" onClick={evaluateCalc} className="w-full py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
              احسب الناتج
            </button>
            {calcOut && (
              <div className="p-3.5 rounded-xl bg-[#FFC91F] tabular-nums font-extrabold text-lg text-center text-[#111111]">
                = {calcOut}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 yn-card-blue p-5 space-y-4">
            <h3 className="text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#2EA5E8]" />
              <span>أهم عناصر الجدول الدوري</span>
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {ELEMENTS.map((el) => (
                <div key={el.num} className="p-3 rounded-xl bg-[#FFF8E7] text-center border border-[#111111]/10">
                  <span className="text-[10px] tabular-nums text-[#444444] block">{el.num}</span>
                  <span className="text-lg font-extrabold text-[#2EA5E8]">{el.sym}</span>
                  <span className="text-xs font-extrabold block text-[#111111]">{el.name}</span>
                  <span className="text-[10px] tabular-nums text-[#FF2E4D] font-bold">{el.mass}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
