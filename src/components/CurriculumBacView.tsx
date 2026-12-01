import React, { useEffect, useState } from 'react';
import {
  BookOpen, Play, CheckCircle2, AlertTriangle, Award, Calculator,
  Sparkles, MessageCircle, Calendar, Download, Volume2, RefreshCw,
  Video, FileText, Lock, ClipboardList,
} from 'lucide-react';
import {
  CertificateItem, ContentLessonItem, CurriculumProgressRow, ExamItem,
  UserProfile, VerificationExamQuestion,
} from '../types';
import { getStudentSubjectDetails, getTrackConfig, SubjectDetail, LessonItem } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface CurriculumBacViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onNavigateFocus: (subject: string) => void;
}

export const CurriculumBacView: React.FC<CurriculumBacViewProps> = ({
  user,
  onUserUpdate,
  onNavigateFocus,
}) => {
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjectDetails(user.track, user.elective_subject);
  const isPremium = Boolean(user.is_premium);

  const [subTab, setSubTab] = useState<'lessons' | 'teacher' | 'exam' | 'calculator' | 'plan' | 'certs'>('lessons');
  const [selectedSubject, setSelectedSubject] = useState<SubjectDetail>(mySubjects[0]);
  const [selectedLesson, setSelectedLesson] = useState<LessonItem>(mySubjects[0].lessons[0]);
  const [lessonAnswer, setLessonAnswer] = useState<number | null>(null);
  const [lessonFeedback, setLessonFeedback] = useState('');

  const [progress, setProgress] = useState<CurriculumProgressRow[]>([]);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [notice, setNotice] = useState('');

  // Virtual Teacher (Darija / Arabic)
  const [dialect, setDialect] = useState<'darija' | 'arabic'>('darija');
  const [teacherQ, setTeacherQ] = useState('');
  const [teacherReply, setTeacherReply] = useState('');
  const [teacherLoading, setTeacherLoading] = useState(false);

  // National Exam Simulator
  const [examSubj, setExamSubj] = useState(mySubjects[0].name);
  const [examQuestions, setExamQuestions] = useState<VerificationExamQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examScoreText, setExamScoreText] = useState('');
  const [examLoading, setExamLoading] = useState(false);

  // Score Calculator across strictly the 4 student subjects
  const [scoresMap, setScoresMap] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    mySubjects.forEach((s) => { init[s.name] = 16; });
    return init;
  });

  // AI Day-by-day plan
  const [planText, setPlanText] = useState('');
  const [planLoading, setPlanLoading] = useState(false);

  // Dynamic CMS Content Lessons & Admin Published Exams
  const [cmsLessons, setCmsLessons] = useState<ContentLessonItem[]>([]);
  const [publishedExams, setPublishedExams] = useState<ExamItem[]>([]);
  const [activeExam, setActiveExam] = useState<ExamItem | null>(null);
  const [publishedAnswers, setPublishedAnswers] = useState<Record<number, number>>({});
  const [publishedExamNotice, setPublishedExamNotice] = useState('');

  const loadProgress = async () => {
    const [data, catRes, exRes] = await Promise.all([
      apiFetch('/curriculum/progress'),
      apiFetch('/content/catalog').catch(() => ({ lessons: [] })),
      apiFetch('/exams').catch(() => ({ exams: [] })),
    ]);
    setProgress(data.progress || []);
    setCertificates(data.certificates || []);
    setCmsLessons(catRes.lessons || []);
    setPublishedExams(exRes.exams || []);
  };

  useEffect(() => {
    loadProgress().catch(() => {});
  }, [user.track, user.elective_subject]);

  useEffect(() => {
    const updatedList = getStudentSubjectDetails(user.track, user.elective_subject);
    if (!updatedList.some((s) => s.id === selectedSubject.id)) {
      setSelectedSubject(updatedList[0]);
      setSelectedLesson(updatedList[0].lessons[0]);
      setExamSubj(updatedList[0].name);
    }
    setScoresMap((prev) => {
      const next: Record<string, number> = {};
      updatedList.forEach((s) => {
        next[s.name] = prev[s.name] ?? 16;
      });
      return next;
    });
  }, [user.track, user.elective_subject]);

  const getSubjectMastery = (subj: SubjectDetail): number => {
    const rows = progress.filter((p) => p.subject_name === subj.name);
    if (rows.length === 0) return 0;
    const sum = rows.reduce((a, r) => a + r.mastery_pct, 0);
    return Math.round(sum / subj.lessons.length);
  };

  const getLessonRow = (lessonId: string) => progress.find((p) => p.lesson_id === lessonId);
  const weakLessons = progress.filter((p) => p.weak_flag === 1);

  const bacDaysLeft = Math.max(
    1,
    Math.ceil((new Date(user.bac_exam_date || '2027-06-15').getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const handleSwitchElective = async (elecName: string) => {
    playSoftClick();
    try {
      const res = await apiFetch('/student/elective', {
        method: 'POST',
        body: JSON.stringify({ electiveSubject: elecName }),
      });
      if (res.user) onUserUpdate(res.user);
      setNotice(`تم تغيير مادتك الاختيارية إلى: ${elecName}`);
      setTimeout(() => setNotice(''), 3000);
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const handleSubmitLessonQuiz = async () => {
    if (lessonAnswer === null) return;
    playSoftClick();
    const isCorrect = lessonAnswer === selectedLesson.quizQuestion.correctIndex;
    const scorePct = isCorrect ? 100 : 40;
    try {
      const res = await apiFetch('/curriculum/complete-lesson', {
        method: 'POST',
        body: JSON.stringify({
          subject_name: selectedSubject.name,
          lesson_id: selectedLesson.id,
          score_pct: scorePct,
          unit_title: selectedSubject.unitTitle,
        }),
      });
      setProgress(res.progress || []);
      setCertificates(res.certificates || []);
      if (res.user) onUserUpdate(res.user);
      playChime(isCorrect);
      setLessonFeedback(
        isCorrect
          ? `إجابة صحيحة 100%! ${selectedLesson.quizQuestion.explanation} (+${res.earnedCoins} نقطة)`
          : `إجابة غير صحيحة (40% — اتسجلت للمراجعة). الصح: ${selectedLesson.quizQuestion.explanation}`
      );
      if (res.newCertificate) {
        setNotice(`مبروك! حصلت على شهادة إتقان وحدة "${res.newCertificate.unit_title}"`);
      }
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const speakText = (txt: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = 'ar-EG';
      window.speechSynthesis.speak(u);
    }
  };

  const handleAskTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherQ.trim()) return;
    playSoftClick();
    setTeacherLoading(true);
    try {
      const res = await apiFetch('/curriculum/virtual-teacher', {
        method: 'POST',
        body: JSON.stringify({ question: teacherQ.trim(), subject: selectedSubject.name, dialect }),
      });
      setTeacherReply(res.reply || '');
      playChime(false);
    } finally {
      setTeacherLoading(false);
    }
  };

  const handleGenerateExam = async () => {
    playSoftClick();
    setExamLoading(true);
    setExamScoreText('');
    setExamAnswers({});
    try {
      const res = await apiFetch('/curriculum/bac-exam', {
        method: 'POST',
        body: JSON.stringify({ subject: examSubj, count: 4 }),
      });
      setExamQuestions(res.questions || []);
    } finally {
      setExamLoading(false);
    }
  };

  const handleGradeExam = async () => {
    const correct = examQuestions.reduce((acc, q, idx) => (examAnswers[idx] === q.correctIndex ? acc + 1 : acc), 0);
    const pct = Math.round((correct / Math.max(1, examQuestions.length)) * 100);
    const res = await apiFetch('/exam/submit', {
      method: 'POST',
      body: JSON.stringify({ score: correct, total: examQuestions.length }),
    });
    if (res.user) onUserUpdate(res.user);
    playChime(pct >= 60);
    setExamScoreText(`نتيجتك في الامتحان التجريبي: ${correct}/${examQuestions.length} (${pct}%) — كسبت +${res.earned} نقطة!`);
  };

  const handleSubmitPublishedExam = async () => {
    if (!activeExam) return;
    playSoftClick();
    try {
      const res = await apiFetch(`/exams/${activeExam.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: publishedAnswers }),
      });
      if (res.user) onUserUpdate(res.user);
      playChime((res.attempt?.percentage || 0) >= 60);
      setPublishedExamNotice(
        `تم تسجيل نتيجتك في "${activeExam.title}": ${res.attempt?.score}/${res.attempt?.total} (${res.attempt?.percentage}%) · كسبت +${res.earnedCoins} نقطة!`
      );
      setActiveExam(null);
      setPublishedAnswers({});
      await loadProgress();
    } catch (err: any) {
      setPublishedExamNotice(err.message);
    }
  };

  const handleGeneratePlan = async () => {
    playSoftClick();
    setPlanLoading(true);
    try {
      const res = await apiFetch('/curriculum/bac-plan', {
        method: 'POST',
        body: JSON.stringify({ daysRemaining: bacDaysLeft }),
      });
      setPlanText(res.plan || '');
      playChime(false);
    } finally {
      setPlanLoading(false);
    }
  };

  const handleDownloadCertificate = (cert: CertificateItem) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFF8E7';
    ctx.fillRect(0, 0, 1000, 680);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, 952, 632);
    ctx.strokeStyle = '#FFC91F';
    ctx.lineWidth = 6;
    ctx.strokeRect(46, 46, 908, 588);

    ctx.fillStyle = '#111111';
    ctx.textAlign = 'center';
    ctx.font = 'bold 42px Cairo, sans-serif';
    ctx.fillText('شهادة إتقان — منصة يلا نذاكر', 500, 145);

    ctx.fillStyle = '#2EA5E8';
    ctx.font = 'bold 28px Cairo, sans-serif';
    ctx.fillText(`${track.nameAr}`, 500, 210);

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 40px Cairo, sans-serif';
    ctx.fillText(user.name, 500, 305);

    ctx.fillStyle = '#444444';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText(`أتمّ بنجاح وحدة: ${cert.unit_title}`, 500, 385);
    ctx.fillText(`المادة: ${cert.subject} · الدرجة: ${cert.score_pct}%`, 500, 440);

    ctx.fillStyle = '#6ED95B';
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.fillText('Yalla Nzaker Verified Achievement', 500, 540);

    const link = document.createElement('a');
    link.download = `certificate-${cert.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Weighted average over ONLY the 4 subjects
  const totalWeight = mySubjects.reduce((acc, s) => acc + s.coefficient, 0);
  const weightedPoints = mySubjects.reduce((acc, s) => acc + (scoresMap[s.name] ?? 15) * s.coefficient, 0);
  const avgScore20 = totalWeight > 0 ? (weightedPoints / totalWeight).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="yn-hero-blue p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-[#FFFFFF] text-[#111111] px-3 py-1 rounded-xl">
            <BookOpen className="w-4 h-4 text-[#2EA5E8]" />
            <span>موادك الـ 4 فقط · {track.nameAr}</span>
          </span>
          <h2 className="text-2xl font-extrabold text-[#FFFFFF]">
            منهج السنة الثانية — 3 مواد أساسية + مادتك الاختيارية
          </h2>
          <p className="text-xs sm:text-sm text-[#FFFFFF]/95">
            المواد الثابتة: التاريخ + الانجليزي + العربي · مادتك الاختيارية: <strong>{user.elective_subject}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-3 rounded-2xl bg-[#FFC91F] text-[#111111] text-center">
            <span className="text-[11px] font-bold block">العد التنازلي للامتحان</span>
            <span className="text-xl font-extrabold tabular-nums">باقي {bacDaysLeft} يوم</span>
          </div>

          <div className="bg-[#FFFFFF] text-[#111111] p-2.5 rounded-2xl space-y-1">
            <span className="text-[11px] font-bold text-[#444444] block">تبديل مادتك الاختيارية ({track.shortLabel}):</span>
            <div className="flex gap-1.5">
              {track.electiveOptions.map((opt) => {
                const active = opt.name === user.elective_subject;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSwitchElective(opt.name)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer flex items-center gap-1 ${
                      active ? 'yn-btn-green' : 'bg-[#FFF8E7] text-[#111111]'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{opt.name.split(' - ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-[#FFC91F] text-[#111111] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FF2E4D]" />
          <span>{notice}</span>
        </div>
      )}

      {/* Navigation Subtabs */}
      <div className="yn-card p-2.5 flex flex-wrap gap-2">
        {[
          { id: 'lessons', label: 'المواد الـ 4 والدروس (0-100%)', icon: BookOpen },
          { id: 'teacher', label: 'الأستاذ الافتراضي (دارجة / فصحى)', icon: MessageCircle },
          { id: 'exam', label: 'محاكاة الامتحانات', icon: Sparkles },
          { id: 'calculator', label: 'حاسبة الدرجات', icon: Calculator },
          { id: 'plan', label: 'خطة المراجعة الذكية', icon: Calendar },
          { id: 'certs', label: `الشهادات (${certificates.length})`, icon: Award },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                subTab === t.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. 4 SUBJECTS GRID & LESSONS */}
      {subTab === 'lessons' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mySubjects.map((subj) => {
              const mastery = getSubjectMastery(subj);
              const active = selectedSubject.id === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(subj);
                    setSelectedLesson(subj.lessons[0]);
                    setLessonAnswer(null);
                    setLessonFeedback('');
                  }}
                  className={`p-4 rounded-2xl text-right transition cursor-pointer border-2 ${
                    active ? 'bg-[#FFFFFF] border-[#2EA5E8] shadow-md' : 'bg-[#FFFFFF] border-[#111111]/10 hover:border-[#38BDF8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
                      subj.isFixed ? 'bg-[#FFF8E7] text-[#111111]' : 'bg-[#6ED95B] text-[#111111]'
                    }`}>
                      {subj.isFixed ? 'مادة ثابتة' : 'اختيارية شعبتك'}
                    </span>
                    <span className="text-xs font-extrabold tabular-nums text-[#2EA5E8]">{mastery}%</span>
                  </div>
                  <h3 className="font-extrabold text-sm text-[#111111]">{subj.name}</h3>
                  <p className="text-[11px] text-[#444444] mt-1 line-clamp-1">{subj.unitTitle}</p>
                  <div className="w-full h-2 rounded-full bg-[#FFF8E7] mt-3 overflow-hidden">
                    <div className="h-full bg-[#6ED95B]" style={{ width: `${mastery}%` }} />
                  </div>
                </button>
              );
            })}
          </div>

          {weakLessons.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#FFFFFF] border-2 border-[#FF2E4D] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#FF2E4D] shrink-0" />
                <div>
                  <h4 className="text-xs font-extrabold text-[#111111]">نقاط تحتاج تركيز ({weakLessons.length})</h4>
                  <p className="text-[11px] text-[#444444]">
                    المواد الأقل من 60%: {weakLessons.map((w) => w.subject_name).join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateFocus(weakLessons[0].subject_name)}
                className="px-4 py-2 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer"
              >
                ذاكر المادة دي الآن
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 yn-card p-5 space-y-3">
              <h3 className="text-base font-extrabold text-[#111111]">دروس: {selectedSubject.name}</h3>
              <div className="space-y-2">
                {selectedSubject.lessons.map((l, idx) => {
                  const row = getLessonRow(l.id);
                  const active = selectedLesson.id === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setSelectedLesson(l);
                        setLessonAnswer(null);
                        setLessonFeedback('');
                      }}
                      className={`w-full p-3.5 rounded-2xl border text-right cursor-pointer transition ${
                        active ? 'yn-btn-blue border-[#2EA5E8]' : 'yn-subtle'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>الدرس {idx + 1} · {l.durationMin} دقيقة</span>
                        <span>{row ? `${row.mastery_pct}%` : 'جديد'}</span>
                      </div>
                      <p className="font-extrabold text-sm mt-1">{l.title}</p>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onNavigateFocus(selectedSubject.name)}
                className="w-full py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer"
              >
                ابدأ جلسة مذاكرة لـ {selectedSubject.name}
              </button>
            </div>

            <div className="lg:col-span-8 yn-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold text-[#2EA5E8]">{selectedSubject.unitTitle}</span>
                  <h3 className="text-xl font-extrabold text-[#111111]">{selectedLesson.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => speakText(selectedLesson.videoScript)}
                  className="px-4 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>اسمع الشرح بالصوت</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFF8E7] border border-[#111111]/10 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#FF2E4D]">
                  <Play className="w-4 h-4" />
                  <span>الشرح المبسط ({selectedLesson.durationMin} دقيقة)</span>
                </div>
                <p className="text-sm text-[#111111] leading-relaxed">{selectedLesson.videoScript}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#E0F4FE] space-y-1">
                  <h4 className="text-xs font-extrabold text-[#111111]">الخلاصة الذهبية</h4>
                  <p className="text-xs text-[#444444] leading-relaxed">{selectedLesson.summary}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FFF4CC] space-y-1">
                  <h4 className="text-xs font-extrabold text-[#111111]">نصيحة الامتحان</h4>
                  <p className="text-xs text-[#444444] leading-relaxed">{selectedLesson.examTip}</p>
                </div>
              </div>

              {/* Post-Lesson Mastery Quiz */}
              <div className="p-5 rounded-2xl bg-[#FFFFFF] border-2 border-[#38BDF8] space-y-3">
                <span className="text-xs font-extrabold text-[#2EA5E8]">اختبار إتقان الدرس (يرفع النسبة لـ 100% + يمنحك شهادة الوحدة)</span>
                <p className="text-sm font-extrabold text-[#111111]">{selectedLesson.quizQuestion.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedLesson.quizQuestion.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLessonAnswer(idx)}
                      className={`p-3 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                        lessonAnswer === idx ? 'yn-btn-blue border-[#2EA5E8]' : 'yn-subtle'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={lessonAnswer === null}
                  onClick={handleSubmitLessonQuiz}
                  className="px-6 py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  تأكيد الإجابة وحفظ الإتقان
                </button>
                {lessonFeedback && (
                  <div className="p-3 rounded-xl bg-[#FFC91F] text-[#111111] text-xs font-extrabold">
                    {lessonFeedback}
                  </div>
                )}
              </div>

              {/* Dynamic Lessons Published by Admin / Teachers */}
              {cmsLessons.filter((l) => l.subject === selectedSubject.name).length > 0 && (
                <div className="p-5 rounded-2xl bg-[#FFF8E7] border border-[#111111]/12 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-[#111111] flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-[#FF2E4D]" />
                      <span>دروس وملازم مضافة من الإدارة والمدرسين ({selectedSubject.name})</span>
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {cmsLessons
                      .filter((l) => l.subject === selectedSubject.name)
                      .map((cl) => (
                        <div key={cl.id} className="p-4 rounded-xl bg-[#FFFFFF] border border-[#111111]/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#2EA5E8]">{cl.unit_title}</span>
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${cl.is_free ? 'bg-[#6ED95B] text-[#111111]' : 'bg-[#FFC91F] text-[#111111]'}`}>
                              {cl.is_free ? 'مجاني' : cl.hasAccess ? 'مفتوح لك ✓' : `${cl.price_points} نقطة / بريميوم`}
                            </span>
                          </div>
                          <h5 className="text-xs font-extrabold text-[#111111]">{cl.title}</h5>
                          {cl.description && <p className="text-[11px] text-[#444444]">{cl.description}</p>}
                          {cl.hasAccess ? (
                            <div className="space-y-2 pt-1">
                              {cl.notes_text && (
                                <p className="text-[11px] bg-[#E0F4FE] p-2.5 rounded-lg text-[#111111]">{cl.notes_text}</p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                {cl.video_url && (
                                  <a
                                    href={cl.video_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-3 py-1.5 rounded-lg yn-btn-blue text-[11px] font-extrabold inline-flex items-center gap-1"
                                  >
                                    <Video className="w-3.5 h-3.5" />
                                    <span>مشاهدة الفيديو</span>
                                  </a>
                                )}
                                {cl.pdf_url && (
                                  <a
                                    href={cl.pdf_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-3 py-1.5 rounded-lg yn-btn-yellow text-[11px] font-extrabold inline-flex items-center gap-1"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>فتح مذكرة PDF</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="p-2.5 rounded-lg bg-[#FFF8E7] text-[11px] font-bold text-[#FF2E4D] flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              <span>مغلق — اشترك في بريميوم أو استخدم كود تفعيل من الإدارة لفتحه.</span>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. VIRTUAL TEACHER */}
      {subTab === 'teacher' && (
        <div className="yn-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#111111]">الأستاذ الافتراضي لموادك الـ 4</h3>
              <p className="text-xs text-[#444444]">اختار المادة واللهجة واسأل عن أي درس أو قاعدة</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDialect('darija')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${dialect === 'darija' ? 'yn-btn-blue' : 'yn-subtle'}`}
              >
                بالدارجة / العامية
              </button>
              <button
                type="button"
                onClick={() => setDialect('arabic')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${dialect === 'arabic' ? 'yn-btn-blue' : 'yn-subtle'}`}
              >
                بالعربية الفصحى
              </button>
            </div>
          </div>

          <form onSubmit={handleAskTeacher} className="space-y-3">
            <select
              value={selectedSubject.name}
              onChange={(e) => {
                const found = mySubjects.find((s) => s.name === e.target.value);
                if (found) setSelectedSubject(found);
              }}
              className="px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
            >
              {mySubjects.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                value={teacherQ}
                onChange={(e) => setTeacherQ(e.target.value)}
                placeholder={`اسأل الأستاذ في ${selectedSubject.name}...`}
                className="flex-1 px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm"
              />
              <button type="submit" disabled={teacherLoading} className="px-5 py-3 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer">
                {teacherLoading ? 'بيشرح...' : 'اسأل الآن'}
              </button>
            </div>
          </form>

          {teacherReply && (
            <div className="p-5 rounded-2xl bg-[#E0F4FE] border border-[#38BDF8] text-sm leading-relaxed whitespace-pre-wrap">
              {teacherReply}
            </div>
          )}
        </div>
      )}

      {/* 3. EXAM SIMULATOR */}
      {subTab === 'exam' && (
        <div className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#111111]">محاكي الامتحان لموادك الـ 4</h3>
              <p className="text-xs text-[#444444]">أسئلة جديدة مصممة على منهج {track.nameAr}</p>
            </div>
            <div className="flex gap-2">
              <select
                value={examSubj}
                onChange={(e) => setExamSubj(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
              >
                {mySubjects.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
              </select>
              <button
                type="button"
                disabled={examLoading}
                onClick={handleGenerateExam}
                className="px-5 py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer"
              >
                {examLoading ? 'جاري التوليد...' : 'ابدأ امتحان تجريبي'}
              </button>
            </div>
          </div>

          {examQuestions.length > 0 && (
            <div className="space-y-4">
              {examQuestions.map((q, idx) => (
                <div key={idx} className="p-4 rounded-2xl yn-subtle space-y-2.5">
                  <p className="text-sm font-extrabold">{idx + 1}. {q.question}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setExamAnswers({ ...examAnswers, [idx]: oIdx })}
                        className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                          examAnswers[idx] === oIdx ? 'yn-btn-blue border-[#2EA5E8]' : 'bg-[#FFFFFF] border-[#111111]/15'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" onClick={handleGradeExam} className="px-6 py-3 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">
                تسليم وحساب الدرجة
              </button>
            </div>
          )}

          {examScoreText && (
            <div className="p-4 rounded-2xl bg-[#FFC91F] text-[#111111] text-sm font-extrabold">
              {examScoreText}
            </div>
          )}

          {/* Published Platform Exams from Super Admin & Teachers */}
          <div className="pt-4 border-t border-[#111111]/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#FF2E4D]" />
                <span>الامتحانات الرسمية المعتمدة لموادك ({publishedExams.length})</span>
              </h4>
            </div>

            {publishedExamNotice && (
              <div className="p-3.5 rounded-xl bg-[#FFC91F] text-xs font-extrabold text-[#111111]">
                {publishedExamNotice}
              </div>
            )}

            {activeExam ? (
              <div className="p-5 rounded-2xl bg-[#FFF8E7] border-2 border-[#2EA5E8] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h5 className="text-base font-extrabold text-[#111111]">{activeExam.title}</h5>
                    <span className="text-xs font-bold text-[#444444]">
                      {activeExam.subject} · {activeExam.duration_minutes} دقيقة · {activeExam.questions.length} سؤال
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveExam(null)}
                    className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-extrabold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>

                {activeExam.questions.map((q, qIdx) => (
                  <div key={q.id} className="p-4 rounded-xl bg-[#FFFFFF] space-y-2">
                    <p className="text-sm font-extrabold text-[#111111]">{qIdx + 1}. {q.question_text}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setPublishedAnswers({ ...publishedAnswers, [q.id]: oIdx })}
                          className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                            publishedAnswers[q.id] === oIdx ? 'yn-btn-blue border-[#2EA5E8]' : 'yn-subtle'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleSubmitPublishedExam}
                  className="px-6 py-3 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer"
                >
                  تسليم الامتحان الرسمي وحفظ الدرجة
                </button>
              </div>
            ) : publishedExams.length === 0 ? (
              <p className="text-xs text-[#444444]">لا توجد امتحانات رسمية منشورة لشعبتك حالياً.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {publishedExams.map((ex) => {
                  const att = ex.latestAttempt;
                  const canRetake = !att || att.status === 'reopened';
                  return (
                    <div key={ex.id} className="p-4 rounded-2xl yn-subtle space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#2EA5E8]">{ex.subject}</span>
                        <span className="text-[11px] font-bold text-[#444444]">{ex.questions.length} سؤال · {ex.duration_minutes}د</span>
                      </div>
                      <h5 className="text-sm font-extrabold text-[#111111]">{ex.title}</h5>
                      {att && (
                        <div className={`p-2 rounded-lg text-[11px] font-extrabold ${att.status === 'reopened' ? 'bg-[#FFC91F] text-[#111111]' : 'bg-[#FFFFFF] text-[#111111]'}`}>
                          {att.status === 'reopened'
                            ? 'تم إعادة فتح الامتحان لك من الإدارة — تقدر تعيده الآن!'
                            : `درجتك المسجلة: ${att.score}/${att.total} (${att.percentage}%)${att.admin_note ? ` · ${att.admin_note}` : ''}`}
                        </div>
                      )}
                      {canRetake && ex.questions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveExam(ex);
                            setPublishedAnswers({});
                            setPublishedExamNotice('');
                          }}
                          className="w-full py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer"
                        >
                          {att?.status === 'reopened' ? 'إعادة فتح ودخول الامتحان' : 'دخول الامتحان الآن'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. SCORE CALCULATOR (ONLY 4 SUBJECTS) */}
      {subTab === 'calculator' && (
        <div className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#111111]">حاسبة المعدل لموادك الـ 4 فقط</h3>
              <p className="text-xs text-[#444444]">اضبط توقعك لكل مادة من الـ 4 مواد لمعرفة معدلك العام من 20</p>
            </div>
            <div className="px-5 py-3 rounded-2xl bg-[#6ED95B] text-[#111111] text-center">
              <span className="text-[11px] font-bold block">المعدل المتوقع</span>
              <span className="text-2xl font-extrabold tabular-nums">{avgScore20} / 20</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {mySubjects.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl yn-subtle space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>{s.name}</span>
                  <span className="tabular-nums text-[#2EA5E8]">{scoresMap[s.name] ?? 16} / 20</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={scoresMap[s.name] ?? 16}
                  onChange={(e) => setScoresMap({ ...scoresMap, [s.name]: Number(e.target.value) })}
                  className="w-full accent-[#2EA5E8]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. AI PLAN UNTIL EXAM */}
      {subTab === 'plan' && (
        <div className="yn-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#111111]">خطة المراجعة الذكية لموادك الـ 4</h3>
              <p className="text-xs text-[#444444]">
                توزيع أسبوعي لموادك: {mySubjects.map((s) => s.name.split(' - ')[0]).join(' · ')} ({isPremium ? 'نسخة بريميوم المتعمقة 👑' : 'خطة شاملة'})
              </p>
            </div>
            <button type="button" disabled={planLoading} onClick={handleGeneratePlan} className="px-5 py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer">
              {planLoading ? 'جاري إعداد الخطة...' : 'توليد الخطة بالـ AI'}
            </button>
          </div>
          {planText && (
            <div className="p-5 rounded-2xl bg-[#FFF8E7] border border-[#111111]/12 text-sm leading-relaxed whitespace-pre-wrap">
              {planText}
            </div>
          )}
        </div>
      )}

      {/* 6. CERTIFICATES */}
      {subTab === 'certs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {certificates.length === 0 ? (
            <div className="col-span-full yn-card p-8 text-center text-sm font-bold text-[#444444]">
              اجتز اختبار أي درس بنسبة 80%+ في مادتك للحصول على شهادة إتقان قابلة للتحميل!
            </div>
          ) : (
            certificates.map((cert) => (
              <div key={cert.id} className="yn-card-blue p-5 space-y-3">
                <Award className="w-7 h-7 text-[#FFC91F]" />
                <h4 className="font-extrabold text-base text-[#111111]">{cert.unit_title}</h4>
                <p className="text-xs text-[#444444]">{cert.subject} · الدرجة: {cert.score_pct}%</p>
                <button
                  type="button"
                  onClick={() => handleDownloadCertificate(cert)}
                  className="w-full py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل الشهادة PNG</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
