import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Bookmark,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  FlaskConical,
  Gauge,
  HelpCircle,
  MessageCircle,
  Play,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import { UserProfile, VideoSummaryItem } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playSoftClick } from '../utils/sound';
import { EmptyState, useToast } from './ToastProvider';

interface VideosStudioViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  initialVideoId?: number | null;
  onConsumeInitialVideo?: () => void;
}

interface CustomVideoEntry extends VideoSummaryItem {
  isCustom?: boolean;
}

const PROGRESS_KEY = 'studyhub_video_progress_v1';
const NOTES_KEY = 'studyhub_video_notes_v1';
const COMPLETED_KEY = 'studyhub_video_completed_v1';
const CUSTOM_VIDEOS_KEY = 'studyhub_custom_videos_v1';
const LAST_VIDEO_KEY = 'studyhub_last_video_v1';
const COMMENTS_KEY = 'studyhub_video_comments_v1';

const DEFAULT_STUDIO_VIDEOS: CustomVideoEntry[] = [
  {
    id: 9001,
    title: 'قوانين كيرشوف والدوائر الكهربائية المعقدة — حل 12 فكرة امتحان',
    track: 'engineering',
    subject: 'الفيزياء',
    teacher_name: 'د. أحمد الديب',
    duration_label: '24:15',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnail_url: '',
    notes_markdown: '### أهم القوانين في الدوائر المغلقة\n- مجموع التيارات الداخلة عند عقدة يساوي الخارجة $\\sum I_{in} = \\sum I_{out}$\n- مجموع فروق الجهد في أي مسار مغلق يساوي صفر $\\sum V = 0$',
    quiz: [
      {
        question: 'ينص قانون كيرشوف الأول عند أي نقطة تفرع على مبدأ حفظ:',
        options: ['الطاقة', 'الشحنة الكهربائية', 'الزخم الخطي', 'المقاومة'],
        correctIndex: 1,
        explanation: 'قانون كيرشوف للتيار مبني على مبدأ حفظ الشحنة الكهربائية.',
      },
    ],
    views: 1420,
    created_at: '2026-10-01T10:00:00Z',
  },
  {
    id: 9002,
    title: 'الكيمياء العضوية: تفاعلات الأسترة والأحماض الكربوكسيلية بالمعادلات',
    track: 'medicine',
    subject: 'الكيمياء',
    teacher_name: 'د. هناء الزيني',
    duration_label: '19:40',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnail_url: '',
    notes_markdown: '### معادلة الأسترة العكسية\n- حمض عضوي + كحول $\\rightleftharpoons$ إستر + ماء بوجود عامل مجفف مثل $H_2SO_4$.',
    quiz: [],
    views: 980,
    created_at: '2026-10-03T12:00:00Z',
  },
  {
    id: 9003,
    title: 'الوراثة الجزيئية وبناء البروتين — مراجعة ليلة الامتحان',
    track: 'medicine',
    subject: 'الأحياء',
    teacher_name: 'د. ياسر منصور',
    duration_label: '28:10',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumbnail_url: '',
    notes_markdown: '### خطوات النسخ والترجمة\n- يتم نسخ mRNA داخل النواة ثم ترجمته على الريبوسومات في السيتوبلازم.',
    quiz: [],
    views: 1150,
    created_at: '2026-10-05T14:00:00Z',
  },
  {
    id: 9004,
    title: 'التفاضل والتكامل: تطبيقات القيم العظمى والصغرى المحلية',
    track: 'engineering',
    subject: 'الرياضيات',
    teacher_name: 'أ. كريم العدل',
    duration_label: '31:05',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    thumbnail_url: '',
    notes_markdown: '### خطوات إيجاد القيم الحرجة\n- أوجد المشتقة الأولى $f\'(x)=0$ ثم اختبر إشارة المشتقة الثانية $f\'\'(x)$.',
    quiz: [],
    views: 1640,
    created_at: '2026-10-07T09:00:00Z',
  },
  {
    id: 9005,
    title: 'هياكل البيانات والخوارزميات: Binary Search وتحليل Big-O',
    track: 'engineering',
    subject: 'البرمجة',
    teacher_name: 'م. طارق المنصور',
    duration_label: '17:50',
    video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    thumbnail_url: '',
    notes_markdown: '### كفاءة البحث الثنائي\n- التعقيد الزمني للبحث الثنائي هو $O(\\log_2 n)$ بشرط ترتيب المصفوفة.',
    quiz: [],
    views: 890,
    created_at: '2026-10-09T16:00:00Z',
  },
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export const VideosStudioView: React.FC<VideosStudioViewProps> = ({
  user,
  onUserUpdate,
  initialVideoId,
  onConsumeInitialVideo,
}) => {
  const { showToast } = useToast();
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);
  const filterChips = useMemo(() => Array.from(new Set(['الكل', 'الفيزياء', 'الكيمياء', 'الأحياء', 'الرياضيات', 'البرمجة', ...mySubjects])), [mySubjects]);

  const [studioTab, setStudioTab] = useState<'videos' | 'simulations'>('videos');
  const [apiVideos, setApiVideos] = useState<CustomVideoEntry[]>([]);
  const [customVideos, setCustomVideos] = useState<CustomVideoEntry[]>(() => safeReadJson<CustomVideoEntry[]>(CUSTOM_VIDEOS_KEY, []));
  const [subjectFilter, setSubjectFilter] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [progressMap, setProgressMap] = useState<Record<number, number>>(() => safeReadJson<Record<number, number>>(PROGRESS_KEY, { 9001: 68, 9004: 40 }));
  const [notesMap, setNotesMap] = useState<Record<number, string>>(() => safeReadJson<Record<number, string>>(NOTES_KEY, {}));
  const [completedIds, setCompletedIds] = useState<number[]>(() => safeReadJson<number[]>(COMPLETED_KEY, []));
  const [commentsMap, setCommentsMap] = useState<Record<number, Array<{ author: string; text: string; time: string }>>>(() =>
    safeReadJson(COMMENTS_KEY, {})
  );
  const [commentInput, setCommentInput] = useState('');

  // Active Video Player Modal
  const [activeVideo, setActiveVideo] = useState<CustomVideoEntry | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [quality, setQuality] = useState<'360p' | '720p' | '1080p'>('720p');
  const [completingXp, setCompletingXp] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState('');

  // Add Revision Video Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('الفيزياء');
  const [newTeacher, setNewTeacher] = useState('');
  const [newDuration, setNewDuration] = useState('15:00');
  const [newUrl, setNewUrl] = useState('');

  // Interactive Simulations state
  const [simType, setSimType] = useState<'physics_rc' | 'chem_ph' | 'math_graph'>('physics_rc');
  const [simVoltage, setSimVoltage] = useState(12);
  const [simResKOhm, setSimResKOhm] = useState(50);
  const [simCapUf, setSimCapUf] = useState(100);
  const [chemVolBase, setChemVolBase] = useState(25);
  const [mathA, setMathA] = useState(1);
  const [mathB, setMathB] = useState(-2);
  const [mathC, setMathC] = useState(-3);

  const videoElRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    apiFetch('/videos/summaries').then((res) => setApiVideos(res.videos || [])).catch(() => {});
  }, []);

  const allVideos = useMemo(() => {
    const combined = [...customVideos, ...apiVideos, ...DEFAULT_STUDIO_VIDEOS];
    const seen = new Set<number>();
    return combined.filter((v) => {
      if (seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }, [customVideos, apiVideos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allVideos.filter((v) => {
      const matchesSubj = subjectFilter === 'الكل' || v.subject === subjectFilter || v.subject.includes(subjectFilter);
      const matchesQ = !q || v.title.toLowerCase().includes(q) || v.teacher_name.toLowerCase().includes(q) || v.subject.toLowerCase().includes(q);
      return matchesSubj && matchesQ;
    });
  }, [allVideos, subjectFilter, searchQuery]);

  useEffect(() => {
    if (!initialVideoId || allVideos.length === 0) return;
    const match = allVideos.find((v) => v.id === initialVideoId);
    if (match) {
      openVideoTheater(match);
      onConsumeInitialVideo?.();
    }
  }, [initialVideoId, allVideos]);

  useEffect(() => {
    if (videoElRef.current) videoElRef.current.playbackRate = playbackSpeed;
  }, [playbackSpeed, activeVideo]);

  const openVideoTheater = (vid: CustomVideoEntry) => {
    playSoftClick();
    setActiveVideo(vid);
    setPlaybackSpeed(1);
    setQuizOpen(false);
    setQuizAnswers({});
    setQuizResult('');
    safeWriteJson(LAST_VIDEO_KEY, {
      id: vid.id,
      title: vid.title,
      subject: vid.subject,
      teacher: vid.teacher_name,
      duration: vid.duration_label,
      progress: progressMap[vid.id] ?? 15,
    });
    if (!vid.isCustom && vid.id < 9000) {
      apiFetch(`/videos/summaries/${vid.id}/view`, { method: 'POST' }).catch(() => {});
    }
  };

  const handleNextPrevVideo = (dir: 'next' | 'prev') => {
    if (!activeVideo || filteredVideos.length < 2) return;
    const idx = filteredVideos.findIndex((v) => v.id === activeVideo.id);
    if (idx === -1) return;
    const targetIdx = dir === 'next' ? (idx + 1) % filteredVideos.length : (idx - 1 + filteredVideos.length) % filteredVideos.length;
    openVideoTheater(filteredVideos[targetIdx]);
  };

  const handleVideoTimeUpdate = () => {
    if (!activeVideo || !videoElRef.current || !videoElRef.current.duration) return;
    const pct = Math.min(100, Math.max(5, Math.round((videoElRef.current.currentTime / videoElRef.current.duration) * 100)));
    setProgressMap((prev) => {
      if ((prev[activeVideo.id] || 0) >= pct) return prev;
      const next = { ...prev, [activeVideo.id]: pct };
      safeWriteJson(PROGRESS_KEY, next);
      return next;
    });
  };

  const handleNoteChange = (val: string) => {
    if (!activeVideo) return;
    setNotesMap((prev) => {
      const next = { ...prev, [activeVideo.id]: val };
      safeWriteJson(NOTES_KEY, next);
      return next;
    });
  };

  const handleInsertTimestampNote = () => {
    if (!activeVideo) return;
    playSoftClick();
    const curSec = Math.floor(videoElRef.current?.currentTime || 0);
    const stamp = `[${String(Math.floor(curSec / 60)).padStart(2, '0')}:${String(curSec % 60).padStart(2, '0')}] `;
    const existing = notesMap[activeVideo.id] || '';
    handleNoteChange(existing ? `${existing}\n${stamp}` : stamp);
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVideo || !commentInput.trim()) return;
    playSoftClick();
    setCommentsMap((prev) => {
      const list = prev[activeVideo.id] || [];
      const next = {
        ...prev,
        [activeVideo.id]: [{ author: user.name.split(' ')[0], text: commentInput.trim(), time: 'الآن' }, ...list],
      };
      safeWriteJson(COMMENTS_KEY, next);
      return next;
    });
    setCommentInput('');
    showToast('تم إضافة تعليقك على الدرس', 'success');
  };

  const handleCompleteRevisionXp = async () => {
    if (!activeVideo || completingXp || completedIds.includes(activeVideo.id)) return;
    playSoftClick();
    setCompletingXp(true);
    try {
      const nextProg = { ...progressMap, [activeVideo.id]: 100 };
      setProgressMap(nextProg);
      safeWriteJson(PROGRESS_KEY, nextProg);
      const nextCompleted = [...completedIds, activeVideo.id];
      setCompletedIds(nextCompleted);
      safeWriteJson(COMPLETED_KEY, nextCompleted);
      let updatedUser = { ...user, xp_weekly: (user.xp_weekly || 0) + 20 };
      if (!activeVideo.isCustom && activeVideo.id < 9000) {
        const res = await apiFetch(`/videos/summaries/${activeVideo.id}/quiz-reward`, {
          method: 'POST',
          body: JSON.stringify({ score: 1, total: 1, wrongQuestions: [] }),
        }).catch(() => null);
        if (res?.user) updatedUser = res.user;
      }
      onUserUpdate(updatedUser);
      playChime(true);
      showToast('تم إتمام مراجعة الفيديو!', 'xp', 20);
    } finally {
      setCompletingXp(false);
    }
  };

  const handleAddCustomVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    playSoftClick();
    const entry: CustomVideoEntry = {
      id: Date.now(),
      title: newTitle.trim(),
      track: user.track,
      subject: newSubject,
      teacher_name: newTeacher.trim() || 'مراجعة شخصية',
      duration_label: newDuration.trim() || '15:00',
      video_url: newUrl.trim() || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      thumbnail_url: '',
      notes_markdown: 'فيديو مراجعة مضاف إلى مكتبتك في StudyHub.',
      quiz: [],
      views: 1,
      created_at: new Date().toISOString(),
      isCustom: true,
    };
    const next = [entry, ...customVideos];
    setCustomVideos(next);
    safeWriteJson(CUSTOM_VIDEOS_KEY, next);
    setAddModalOpen(false);
    setNewTitle('');
    setNewTeacher('');
    setNewUrl('');
    showToast('تمت إضافة الفيديو لقائمتك بنجاح!', 'success');
  };

  // Calculations for Interactive Simulations
  const rcTauSec = ((simResKOhm * 1000) * (simCapUf * 1e-6)).toFixed(2);
  const phVal = useMemo(() => {
    if (chemVolBase < 24.5) return (1 + (chemVolBase / 25) * 3.5).toFixed(2);
    if (chemVolBase <= 25.5) return '7.00 (نقطة التكافؤ)';
    return (11.2 + Math.min(2.3, (chemVolBase - 25) * 0.12)).toFixed(2);
  }, [chemVolBase]);

  const isEmbedUrl = (url: string) => url.includes('youtube.com/embed') || url.includes('player.vimeo.com');

  return (
    <div className="space-y-6" dir="rtl">
      {/* Studio Header */}
      <section className="sh-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
              <Film className="w-4 h-4" />
              <span>أستوديو الفيديوهات والمحاكاة التفاعلية — StudyHub</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">فيديوهاتي ومعمل المحاكاة</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex p-1 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
              <button
                type="button"
                onClick={() => setStudioTab('videos')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  studioTab === 'videos' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
                }`}
              >
                فيديوهات الشرح
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('simulations')}
                className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  studioTab === 'simulations' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
                }`}
              >
                معمل المحاكاة التفاعلي
              </button>
            </div>

            {studioTab === 'videos' && (
              <button
                type="button"
                onClick={() => {
                  playSoftClick();
                  setAddModalOpen(true);
                }}
                className="btn-3d btn-3d-lime px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>أضف فيديو</span>
              </button>
            )}
          </div>
        </div>

        {studioTab === 'videos' && (
          <div className="space-y-3">
            {/* Search with clear X */}
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[var(--sh-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن درس أو مدرس..."
                className="w-full pr-10 pl-9 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold outline-none focus:border-[#6D28D9]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="btn-icon-sm absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sh-muted)] cursor-pointer"
                  aria-label="مسح البحث"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subject Filter Chips with fixed colors */}
            <div className="flex flex-wrap items-center gap-2">
              {filterChips.map((subj) => {
                const active = subjectFilter === subj;
                const theme = subj === 'الكل' ? null : getSubjectTheme(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setSubjectFilter(subj);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition border ${
                      active
                        ? 'bg-[#6D28D9] text-[#F5F3FF] border-transparent'
                        : theme
                        ? theme.badgeClass
                        : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)] border-[var(--sh-border)]'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {studioTab === 'videos' ? (
        filteredVideos.length === 0 ? (
          <EmptyState
            title="مفيش فيديوهات بالبحث ده حالياً"
            subtitle="جرّب تمسح كلمة البحث أو تختار مادة تانية، أو أضف رابط فيديو مراجعتك الخاص."
            actionLabel="عرض كل الفيديوهات"
            onAction={() => {
              setSubjectFilter('الكل');
              setSearchQuery('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredVideos.map((vid) => {
              const pct = progressMap[vid.id] ?? 0;
              const isCompleted = completedIds.includes(vid.id) || pct >= 98;
              const theme = getSubjectTheme(vid.subject);
              return (
                <article key={vid.id} className="sh-card sh-card-hover overflow-hidden flex flex-col justify-between">
                  <button
                    type="button"
                    onClick={() => openVideoTheater(vid)}
                    className={`relative aspect-video w-full bg-gradient-to-br ${theme.gradient} flex items-center justify-center group cursor-pointer`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-[#0F0F1A]/80 text-[#A3E635] flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                      <Play className="w-6 h-6 fill-current" />
                    </div>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#0F0F1A]/80 text-[#F5F3FF] text-[11px] font-mono-nums font-bold">
                      {vid.duration_label}
                    </span>
                    {isCompleted && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-extrabold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> مكتمل
                      </span>
                    )}
                  </button>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <span className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${theme.badgeClass}`}>
                        {vid.subject}
                      </span>
                      <h2 className="font-display text-sm sm:text-base font-extrabold line-clamp-2">{vid.title}</h2>
                      <p className="text-xs text-[var(--sh-muted)] font-bold">
                        {vid.teacher_name} · {vid.views} مشاهدة
                      </p>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="h-1.5 rounded-full bg-[var(--sh-elevated)] overflow-hidden">
                        <div className="h-full bg-[#A3E635]" style={{ width: `${pct}%` }} />
                      </div>
                      <button type="button" onClick={() => openVideoTheater(vid)} className="w-full btn-3d btn-3d-primary text-xs font-extrabold">
                        {pct > 0 && pct < 98 ? 'استكمل المشاهدة' : 'تشغيل الدرس'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* INTERACTIVE SCIENCE & MATH SIMULATIONS LAB */
        <section className="sh-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'physics_rc', label: 'فيزياء: دائرة شحن المكثف RC', icon: Atom },
              { id: 'chem_ph', label: 'كيمياء: معايرة حمض-قاعدة pH', icon: FlaskConical },
              { id: 'math_graph', label: 'رياضيات: راسم الدوال التربيعية', icon: Calculator },
            ].map((sim) => {
              const Icon = sim.icon;
              return (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => setSimType(sim.id as any)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer ${
                    simType === sim.id ? 'btn-3d btn-3d-primary' : 'btn-3d btn-3d-ghost'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{sim.label}</span>
                </button>
              );
            })}
          </div>

          {simType === 'physics_rc' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4 p-4 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs">
                <p className="font-extrabold text-[#2563EB] dark:text-blue-400">متغيرات الدائرة الكهربائية (RC):</p>
                <label className="block space-y-1 font-bold">
                  <span>جهد البطارية E = {simVoltage} V</span>
                  <input type="range" min={3} max={24} value={simVoltage} onChange={(e) => setSimVoltage(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1 font-bold">
                  <span>المقاومة R = {simResKOhm} kΩ</span>
                  <input type="range" min={10} max={200} step={5} value={simResKOhm} onChange={(e) => setSimResKOhm(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1 font-bold">
                  <span>السعة C = {simCapUf} μF</span>
                  <input type="range" min={10} max={500} step={10} value={simCapUf} onChange={(e) => setSimCapUf(Number(e.target.value))} className="w-full" />
                </label>
                <div className="p-3 rounded-xl bg-[#6D28D9]/15 border border-[#6D28D9]/30 font-mono-nums font-extrabold">
                  ثابت الزمن τ = R × C = {rcTauSec} ثانية · الجهد عند τ = {(simVoltage * 0.632).toFixed(2)} V
                </div>
              </div>
              <div className="lg:col-span-7 p-4 rounded-xl bg-[#0F0F1A] border border-slate-800 text-[#F5F3FF]">
                <p className="text-xs font-bold mb-2 text-[#A3E635]">منحنى شحن المكثف uC(t) = E(1 - e^(-t/τ)):</p>
                <svg viewBox="0 0 320 150" className="w-full h-44">
                  <line x1="25" y1="130" x2="305" y2="130" stroke="#64748B" strokeWidth="1.5" />
                  <line x1="25" y1="15" x2="25" y2="130" stroke="#64748B" strokeWidth="1.5" />
                  <path
                    fill="none"
                    stroke="#A3E635"
                    strokeWidth="3"
                    d={Array.from({ length: 28 })
                      .map((_, i) => {
                        const tRatio = i / 6;
                        const x = 25 + i * 10;
                        const yNorm = (1 - Math.exp(-tRatio)) * (simVoltage / 24);
                        const y = 130 - yNorm * 105;
                        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  <line x1="85" y1="15" x2="85" y2="130" stroke="#8B5CF6" strokeDasharray="4 4" strokeWidth="1.5" />
                  <text x="90" y="28" fill="#C4B5FD" fontSize="10">τ = {rcTauSec}s (63%)</text>
                </svg>
              </div>
            </div>
          )}

          {simType === 'chem_ph' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4 p-4 rounded-xl bg-[var(--sh-elevated)] text-xs">
                <p className="font-extrabold text-emerald-600 dark:text-emerald-400">معايرة 25 mL حمض HCl بقاعدة NaOH:</p>
                <label className="block space-y-1 font-bold">
                  <span>حجم القاعدة المضاف Vb = {chemVolBase} mL</span>
                  <input type="range" min={0} max={50} step={0.5} value={chemVolBase} onChange={(e) => setChemVolBase(Number(e.target.value))} className="w-full" />
                </label>
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 font-extrabold">
                  قيمة الأس الهيدروجيني الحالية: pH = {phVal}
                </div>
              </div>
              <div className="lg:col-span-7 p-4 rounded-xl bg-[#0F0F1A] border border-slate-800 text-center space-y-2">
                <div
                  className="w-28 h-28 mx-auto rounded-full border-4 border-white/20 flex items-center justify-center font-extrabold text-white text-sm transition-colors"
                  style={{ backgroundColor: chemVolBase < 24.5 ? '#EC4899' : chemVolBase <= 25.5 ? '#10B981' : '#3B82F6' }}
                >
                  {chemVolBase < 24.5 ? 'وسط حمضي' : chemVolBase <= 25.5 ? 'التكافؤ!' : 'وسط قاعدي'}
                </div>
                <p className="text-xs text-slate-300">لون الكاشف يتغير لحظياً عند نقطة التكافؤ VbE = 25 mL</p>
              </div>
            </div>
          )}

          {simType === 'math_graph' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-3 p-4 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold">
                <p className="font-extrabold text-orange-600 dark:text-orange-400">الدالة: f(x) = {mathA}x² + ({mathB})x + ({mathC})</p>
                <label className="block">a = {mathA}<input type="range" min={-3} max={3} step={0.5} value={mathA} onChange={(e) => setMathA(Number(e.target.value))} className="w-full" /></label>
                <label className="block">b = {mathB}<input type="range" min={-6} max={6} step={1} value={mathB} onChange={(e) => setMathB(Number(e.target.value))} className="w-full" /></label>
                <label className="block">c = {mathC}<input type="range" min={-6} max={6} step={1} value={mathC} onChange={(e) => setMathC(Number(e.target.value))} className="w-full" /></label>
                <p className="font-mono-nums text-[#6D28D9] dark:text-[#A3E635]">المشتقة: f&apos;(x) = {2 * mathA}x + ({mathB})</p>
              </div>
              <div className="lg:col-span-7 p-4 rounded-xl bg-[#0F0F1A] border border-slate-800">
                <svg viewBox="-10 -10 20 20" className="w-full h-48">
                  <line x1="-10" y1="0" x2="10" y2="0" stroke="#475569" strokeWidth="0.12" />
                  <line x1="0" y1="-10" x2="0" y2="10" stroke="#475569" strokeWidth="0.12" />
                  <path
                    fill="none"
                    stroke="#A3E635"
                    strokeWidth="0.25"
                    d={Array.from({ length: 41 })
                      .map((_, idx) => {
                        const x = -5 + idx * 0.25;
                        const y = -(mathA * x * x + mathB * x + mathC);
                        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${Math.max(-9.5, Math.min(9.5, y)).toFixed(2)}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>
            </div>
          )}
        </section>
      )}

      {/* VIDEO PLAYER MODAL WITH QUALITY + SPEED + PLAYLIST + COMMENTS */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5" onClick={() => setActiveVideo(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-5xl max-h-[92vh] overflow-y-auto sh-card p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--sh-border)]">
              <div className="min-w-0">
                <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${getSubjectTheme(activeVideo.subject).badgeClass}`}>
                  {activeVideo.subject} · {activeVideo.teacher_name}
                </span>
                <h2 className="font-display text-base sm:text-lg font-extrabold truncate mt-1">{activeVideo.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => handleNextPrevVideo('prev')} className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <ChevronRight className="w-4 h-4" /> السابق
                </button>
                <button type="button" onClick={() => handleNextPrevVideo('next')} className="btn-icon-sm px-2.5 py-1.5 rounded-xl bg-[var(--sh-elevated)] text-xs font-bold flex items-center gap-1 cursor-pointer">
                  التالي <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setActiveVideo(null)} className="btn-3d btn-3d-ghost p-2" aria-label="إغلاق">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 space-y-4">
                <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video">
                  {isEmbedUrl(activeVideo.video_url) ? (
                    <iframe src={activeVideo.video_url} title={activeVideo.title} className="w-full h-full" allowFullScreen />
                  ) : (
                    <video
                      ref={videoElRef}
                      key={activeVideo.id}
                      src={activeVideo.video_url}
                      controls
                      onTimeUpdate={handleVideoTimeUpdate}
                      className="w-full h-full object-contain"
                    />
                  )}
                </div>

                {/* Speed + Quality + Complete Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--sh-elevated)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold flex items-center gap-1"><Gauge className="w-3.5 h-3.5" /> السرعة:</span>
                    {[1, 1.5, 2].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`btn-icon-sm px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                          playbackSpeed === spd ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'bg-[var(--sh-surface-solid)]'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                    <span className="text-xs font-bold mr-2">الجودة:</span>
                    {(['360p', '720p', '1080p'] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          setQuality(q);
                          showToast(`تم التحويل لجودة ${q}`, 'info');
                        }}
                        className={`btn-icon-sm px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          quality === q ? 'bg-[#A3E635] text-[#1A1625]' : 'bg-[var(--sh-surface-solid)]'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleCompleteRevisionXp}
                    disabled={completingXp || completedIds.includes(activeVideo.id)}
                    className="btn-3d btn-3d-emerald px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{completedIds.includes(activeVideo.id) ? '✓ تم الإتمام' : 'أتممت الدرس (+20 XP)'}</span>
                  </button>
                </div>

                {/* Video Notes + Comments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[var(--sh-elevated)] space-y-2">
                    <p className="text-xs font-extrabold">ملخص القوانين:</p>
                    <RichMessageRenderer content={activeVideo.notes_markdown} />
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--sh-elevated)] space-y-2">
                    <p className="text-xs font-extrabold flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A3E635]" />
                      تعليقات الطلاب ({(commentsMap[activeVideo.id] || []).length})
                    </p>
                    <form onSubmit={handlePostComment} className="flex gap-1.5">
                      <input
                        type="text"
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="اكتب سؤال أو تعليق على الشرح..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--sh-surface-solid)] border border-[var(--sh-border)] text-xs"
                      />
                      <button type="submit" className="btn-icon-sm px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-bold cursor-pointer">
                        نشر
                      </button>
                    </form>
                    <div className="space-y-1.5 max-h-28 overflow-y-auto">
                      {(commentsMap[activeVideo.id] || []).map((c, ci) => (
                        <div key={ci} className="p-2 rounded-lg bg-[var(--sh-surface-solid)] text-[11px]">
                          <span className="font-extrabold">{c.author}: </span>
                          <span>{c.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold flex items-center gap-1.5">
                    <StickyNote className="w-4 h-4 text-[#6D28D9] dark:text-[#A3E635]" /> ملاحظاتي الزمنية
                  </h3>
                  <button type="button" onClick={handleInsertTimestampNote} className="btn-icon-sm px-2.5 py-1 rounded-lg bg-[#6D28D9]/15 text-[#6D28D9] dark:text-[#A3E635] text-[11px] font-extrabold cursor-pointer">
                    + وقت الفيديو
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={notesMap[activeVideo.id] || ''}
                  onChange={(e) => handleNoteChange(e.target.value)}
                  placeholder="سجل ملاحظاتك أثناء الشرح..."
                  className="w-full p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs leading-relaxed"
                />

                {activeVideo.quiz?.length > 0 && (
                  <div className="p-3 rounded-xl bg-[var(--sh-elevated)] space-y-2">
                    <button type="button" onClick={() => setQuizOpen((o) => !o)} className="w-full text-right text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635] cursor-pointer">
                      {quizOpen ? 'إخفاء اختبار الفيديو ▲' : 'اختبر نفسك في الفيديو ▼'}
                    </button>
                    {quizOpen &&
                      activeVideo.quiz.map((q, qi) => (
                        <div key={qi} className="space-y-1.5 text-xs">
                          <p className="font-bold">{q.question}</p>
                          {q.options.map((opt, oi) => (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => {
                                setQuizAnswers((p) => ({ ...p, [qi]: oi }));
                                setQuizResult(oi === q.correctIndex ? 'إجابة صحيحة! 👏' : `الصحيح: ${q.options[q.correctIndex]}`);
                              }}
                              className={`w-full p-2 rounded-lg border text-right cursor-pointer ${
                                quizAnswers[qi] === oi ? 'bg-[#6D28D9]/20 border-[#6D28D9]' : 'border-[var(--sh-border)]'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                          {quizResult && <p className="font-extrabold text-emerald-600 dark:text-emerald-400">{quizResult}</p>}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD VIDEO MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddModalOpen(false)}>
          <form onSubmit={handleAddCustomVideo} onClick={(e) => e.stopPropagation()} className="max-w-md w-full sh-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">أضف فيديو لقائمة مراجعتك</h3>
              <button type="button" onClick={() => setAddModalOpen(false)} className="btn-icon-sm p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="عنوان الدرس" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold">
                {mySubjects.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input type="text" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} placeholder="المدة (15:00)" className="px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
            </div>
            <input type="text" value={newTeacher} onChange={(e) => setNewTeacher(e.target.value)} placeholder="اسم المدرس (اختياري)" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
            <input type="url" dir="ltr" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="رابط الفيديو أو Embed URL" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs" />
            <button type="submit" className="w-full btn-3d btn-3d-primary text-xs font-extrabold">
              حفظ في أستوديو الفيديوهات
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
