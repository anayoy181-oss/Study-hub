import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Crown,
  Download,
  ExternalLink,
  FileText,
  Film,
  Gift,
  HelpCircle,
  MessageSquare,
  Play,
  Search,
  Trees,
  Trophy,
  X,
} from 'lucide-react';
import {
  AdSettings,
  LibraryPostItem,
  NationalLeaderEntry,
  PlatformConfig,
  UserProfile,
  VideoSummaryItem,
} from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { AdBannerSlot } from './AdBannerSlot';
import { PWAInstallButton } from './PWAInstallButton';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playSoftClick } from '../utils/sound';

interface HomeLibraryLeaderboardViewProps {
  user: UserProfile;
  platform: PlatformConfig;
  ads: AdSettings | null;
  onUserUpdate: (u: UserProfile) => void;
  onAskZikoFromFile: (post: LibraryPostItem) => void;
  onOpenVip: () => void;
  onOpenFocusPlus: () => void;
}

const BOOK_CATEGORIES = ['all', 'كتاب وزارة', 'كتاب خارجي', 'ملخص', 'مراجعة مدرس'] as const;

export const HomeLibraryLeaderboardView: React.FC<HomeLibraryLeaderboardViewProps> = ({
  user,
  platform,
  ads,
  onUserUpdate,
  onAskZikoFromFile,
  onOpenVip,
}) => {
  const [leaders, setLeaders] = useState<NationalLeaderEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [monthlyPrize, setMonthlyPrize] = useState(platform.monthly_prize_banner || '');
  const [rankScope, setRankScope] = useState<'all' | string>('all');

  // Section B: Free Books & Summaries
  const [posts, setPosts] = useState<LibraryPostItem[]>([]);
  const [catFilter, setCatFilter] = useState<string>('all');
  const [subjFilter, setSubjFilter] = useState<string>('all');
  const [libSearch, setLibSearch] = useState('');
  const [activePost, setActivePost] = useState<LibraryPostItem | null>(null);

  // Section C: Video Summaries
  const [videos, setVideos] = useState<VideoSummaryItem[]>([]);
  const [videoSubjFilter, setVideoSubjFilter] = useState<string>('all');
  const [activeVideo, setActiveVideo] = useState<VideoSummaryItem | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );
  const trackCfg = getTrackConfig(user.track);

  useEffect(() => {
    apiFetch(`/leaderboard/national?track=${encodeURIComponent(rankScope)}`)
      .then((res) => {
        setLeaders(res.leaderboard || []);
        setMyRank(res.myRank ?? null);
        setTotalPlayers(res.totalPlayers ?? 0);
        if (res.monthlyPrizeBanner) setMonthlyPrize(res.monthlyPrizeBanner);
      })
      .catch(() => {});
  }, [rankScope]);

  useEffect(() => {
    apiFetch('/library/posts')
      .then((res) => setPosts(res.posts || []))
      .catch(() => {});
    apiFetch('/videos/summaries')
      .then((res) => setVideos(res.videos || []))
      .catch(() => {});
  }, []);

  const filteredPosts = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return posts.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (subjFilter !== 'all' && p.subject !== subjFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [posts, catFilter, subjFilter, libSearch]);

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      if (videoSubjFilter !== 'all' && v.subject !== videoSubjFilter) return false;
      return true;
    });
  }, [videos, videoSubjFilter]);

  const handleDownloadPost = async (post: LibraryPostItem) => {
    playSoftClick();
    try {
      const res = await apiFetch(`/library/posts/${post.id}/download`, { method: 'POST' });
      if (res.post) {
        setPosts((prev) => prev.map((x) => (x.id === post.id ? res.post : x)));
      }
    } catch {
      // ignore
    }
    if (post.file_url) {
      window.open(post.file_url, '_blank', 'noopener,noreferrer');
    } else {
      setActivePost(post);
    }
  };

  const handleOpenVideo = (vid: VideoSummaryItem) => {
    playSoftClick();
    setActiveVideo(vid);
    setQuizOpen(false);
    setQuizAnswers({});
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
      const picked = quizAnswers[idx] ?? -1;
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
  const podium = leaders.slice(0, 3);
  const firstName = user.name.split(' ')[0] || user.name;

  return (
    <div className="space-y-6">
      {/* TOP HEADER CARD: Real Avatar + Greeting + Track Metadata + Install App */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <AvatarBadge
              config={user.avatar}
              avatarUrl={user.avatar_url}
              name={user.name}
              size={56}
              isPremium={Boolean(user.is_premium)}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666]">
                <span className="font-bold text-[#E60000]">{trackCfg.nameAr}</span>
                <span aria-hidden="true">·</span>
                <span>{user.elective_subject}</span>
                <span aria-hidden="true">·</span>
                <span>{user.study_language === 'english' ? 'مدارس اللغات' : 'عربي'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1A] mt-0.5 truncate">
                أهلاً يا {firstName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PWAInstallButton apkUrl={platform.apk_download_url || ''} />
            {!user.is_premium && (
              <button
                type="button"
                onClick={onOpenVip}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E60000]/25 bg-[#FFF0F0] hover:bg-[#E60000] text-[#E60000] hover:text-white text-xs font-bold transition cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-4 h-4" />
                <span>ترقية إلى VIP</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* SECTION A: لوحة الشرف والجائزة الشهرية */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#E60000]">
              <Trophy className="w-4 h-4" />
              <span>لوحة الشرف والجائزة الشهرية · تانية بكالوريا 2026 / 2027</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#1A1A1A] mt-1">
              ترتيبك المباشر:{' '}
              <span className="text-[#E60000] tabular-nums">#{myRank ?? '—'}</span>{' '}
              <span className="text-xs font-semibold text-[#666666]">من {totalPlayers} طالب</span>
              <span className="mx-2 text-[#E5E7EB]">|</span>
              <span className="text-xs font-bold text-[#1A1A1A] tabular-nums">{user.trees_completed} شجرة</span>
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setRankScope('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                rankScope === 'all' ? 'bg-white text-[#E60000] shadow-xs' : 'text-[#666666] hover:text-[#1A1A1A]'
              }`}
            >
              كل الجمهورية
            </button>
            <button
              type="button"
              onClick={() => setRankScope(user.track)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                rankScope === user.track ? 'bg-white text-[#E60000] shadow-xs' : 'text-[#666666] hover:text-[#1A1A1A]'
              }`}
            >
              شعبتي فقط
            </button>
          </div>
        </div>

        {/* Monthly Cash / Gift Prize Banner */}
        <div className="rounded-xl bg-[#FFF0F0] border border-[#E60000]/20 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E60000] text-white flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <p className="text-xs sm:text-sm font-bold text-[#1A1A1A] leading-relaxed">
            {monthlyPrize || 'جائزة شهرية كبرى وهدايا نقدية لأوائل الجمهورية في عدد الأشجار الموثقة!'}
          </p>
        </div>

        {/* Top 3 Students Cards */}
        {podium.length === 0 ? (
          <p className="text-xs text-[#666666]">لا توجد بيانات ترتيب حالياً — ابدأ جلسة تركيز لتتصدر!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {podium.map((entry, idx) => (
              <div
                key={entry.id}
                className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                  idx === 0
                    ? 'border-[#E60000]/40 bg-[#FFF0F0]/50'
                    : 'border-[#E5E7EB] bg-[#F4F5F7]/70'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                      idx === 0 ? 'bg-[#E60000] text-white' : 'bg-[#1A1A1A] text-white'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <AvatarBadge
                    config={entry.avatar}
                    avatarUrl={entry.avatar_url}
                    name={entry.name}
                    size={40}
                    isPremium={entry.is_premium}
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1A1A1A] truncate">{entry.name}</h3>
                    <p className="text-[11px] text-[#666666] truncate">{entry.governorate}</p>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <span className="inline-flex items-center gap-1 text-sm font-extrabold text-[#1A1A1A] tabular-nums">
                    <Trees className="w-4 h-4 text-[#E60000]" />
                    {entry.trees_completed}
                  </span>
                  <span className="block text-[10px] text-[#666666] tabular-nums">{entry.xp_weekly} XP</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AD SLOT 1 */}
      <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />

      {/* SECTION B: كتابك وملخصه (Free PDF Books & Teacher Summaries) */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#E60000]">
              <BookOpen className="w-4 h-4" />
              <span>مكتبة البكالوريا المجانية</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#1A1A1A] mt-0.5">كتابك وملخصه (PDF)</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#666666] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="ابحث عن كتاب أو ملخص..."
                className="pr-9 pl-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs text-[#1A1A1A] focus:outline-none focus:border-[#E60000]"
              />
            </div>
            <select
              value={subjFilter}
              onChange={(e) => setSubjFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A] focus:outline-none focus:border-[#E60000]"
            >
              <option value="all">كل المواد</option>
              {mySubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {BOOK_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                catFilter === c
                  ? 'bg-[#E60000] text-white'
                  : 'bg-[#F4F5F7] text-[#666666] hover:text-[#1A1A1A] border border-[#E5E7EB]'
              }`}
            >
              {c === 'all' ? 'الكل' : c}
            </button>
          ))}
        </div>

        {filteredPosts.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs text-[#666666]">
            لا توجد كتب أو ملخصات مطابقة لهذا البحث حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 flex flex-col justify-between gap-4 hover:border-[#E60000]/35 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[11px] text-[#666666]">
                    <span className="font-bold text-[#E60000]">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{post.subject}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1A1A1A] line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-[#666666] line-clamp-2 leading-relaxed">
                    {post.description || post.author_name}
                  </p>
                  <div className="text-[11px] text-[#666666] tabular-nums pt-1">
                    <span>{post.author_name}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{post.pages_count} صفحة</span>
                    <span aria-hidden="true"> · </span>
                    <span>{post.downloads} تحميل</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={() => handleDownloadPost(post)}
                    className="py-2 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#1A1A1A] text-[#1A1A1A] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {post.file_url ? <Download className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                    <span>تحميل PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskZikoFromFile(post)}
                    className="py-2 px-3 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>افتح مع زيكو</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION C: فيديو ملخص (Video Summaries) */}
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#E60000]">
              <Film className="w-4 h-4" />
              <span>شروحات مسجلة للدروس الصعبة</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#1A1A1A] mt-0.5">فيديو ملخص</h2>
          </div>

          <select
            value={videoSubjFilter}
            onChange={(e) => setVideoSubjFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs font-bold text-[#1A1A1A] focus:outline-none focus:border-[#E60000]"
          >
            <option value="all">كل المواد</option>
            {mySubjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {filteredVideos.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-[#E5E7EB] bg-[#F4F5F7] text-xs text-[#666666]">
            لا توجد فيديوهات متاحة لهذا التصفية حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredVideos.map((vid) => (
              <div
                key={vid.id}
                onClick={() => handleOpenVideo(vid)}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] overflow-hidden cursor-pointer hover:border-[#E60000]/40 transition flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-36 bg-[#1A1A1A] flex items-center justify-center">
                    {vid.thumbnail_url ? (
                      <img
                        src={vid.thumbnail_url}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-80"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-center justify-center">
                      <span className="w-11 h-11 rounded-full bg-[#E60000] text-white flex items-center justify-center shadow-md">
                        <Play className="w-5 h-5 fill-current mr-0.5" />
                      </span>
                    </div>
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-bold tabular-nums">
                      {vid.duration_label}
                    </span>
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="text-[11px] text-[#666666]">
                      <span className="font-bold text-[#E60000]">{vid.subject}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{vid.teacher_name}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#1A1A1A] line-clamp-2">{vid.title}</h3>
                  </div>
                </div>
                <div className="px-4 py-2.5 border-t border-[#E5E7EB] bg-white flex items-center justify-between text-[11px] font-bold text-[#666666]">
                  <span className="tabular-nums">{vid.views} مشاهدة</span>
                  <span className="text-[#E60000]">شاهد الشرح + اختبار</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AD SLOT 2 */}
      <AdBannerSlot user={user} ads={ads} onUpgradeVip={onOpenVip} />

      {/* PDF INLINE PREVIEW MODAL (when file_url is empty / text summary) */}
      {activePost && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#E60000]">
                  {activePost.category} · {activePost.subject}
                </span>
                <h3 className="text-lg font-extrabold text-[#1A1A1A] mt-0.5">{activePost.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#666666] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-sm text-[#1A1A1A] leading-relaxed whitespace-pre-wrap">
              {activePost.content_preview || activePost.description}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {activePost.file_url && (
                <a
                  href={activePost.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-[#1A1A1A] text-xs font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>فتح رابط PDF الخارجي</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  const p = activePost;
                  setActivePost(null);
                  onAskZikoFromFile(p);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#E60000] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>افتح مع زيكو</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIDEO PLAYER + MINI-QUIZ MODAL */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#E60000]">
                  {activeVideo.subject} · {activeVideo.teacher_name}
                </span>
                <h3 className="text-lg font-extrabold text-[#1A1A1A] mt-0.5">{activeVideo.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#666666] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeVideo.video_url && (
              <div className="rounded-xl overflow-hidden bg-black aspect-video border border-[#E5E7EB]">
                {isEmbedUrl(activeVideo.video_url) ? (
                  <iframe
                    src={activeVideo.video_url}
                    title={activeVideo.title}
                    className="w-full h-full"
                    allowFullScreen
                  />
                ) : (
                  <video src={activeVideo.video_url} controls className="w-full h-full" />
                )}
              </div>
            )}

            {activeVideo.notes_markdown && (
              <div className="p-4 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB]">
                <RichMessageRenderer content={activeVideo.notes_markdown} />
              </div>
            )}

            {activeVideo.quiz && activeVideo.quiz.length > 0 && (
              <div className="border-t border-[#E5E7EB] pt-4 space-y-3">
                {!quizOpen ? (
                  <button
                    type="button"
                    onClick={() => setQuizOpen(true)}
                    className="w-full py-3 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>اختبر فهمك بعد الفيديو ({activeVideo.quiz.length} أسئلة)</span>
                  </button>
                ) : (
                  <div className="space-y-4">
                    {activeVideo.quiz.map((q, qIdx) => (
                      <div key={qIdx} className="p-4 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] space-y-2.5">
                        <p className="text-xs font-extrabold text-[#1A1A1A]">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const picked = quizAnswers[qIdx] === oIdx;
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => setQuizAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                                className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                                  picked
                                    ? 'border-[#E60000] bg-[#FFF0F0] text-[#E60000]'
                                    : 'border-[#E5E7EB] bg-white text-[#1A1A1A]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    {quizResult ? (
                      <div className="p-3.5 rounded-xl bg-[#FFF0F0] border border-[#E60000]/25 text-xs font-bold text-[#1A1A1A] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#E60000] shrink-0" />
                        <span>{quizResult}</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={submittingQuiz}
                        onClick={handleSubmitMiniQuiz}
                        className="w-full py-3 rounded-xl bg-[#E60000] hover:bg-[#B80000] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {submittingQuiz ? 'جاري التصحيح...' : 'إرسال الإجابات'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
