import React, { useEffect, useState } from 'react';
import {
  Brain, Upload, HelpCircle, CheckCircle2, Sparkles, Clock, BookOpen,
} from 'lucide-react';
import { HomeworkSolutionResult, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface HomeworkSolverViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

export const HomeworkSolverView: React.FC<HomeworkSolverViewProps> = ({ user, onUserUpdate }) => {
  const isPremium = Boolean(user.is_premium);
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  const [subject, setSubject] = useState(mySubjects[0]);
  const [questionText, setQuestionText] = useState('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [adCountdown, setAdCountdown] = useState(0);
  const [solving, setSolving] = useState(false);
  const [solution, setSolution] = useState<HomeworkSolutionResult | null>(null);
  const [simpleLevels, setSimpleLevels] = useState<string[]>([]);
  const [studentAttempt, setStudentAttempt] = useState('');
  const [correctionFeedback, setCorrectionFeedback] = useState('');
  const [history, setHistory] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!mySubjects.includes(subject)) {
      setSubject(mySubjects[0]);
    }
  }, [user.track, user.elective_subject]);

  useEffect(() => {
    apiFetch('/ai/history').then((d) => setHistory(d.history || [])).catch(() => {});
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      setImageBase64(res.split(',')[1] || '');
    };
    reader.readAsDataURL(file);
  };

  const executeSolve = async () => {
    setSolving(true);
    setError('');
    setSimpleLevels([]);
    setCorrectionFeedback('');
    try {
      const res = await apiFetch('/ai/solve', {
        method: 'POST',
        body: JSON.stringify({ questionText, subject, imageBase64: imageBase64 || undefined, mimeType }),
      });
      setSolution(res.solution);
      if (res.user) onUserUpdate(res.user);
      playChime(false);
      apiFetch('/ai/history').then((d) => setHistory(d.history || [])).catch(() => {});
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSolving(false);
    }
  };

  const handleSolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() && !imageBase64) return;
    playSoftClick();
    if (user.is_premium) {
      executeSolve();
      return;
    }
    setAdCountdown(5);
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
    const res = await apiFetch('/ai/explain', {
      method: 'POST',
      body: JSON.stringify({ questionText: questionText || 'هذه المسألة', subject }),
    });
    setSimpleLevels(res.levels || []);
  };

  const handleCorrectMySolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentAttempt.trim()) return;
    const res = await apiFetch('/ai/correct', {
      method: 'POST',
      body: JSON.stringify({ questionText, studentAttempt, subject }),
    });
    setCorrectionFeedback(res.result?.feedback || '');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <form onSubmit={handleSolveSubmit} className="yn-card-blue p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#111111] flex items-center gap-2">
                  <Brain className="w-5 h-5 text-[#FF2E4D]" />
                  <span>حل الواجب بالذكاء الاصطناعي · {track.shortLabel}</span>
                </h2>
                <p className="text-xs text-[#444444]">
                  {isPremium
                    ? 'تحليل متقدم لموادك الـ 4 بدون إعلانات (+20 نقطة ×2 بريميوم)'
                    : 'صوّر المسألة أو اكتبها وهنشرحهالك في 5 خطوات (+10 نقط)'}
                </p>
              </div>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-extrabold"
              >
                {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="اكتب المسألة أو السؤال هنا من أي مادة من موادك الـ 4..."
              className="w-full p-3.5 rounded-2xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="px-4 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-extrabold flex items-center gap-2 cursor-pointer hover:border-[#2EA5E8]">
                <Upload className="w-4 h-4 text-[#2EA5E8]" />
                <span>{imageBase64 ? 'تم اختيار صورة المسألة ✓' : 'ارفع صورة من كتابك / كراستك'}</span>
                <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              </label>

              <button
                type="submit"
                disabled={adCountdown > 0 || solving}
                className="px-6 py-2.5 rounded-xl yn-btn-red text-sm font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {adCountdown > 0
                    ? `جاري تجهيز الحل (${adCountdown} ث)...`
                    : solving
                    ? 'جاري الحل...'
                    : 'حل واشرح بالتفصيل'}
                </span>
              </button>
            </div>

            {adCountdown > 0 && (
              <div className="p-4 rounded-2xl bg-[#FFC91F] text-[#111111] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] text-[#FF2E4D] font-extrabold">إعلان سريع لدعم الحل المجاني</span>
                  <p className="text-sm font-extrabold">مكتبة يلا نذاكر — ملخصات جاهزة للطباعة</p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-[#FFFFFF] tabular-nums font-extrabold text-sm flex items-center gap-1">
                  <Clock className="w-4 h-4 text-[#FF2E4D]" /> {adCountdown}ث
                </span>
              </div>
            )}

            {error && <div className="p-3 rounded-xl bg-[#FF2E4D]/10 text-[#FF2E4D] text-xs font-extrabold">{error}</div>}
          </form>

          {solution && (
            <div className="yn-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-[#111111]">الحل والشرح الموثق بالدليل (100%)</h3>
                  {solution.curriculumReference && (
                    <p className="text-xs font-bold text-[#2EA5E8] mt-0.5">المرجع المنهجي: {solution.curriculumReference}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleNotUnderstood}
                  className="px-4 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>مش فاهم — بسّطهالي</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl yn-subtle">
                  <h4 className="text-xs font-extrabold text-[#2EA5E8] mb-1.5">1. المعطيات</h4>
                  <ul className="list-disc list-inside text-xs space-y-1 text-[#444444]">
                    {solution.given.map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                </div>
                <div className="p-4 rounded-2xl yn-subtle">
                  <h4 className="text-xs font-extrabold text-[#2EA5E8] mb-1.5">2. القاعدة المستخدمة وليه</h4>
                  <p className="text-xs leading-relaxed text-[#444444]">{solution.lawAndWhy}</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#E0F4FE]">
                <h4 className="text-xs font-extrabold text-[#111111] mb-2">3. خطوات الحل</h4>
                <ol className="list-decimal list-inside text-sm space-y-1.5 text-[#111111]">
                  {solution.steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>

              {solution.proofAndVerification && (
                <div className="p-4 rounded-2xl bg-[#FFC91F]/25 border border-[#FFC91F]">
                  <h4 className="text-xs font-extrabold text-[#111111] mb-1">الدليل العلمي والتحقق الذاتي (إثبات صحة النتيجة 100%)</h4>
                  <p className="text-xs leading-relaxed text-[#111111]">{solution.proofAndVerification}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#6ED95B] text-[#111111]">
                  <h4 className="text-xs font-extrabold mb-1">4. الناتج النهائي</h4>
                  <p className="text-base font-extrabold">{solution.finalAnswer}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FF2E4D]/10 border border-[#FF2E4D]">
                  <h4 className="text-xs font-extrabold text-[#FF2E4D] mb-1">5. خطأ شائع تتجنبه</h4>
                  <p className="text-xs leading-relaxed text-[#111111]">{solution.commonMistake}</p>
                </div>
              </div>

              {simpleLevels.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#E0F4FE] space-y-2">
                  <h4 className="text-xs font-extrabold text-[#111111]">شرح بـ 3 طرق أبسط:</h4>
                  {simpleLevels.map((lvl, idx) => (
                    <p key={idx} className="text-xs leading-relaxed p-2.5 rounded-xl bg-[#FFFFFF]">{lvl}</p>
                  ))}
                </div>
              )}

              <form onSubmit={handleCorrectMySolution} className="pt-3 border-t border-[#111111]/10 space-y-2.5">
                <label className="block text-xs font-extrabold text-[#444444]">جرب تحلها بنفسك وخلي المساعد يصححلك:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={studentAttempt}
                    onChange={(e) => setStudentAttempt(e.target.value)}
                    placeholder="اكتب خطوتك أو الناتج اللي طلع معاك..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
                  />
                  <button type="submit" className="px-4 py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
                    صحح حلي
                  </button>
                </div>
                {correctionFeedback && (
                  <div className="p-3 rounded-xl bg-[#FFC91F] text-xs font-extrabold text-[#111111] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#FF2E4D] shrink-0" />
                    <span>{correctionFeedback}</span>
                  </div>
                )}
              </form>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 yn-card p-5 space-y-3">
          <h3 className="text-base font-extrabold flex items-center gap-2 text-[#111111]">
            <BookOpen className="w-4 h-4 text-[#2EA5E8]" />
            <span>آخر مسائل حليتها</span>
          </h3>
          <div className="space-y-2.5">
            {history.length === 0 ? (
              <p className="text-xs text-[#444444]">لسه مفيش مسائل محلولة.</p>
            ) : (
              history.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSolution(h.solution)}
                  className="w-full p-3 rounded-xl yn-subtle text-right hover:border-[#2EA5E8] cursor-pointer"
                >
                  <span className="text-[11px] font-extrabold text-[#FF2E4D]">{h.subject}</span>
                  <p className="text-xs font-bold truncate mt-0.5 text-[#111111]">{h.question_text}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
