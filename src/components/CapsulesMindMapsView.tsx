import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  HelpCircle,
  Sparkles,
  Sun,
  XCircle,
} from 'lucide-react';
import { AdSettings, MorningCapsuleItem, UserProfile } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AdBannerSlot } from './AdBannerSlot';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playPauseAlert, playSoftClick } from '../utils/sound';

interface CapsulesMindMapsViewProps {
  user: UserProfile;
  ads: AdSettings | null;
  onUserUpdate: (u: UserProfile) => void;
  onOpenVip: () => void;
}

export const CapsulesMindMapsView: React.FC<CapsulesMindMapsViewProps> = ({
  user,
  ads,
  onUserUpdate,
  onOpenVip,
}) => {
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  const [capsules, setCapsules] = useState<MorningCapsuleItem[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [feedback, setFeedback] = useState<
    Record<number, { isCorrect: boolean; explanation: string; xpEarned: number }>
  >({});

  useEffect(() => {
    apiFetch('/capsules/today')
      .then((res) => setCapsules(res.capsules || []))
      .catch(() => {});
  }, []);

  const filteredCapsules = useMemo(() => {
    if (subjectFilter === 'all') return capsules;
    return capsules.filter((c) => c.subject === subjectFilter);
  }, [capsules, subjectFilter]);

  const handleAnswerQuestion = async (capsuleId: number, selectedIndex: number) => {
    if (feedback[capsuleId]) return;
    playSoftClick();
    setAnswers((prev) => ({ ...prev, [capsuleId]: selectedIndex }));
    try {
      const res = await apiFetch(`/capsules/${capsuleId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ selectedIndex }),
      });
      if (res.user) onUserUpdate(res.user);
      setFeedback((prev) => ({
        ...prev,
        [capsuleId]: {
          isCorrect: Boolean(res.isCorrect),
          explanation: res.explanation || '',
          xpEarned: Number(res.xpEarned || 0),
        },
      }));
      if (res.isCorrect) playChime(true);
      else playPauseAlert();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
            <Sun className="w-4 h-4" />
            <span>كبسولة الصبح وخرائط القوانين · مراجعة 5 دقائق</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            الخرائط الذهنية وأهم 5 قوانين + سؤال اليوم المتوقع
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            ملخصات بصرية سريعة تثبت المفاهيم قبل الحصة أو المواصلات، مع سؤال متوقع يضيف XP أو يحفظ الخطأ في خزنة امتحانك.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
            }`}
          >
            كل المواد
          </button>
          {mySubjects.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubjectFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                subjectFilter === s
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s.split(' - ')[0]}
            </button>
          ))}
        </div>
      </section>

      {filteredCapsules.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          لا توجد كبسولات مطابقة لهذا الفلتر حالياً — اختر &quot;كل المواد&quot; لاستعراض جميع كبسولات اليوم.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredCapsules.map((cap) => {
            const q = cap.expected_question;
            const fb = feedback[cap.id];
            const treeLines = (cap.mindmap_tree || '').split('\n').filter(Boolean);

            return (
              <article
                key={cap.id}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-emerald-500">{cap.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cap.date_tag || 'كبسولة اليوم'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{cap.views} مشاهدة</span>
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">{cap.title}</h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Mindmap Visual Tree */}
                  <div className="lg:col-span-5 p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-500">
                      <GitBranch className="w-4 h-4" />
                      <span>الخريطة الذهنية السريعة</span>
                    </div>
                    <div className="space-y-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed font-mono">
                      {treeLines.map((line, i) => (
                        <div key={i} className="whitespace-pre-wrap">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top Formulas with KaTeX */}
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(cap.formulas || []).map((f, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] space-y-1.5"
                      >
                        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{f.name}</p>
                        <div className="text-sm font-bold text-slate-900 dark:text-white overflow-x-auto">
                          <RichMessageRenderer content={f.latex} />
                        </div>
                        {f.note && <p className="text-[11px] text-slate-500 dark:text-slate-400">{f.note}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expected Exam Question */}
                {q && q.question && (
                  <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-500 inline-flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4" />
                        سؤال اليوم المتوقع (+20 XP)
                      </span>
                      {fb && (
                        <span
                          className={`text-xs font-bold inline-flex items-center gap-1 ${
                            fb.isCorrect ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          {fb.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          {fb.isCorrect ? `إجابة صحيحة (+${fb.xpEarned} XP)` : 'سُجّل في خزنة أخطائك للتدريب'}
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      <RichMessageRenderer content={q.question} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt, oIdx) => {
                        const chosen = answers[cap.id] === oIdx;
                        const isRightOpt = fb && oIdx === q.correctIndex;
                        const isWrongChosen = fb && chosen && !fb.isCorrect;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={Boolean(fb)}
                            onClick={() => handleAnswerQuestion(cap.id, oIdx)}
                            className={`p-3 rounded-xl border text-right text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                              isRightOpt
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : isWrongChosen
                                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] hover:border-indigo-500'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {fb && fb.explanation && (
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <strong className="text-slate-900 dark:text-white">التعليل والدليل: </strong>
                        {fb.explanation}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />
    </div>
  );
};
