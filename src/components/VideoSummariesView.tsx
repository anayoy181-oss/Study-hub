import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Film,
  HelpCircle,
  Play,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { AdSettings, UserProfile, VideoSummaryItem } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AdBannerSlot } from './AdBannerSlot';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playSoftClick } from '../utils/sound';

interface VideoSummariesViewProps {
  user: UserProfile;
  ads: AdSettings | null;
  onUserUpdate: (u: UserProfile) => void;
  onOpenVip: () => void;
}

export const VideoSummariesView: React.FC<VideoSummariesViewProps> = ({
  user,
  ads,
  onUserUpdate,
  onOpenVip,
}) => {
  const [videos, setVideos] = useState<VideoSummaryItem[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [activeVideo, setActiveVideo] = useState<VideoSummaryItem | null>(null);

  // Mini-Quiz after video state
  const [quizOpen, setQuizOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<string>('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  useEffect(() => {
    apiFetch('/videos/summaries')
      .then((res) => setVideos(res.videos || []))
      .catch(() => {});
  }, []);

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      if (subjectFilter !== 'all' && v.subject !== subjectFilter) return false;
      return true;
    });
  }, [videos, subjectFilter]);

  const handleOpenVideo = (vid: VideoSummaryItem) => {
    playSoftClick();
    setActiveVideo(vid);
    setQuizOpen(false);
    setAnswers({});
    setQuizResult('');
    apiFetch(`/videos/summaries/${vid.id}/view`, { method: 'POST' }).catch(() => {});
    setVideos((prev) => prev.map((x) => (x.id === vid.id ? { ...x, views: x.views + 1 } : x)));
  };

  const handleSubmitMiniQuiz = async () => {
    if (!activeVideo) return;
    playSoftClick();
    const qs = activeVideo.quiz || [];
    let score = 0;
    const wrongQuestions: Array<{
      question: string;
      options: string[];
      correctIndex: number;
      userAnswerIndex: number;
      explanation: string;
    }> = [];
    qs.forEach((q, idx) => {
      const picked = answers[idx] ?? -1;
      if (picked === q.correctIndex) {
        score++;
      } else {
        wrongQuestions.push({
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          userAnswerIndex: picked,
          explanation: q.explanation,
        });
      }
    });
    setSubmittingQuiz(true);
    try {
      const res = await apiFetch(`/videos/summaries/${activeVideo.id}/quiz-reward`, {
        method: 'POST',
        body: JSON.stringify({ score, total: qs.length || 3, wrongQuestions }),
      });
      playChime(true);
      if (res.user) onUserUpdate(res.user);
      setQuizResult(res.message || `نتيجتك ${score}/${qs.length}`);
    } catch (err: any) {
      setQuizResult(err.message || 'تم تسجيل نتيجتك');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const isEmbedUrl = (url: string) => url.includes('youtube.com/embed') || url.includes('player.vimeo.com');

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-500">
            <Film className="w-4 h-4" />
            <span>فيديو ملخص · كبسولات المنهج السريعة (2026 / 2027)</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            ملخصات فيديو مركزة + اختبار فوري بعد كل درس
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            افهم الدرس في 10–15 دقيقة، نزّل أو انسخ الملاحظات، واضغط &quot;اختبر نفسك بعد الفيديو&quot; لكسب عملات و XP.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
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
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s.split(' - ')[0]}
            </button>
          ))}
        </div>
      </section>

      {/* Video Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredVideos.map((vid) => (
          <article
            key={vid.id}
            onClick={() => handleOpenVideo(vid)}
            className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] overflow-hidden cursor-pointer hover:border-emerald-500/50 transition flex flex-col justify-between"
          >
            {/* Video Preview Header */}
            <div className="relative h-44 bg-gradient-to-br from-[#0B1120] via-[#1E293B] to-[#0F172A] flex items-center justify-center p-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600/90 group-hover:scale-110 transition text-white flex items-center justify-center shadow-lg">
                <Play className="w-6 h-6 fill-current" />
              </div>
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[10px] font-bold">
                {vid.subject.split(' - ')[0]}
              </span>
              <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-mono tabular-nums flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {vid.duration_label}
              </span>
            </div>

            <div className="p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-emerald-500 transition">
                {vid.title}
              </h3>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                  {vid.teacher_name}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {vid.views} مشاهدة
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs font-bold text-emerald-500">
                <span>شاهد الملخص + ملاحظات</span>
                <span className="text-indigo-500">+ اختبار فوري ({vid.quiz?.length || 3} أسئلة)</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* AD BANNER SLOT (FREE USERS ONLY) */}
      <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />

      {/* VIDEO PLAYER + NOTES + INSTANT MINI-QUIZ MODAL */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
          <div className="max-w-4xl w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-indigo-500">{activeVideo.subject} · {activeVideo.teacher_name}</span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{activeVideo.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Video Frame */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-black aspect-video">
                {activeVideo.video_url && isEmbedUrl(activeVideo.video_url) ? (
                  <iframe
                    src={activeVideo.video_url}
                    title={activeVideo.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : activeVideo.video_url ? (
                  <video src={activeVideo.video_url} controls className="w-full h-full" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                    الفيديو غير متاح حالياً
                  </div>
                )}
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setQuizOpen((q) => !q)}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>{quizOpen ? 'إخفاء الاختبار السريع' : 'اختبر نفسك بعد الفيديو'}</span>
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  مدة الملخص: <strong className="tabular-nums">{activeVideo.duration_label}</strong>
                </span>
              </div>

              {/* Instant Mini-Quiz */}
              {quizOpen && activeVideo.quiz?.length > 0 && (
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-500" />
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">اختبار سريع بعد الفيديو</h4>
                  </div>

                  {activeVideo.quiz.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-2 p-3 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-white/10">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => {
                          const selected = answers[qIdx] === oIdx;
                          const isCorrect = Boolean(quizResult) && oIdx === q.correctIndex;
                          const isWrong = Boolean(quizResult) && selected && oIdx !== q.correctIndex;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={Boolean(quizResult)}
                              onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`text-right px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                                isCorrect
                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                  : isWrong
                                  ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                                  : selected
                                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
                                  : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizResult && (
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 pt-1">
                          التفسير: {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}

                  {quizResult ? (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-500 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{quizResult}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingQuiz}
                      onClick={handleSubmitMiniQuiz}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      {submittingQuiz ? 'جاري التصحيح...' : 'تأكيد الإجابات والحصول على المكافأة'}
                    </button>
                  )}
                </div>
              )}

              {/* Lesson Summary Notes */}
              {activeVideo.notes_markdown && (
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] p-4 space-y-2">
                  <span className="text-xs font-bold text-emerald-500 block">ملاحظات وقوانين الفيديو:</span>
                  <div className="text-xs sm:text-sm">
                    <RichMessageRenderer content={activeVideo.notes_markdown} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
