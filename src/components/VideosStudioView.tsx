import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Film,
  Gauge,
  HelpCircle,
  Play,
  Plus,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import { UserProfile, VideoSummaryItem } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { RichMessageRenderer } from './RichMessageRenderer';
import { playChime, playSoftClick } from '../utils/sound';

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

const SUBJECT_CHIPS = ['الكل', 'الفيزياء', 'الكيمياء', 'الأحياء', 'الرياضيات', 'البرمجة'];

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
    // ignore storage quota errors
  }
}

export const VideosStudioView: React.FC<VideosStudioViewProps> = ({
  user,
  onUserUpdate,
  initialVideoId,
  onConsumeInitialVideo,
}) => {
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  const filterChips = useMemo(() => {
    const merged = Array.from(new Set([...SUBJECT_CHIPS, ...mySubjects]));
    return merged;
  }, [mySubjects]);

  const [apiVideos, setApiVideos] = useState<CustomVideoEntry[]>([]);
  const [customVideos, setCustomVideos] = useState<CustomVideoEntry[]>(() =>
    safeReadJson<CustomVideoEntry[]>(CUSTOM_VIDEOS_KEY, [])
  );
  const [subjectFilter, setSubjectFilter] = useState<string>('الكل');
  const [progressMap, setProgressMap] = useState<Record<number, number>>(() =>
    safeReadJson<Record<number, number>>(PROGRESS_KEY, { 9001: 68, 9004: 40 })
  );
  const [notesMap, setNotesMap] = useState<Record<number, string>>(() =>
    safeReadJson<Record<number, string>>(NOTES_KEY, {})
  );
  const [completedIds, setCompletedIds] = useState<number[]>(() =>
    safeReadJson<number[]>(COMPLETED_KEY, [])
  );

  // Active Theater Video Player Modal
  const [activeVideo, setActiveVideo] = useState<CustomVideoEntry | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [completingXp, setCompletingXp] = useState(false);
  const [xpNotice, setXpNotice] = useState('');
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

  const videoElRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    apiFetch('/videos/summaries')
      .then((res) => setApiVideos(res.videos || []))
      .catch(() => {});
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
    if (subjectFilter === 'الكل') return allVideos;
    return allVideos.filter((v) => v.subject === subjectFilter || v.subject.includes(subjectFilter));
  }, [allVideos, subjectFilter]);

  useEffect(() => {
    if (!initialVideoId || allVideos.length === 0) return;
    const match = allVideos.find((v) => v.id === initialVideoId);
    if (match) {
      openVideoTheater(match);
      onConsumeInitialVideo?.();
    }
  }, [initialVideoId, allVideos]);

  useEffect(() => {
    if (videoElRef.current) {
      videoElRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, activeVideo]);

  const openVideoTheater = (vid: CustomVideoEntry) => {
    playSoftClick();
    setActiveVideo(vid);
    setPlaybackSpeed(1);
    setXpNotice('');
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

  const handleVideoTimeUpdate = () => {
    if (!activeVideo || !videoElRef.current || !videoElRef.current.duration) return;
    const pct = Math.min(
      100,
      Math.max(5, Math.round((videoElRef.current.currentTime / videoElRef.current.duration) * 100))
    );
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
    setNoteSavedToast(true);
    setTimeout(() => setNoteSavedToast(false), 1200);
  };

  const handleInsertTimestampNote = () => {
    if (!activeVideo) return;
    playSoftClick();
    const curSec = Math.floor(videoElRef.current?.currentTime || 0);
    const mm = String(Math.floor(curSec / 60)).padStart(2, '0');
    const ss = String(curSec % 60).padStart(2, '0');
    const stamp = `[${mm}:${ss}] `;
    const existing = notesMap[activeVideo.id] || '';
    handleNoteChange(existing ? `${existing}\n${stamp}` : stamp);
  };

  const handleCompleteRevisionXp = async () => {
    if (!activeVideo || completingXp || completedIds.includes(activeVideo.id)) return;
    playSoftClick();
    setCompletingXp(true);
    try {
      // Mark 100% watched & award +20 XP (persisted server-side when available + client state)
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
      setXpNotice('تم إتمام مراجعة الدرس وحصلت على +20 XP بنجاح!');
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
      video_url:
        newUrl.trim() ||
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      thumbnail_url: '',
      notes_markdown: 'فيديو مراجعة مضاف إلى مكتبتك الشخصية في StudyHub.',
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
    playChime(false);
  };

  const isEmbedUrl = (url: string) =>
    url.includes('youtube.com/embed') || url.includes('player.vimeo.com');

  return (
    <div className="space-y-6" dir="rtl">
      {/* Studio Header */}
      <section className="glass-card-3d p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
            <Film className="w-4 h-4" />
            <span>استوديو المراجعة المرئية — StudyHub</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold">
            فيديوهاتي وشروحات المواد
          </h1>
          <p className="text-xs text-[#475569] dark:text-slate-400">
            شغّل الدروس بسرعة قابلة للتعديل، دوّن ملاحظاتك بالوقت، واحصل على +20 XP عند إتمام كل مراجعة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playSoftClick();
            setAddModalOpen(true);
          }}
          className="btn-3d btn-3d-primary px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة فيديو مراجعة</span>
        </button>
      </section>

      {/* Subject Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterChips.map((chip) => {
          const active = subjectFilter === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => {
                playSoftClick();
                setSubjectFilter(chip);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition ${
                active
                  ? 'btn-3d btn-3d-primary'
                  : 'btn-3d btn-3d-ghost text-[#475569] dark:text-slate-300'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* 3D Video Grid */}
      {filteredVideos.length === 0 ? (
        <div className="card-3d p-10 text-center space-y-2">
          <Film className="w-9 h-9 text-[#4F46E5] dark:text-[#22D3EE] mx-auto" />
          <p className="text-sm font-extrabold">لا توجد فيديوهات في هذا القسم حالياً</p>
          <button
            type="button"
            onClick={() => setSubjectFilter('الكل')}
            className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold"
          >
            عرض كل الفيديوهات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredVideos.map((vid) => {
            const pct = completedIds.includes(vid.id) ? 100 : progressMap[vid.id] || 0;
            const done = completedIds.includes(vid.id);
            return (
              <article
                key={vid.id}
                onClick={() => openVideoTheater(vid)}
                className="card-3d overflow-hidden cursor-pointer group hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#0E7490] flex items-center justify-center overflow-hidden">
                    {vid.thumbnail_url ? (
                      <img
                        src={vid.thumbnail_url}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
                    )}
                    <div className="relative z-10 w-14 h-14 rounded-2xl bg-white/95 text-[#4F46E5] flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                      <Play className="w-6 h-6 fill-current mr-0.5" />
                    </div>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-xl bg-slate-950/80 text-white text-[11px] font-extrabold tabular-nums inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#22D3EE]" />
                      {vid.duration_label}
                    </span>
                    {done && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-[#10B981] text-white text-[10px] font-extrabold inline-flex items-center gap-1 shadow">
                        <CheckCircle2 className="w-3 h-3" /> تمت المراجعة
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#4F46E5] dark:text-[#22D3EE]">{vid.subject}</span>
                      <span className="text-[#475569] dark:text-slate-400">{vid.teacher_name}</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-extrabold line-clamp-2 leading-snug">
                      {vid.title}
                    </h3>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#475569] dark:text-slate-400 tabular-nums">
                    <span>نسبة المشاهدة</span>
                    <span className="text-[#10B981]">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-[#10B981] to-[#06B6D4] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* BUILT-IN INTERACTIVE THEATER MODAL */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="max-w-4xl w-full max-h-[92vh] overflow-y-auto card-3d p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                  {activeVideo.subject} · {activeVideo.teacher_name} · {activeVideo.duration_label}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-extrabold mt-0.5">
                  {activeVideo.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="btn-3d btn-3d-ghost p-2"
                aria-label="إغلاق المشغل"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video Frame */}
            <div className="rounded-2xl overflow-hidden bg-black aspect-video border border-slate-800 shadow-lg">
              {isEmbedUrl(activeVideo.video_url) ? (
                <iframe
                  src={activeVideo.video_url}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allowFullScreen
                />
              ) : (
                <video
                  ref={videoElRef}
                  src={activeVideo.video_url}
                  controls
                  onTimeUpdate={handleVideoTimeUpdate}
                  className="w-full h-full"
                />
              )}
            </div>

            {/* Speed Controls + Complete Revision CTA */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold inline-flex items-center gap-1 text-[#475569] dark:text-slate-300">
                  <Gauge className="w-4 h-4 text-[#4F46E5] dark:text-[#22D3EE]" />
                  سرعة التشغيل:
                </span>
                {[1, 1.25, 1.5, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setPlaybackSpeed(spd);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold tabular-nums cursor-pointer transition ${
                      playbackSpeed === spd
                        ? 'bg-[#4F46E5] text-white shadow'
                        : 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-200'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={completingXp || completedIds.includes(activeVideo.id)}
                onClick={handleCompleteRevisionXp}
                className={`btn-3d px-5 py-2.5 text-xs font-extrabold inline-flex items-center gap-2 ${
                  completedIds.includes(activeVideo.id) ? 'btn-3d-ghost' : 'btn-3d-emerald'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {completedIds.includes(activeVideo.id)
                    ? 'تم احتساب +20 XP لهذا الدرس ✓'
                    : completingXp
                    ? 'جاري التسجيل...'
                    : 'تم إتمام المراجعة (+20 XP)'}
                </span>
              </button>
            </div>

            {xpNotice && (
              <div className="p-3.5 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 text-xs font-extrabold text-[#059669] dark:text-[#6EE7B7] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{xpNotice}</span>
              </div>
            )}

            {/* Lesson Summary Notes + Timestamped Auto-Saved Student Notebook */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeVideo.notes_markdown && (
                <div className="p-4 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-2">
                  <p className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE] inline-flex items-center gap-1.5">
                    <Bookmark className="w-4 h-4" />
                    <span>ملخص المدرس المرفق</span>
                  </p>
                  <RichMessageRenderer content={activeVideo.notes_markdown} />
                </div>
              )}

              <div className={`p-4 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 space-y-2.5 ${!activeVideo.notes_markdown ? 'lg:col-span-2' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold inline-flex items-center gap-1.5">
                    <StickyNote className="w-4 h-4 text-[#F59E0B]" />
                    <span>ملاحظاتي على الفيديو (حفظ تلقائي)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {noteSavedToast && (
                      <span className="text-[10px] font-bold text-[#10B981]">تم الحفظ ✓</span>
                    )}
                    <button
                      type="button"
                      onClick={handleInsertTimestampNote}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-extrabold text-[#4F46E5] dark:text-[#22D3EE] cursor-pointer"
                    >
                      + طابع زمني
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={notesMap[activeVideo.id] || ''}
                  onChange={(e) => handleNoteChange(e.target.value)}
                  placeholder="اكتب ملاحظاتك والقوانين المهمة هنا أثناء المشاهدة..."
                  className="w-full p-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-xs leading-relaxed outline-none focus:border-[#4F46E5]"
                />
              </div>
            </div>

            {/* Optional Mini Quiz */}
            {activeVideo.quiz && activeVideo.quiz.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                {!quizOpen ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick();
                      setQuizOpen(true);
                    }}
                    className="btn-3d btn-3d-primary w-full py-3 text-xs font-extrabold inline-flex items-center justify-center gap-2"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>اختبار سريع على الفيديو ({activeVideo.quiz.length} سؤال)</span>
                  </button>
                ) : (
                  <div className="space-y-3">
                    {activeVideo.quiz.map((q, qi) => (
                      <div key={qi} className="p-4 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] space-y-2">
                        <p className="text-xs font-extrabold">{qi + 1}. {q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oi) => (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => {
                                playSoftClick();
                                setQuizAnswers((p) => ({ ...p, [qi]: oi }));
                                if (oi === q.correctIndex) {
                                  playChime(false);
                                  setQuizResult(`إجابة ممتازة! ${q.explanation}`);
                                } else {
                                  setQuizResult(`راجع الإجابة الصحيحة: ${q.explanation}`);
                                }
                              }}
                              className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer ${
                                quizAnswers[qi] === oi
                                  ? oi === q.correctIndex
                                    ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                                    : 'border-red-500 bg-red-500/10 text-red-500'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {quizResult && (
                      <p className="text-xs font-bold text-[#10B981]">{quizResult}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD CUSTOM REVISION VIDEO MODAL */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            onSubmit={handleAddCustomVideo}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full card-3d p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">إضافة فيديو مراجعة جديد</h3>
              <button type="button" onClick={() => setAddModalOpen(false)} className="p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="عنوان الدرس أو المراجعة"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-bold"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {SUBJECT_CHIPS.filter((c) => c !== 'الكل').map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="text"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                placeholder="المدة (مثال 15:00)"
                className="px-3 py-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
              />
            </div>
            <input
              type="text"
              value={newTeacher}
              onChange={(e) => setNewTeacher(e.target.value)}
              placeholder="اسم المدرس (اختياري)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-bold"
            />
            <input
              type="url"
              dir="ltr"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://... (رابط MP4 أو YouTube Embed اختياري)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="btn-3d btn-3d-primary w-full py-3 text-xs font-extrabold">
              حفظ في مكتبة فيديوهاتي
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
