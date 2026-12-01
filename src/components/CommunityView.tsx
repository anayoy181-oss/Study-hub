import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Ban,
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  Crown,
  Flag,
  Flame,
  Heart,
  MapPin,
  MessageSquare,
  Send,
  Shield,
  Snowflake,
  Sparkles,
  Trees,
  Trophy,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { ChatMessage, LeaderboardEntry, TrackId, UserProfile } from '../types';
import { TRACK_LIST, getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { AvatarBadge } from './three/Avatar3D';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { EmptyState, useToast } from './ToastProvider';

interface CommunityViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({ user, onUserUpdate }) => {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState<'group' | 'league' | 'kahoot' | 'focusmate' | 'shalla' | 'shorts'>('group');
  const [chatTrackFilter, setChatTrackFilter] = useState<'all' | TrackId>('all');
  const [qaFilter, setQaFilter] = useState<'all' | 'unanswered' | 'popular'>('all');
  const [groupScope, setGroupScope] = useState<'all' | 'gov' | 'school'>('all');
  const [bestAnswerIds, setBestAnswerIds] = useState<number[]>([]);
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
  const [isQuestionPost, setIsQuestionPost] = useState(false);

  // Kahoot Live Group Quiz
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);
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

  const filteredMessages = useMemo(() => {
    let list = [...messages];
    if (groupScope === 'gov') {
      list = list.filter((m) => m.message.includes(user.governorate) || m.user_id === user.id || m.track === user.track);
    } else if (groupScope === 'school') {
      list = list.filter((m) => m.track === user.track);
    }
    if (qaFilter === 'unanswered') {
      list = list.filter((m) => (m.message.includes('؟') || m.message.includes('?')) && !bestAnswerIds.includes(m.id));
    } else if (qaFilter === 'popular') {
      list = list.sort((a, b) => Number(bestAnswerIds.includes(b.id)) - Number(bestAnswerIds.includes(a.id)) || b.trees_completed - a.trees_completed);
    }
    return list;
  }, [messages, groupScope, qaFilter, bestAnswerIds, user.governorate, user.id, user.track]);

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
      showToast('تم تفعيل غرفة FocusMate بنجاح', 'success');
    } catch {
      showToast('اسمح بالكاميرا لبدء جلسة FocusMate مع شريك المذاكرة', 'error');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim()) return;
    playSoftClick();
    const prefix = isQuestionPost && !newMsg.includes('؟') ? 'سؤال: ' : '';
    const suffix = isQuestionPost && !newMsg.includes('؟') ? '؟' : '';
    const scopeTag = groupScope === 'gov' ? `[${user.governorate}] ` : '';
    await apiFetch('/community/message', {
      method: 'POST',
      body: JSON.stringify({ message: `${scopeTag}${prefix}${newMsg.trim()}${suffix}` }),
    });
    setNewMsg('');
    setIsQuestionPost(false);
    showToast('تم نشر رسالتك في مجتمع الدراسة', 'xp', 5);
    await loadCommunity();
  };

  const handleJoinChallenge = async () => {
    playSoftClick();
    const res = await apiFetch('/community/join-challenge', { method: 'POST' });
    onUserUpdate(res.user);
    playChime(true);
    showToast('أنت دلوقتي مشترك في تحدي اليوم!', 'xp', 15);
    await loadCommunity();
  };

  const handleReport = async (m: ChatMessage) => {
    await apiFetch('/community/report', {
      method: 'POST',
      body: JSON.stringify({ messageId: m.id, reportedUserId: m.user_id, reason: 'بلاغ من الجروب العام' }),
    });
    showToast('تم إرسال البلاغ للإدارة للمراجعة', 'info');
  };

  const handleBlock = async (userId: number) => {
    await apiFetch('/community/block', {
      method: 'POST',
      body: JSON.stringify({ blockedUserId: userId }),
    });
    showToast('تم حظر المستخدم ولن تظهر رسائله لك', 'info');
    await loadCommunity();
  };

  const handleToggleBestAnswer = (id: number) => {
    playSoftClick();
    const exists = bestAnswerIds.includes(id);
    setBestAnswerIds((prev) => (exists ? prev.filter((x) => x !== id) : [...prev, id]));
    if (!exists) {
      playChime(true);
      showToast('تم تثبيت أفضل إجابة ومساعدة زمايلك!', 'xp', 10);
    }
  };

  const handleJoinShalla = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/shalla/join', { method: 'POST', body: JSON.stringify({ code: inviteCode }) });
      setInviteCode('');
      playChime(true);
      showToast('انضممت إلى الشلة بنجاح!', 'success');
      await loadCommunity();
    } catch (err: any) {
      showToast(err.message || 'تعذر الانضمام بالكود', 'error');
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
      playChime(true);
      showToast(res.message || 'تم شراء تجميد الستريك بنجاح', 'success');
    } catch (err: any) {
      showToast(err.message || 'رصيد النقاط غير كافٍ', 'error');
    }
  };

  const handleRefillHearts = async () => {
    playSoftClick();
    try {
      const res = await apiFetch('/duolingo/refill-hearts', { method: 'POST' });
      if (res.user) onUserUpdate(res.user);
      playChime(true);
      showToast(res.message || 'تم استعادة القلوب الكاملة!', 'success');
    } catch (err: any) {
      showToast(err.message || 'رصيد النقاط غير كافٍ', 'error');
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
      showToast(`أنهيت تحدي كاهوت! كسبت +${res.earned} نقطة`, 'xp', res.earned || 20);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Navigation Bar */}
      <div className="sh-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'group', label: 'المجتمع والأسئلة', icon: Trophy },
            { id: 'league', label: 'الدوري الأسبوعي', icon: Shield },
            { id: 'kahoot', label: 'مسابقة كاهوت', icon: Zap },
            { id: 'focusmate', label: 'غرفة FocusMate', icon: Camera },
            { id: 'shalla', label: 'الشلة (5 صحاب)', icon: Users },
            { id: 'shorts', label: 'ملخصات Shorts', icon: Video },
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
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                  subTab === tab.id
                    ? 'bg-[#6D28D9] text-[#F5F3FF] shadow-md'
                    : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] hover:text-[var(--sh-text)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs font-extrabold">
          <span className="px-3 py-1.5 rounded-xl bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635] tabular-nums">
            {user.xp_weekly ?? 0} XP
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#DC2626]/10 text-[#DC2626] tabular-nums">
            {user.hearts ?? 5} ❤️
          </span>
        </div>
      </div>

      {/* 1. PUBLIC GROUP, Q&A & TOP 10 */}
      {subTab === 'group' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 sh-card p-5 space-y-4">
            {/* Daily Challenge */}
            <div className="p-4 rounded-2xl bg-gradient-to-l from-[#6D28D9] to-[#4C1D95] text-[#F5F3FF] flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#A3E635]">
                  <Sparkles className="w-3.5 h-3.5" /> تحدي اليوم الجماعي
                </span>
                <h3 className="font-extrabold text-sm sm:text-base mt-0.5">{challengePrompt}</h3>
                <p className="text-xs text-violet-200 tabular-nums mt-0.5">{participants} طالب مشترك دلوقتي</p>
              </div>
              <button
                type="button"
                disabled={Boolean(user.daily_challenge_joined)}
                onClick={handleJoinChallenge}
                className="btn-3d btn-3d-lime px-4 py-2 text-xs font-extrabold disabled:opacity-75 whitespace-nowrap"
              >
                {user.daily_challenge_joined ? 'مشترك في التحدي ✓' : 'شارك في التحدي'}
              </button>
            </div>

            {/* Scope + Track + Q&A Chips */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'كل الجمهورية' },
                  { id: 'gov', label: `جروب ${user.governorate}` },
                  { id: 'school', label: `طلاب ${myTrack.shortLabel}` },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setGroupScope(s.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 cursor-pointer ${
                      groupScope === s.id
                        ? 'bg-[#A3E635] text-[#1A1625]'
                        : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setChatTrackFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                      chatTrackFilter === 'all'
                        ? 'bg-[#6D28D9] text-[#F5F3FF]'
                        : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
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
                        chatTrackFilter === t.id
                          ? 'bg-[#6D28D9] text-[#F5F3FF]'
                          : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                      }`}
                    >
                      {t.shortLabel}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  {[
                    { id: 'all', label: 'الكل' },
                    { id: 'unanswered', label: 'لم يُجب عليه' },
                    { id: 'popular', label: 'الأكثر تفاعلاً' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setQaFilter(f.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        qaFilter === f.id
                          ? 'border border-[#6D28D9] bg-[#6D28D9]/10 text-[#6D28D9] dark:text-[#A3E635]'
                          : 'text-[var(--sh-muted)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="space-y-3 max-h-[420px] overflow-y-auto pl-1">
              {filteredMessages.length === 0 ? (
                <EmptyState
                  title="لا توجد منشورات في هذا الفلتر"
                  subtitle="غيّر الفلتر أو اكتب أول سؤال أو رسالة تشجيع لزمايلك في الشعبة."
                  actionLabel="عرض كل الرسائل"
                  onAction={() => {
                    setQaFilter('all');
                    setGroupScope('all');
                    setChatTrackFilter('all');
                  }}
                />
              ) : (
                filteredMessages.map((m) => {
                  const isMe = m.user_id === user.id;
                  const msgPremium = Boolean(m.is_premium);
                  const isBest = bestAnswerIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl border transition ${
                        isBest
                          ? 'border-[#10B981] bg-[#10B981]/10'
                          : msgPremium
                          ? 'border-[#F59E0B]/50 bg-[#F59E0B]/10'
                          : isMe
                          ? 'border-[#6D28D9]/40 bg-[#6D28D9]/10'
                          : 'border-[var(--sh-border)] bg-[var(--sh-elevated)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <AvatarBadge config={m.avatar} name={m.user_name} size={36} isPremium={msgPremium} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold truncate">{m.user_name}</span>
                              {msgPremium && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#F59E0B] text-[#1A1625] text-[10px] font-extrabold">
                                  <Crown className="w-3 h-3" /> VIP
                                </span>
                              )}
                              {isBest && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#10B981] text-[#FDFCFF] text-[10px] font-extrabold">
                                  <Award className="w-3 h-3" /> أفضل إجابة
                                </span>
                              )}
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635]">
                                {getTrackConfig(m.track).shortLabel}
                              </span>
                              <span className="text-[11px] tabular-nums font-bold text-[#10B981] inline-flex items-center gap-0.5">
                                <Trees className="w-3 h-3" /> {m.trees_completed}
                              </span>
                              <span className="text-[11px] tabular-nums font-bold text-[#F59E0B] inline-flex items-center gap-0.5">
                                <Flame className="w-3 h-3" /> {m.streak_days} يوم
                              </span>
                            </div>
                            <p className="text-sm mt-1 leading-relaxed">{m.message}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleBestAnswer(m.id)}
                            className={`btn-icon-sm p-1.5 rounded-lg cursor-pointer ${
                              isBest ? 'bg-[#10B981] text-white' : 'text-[var(--sh-muted)] hover:bg-black/5 dark:hover:bg-white/10'
                            }`}
                            title="تثبيت كأفضل إجابة"
                          >
                            <Award className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(m.message).catch(() => {});
                              showToast('تم نسخ الرسالة', 'info');
                            }}
                            className="btn-icon-sm p-1.5 rounded-lg text-[var(--sh-muted)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            title="نسخ"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {!isMe && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleReport(m)}
                                className="btn-icon-sm p-1.5 rounded-lg text-[var(--sh-muted)] hover:text-[#F59E0B] cursor-pointer"
                                title="إبلاغ"
                              >
                                <Flag className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBlock(m.user_id)}
                                className="btn-icon-sm p-1.5 rounded-lg text-[#DC2626] hover:bg-[#DC2626]/10 cursor-pointer"
                                title="حظر"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="space-y-2">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsQuestionPost((v) => !v)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    isQuestionPost
                      ? 'bg-[#6D28D9] text-[#F5F3FF]'
                      : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                  }`}
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>{isQuestionPost ? 'صيغة سؤال للمنهج ✓' : 'اطرح سؤالاً في المنهج'}</span>
                </button>
                <span className="text-[11px] text-[var(--sh-muted)]">شارِك سؤالاً أو شجّع صحابك</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMsg}
                  onChange={(e) => setNewMsg(e.target.value)}
                  placeholder={isQuestionPost ? 'اكتب سؤالك في المنهج بالتفصيل...' : 'اكتب رسالة لتشجيع زمايلك...'}
                  className="flex-1 px-4 py-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                <button type="submit" className="btn-3d btn-3d-primary px-5 py-3 text-sm font-extrabold flex items-center gap-1.5">
                  <Send className="w-4 h-4" />
                  <span>إرسال</span>
                </button>
              </div>
            </form>
          </div>

          {/* Top 10 Leaderboard */}
          <div className="lg:col-span-5 sh-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold">
                  {boardTab === 'track' ? `أوائل شعبة ${myTrack.shortLabel} (Top 10)` : 'لوحة الشرف الذهبية (VIP)'}
                </h3>
                <p className="text-xs text-[var(--sh-muted)]">
                  {boardTab === 'track' ? 'الترتيب حسب الأشجار وساعات التركيز' : 'ترتيب خاص لمشتركي VIP'}
                </p>
              </div>
              <Trophy className="w-5 h-5 text-[#F59E0B]" />
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--sh-elevated)]">
              <button
                type="button"
                onClick={() => setBoardTab('track')}
                className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  boardTab === 'track' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
                }`}
              >
                ترتيب شعبتي
              </button>
              <button
                type="button"
                onClick={() => setBoardTab('gold')}
                className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition ${
                  boardTab === 'gold' ? 'bg-[#F59E0B] text-[#1A1625]' : 'text-[var(--sh-muted)]'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>ترتيب VIP</span>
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
                        ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                        : entry.id === user.id
                        ? 'border-[#6D28D9]/40 bg-[#6D28D9]/10'
                        : 'border-[var(--sh-border)] bg-[var(--sh-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs tabular-nums font-extrabold shrink-0 ${
                          entry.rank <= 3
                            ? 'bg-[#A3E635] text-[#1A1625]'
                            : 'bg-[var(--sh-surface-solid)] text-[var(--sh-text)] border border-[var(--sh-border)]'
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <AvatarBadge config={entry.avatar} name={entry.name} size={34} isPremium={entryPremium} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-extrabold truncate">{entry.name}</p>
                          {entryPremium && <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-[var(--sh-muted)] tabular-nums">
                          {entry.total_focus_hours} ساعة · سلسلة {entry.streak_days} يوم
                        </p>
                      </div>
                    </div>
                    <span className="text-xs tabular-nums font-extrabold text-[#10B981] shrink-0">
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
          <div className="lg:col-span-7 sh-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold">الدوري الأسبوعي (XP) — الدرجة: {user.league_tier || 'الفضية'}</h3>
                <p className="text-xs text-[var(--sh-muted)]">اكسب XP من المذاكرة والفلاش كاردز عشان تصعد للدوري الذهبي والماسي!</p>
              </div>
              <Trophy className="w-6 h-6 text-[#F59E0B]" />
            </div>
            <div className="space-y-2.5">
              {leagueList.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                        entry.rank <= 3
                          ? 'bg-[#A3E635] text-[#1A1625]'
                          : 'bg-[var(--sh-surface-solid)] text-[var(--sh-text)]'
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <AvatarBadge config={entry.avatar} name={entry.name} size={36} isPremium={Boolean(entry.is_premium)} />
                    <div>
                      <p className="text-sm font-extrabold">{entry.name}</p>
                      <p className="text-[11px] text-[var(--sh-muted)]">
                        الدوري: {entry.league_tier || 'الفضية'} · {getTrackConfig(entry.track).shortLabel}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-[#6D28D9] text-[#A3E635] text-xs font-extrabold tabular-nums">
                    {entry.xp_weekly ?? 0} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="sh-card p-5 space-y-3 border border-[#0284C7]/30">
              <h4 className="text-base font-extrabold flex items-center gap-2">
                <Snowflake className="w-5 h-5 text-[#0284C7]" />
                <span>تجميد الستريك (Streak Freeze)</span>
              </h4>
              <p className="text-xs text-[var(--sh-muted)]">
                معاك الآن: <strong className="text-[var(--sh-text)]">{user.streak_freezes ?? 1}</strong> تجميد يحفظ سلسلتك لو غبت يوم.
              </p>
              <button type="button" onClick={handleBuyStreakFreeze} className="btn-3d btn-3d-primary w-full py-2.5 text-xs font-extrabold">
                شراء تجميد إضافي (80 نقطة)
              </button>
            </div>

            <div className="sh-card p-5 space-y-3 border border-[#DC2626]/30">
              <h4 className="text-base font-extrabold flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#DC2626] fill-[#DC2626]" />
                <span>قلوب التركيز ({user.hearts ?? 5} / 5)</span>
              </h4>
              <p className="text-xs text-[var(--sh-muted)]">
                لما بتغادر الجلسة أو تغلط في الدرس بيتخصم قلب — استعيدهم بالكامل هنا!
              </p>
              <button type="button" onClick={handleRefillHearts} className="btn-3d btn-3d-danger w-full py-2.5 text-xs font-extrabold">
                ملء الـ 5 قلوب كاملة (40 نقطة)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. KAHOOT LIVE QUIZ ARENA */}
      {subTab === 'kahoot' && (
        <div className="sh-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#F59E0B]" />
                <span>تحدي كاهوت السريع في موادك</span>
              </h3>
              <p className="text-xs text-[var(--sh-muted)]">أجب بسرعة على 4 أسئلة واكسب نقط وXP في الدوري الأسبوعي!</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={kahootSubject}
                onChange={(e) => setKahootSubject(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-extrabold"
              >
                {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button
                type="button"
                disabled={kahootLoading}
                onClick={handleStartKahoot}
                className="btn-3d btn-3d-lime px-5 py-2 text-xs font-extrabold"
              >
                {kahootLoading ? 'جاري التجهيز...' : 'ابدأ مسابقة كاهوت الآن'}
              </button>
            </div>
          </div>

          {kahootQuestions.length > 0 && !kahootFinished && (
            <div className="p-5 rounded-2xl bg-[var(--sh-elevated)] border border-[#6D28D9]/30 space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#6D28D9] dark:text-[#A3E635]">سؤال {kahootIdx + 1} من {kahootQuestions.length}</span>
                <span className="text-[#10B981]">نقاطك: {kahootScore}</span>
              </div>
              <p className="text-lg font-extrabold">{kahootQuestions[kahootIdx]?.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(kahootQuestions[kahootIdx]?.options || []).map((opt: string, i: number) => {
                  const colors = ['btn-3d-danger', 'btn-3d-primary', 'btn-3d-gold', 'btn-3d-emerald'];
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleKahootPick(i)}
                      className={`btn-3d p-4 text-sm font-extrabold ${colors[i % 4]}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {kahootFinished && (
            <div className="p-6 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 text-center space-y-2">
              <Trophy className="w-10 h-10 mx-auto text-[#10B981]" />
              <h4 className="text-xl font-extrabold">أنهيت تحدي كاهوت بنجاح!</h4>
              <p className="text-sm font-bold text-[var(--sh-muted)]">نتيجتك: {kahootScore} / {kahootQuestions.length}</p>
            </div>
          )}
        </div>
      )}

      {/* 4. FOCUSMATE STUDY BUDDY CAMERA ROOM */}
      {subTab === 'focusmate' && (
        <div className="sh-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold">غرفة FocusMate — ذاكر قدام الكاميرا مع زميلك</h3>
              <p className="text-xs text-[var(--sh-muted)]">جلسة 50 دقيقة صامتة مع شريك مذاكرة لزيادة الالتزام الفعلي</p>
            </div>
            <button
              type="button"
              onClick={toggleBuddyCam}
              className={`btn-3d px-5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 ${
                buddyCamOn ? 'btn-3d-danger' : 'btn-3d-emerald'
              }`}
            >
              {buddyCamOn ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{buddyCamOn ? 'إنهاء الجلسة' : 'افتح الكاميرا وابدأ مع شريك'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-[#171626] border border-[var(--sh-border)] aspect-video overflow-hidden flex items-center justify-center relative">
              <video ref={buddyVideoRef} playsInline muted className={`w-full h-full object-cover ${buddyCamOn ? 'block' : 'hidden'}`} />
              {!buddyCamOn && <p className="text-xs text-slate-300 font-bold">كاميرتك هنا (اضغط ابدأ لفتحها)</p>}
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-[#A3E635] text-[#1A1625] text-xs font-extrabold">
                إنت ({user.name.split(' ')[0]})
              </span>
            </div>

            <div className="rounded-2xl bg-[var(--sh-elevated)] border border-[#6D28D9]/30 aspect-video flex flex-col items-center justify-center p-6 text-center space-y-3">
              <AvatarBadge config={user.avatar} name="يوسف طارق" size={64} isPremium />
              <p className="font-extrabold text-sm">شريك المذاكرة: يوسف طارق ({myTrack.shortLabel})</p>
              <p className="text-3xl font-extrabold tabular-nums text-[#6D28D9] dark:text-[#A3E635]">
                {String(Math.floor(buddySec / 60)).padStart(2, '0')}:{String(buddySec % 60).padStart(2, '0')}
              </p>
              <span className="px-3 py-1 rounded-lg bg-[#10B981]/15 text-[#10B981] text-[11px] font-extrabold">
                مركز على كتابه الآن ✓
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 5. SHALLA */}
      {subTab === 'shalla' && (
        <div className="sh-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold">{shalla ? shalla.name : 'شلتك المقفولة (5 أصحاب)'}</h3>
              <p className="text-xs text-[var(--sh-muted)]">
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
                className="px-3.5 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm uppercase"
              />
              <button type="submit" className="btn-3d btn-3d-lime px-4 py-2 text-xs font-extrabold">
                انضم بالكود
              </button>
            </form>
          </div>

          {shalla?.members && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {shalla.members.map((m: any) => (
                <div key={m.id} className="p-4 rounded-2xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] flex items-center gap-3">
                  <AvatarBadge config={m.avatar} name={m.name} size={42} />
                  <div>
                    <p className="font-extrabold text-sm">{m.name}</p>
                    <p className="text-xs text-[var(--sh-muted)] tabular-nums">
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
              <div className="sh-card sh-card-hover p-5 flex flex-col justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                    {s.subject} · {s.creator_name}
                  </span>
                  <h4 className="text-base font-extrabold mt-1">{s.title}</h4>
                  <p className="text-sm text-[var(--sh-muted)] mt-2 leading-relaxed">{s.script}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleLikeShort(s.id)}
                  className="self-start px-3.5 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-extrabold flex items-center gap-1.5 hover:border-[#DC2626] cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#DC2626]" />
                  <span className="tabular-nums">{s.likes}</span>
                </button>
              </div>

              {(idx + 1) % 3 === 0 && !user.is_premium && (
                <div className="sh-card p-5 border-dashed border-[#6D28D9]/40 flex flex-col justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-[var(--sh-muted)]">ترشيح تعليمي</span>
                    <h4 className="text-base font-extrabold mt-1 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" />
                      <span>مذكرات المراجعة النهائية — StudyHub</span>
                    </h4>
                    <p className="text-xs text-[var(--sh-muted)] mt-1">
                      تصفح ملخصات PDF وبنك الأسئلة المعتمد لكل شعب تانية بكالوريا.
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">عرض تعليمي مدعوم</span>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
