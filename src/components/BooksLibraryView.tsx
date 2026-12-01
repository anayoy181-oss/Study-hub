import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Download,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Search,
  Volume2,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LibraryPostItem, UserProfile } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { playSoftClick } from '../utils/sound';
import { EmptyState, useToast } from './ToastProvider';

interface BooksLibraryViewProps {
  user: UserProfile;
  onAskZikoFromFile: (post: LibraryPostItem) => void;
}

const BOOKMARKS_KEY = 'studyhub_bookmarked_pdfs_v1';
const OFFLINE_KEY = 'studyhub_offline_books_v1';
const LAST_BOOK_KEY = 'studyhub_last_book_v1';
const RECENT_SEARCHES_KEY = 'studyhub_recent_book_searches_v1';

const FALLBACK_BOOKS: LibraryPostItem[] = [
  {
    id: 8001,
    title: 'كتاب الفيزياء الشامل — الفصل الأول: التيار الكهربائي وقوانين كيرشوف',
    track: 'engineering',
    subject: 'الفيزياء',
    category: 'الكتب الدراسية',
    author_name: 'إعداد وزارة التربية والتعليم',
    description: 'الشرح المعتمد مع الأمثلة المحلولة ومسائل التيار والمقاومات المكافئة.',
    file_url: '',
    content_preview:
      'الفصل الأول: التيار الكهربائي وقانون أوم\n\n1. شدة التيار الكهربائي I = Q / t وتقاس بالأمبير.\n2. فرق الجهد الكهربائي V = W / Q ويقاس بالفولت.\n3. المقاومة الكهربائية R = ρe · (L / A).\n4. في التوصيل على التوالي تتساوى شدة التيار، وفي التوازي يتساوى فرق الجهد.',
    downloads: 1840,
    pages_count: 142,
    year_tag: '2026 / 2027',
    is_free: 1,
    created_at: '2026-09-20T10:00:00Z',
  },
  {
    id: 8002,
    title: 'شيت تمارين الكيمياء العضوية — 85 سؤال بنظام الاختيار من متعدد',
    track: 'medicine',
    subject: 'الكيمياء',
    category: 'الشيتات والتمارين',
    author_name: 'د. هناء الزيني',
    description: 'تدريبات متدرجة الصعوبة على تسمية الألكانات والألكينات وتفاعلات الأسترة.',
    file_url: '',
    content_preview:
      'شيت التمارين المركزة — الكيمياء العضوية:\n\nس1: ما ناتج تفاعل الإيثانول مع حمض الأسيتيك في وجود حمض الكبريتيك المركز؟\nالإجابة: أسيتات الإيثيل + ماء.\n\nس2: الصيغة العامة للألكينات ذات الرابطة المزدوجة الواحدة هي CnH2n.',
    downloads: 1320,
    pages_count: 38,
    year_tag: '2026 / 2027',
    is_free: 1,
    created_at: '2026-09-24T11:00:00Z',
  },
  {
    id: 8003,
    title: 'ملخص كبسولة قوانين التفاضل والتكامل والهندسة الفراغية',
    track: 'engineering',
    subject: 'الرياضيات',
    category: 'الملخصات المركزة',
    author_name: 'أ. كريم العدل',
    description: 'ورقة القوانين الكاملة للمراجعة النهائية في أقل من 20 دقيقة.',
    file_url: '',
    content_preview:
      'ملخص القوانين الأساسية:\n\n• مشتقة sin(x) هي cos(x)\n• مشتقة cos(x) هي -sin(x)\n• مشتقة e^x هي e^x\n• معادلة الكرة التي مركزها (a,b,c) ونصف قطرها r: (x-a)^2 + (y-b)^2 + (z-c)^2 = r^2.',
    downloads: 2150,
    pages_count: 16,
    year_tag: '2026 / 2027',
    is_free: 1,
    created_at: '2026-09-28T09:00:00Z',
  },
  {
    id: 8004,
    title: 'ملخص البلاغة والنحو الشامل للثاني بكالوريا',
    track: 'literature',
    subject: 'اللغة العربية',
    category: 'الملخصات المركزة',
    author_name: 'أ. حسام الدين',
    description: 'تجميع كل قواعد المشتقات والممنوع من الصرف والاستعارات في أمثلة سريعة.',
    file_url: '',
    content_preview:
      'أهم قواعد النحو والبلاغة:\n1. الممنوع من الصرف يُجر بالفتحة إذا خلا من أل والإضافة.\n2. الاستعارة المكنية: حذف المشبه به مع الإبقاء على شيء من لوازمه.',
    downloads: 1690,
    pages_count: 24,
    year_tag: '2026 / 2027',
    is_free: 1,
    created_at: '2026-10-01T09:00:00Z',
  },
];

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function mapCategoryBucket(cat: string): 'الكتب الدراسية' | 'الشيتات والتمارين' | 'الملخصات المركزة' {
  if (cat.includes('شيت') || cat.includes('تمارين') || cat.includes('امتحان')) return 'الشيتات والتمارين';
  if (cat.includes('ملخص') || cat.includes('مراجعة')) return 'الملخصات المركزة';
  return 'الكتب الدراسية';
}

