import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  AdSettings,
  BattleMatchResult,
  BattleQuestion,
  UserProfile,
} from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AdBannerSlot } from './AdBannerSlot';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playPauseAlert, playSoftClick } from '../utils/sound';

interface SpeedBattlesViewProps {
  user: UserProfile;
  ads: AdSettings | null;
  onUserUpdate: (u: UserProfile) => void;
  onOpenVip: () => void;
}

export const SpeedBattlesView: React.FC<SpeedBattlesViewProps> = ({
  user,
  ads,
  onUserUpdate,
  onOpenVip,
}) => {
  const track = getTrackConfig(user.track);
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [phase, setPhase] = useState<'lobby' | 'active' | 'result'>('lobby');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [opponent, setOpponent] = useState<{
    name: string;
    governorate: string;
    track: string;
    trees: number;
  } | null>(null);
  const [questions, setQuestions] = useState<BattleQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(60);

  const [result, setResult] = useState<BattleMatchResult | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [doubleAdCountdown, setDoubleAdCountdown] = useState<number | null>(null);
  const [doubleNotice, setDoubleNotice] = useState('');

  const loadHistory = async () => {
    try {
      const res = await apiFetch('/battles/history');
      setHistory(res.matches || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleStartBattle = async () => {
    playSoftClick();
    setLoading(true);
    setError('');
    setResult(null);
    setDoubleNotice('');
    try {
      const res = await apiFetch('/battles/start', {
        method: 'POST',
        body: JSON.stringify({ subject: subjectFilter }),
      });
      setOpponent(res.opponent);
      setQuestions(res.questions || []);
      setAnswersMap({});
      setCurrentIdx(0);
      setSecondsLeft(Number(res.durationSec || 60));
      setPhase('active');
    } catch (err: any) {
      setError(err.message || 'تعذر بدء تحدي الـ 60 ثانية');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitBattle = async (finalAnswers?: Record<number, number>) => {
    if (phase !== 'active') return;
    const mapToUse = finalAnswers || answersMap;
    setLoading(true);
    try {
      const payloadAnswers = questions.map((q, idx) => ({
        questionId: q.id,
        subject: q.subject,
        unitName: q.unit_name,
        questionText: q.question_text,
        options: q.options,
        correctOption: q.correct_option,
        selectedIndex: mapToUse[idx] ?? -1,
        explanation: q.explanation,
      }));
      const res = await apiFetch('/battles/submit', {
        method: 'POST',
        body: JSON.stringify({
          answers: payloadAnswers,
          opponentName: opponent?.name || 'منافس تانية بكالوريا',
          durationSec: 60 - secondsLeft,
        }),
      });
      if (res.user) onUserUpdate(res.user);
      setResult(res.result);
      setPhase('result');
      await loadHistory();
      if (res.result?.won) playChime(true);
      else playPauseAlert();
    } catch (err: any) {
      setError(err.message || 'تعذر تسليم نتيجة التحدي');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (phase !== 'active') return;
    const iv = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          handleSubmitBattle();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [phase, answersMap, questions]);

  const handleSelectOption = (optionIdx: number) => {
    playSoftClick();
    const updated = { ...answersMap, [currentIdx]: optionIdx };
    setAnswersMap(updated);
    if (currentIdx + 1 < questions.length) {
      setTimeout(() => setCurrentIdx((i) => i + 1), 180);
    } else {
      handleSubmitBattle(updated);
    }
  };

  const handleTriggerDoubleXp = () => {
    if (!result || result.doubledAd) return;
    playSoftClick();
    setDoubleAdCountdown(5);
    const iv = setInterval(() => {
      setDoubleAdCountdown((prev) => {
        if (prev === null) {
          clearInterval(iv);
          return null;
        }
        if (prev <= 1) {
          clearInterval(iv);
          apiFetch(`/battles/${result.matchId}/double-xp`, { method: 'POST' })
            .then((res) => {
              if (res.user) onUserUpdate(res.user);
              setResult((r) => (r ? { ...r, doubledAd: true, xpEarned: r.xpEarned + Number(res.extraXp || 0) } : r));
              setDoubleNotice(res.message || 'تمت مضاعفة نقاطك ×2!');
              playChime(true);
            })
            .catch((err) => setError(err.message));
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const activeQuestion = questions[currentIdx];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#E60000]">
            <Swords className="w-4 h-4" />
            <span>تحديات الـ 60 ثانية</span>
            <span aria-hidden="true">·</span>
            <span>{track.nameAr}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1A1A]">
            منافسة 1 ضد 1 على أسئلة البكالوريا الحقيقية
          </h2>
          <p className="text-xs sm:text-sm text-[#666666]">
            10 أسئلة في 60 ثانية ضد زميل في نفس شعبتك — وأي خطأ يُحفظ تلقائياً في خزنة امتحانك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={subjectFilter}
            disabled={phase === 'active'}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A] disabled:opacity-60"
          >
            <option value="all">كل موادي الـ 4 (تحدي شامل)</option>
            {mySubjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {phase !== 'active' && (
            <button
              type="button"
              disabled={loading}
              onClick={handleStartBattle}
              className="px-5 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>{loading ? 'جاري البحث عن منافس...' : 'ابدأ التحدي الآن (60ث)'}</span>
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-[#CC0000]">
          {error}
        </div>
      )}

      {/* ACTIVE BATTLE ARENA */}
      {phase === 'active' && activeQuestion && (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-3 text-xs">
              <div>
                <span className="text-[#666666]">أنت</span>
                <p className="font-extrabold text-[#1A1A1A]">{user.name}</p>
              </div>
              <span className="font-extrabold text-[#E60000]">VS</span>
              <div>
                <span className="text-[#666666]">{opponent?.governorate}</span>
                <p className="font-extrabold text-[#1A1A1A]">{opponent?.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 tabular-nums">
              <span className="text-xs font-bold text-[#666666]">
                سؤال {currentIdx + 1} / {questions.length}
              </span>
              <div
                className={`px-3.5 py-1.5 rounded-xl border text-sm font-extrabold flex items-center gap-1.5 ${
                  secondsLeft <= 15
                    ? 'border-[#CC0000] bg-red-50 text-[#CC0000]'
                    : 'border-[#E5E7EB] bg-[#F4F5F7] text-[#1A1A1A]'
                }`}
              >
                <Clock className="w-4 h-4 text-[#E60000]" />
                <span>{secondsLeft}ث</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#666666]">
              <span>{activeQuestion.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{activeQuestion.unit_name}</span>
            </div>

            <div className="text-base sm:text-lg font-bold text-[#1A1A1A] leading-relaxed">
              <RichMessageRenderer content={activeQuestion.question_text} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeQuestion.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] hover:border-[#E60000] hover:bg-red-50 text-right text-sm font-semibold text-[#1A1A1A] transition cursor-pointer"
                >
                  <RichMessageRenderer content={opt} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleSubmitBattle()}
              className="px-4 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold text-[#666666] hover:text-[#1A1A1A] cursor-pointer"
            >
              إنهاء وتسليم التحدي الآن
            </button>
          </div>
        </section>
      )}

      {/* RESULT SCREEN */}
      {phase === 'result' && result && (
        <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                  result.won
                    ? 'bg-emerald-50 text-[#009900] border-emerald-200'
                    : 'bg-red-50 text-[#E60000] border-red-200'
                }`}
              >
                {result.won ? <Trophy className="w-6 h-6" /> : <Award className="w-6 h-6" />}
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#1A1A1A]">
                  {result.won ? 'فوز مستحق في تحدي الـ 60 ثانية!' : 'جولة قوية — استمر في المحاولة!'}
                </h3>
                <p className="text-xs text-[#666666]">
                  ضد {result.opponentName} · تم تسجيل أي إجابات خاطئة تلقائياً في خزنة امتحانك للتدريب عليها.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 tabular-nums">
              <div className="text-center">
                <span className="text-[11px] text-[#666666] block">نتيجتك</span>
                <span className="text-2xl font-extrabold text-[#009900]">
                  {result.score}/{result.total}
                </span>
              </div>
              <span className="text-[#666666] font-bold">vs</span>
              <div className="text-center">
                <span className="text-[11px] text-[#666666] block">المنافس</span>
                <span className="text-2xl font-extrabold text-[#1A1A1A]">
                  {result.opponentScore}/{result.total}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7]">
              <span className="text-xs text-[#666666] block">XP المكتسبة</span>
              <span className="text-lg font-extrabold text-[#E60000]">+{result.xpEarned} XP</span>
            </div>
            <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7]">
              <span className="text-xs text-[#666666] block">النقاط</span>
              <span className="text-lg font-extrabold text-[#1A1A1A]">+{result.coinsEarned}</span>
            </div>
            <div className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] col-span-2 sm:col-span-1 flex items-center justify-center">
              {!result.doubledAd ? (
                <button
                  type="button"
                  onClick={handleTriggerDoubleXp}
                  className="w-full py-2 px-3 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>شاهد إعلان لمضاعفة نقاطك 2x</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-[#009900] flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> تمت المضاعفة 2x بنجاح
                </span>
              )}
            </div>
          </div>

          {doubleNotice && (
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-[#007A00]">
              {doubleNotice}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleStartBattle}
              className="px-5 py-2.5 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تحدي جديد (60 ثانية)</span>
            </button>
          </div>
        </section>
      )}

      {/* HISTORY TABLE */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#1A1A1A] flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#E60000]" />
            <span>سجل تحدياتك الأخيرة</span>
          </h3>
          <span className="text-xs text-[#666666] tabular-nums">
            رصيدك الأسبوعي: <strong className="text-[#1A1A1A]">{user.xp_weekly} XP</strong>
          </span>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-[#666666]">
            لم تخض أي تحدي سرعة بعد — ابدأ أول جولة الآن في 60 ثانية فقط.
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((m) => {
              const won = Number(m.score) >= Number(m.opponent_score);
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {won ? (
                      <CheckCircle2 className="w-4 h-4 text-[#009900] shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#CC0000] shrink-0" />
                    )}
                    <span className="font-bold text-[#1A1A1A]">ضد {m.opponent_name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#666666]">{m.opponent_track}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums font-bold">
                    <span className={won ? 'text-[#009900]' : 'text-[#CC0000]'}>
                      {m.score} - {m.opponent_score}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#E60000]">+{m.xp_earned} XP</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#1A1A1A] inline-flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-[#E60000]" />+{m.coins_earned}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />

      {/* 5s Rewarded Ad Modal for 2x XP */}
      {doubleAdCountdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-sm w-full rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center space-y-4 shadow-2xl">
            <span className="text-xs font-bold text-[#E60000]">مكافأة تحدي الـ 60 ثانية</span>
            <h3 className="text-lg font-extrabold text-[#1A1A1A]">جاري مضاعفة نقاطك 2x...</h3>
            <p className="text-xs text-[#666666]">
              انتظر انتهاء العد لإضافة ضعف الـ XP إلى ترتيبك القومي في لوحة الشرف.
            </p>
            <div className="w-20 h-14 mx-auto rounded-xl bg-[#E60000] text-white flex items-center justify-center tabular-nums text-2xl font-extrabold">
              {doubleAdCountdown}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
