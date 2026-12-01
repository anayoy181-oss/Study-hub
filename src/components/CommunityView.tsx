import React, { useEffect, useRef, useState } from 'react';
import {
  Send, Trophy, Users, Video, Flag, Ban, Flame, Trees, Heart, Sparkles,
  CheckCircle2, Crown, Snowflake, Zap, Shield, Camera, CameraOff,
} from 'lucide-react';
import { ChatMessage, LeaderboardEntry, TrackId, UserProfile } from '../types';
import { TRACK_LIST, getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { AvatarBadge } from './three/Avatar3D';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface CommunityViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({ user, onUserUpdate }) => {
  const [subTab, setSubTab] = useState<'group' | 'league' | 'kahoot' | 'focusmate' | 'shalla' | 'shorts'>('group');
  const [chatTrackFilter, setChatTrackFilter] = useState<'all' | TrackId>('all');
  const [boardTab, setBoardTab] = useState<'track' | 'gold'>('track');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [goldLeaderboard, setGoldLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leagueList, setLeagueList] = useState<LeaderboardEntry[]>([]);
  const [challengePrompt, setChallengePrompt] = useState('مين هيخلص 4 دورات بومودورو النهاردة؟');
  const [participants, setParticipants] = useState(0);
  const [shorts, setShorts] = useState<any[]>([]);
  const [shalla, setShalla] = useState<any>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [newMsg, setNewMsg] = useState('');
  const [notice, setNotice] = useState('');

  // Kahoot Live Group Quiz
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const [kahootSubject, setKahootSubject] = useState(mySubjects[0]);
  const [kahootQuestions, setKahootQuestions] = useState<any[]>([]);
  const [kahootIdx, setKahootIdx] = useState(0);
  const [kahootScore, setKahootScore] = useState(0);
  const [kahootFinished, setKahootFinished] = useState(false);
  const [kahootLoading, setKahootLoading] = useState(false);

  // FocusMate Buddy Room
  const buddyVideoRef = useRef<HTMLVideoElement>(null);
  const buddyStreamRef = useRef<MediaStream | null>(null);
  const [buddyCamOn, setBuddyCamOn] = useState(false);
  const [buddyRunning, setBuddyRunning] = useState(false);
  const [buddySec, setBuddySec] = useState(50 * 60);

  const myTrack = getTrackConfig(user.track);

  const loadCommunity = async (trackFilterParam: 'all' | TrackId = chatTrackFilter) => {
    const query = trackFilterParam !== 'all' ? `?track=${trackFilterParam}` : '';
    const [data, leagueData] = await Promise.all([
      apiFetch(`/community${query}`),
      apiFetch('/duolingo/league').catch(() => ({ league: [] })),
    ]);
    setMessages(data.messages || []);
    setLeaderboard(data.leaderboard || []);
    setGoldLeaderboard(data.goldLeaderboard || []);
    setLeagueList(leagueData.league || []);
    setChallengePrompt(data.dailyChallenge?.prompt || 'مين هيخلص 4 دورات بومودورو النهاردة؟');
    setParticipants(data.dailyChallenge?.participants || 0);
    setShorts(data.shorts || []);
    setShalla(data.shalla || null);
  };

  useEffect(() => {
    loadCommunity(chatTrackFilter).catch(() => {});
  }, [chatTrackFilter]);

  useEffect(() => {
    if (!buddyRunning) return;
    const iv = setInterval(() => {
      setBuddySec((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, [buddyRunning]);

  useEffect(() => {
    return () => {
      if (buddyStreamRef.current) buddyStreamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggleBuddyCam = async () => {
    playSoftClick();
    if (buddyCamOn) {
      if (buddyStreamRef.current) buddyStreamRef.current.getTracks().forEach((t) => t.stop());
      setBuddyCamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      buddyStreamRef.current = stream;
      if (buddyVideoRef.current) {
        buddyVideoRef.current.srcObject = stream;
        await buddyVideoRef.current.play();
      }
      setBuddyCamOn(true);
      setBuddyRunning(true);
    } catch {
      setNotice('اسمح بالكاميرا لبدء جلسة FocusMate مع صاحبك.');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim()) return;
    playSoftClick();
    await apiFetch('/community/message', {
      method: 'POST',
      body: JSON.stringify({ message: newMsg.trim() }),
    });
    setNewMsg('');
    await loadCommunity();
  };

  const handleJoinChallenge = async () => {
    playSoftClick();
    const res = await apiFetch('/community/join-challenge', { method: 'POST' });
    onUserUpdate(res.user);
    playChime(false);
    await loadCommunity();
  };

  const handleReport = async (m: ChatMessage) => {
    await apiFetch('/community/report', {
      method: 'POST',
      body: JSON.stringify({ messageId: m.id, reportedUserId: m.user_id, reason: 'بلاغ من الجروب العام' }),
    });
    setNotice('تم إرسال البلاغ للإدارة للمراجعة.');
    setTimeout(() => setNotice(''), 3000);
  };

  const handleBlock = async (userId: number) => {
    await apiFetch('/community/block', {
      method: 'POST',
      body: JSON.stringify({ blockedUserId: userId }),
    });
    setNotice('تم حظر المستخدم ولن تظهر رسائله لك.');
    await loadCommunity();
  };

  const handleJoinShalla = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/shalla/join', { method: 'POST', body: JSON.stringify({ code: inviteCode }) });
      setInviteCode('');
      playChime(false);
      await loadCommunity();
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const handleLikeShort = async (id: number) => {
    playSoftClick();
    await apiFetch('/shorts/like', { method: 'POST', body: JSON.stringify({ shortId: id }) });
    await loadCommunity();
  };

  const handleBuyStreakFreeze = async () => {
    playSoftClick();
    try {
      const res = await apiFetch('/duolingo/streak-freeze', { method: 'POST' });
      if (res.user) onUserUpdate(res.user);
      playChime(false);
      setNotice(res.message);
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const handleRefillHearts = async () => {
    playSoftClick();
    try {
      const res = await apiFetch('/duolingo/refill-hearts', { method: 'POST' });
      if (res.user) onUserUpdate(res.user);
      playChime(false);
      setNotice(res.message);
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const handleStartKahoot = async () => {
    playSoftClick();
    setKahootLoading(true);
    setKahootFinished(false);
    setKahootIdx(0);
    setKahootScore(0);
    try {
      const res = await apiFetch('/ai/make-quiz', {
        method: 'POST',
        body: JSON.stringify({ subject: kahootSubject, lesson: 'مسابقة كاهوت سريعة', count: 4 }),
      });
      setKahootQuestions(res.questions || []);
    } finally {
      setKahootLoading(false);
    }
  };

  const handleKahootPick = async (oIdx: number) => {
    const q = kahootQuestions[kahootIdx];
    const isCorrect = oIdx === q.correctIndex;
    const nextScore = isCorrect ? kahootScore + 1 : kahootScore;
    setKahootScore(nextScore);
    playChime(isCorrect);

    if (kahootIdx + 1 < kahootQuestions.length) {
      setKahootIdx(kahootIdx + 1);
    } else {
      setKahootFinished(true);
      const res = await apiFetch('/exam/submit', {
        method: 'POST',
        body: JSON.stringify({ score: nextScore, total: kahootQuestions.length }),
      });
      if (res.user) onUserUpdate(res.user);
      setNotice(`أنهيت تحدي كاهوت! كسبت +${res.earned} نقطة!`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="yn-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'group', label: 'الجروب العام والترتيب', icon: Trophy },
            { id: 'league', label: 'الدوري الأسبوعي (XP)', icon: Shield },
            { id: 'kahoot', label: 'مسابقة كاهوت المباشرة', icon: Zap },
            { id: 'focusmate', label: 'غرفة FocusMate', icon: Camera },
            { id: 'shalla', label: 'الشلة (5 صحاب)', icon: Users },
            { id: 'shorts', label: 'فيديوهات Shorts', icon: Video },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  subTab === tab.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <span className="text-xs font-extrabold text-[#444444]">
          <span className="tabular-nums text-[#2EA5E8]">{user.xp_weekly ?? 0} XP</span>
          <span aria-hidden="true"> · </span>
          <span className="tabular-nums text-[#FF2E4D]">{user.hearts ?? 5} ❤️</span>
        </span>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-[#FFC91F] text-xs font-extrabold text-[#111111] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FF2E4D]" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. PUBLIC GROUP & TOP 10 */}
      {subTab === 'group' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 yn-card p-5 space-y-4">
            <div className="p-4 rounded-2xl yn-card-blue flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold text-[#FF2E4D]">تحدي اليوم</span>
                <h3 className="font-extrabold text-sm sm:text-base text-[#111111]">{challengePrompt}</h3>
                <p className="text-xs text-[#444444] tabular-nums mt-0.5">{participants} طالب مشترك دلوقتي</p>
              </div>
              <button
                type="button"
                disabled={Boolean(user.daily_challenge_joined)}
                onClick={handleJoinChallenge}
                className="px-4 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold disabled:opacity-75 cursor-pointer whitespace-nowrap"
              >
                {user.daily_challenge_joined ? 'مشترك في التحدي ✓' : 'شارك في التحدي'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChatTrackFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                  chatTrackFilter === 'all' ? 'yn-btn-blue' : 'bg-[#FFF8E7] text-[#444444]'
                }`}
              >
                كل الشعب
              </button>
              {TRACK_LIST.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChatTrackFilter(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                    chatTrackFilter === t.id ? 'yn-btn-blue' : 'bg-[#FFF8E7] text-[#444444]'
                  }`}
                >
                  {t.shortLabel}
                </button>
              ))}
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pl-1">
              {messages.map((m) => {
                const isMe = m.user_id === user.id;
                const msgPremium = Boolean(m.is_premium);
                return (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl border ${
                      msgPremium
                        ? 'bg-[#FFF4CC] border-[#FFC91F]'
                        : isMe
                        ? 'bg-[#E0F4FE] border-[#38BDF8]'
                        : 'bg-[#FFF8E7] border-[#111111]/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarBadge config={m.avatar} size={36} isPremium={msgPremium} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold truncate text-[#111111]">{m.user_name}</span>
                            {msgPremium && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FFC91F] text-[#111111] text-[10px] font-extrabold">
                                <Crown className="w-3 h-3 text-[#FF2E4D]" /> GOLD
                              </span>
                            )}
                            <span className="text-[10px] font-extrabold text-[#111111] bg-[#E0F4FE] px-1.5 py-0.5 rounded-md">
                              {getTrackConfig(m.track).shortLabel}
                            </span>
                            <span className="text-[11px] tabular-nums font-extrabold text-[#2EA5E8] inline-flex items-center gap-0.5">
                              <Trees className="w-3 h-3 text-[#6ED95B]" /> {m.trees_completed} شجرة
                            </span>
                            <span className="text-[11px] tabular-nums font-extrabold text-[#FF2E4D] inline-flex items-center gap-0.5">
                              <Flame className="w-3 h-3" /> {m.streak_days} يوم
                            </span>
                          </div>
                          <p className="text-sm mt-1 leading-relaxed text-[#111111]">{m.message}</p>
                        </div>
                      </div>

                      {!isMe && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => handleReport(m)} className="p-1.5 rounded-lg text-[#444444] hover:bg-[#FFFFFF] cursor-pointer" title="إبلاغ">
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleBlock(m.user_id)} className="p-1.5 rounded-lg text-[#FF2E4D] hover:bg-[#FF2E4D]/10 cursor-pointer" title="حظر">
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSend} className="flex gap-2">
              <input
                type="text"
                value={newMsg}
                onChange={(e) => setNewMsg(e.target.value)}
                placeholder="اكتب رسالة لتشجيع زمايلك..."
                className="flex-1 px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
              />
              <button type="submit" className="px-4 py-3 rounded-xl yn-btn-blue text-sm font-extrabold flex items-center gap-1.5 cursor-pointer">
                <Send className="w-4 h-4" />
                <span>إرسال</span>
              </button>
            </form>
          </div>

          {/* Top 10 Leaderboard */}
          <div className="lg:col-span-5 yn-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#111111]">
                  {boardTab === 'track' ? `أوائل شعبة ${myTrack.shortLabel} (Top 10)` : 'لوحة الشرف الذهبية (GOLD)'}
                </h3>
                <p className="text-xs text-[#444444]">
                  {boardTab === 'track' ? 'الترتيب حسب الأشجار والساعات' : 'ترتيب خاص لأبطال البريميوم الذهبي'}
                </p>
              </div>
              <Trophy className="w-5 h-5 text-[#FFC91F]" />
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FFF8E7]">
              <button
                type="button"
                onClick={() => setBoardTab('track')}
                className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  boardTab === 'track' ? 'yn-btn-blue' : 'text-[#444444]'
                }`}
              >
                ترتيب شعبتي
              </button>
              <button
                type="button"
                onClick={() => setBoardTab('gold')}
                className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                  boardTab === 'gold' ? 'yn-btn-yellow' : 'text-[#444444]'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-[#FF2E4D]" />
                <span>ترتيب GOLD</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {(boardTab === 'track' ? leaderboard : goldLeaderboard).map((entry) => {
                const entryPremium = Boolean(entry.is_premium);
                return (
                  <div
                    key={entry.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                      entryPremium
                        ? 'bg-[#FFF4CC] border-[#FFC91F]'
                        : entry.id === user.id
                        ? 'bg-[#E0F4FE] border-[#2EA5E8]'
                        : 'bg-[#FFF8E7] border-[#111111]/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs tabular-nums font-extrabold shrink-0 ${
                        entry.rank <= 3 ? 'bg-[#FFC91F] text-[#111111]' : 'bg-[#FFFFFF] text-[#111111]'
                      }`}>
                        {entry.rank}
                      </span>
                      <AvatarBadge config={entry.avatar} size={34} isPremium={entryPremium} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-extrabold truncate text-[#111111]">{entry.name}</p>
                          {entryPremium && <Crown className="w-3.5 h-3.5 text-[#FF2E4D] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-[#444444] tabular-nums">
                          {entry.total_focus_hours} ساعة · سلسلة {entry.streak_days} يوم
                        </p>
                      </div>
                    </div>
                    <span className="text-sm tabular-nums font-extrabold text-[#2EA5E8] shrink-0">
                      {entry.trees_completed} شجرة
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. DUOLINGO WEEKLY LEAGUE & SHOP */}
      {subTab === 'league' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 yn-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold text-[#111111]">الدوري الأسبوعي (XP) — الدرجة: {user.league_tier || 'الفضية'}</h3>
                <p className="text-xs text-[#444444]">اكسب XP من البومودورو والبطاقات والمنهج عشان تصعد للدوري الذهبي والماسي!</p>
              </div>
              <Trophy className="w-6 h-6 text-[#FFC91F]" />
            </div>
            <div className="space-y-2.5">
              {leagueList.map((entry) => (
                <div key={entry.id} className="p-3.5 rounded-2xl yn-subtle flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                      entry.rank <= 3 ? 'bg-[#FFC91F] text-[#111111]' : 'bg-[#FFFFFF] text-[#111111]'
                    }`}>
                      {entry.rank}
                    </span>
                    <AvatarBadge config={entry.avatar} size={36} isPremium={Boolean(entry.is_premium)} />
                    <div>
                      <p className="text-sm font-extrabold text-[#111111]">{entry.name}</p>
                      <p className="text-[11px] text-[#444444]">الدوري: {entry.league_tier || 'الفضية'} · {getTrackConfig(entry.track).shortLabel}</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-[#38BDF8] text-[#111111] text-xs font-extrabold tabular-nums">
                    {entry.xp_weekly ?? 0} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="yn-card-blue p-5 space-y-3">
              <h4 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
                <Snowflake className="w-5 h-5 text-[#2EA5E8]" />
                <span>تجميد الستريك (Streak Freeze)</span>
              </h4>
              <p className="text-xs text-[#444444]">
                معاك الآن: <strong className="text-[#111111]">{user.streak_freezes ?? 1}</strong> تجميد يحفظ سلسلتك لو غبت يوم.
              </p>
              <button type="button" onClick={handleBuyStreakFreeze} className="w-full py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
                شراء تجميد إضافي (80 نقطة)
              </button>
            </div>

            <div className="yn-card p-5 space-y-3 border-2 border-[#FF2E4D]">
              <h4 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#FF2E4D] fill-[#FF2E4D]" />
                <span>قلوب التركيز ({user.hearts ?? 5} / 5)</span>
              </h4>
              <p className="text-xs text-[#444444]">
                لما بتغادر الجلسة أو تغلط في الدرس بيتخصم قلب — استعيدهم بالكامل هنا!
              </p>
              <button type="button" onClick={handleRefillHearts} className="w-full py-2.5 rounded-xl yn-btn-red text-xs font-extrabold cursor-pointer">
                ملء الـ 5 قلوب كاملة (40 نقطة)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. KAHOOT LIVE QUIZ ARENA */}
      {subTab === 'kahoot' && (
        <div className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-[#111111] flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#FFC91F]" />
                <span>تحدي كاهوت السريع في موادك الـ 4</span>
              </h3>
              <p className="text-xs text-[#444444]">أجب بسرعة على 4 أسئلة واكسب نقط وXP في الدوري الأسبوعي!</p>
            </div>
            <div className="flex gap-2">
              <select
                value={kahootSubject}
                onChange={(e) => setKahootSubject(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-extrabold"
              >
                {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button
                type="button"
                disabled={kahootLoading}
                onClick={handleStartKahoot}
                className="px-5 py-2 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer"
              >
                {kahootLoading ? 'جاري التجهيز...' : 'ابدأ مسابقة كاهوت الآن'}
              </button>
            </div>
          </div>

          {kahootQuestions.length > 0 && !kahootFinished && (
            <div className="p-5 rounded-2xl bg-[#FFF8E7] border-2 border-[#38BDF8] space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#2EA5E8]">سؤال {kahootIdx + 1} من {kahootQuestions.length}</span>
                <span className="text-[#6ED95B]">نقاطك: {kahootScore}</span>
              </div>
              <p className="text-lg font-extrabold text-[#111111]">{kahootQuestions[kahootIdx]?.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(kahootQuestions[kahootIdx]?.options || []).map((opt: string, i: number) => {
                  const colors = ['yn-btn-red', 'yn-btn-blue', 'yn-btn-yellow', 'yn-btn-green'];
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleKahootPick(i)}
                      className={`p-4 rounded-2xl text-sm font-extrabold cursor-pointer ${colors[i % 4]}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {kahootFinished && (
            <div className="p-6 rounded-2xl bg-[#6ED95B] text-[#111111] text-center space-y-2">
              <Trophy className="w-10 h-10 mx-auto text-[#111111]" />
              <h4 className="text-xl font-extrabold">أنهيت تحدي كاهوت بنجاح!</h4>
              <p className="text-sm font-bold">نتيجتك: {kahootScore} / {kahootQuestions.length}</p>
            </div>
          )}
        </div>
      )}

      {/* 4. FOCUSMATE STUDY BUDDY CAMERA ROOM */}
      {subTab === 'focusmate' && (
        <div className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-[#111111]">غرفة FocusMate — ذاكر قدام الكاميرا مع زميلك</h3>
              <p className="text-xs text-[#444444]">جلسة 50 دقيقة صامتة مع شريك مذاكرة لزيادة الالتزام الفعلي</p>
            </div>
            <button
              type="button"
              onClick={toggleBuddyCam}
              className={`px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                buddyCamOn ? 'yn-btn-red' : 'yn-btn-green'
              }`}
            >
              {buddyCamOn ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{buddyCamOn ? 'إنهاء الجلسة' : 'افتح الكاميرا وابدأ مع شريك'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-[#111111] aspect-video overflow-hidden flex items-center justify-center relative">
              <video ref={buddyVideoRef} playsInline muted className={`w-full h-full object-cover ${buddyCamOn ? 'block' : 'hidden'}`} />
              {!buddyCamOn && <p className="text-xs text-[#FFF8E7] font-bold">كاميرتك هنا (اضغط ابدأ لفتحها)</p>}
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#6ED95B] text-[#111111] text-xs font-extrabold">
                إنت ({user.name.split(' ')[0]})
              </span>
            </div>

            <div className="rounded-2xl bg-[#E0F4FE] border-2 border-[#38BDF8] aspect-video flex flex-col items-center justify-center p-6 text-center space-y-3">
              <AvatarBadge config={user.avatar} size={64} isPremium />
              <p className="font-extrabold text-sm text-[#111111]">شريك المذاكرة: يوسف طارق ({myTrack.shortLabel})</p>
              <p className="text-3xl font-extrabold tabular-nums text-[#2EA5E8]">
                {String(Math.floor(buddySec / 60)).padStart(2, '0')}:{String(buddySec % 60).padStart(2, '0')}
              </p>
              <span className="px-3 py-1 rounded-lg bg-[#FFC91F] text-[#111111] text-[11px] font-extrabold">
                مركز على كتابه الآن ✓
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 5. SHALLA */}
      {subTab === 'shalla' && (
        <div className="yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-[#111111]">{shalla ? shalla.name : 'شلتك المقفولة (5 أصحاب)'}</h3>
              <p className="text-xs text-[#444444]">
                {shalla ? `كود الدعوة الخاص بشلتك: ${shalla.invite_code}` : 'ادخل كود شلة أصحابك (مثال: OCT2026)'}
              </p>
            </div>
            <form onSubmit={handleJoinShalla} className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="OCT2026"
                className="px-3.5 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm uppercase"
              />
              <button type="submit" className="px-4 py-2 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer">
                انضم بالكود
              </button>
            </form>
          </div>

          {shalla?.members && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {shalla.members.map((m: any) => (
                <div key={m.id} className="p-4 rounded-2xl bg-[#E0F4FE] flex items-center gap-3">
                  <AvatarBadge config={m.avatar} size={42} />
                  <div>
                    <p className="font-extrabold text-sm text-[#111111]">{m.name}</p>
                    <p className="text-xs text-[#444444] tabular-nums">
                      {m.trees_completed} شجرة · {m.streak_days} يوم التزام
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. SHORTS */}
      {subTab === 'shorts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {shorts.map((s, idx) => (
            <React.Fragment key={s.id}>
              <div className="yn-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold text-[#2EA5E8]">{s.subject} · {s.creator_name}</span>
                  <h4 className="text-base font-extrabold mt-1 text-[#111111]">{s.title}</h4>
                  <p className="text-sm text-[#444444] mt-2 leading-relaxed">{s.script}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleLikeShort(s.id)}
                  className="self-start px-3.5 py-2 rounded-xl yn-subtle text-xs font-extrabold flex items-center gap-1.5 hover:border-[#FF2E4D] cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#FF2E4D]" />
                  <span className="tabular-nums">{s.likes}</span>
                </button>
              </div>

              {(idx + 1) % 3 === 0 && !user.is_premium && (
                <div className="yn-card-blue p-5 border-dashed flex flex-col justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-[#444444]">إعلان بين الفيديوهات</span>
                    <h4 className="text-base font-extrabold mt-1 flex items-center gap-1.5 text-[#111111]">
                      <Sparkles className="w-4 h-4 text-[#FF2E4D]" />
                      <span>مذكرات المراجعة النهائية — خصم الطلاب</span>
                    </h4>
                    <p className="text-xs text-[#444444] mt-1">اطلب ملخصات الترم الثاني بتوصيل لكل المحافظات.</p>
                  </div>
                  <span className="text-xs font-extrabold text-[#2EA5E8]">عرض تعليمي مدعوم</span>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