export const BooksLibraryView: React.FC<BooksLibraryViewProps> = ({ user, onAskZikoFromFile }) => {
  const { showToast } = useToast();
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);

  const [mainTab, setMainTab] = useState<'library' | 'pdf_tools'>('library');
  const [posts, setPosts] = useState<LibraryPostItem[]>([]);
  const [segmentTab, setSegmentTab] = useState<'all' | 'الكتب الدراسية' | 'الشيتات والتمارين' | 'الملخصات المركزة'>('all');
  const [subjFilter, setSubjFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'downloads'>('newest');
  const [visibleLimit, setVisibleLimit] = useState(6);
  const [rawSearch, setRawSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => safeLoad(RECENT_SEARCHES_KEY, []));
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>(() => safeLoad(BOOKMARKS_KEY, []));
  const [offlineIds, setOfflineIds] = useState<number[]>(() => safeLoad(OFFLINE_KEY, []));

  // Reader + Audio TTS State
  const [readerPost, setReaderPost] = useState<LibraryPostItem | null>(null);
  const [zoomPct, setZoomPct] = useState(100);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsRate, setTtsRate] = useState(1);

  // PDF & Audio Tools Studio State
  const [pdfImages, setPdfImages] = useState<Array<{ name: string; dataUrl: string }>>([]);
  const [pdfTitle, setPdfTitle] = useState('ملخص StudyHub');
  const [ttsCustomText, setTtsCustomText] = useState('');
  const [sttListening, setSttListening] = useState(false);
  const [sttText, setSttText] = useState('');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const clean = rawSearch.trim().toLowerCase();
      setDebouncedSearch(clean);
      if (clean.length >= 2) {
        setRecentSearches((prev) => {
          const next = Array.from(new Set([rawSearch.trim(), ...prev])).slice(0, 5);
          localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
          return next;
        });
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [rawSearch]);

  useEffect(() => {
    apiFetch('/library/posts').then((res) => setPosts(res.posts || [])).catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  const allDocs = useMemo(() => {
    const list = [...posts, ...FALLBACK_BOOKS];
    const seen = new Set<number>();
    return list.filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [posts]);

  const filteredDocs = useMemo(() => {
    const list = allDocs.filter((p) => {
      const bucket = mapCategoryBucket(p.category);
      if (segmentTab !== 'all' && bucket !== segmentTab) return false;
      if (subjFilter !== 'all' && p.subject !== subjFilter && !p.subject.includes(subjFilter)) return false;
      if (
        debouncedSearch &&
        !p.title.toLowerCase().includes(debouncedSearch) &&
        !p.description.toLowerCase().includes(debouncedSearch) &&
        !p.subject.toLowerCase().includes(debouncedSearch) &&
        !p.author_name.toLowerCase().includes(debouncedSearch)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === 'downloads') return [...list].sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
    return list;
  }, [allDocs, segmentTab, subjFilter, debouncedSearch, sortBy]);

  const toggleBookmark = (id: number) => {
    playSoftClick();
    setBookmarkedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      showToast(next.includes(id) ? 'تمت الإضافة للمفضلة' : 'تمت الإزالة من المفضلة', 'info');
      return next;
    });
  };

  const toggleOfflineSave = (post: LibraryPostItem) => {
    playSoftClick();
    setOfflineIds((prev) => {
      const exists = prev.includes(post.id);
      const next = exists ? prev.filter((x) => x !== post.id) : [...prev, post.id];
      localStorage.setItem(OFFLINE_KEY, JSON.stringify(next));
      if (!exists) {
        localStorage.setItem(`studyhub_offline_doc_${post.id}`, JSON.stringify(post));
      }
      showToast(exists ? 'تم إلغاء الحفظ أوفلاين' : 'تم حفظ الملخص للقراءة بدون إنترنت ✓', 'success');
      return next;
    });
  };

  const openPdfReader = (post: LibraryPostItem) => {
    playSoftClick();
    setReaderPost(post);
    setZoomPct(100);
    setTtsPlaying(false);
    window.speechSynthesis?.cancel();
    localStorage.setItem(
      LAST_BOOK_KEY,
      JSON.stringify({ id: post.id, title: post.title, subject: post.subject, pages: post.pages_count })
    );
  };

  const toggleReadAloud = (text: string, rate = ttsRate) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('المتصفح لا يدعم القراءة الصوتية', 'error');
      return;
    }
    if (ttsPlaying) {
      window.speechSynthesis.cancel();
      setTtsPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ar-EG';
    utter.rate = rate;
    utter.onend = () => setTtsPlaying(false);
    setTtsPlaying(true);
    window.speechSynthesis.speak(utter);
  };

  const handleVoiceSearch = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      showToast('البحث الصوتي متاح في متصفح Chrome/Edge', 'info');
      return;
    }
    const rec = new SR();
    rec.lang = 'ar-EG';
    rec.onresult = (ev: any) => {
      const txt = ev.results?.[0]?.[0]?.transcript || '';
      if (txt) setRawSearch(txt);
    };
    rec.start();
    showToast('اتكلم دلوقتي للبحث بالصوت...', 'info');
  };

  const handleToggleDictation = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      showToast('التحويل من صوت لنص متاح في Chrome/Edge', 'error');
      return;
    }
    if (sttListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setSttListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = 'ar-EG';
    rec.continuous = true;
    rec.onresult = (ev: any) => {
      const chunk = Array.from(ev.results)
        .map((r: any) => r[0].transcript)
        .join(' ');
      setSttText(chunk);
    };
    rec.onend = () => setSttListening(false);
    recognitionRef.current = rec;
    rec.start();
    setSttListening(true);
  };

  const handleUploadPdfImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        setPdfImages((prev) => [...prev, { name: f.name, dataUrl: String(reader.result || '') }]);
      };
      reader.readAsDataURL(f);
    });
  };

  const handleMergeAndDownloadImageSheet = () => {
    if (pdfImages.length === 0) {
      showToast('ارفع صورة واحدة على الأقل الأول', 'error');
      return;
    }
    const canvas = document.createElement('canvas');
    const width = 900;
    const itemHeight = 650;
    canvas.width = width;
    canvas.height = pdfImages.length * itemHeight + 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#6D28D9';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText(`StudyHub · ${pdfTitle} (${user.name})`, 40, 48);

    let loaded = 0;
    pdfImages.forEach((item, idx) => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min((width - 60) / img.width, (itemHeight - 30) / img.height);
        const w = img.width * ratio;
        const h = img.height * ratio;
        ctx.drawImage(img, (width - w) / 2, 70 + idx * itemHeight, w, h);
        loaded += 1;
        if (loaded === pdfImages.length) {
          const link = document.createElement('a');
          link.download = `${pdfTitle.replace(/\s+/g, '_')}_StudyHub.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          showToast('تم دمج الصور وتنزيل الملف بنجاح!', 'success');
        }
      };
      img.src = item.dataUrl;
    });
  };

  const handlePrintToPdf = () => {
    if (pdfImages.length === 0) {
      showToast('ارفع صور الورق الأول لتحويلها لـ PDF', 'error');
      return;
    }
    window.print();
    showToast('اختر "Save as PDF" من نافذة الطباعة لحفظ الملف!', 'info');
  };

  const handleDownloadDoc = (post: LibraryPostItem) => {
    playSoftClick();
    if (post.id < 8000) {
      apiFetch(`/library/posts/${post.id}/download`, { method: 'POST' }).catch(() => {});
    }
    const watermarked = `StudyHub — الملخص ده للطالب: ${user.name}\n\n${post.title}\n${post.author_name}\n\n${
      post.content_preview || post.description
    }`;
    const blob = new Blob([watermarked], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${post.title.slice(0, 35)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('بدأ التحميل مع العلامة المائية لاسمك', 'success');
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header & Tabs */}
      <section className="sh-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
              <BookOpen className="w-4 h-4" />
              <span>مكتبة StudyHub وأدوات الـ PDF والصوت</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">كتبي والملخصات وأدوات المذاكرة</h1>
          </div>

          <div className="flex p-1 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
            <button
              type="button"
              onClick={() => setMainTab('library')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                mainTab === 'library' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
              }`}
            >
              المكتبة والملخصات
            </button>
            <button
              type="button"
              onClick={() => setMainTab('pdf_tools')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                mainTab === 'pdf_tools' ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'text-[var(--sh-muted)]'
              }`}
            >
              أدوات PDF والصوت
            </button>
          </div>
        </div>

        {mainTab === 'library' && (
          <div className="space-y-3">
            {/* Search Bar + Clear X + Voice Search */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[var(--sh-muted)] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rawSearch}
                  onChange={(e) => setRawSearch(e.target.value)}
                  placeholder="ابحث عن كتاب، ملخص، شيت، أو مدرس..."
                  className="w-full pr-10 pl-16 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold outline-none focus:border-[#6D28D9]"
                />
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {rawSearch && (
                    <button type="button" onClick={() => setRawSearch('')} className="btn-icon-sm p-1 text-[var(--sh-muted)] cursor-pointer" aria-label="مسح">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button type="button" onClick={handleVoiceSearch} className="btn-icon-sm p-1 text-[#6D28D9] dark:text-[#A3E635] cursor-pointer" title="بحث بالصوت">
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex gap-1.5">
                {[
                  { id: 'newest', label: 'الأحدث' },
                  { id: 'downloads', label: 'الأكثر تحميلاً' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id as any)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      sortBy === s.id ? 'bg-[#A3E635] text-[#1A1625]' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {recentSearches.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[var(--sh-muted)] font-bold">بحثت مؤخراً:</span>
                {recentSearches.map((rs) => (
                  <button
                    key={rs}
                    type="button"
                    onClick={() => setRawSearch(rs)}
                    className="btn-icon-sm px-2.5 py-0.5 rounded-lg bg-[var(--sh-elevated)] border border-[var(--sh-border)] font-bold cursor-pointer"
                  >
                    {rs}
                  </button>
                ))}
              </div>
            )}

            {/* Category & Subject Filter Chips (No Dropdowns!) */}
            <div className="flex flex-wrap gap-2">
              {(['all', 'الكتب الدراسية', 'الشيتات والتمارين', 'الملخصات المركزة'] as const).map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setSegmentTab(seg)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                    segmentTab === seg ? 'bg-[#6D28D9] text-[#F5F3FF]' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                  }`}
                >
                  {seg === 'all' ? 'كل الأنواع' : seg}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSubjFilter('all')}
                className={`px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer ${
                  subjFilter === 'all' ? 'bg-[#A3E635] text-[#1A1625]' : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                }`}
              >
                كل المواد
              </button>
              {mySubjects.map((s) => {
                const t = getSubjectTheme(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubjFilter(s)}
                    className={`px-3 py-1 rounded-xl border text-xs font-extrabold cursor-pointer ${
                      subjFilter === s ? `bg-gradient-to-l ${t.gradient} text-white border-transparent` : t.badgeClass
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {mainTab === 'library' ? (
        filteredDocs.length === 0 ? (
          <EmptyState
            title="مفيش ملفات مطابقة لبحثك"
            subtitle="جرّب تمسح الفلتر أو البحث عشان تشوف كل الكتب والملخصات المتاحة."
            actionLabel="عرض كل الملفات"
            onAction={() => {
              setSegmentTab('all');
              setSubjFilter('all');
              setRawSearch('');
            }}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDocs.slice(0, visibleLimit).map((post) => {
                const bucket = mapCategoryBucket(post.category);
                const saved = bookmarkedIds.includes(post.id);
                const isOffline = offlineIds.includes(post.id);
                const t = getSubjectTheme(post.subject);
                return (
                  <article key={post.id} className="sh-card sh-card-hover p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${t.badgeClass}`}>
                          {bucket} · {post.subject}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleOfflineSave(post)}
                            title="حفظ أوفلاين"
                            className={`btn-icon-sm p-1.5 rounded-lg border cursor-pointer ${
                              isOffline ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600' : 'border-[var(--sh-border)] text-[var(--sh-muted)]'
                            }`}
                          >
                            <WifiOff className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleBookmark(post.id)}
                            title="حفظ في المفضلة"
                            className={`btn-icon-sm p-1.5 rounded-lg border cursor-pointer ${
                              saved ? 'bg-amber-500/15 border-amber-500 text-amber-500' : 'border-[var(--sh-border)] text-[var(--sh-muted)]'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>

                      <h2 className="font-display text-sm sm:text-base font-extrabold line-clamp-2">{post.title}</h2>
                      <p className="text-xs text-[var(--sh-muted)] line-clamp-2">{post.description}</p>
                      <p className="text-[11px] font-bold text-[var(--sh-muted)]">
                        {post.author_name} · {post.pages_count || 24} صفحة · {post.downloads} تحميل
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--sh-border)]">
                      <button type="button" onClick={() => openPdfReader(post)} className="btn-3d btn-3d-primary text-xs font-extrabold">
                        اقرأ
                      </button>
                      <button type="button" onClick={() => onAskZikoFromFile(post)} className="btn-3d btn-3d-lime text-xs font-extrabold flex items-center justify-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> زيكو
                      </button>
                      <button type="button" onClick={() => handleDownloadDoc(post)} className="btn-3d btn-3d-ghost text-xs font-extrabold flex items-center justify-center gap-1">
                        <Download className="w-3.5 h-3.5" /> حفظ
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {visibleLimit < filteredDocs.length && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 6)}
                  className="btn-3d btn-3d-ghost px-6 py-2.5 text-xs font-extrabold"
                >
                  تحميل المزيد ({filteredDocs.length - visibleLimit} متبقي)
                </button>
              </div>
            )}
          </>
        )
      ) : (
        /* PDF MERGE / IMAGE-TO-PDF / TTS / STT TOOLS */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="sh-card p-5 space-y-4">
            <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
              <FilePlus2 className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>تحويل ودمج صور الورق إلى PDF أو ورقة واحدة</span>
            </h2>
            <input
              type="text"
              value={pdfTitle}
              onChange={(e) => setPdfTitle(e.target.value)}
              placeholder="اسم الملف الناتج"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
            />
            <label className="w-full p-6 rounded-2xl border-2 border-dashed border-[#6D28D9]/40 bg-[var(--sh-elevated)] flex flex-col items-center justify-center gap-2 cursor-pointer text-xs font-extrabold">
              <ImageIcon className="w-7 h-7 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>اضغط لاختيار صور كشكولك أو ملازمك ({pdfImages.length} صورة مرفوعة)</span>
              <input type="file" accept="image/*" multiple onChange={handleUploadPdfImages} className="hidden" />
            </label>
            {pdfImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto print:max-h-none">
                {pdfImages.map((img, i) => (
                  <div key={i} className="relative rounded-xl overflow-hidden border border-[var(--sh-border)]">
                    <img src={img.dataUrl} alt={img.name} className="w-full h-24 object-cover" />
                    <button
                      type="button"
                      onClick={() => setPdfImages((p) => p.filter((_, idx) => idx !== i))}
                      className="btn-icon-sm absolute top-1 left-1 bg-red-600 text-white rounded-full p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handlePrintToPdf} className="flex-1 btn-3d btn-3d-primary text-xs font-extrabold flex items-center justify-center gap-1.5">
                <Printer className="w-4 h-4" /> تصدير كـ PDF
              </button>
              <button type="button" onClick={handleMergeAndDownloadImageSheet} className="flex-1 btn-3d btn-3d-lime text-xs font-extrabold flex items-center justify-center gap-1.5">
                <Layers className="w-4 h-4" /> دمج الصور وتنزيل
              </button>
            </div>
          </div>

          <div className="sh-card p-5 space-y-4">
            <h2 className="font-display text-lg font-extrabold flex items-center gap-2">
              <Volume2 className="w-5 h-5 text-[#6D28D9] dark:text-[#A3E635]" />
              <span>تحويل النص لصوت + الإملاء الصوتي (Speech)</span>
            </h2>
            <div className="space-y-2">
              <textarea
                rows={3}
                value={ttsCustomText}
                onChange={(e) => setTtsCustomText(e.target.value)}
                placeholder="الصق أي ملخص هنا للاستماع له بصوت واضح وأنت في المواصلات..."
                className="w-full p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleReadAloud(ttsCustomText || 'أهلاً بك في StudyHub، جاهز للمذاكرة!')}
                  className="btn-3d btn-3d-primary px-4 py-2 text-xs font-extrabold flex items-center gap-1.5"
                >
                  {ttsPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{ttsPlaying ? 'إيقاف القراءة' : 'استمع للملخص'}</span>
                </button>
                {[1, 1.5, 2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTtsRate(r)}
                    className={`btn-icon-sm px-2.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                      ttsRate === r ? 'bg-[#A3E635] text-[#1A1625]' : 'bg-[var(--sh-elevated)]'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--sh-border)] space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold">ملّي ملاحظاتك بالصوت (تحويل الصوت لنص):</p>
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  className={`btn-3d px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 ${
                    sttListening ? 'btn-3d-danger' : 'btn-3d-lime'
                  }`}
                >
                  {sttListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{sttListening ? 'إيقاف التسجيل' : 'ابدأ الإملاء'}</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={sttText}
                onChange={(e) => setSttText(e.target.value)}
                placeholder="النص المُملى هيظهر هنا تلقائياً..."
                className="w-full p-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* READER MODAL WITH DYNAMIC STUDENT WATERMARK + AUDIO */}
      {readerPost && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5" onClick={() => setReaderPost(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-4xl max-h-[90vh] overflow-y-auto sh-card p-5 space-y-4 relative protected-content">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--sh-border)]">
              <div>
                <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#A3E635]">{readerPost.subject}</span>
                <h2 className="font-display text-base sm:text-lg font-extrabold">{readerPost.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => toggleReadAloud(readerPost.content_preview || readerPost.description)} className="btn-3d btn-3d-lime px-3 py-1.5 text-xs font-extrabold flex items-center gap-1">
                  {ttsPlaying ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{ttsPlaying ? 'إيقاف الصوت' : 'اقرأ بالصوت'}</span>
                </button>
                <button type="button" onClick={() => setZoomPct((z) => Math.max(80, z - 15))} className="btn-icon-sm p-2 rounded-lg bg-[var(--sh-elevated)] cursor-pointer"><ZoomOut className="w-4 h-4" /></button>
                <button type="button" onClick={() => setZoomPct((z) => Math.min(160, z + 15))} className="btn-icon-sm p-2 rounded-lg bg-[var(--sh-elevated)] cursor-pointer"><ZoomIn className="w-4 h-4" /></button>
                <button type="button" onClick={() => setReaderPost(null)} className="btn-icon-sm p-2 rounded-lg bg-[var(--sh-elevated)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
            </div>

            {/* Dynamic Student Watermark Strip */}
            <div className="px-3 py-1.5 rounded-xl bg-[#6D28D9]/10 border border-[#6D28D9]/25 text-[11px] font-extrabold text-center text-[#6D28D9] dark:text-[#A3E635]">
              🔒 StudyHub — الملخص ده مخصص للطالب: {user.name} ({user.phone})
            </div>

            <div className="p-5 rounded-xl bg-[var(--sh-elevated)] leading-loose whitespace-pre-wrap" style={{ fontSize: `${zoomPct}%` }}>
              {readerPost.content_preview || readerPost.description}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
