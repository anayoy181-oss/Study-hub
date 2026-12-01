import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  MessageSquare,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LibraryPostItem, UserProfile } from '../types';
import { getStudentSubjects } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playSoftClick } from '../utils/sound';

interface BooksLibraryViewProps {
  user: UserProfile;
  onAskZikoFromFile: (post: LibraryPostItem) => void;
}

const BOOKMARKS_KEY = 'studyhub_bookmarked_pdfs_v1';
const LAST_BOOK_KEY = 'studyhub_last_book_v1';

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
];

function safeLoadBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function mapCategoryBucket(cat: string): 'الكتب الدراسية' | 'الشيتات والتمارين' | 'الملخصات المركزة' {
  if (cat.includes('شيت') || cat.includes('تمارين') || cat.includes('امتحان')) {
    return 'الشيتات والتمارين';
  }
  if (cat.includes('ملخص') || cat.includes('مراجعة')) {
    return 'الملخصات المركزة';
  }
  return 'الكتب الدراسية';
}

export const BooksLibraryView: React.FC<BooksLibraryViewProps> = ({ user, onAskZikoFromFile }) => {
  const mySubjects = useMemo(
    () => getStudentSubjects(user.track, user.elective_subject),
    [user.track, user.elective_subject]
  );

  const [posts, setPosts] = useState<LibraryPostItem[]>([]);
  const [segmentTab, setSegmentTab] = useState<'all' | 'الكتب الدراسية' | 'الشيتات والتمارين' | 'الملخصات المركزة'>('all');
  const [subjFilter, setSubjFilter] = useState('all');
  const [rawSearch, setRawSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>(safeLoadBookmarks);

  // In-App PDF Reader Modal
  const [readerPost, setReaderPost] = useState<LibraryPostItem | null>(null);
  const [zoomPct, setZoomPct] = useState(100);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(rawSearch.trim().toLowerCase()), 150);
    return () => clearTimeout(timer);
  }, [rawSearch]);

  useEffect(() => {
    apiFetch('/library/posts')
      .then((res) => setPosts(res.posts || []))
      .catch(() => {});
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
    return allDocs.filter((p) => {
      const bucket = mapCategoryBucket(p.category);
      if (segmentTab !== 'all' && bucket !== segmentTab) return false;
      if (subjFilter !== 'all' && p.subject !== subjFilter) return false;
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
  }, [allDocs, segmentTab, subjFilter, debouncedSearch]);

  const toggleBookmark = (id: number) => {
    playSoftClick();
    setBookmarkedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const openPdfReader = (post: LibraryPostItem) => {
    playSoftClick();
    setReaderPost(post);
    setZoomPct(100);
    try {
      localStorage.setItem(
        LAST_BOOK_KEY,
        JSON.stringify({
          id: post.id,
          title: post.title,
          subject: post.subject,
          pages: post.pages_count,
          category: mapCategoryBucket(post.category),
        })
      );
    } catch {
      // ignore
    }
  };

  const handleDownloadDoc = async (post: LibraryPostItem) => {
    playSoftClick();
    if (post.id < 8000) {
      apiFetch(`/library/posts/${post.id}/download`, { method: 'POST' })
        .then((res) => {
          if (res?.post) {
            setPosts((prev) => prev.map((x) => (x.id === post.id ? res.post : x)));
          }
        })
        .catch(() => {});
    }
    if (post.file_url) {
      const a = document.createElement('a');
      a.href = post.file_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = `${post.title}.pdf`;
      a.click();
    } else {
      // Download clean text summary fallback as file
      const blob = new Blob([`${post.title}\n${post.author_name}\n\n${post.content_preview || post.description}`], {
        type: 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${post.title.slice(0, 40)}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  const segments = [
    { id: 'all', label: 'الكل' },
    { id: 'الكتب الدراسية', label: 'الكتب الدراسية' },
    { id: 'الشيتات والتمارين', label: 'الشيتات والتمارين' },
    { id: 'الملخصات المركزة', label: 'الملخصات المركزة' },
  ] as const;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Library Vault Header */}
      <section className="glass-card-3d p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
              <BookOpen className="w-4 h-4" />
              <span>خزنة الكتب والملخصات — StudyHub</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold">
              كتبي والشيتات والملخصات المركزة
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#475569] dark:text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={rawSearch}
                onChange={(e) => setRawSearch(e.target.value)}
                placeholder="ابحث عن كتاب، شيت، أو مدرس..."
                className="w-full pr-10 pl-3 py-2.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-[#4F46E5]"
              />
            </div>

            <select
              value={subjFilter}
              onChange={(e) => setSubjFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-2xl bg-[#EDF1F8] dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-[#4F46E5]"
            >
              <option value="all">كل المواد</option>
              {mySubjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* 3D Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {segments.map((seg) => {
            const active = segmentTab === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => {
                  playSoftClick();
                  setSegmentTab(seg.id);
                }}
                className={`px-4 py-2 rounded-2xl text-xs font-extrabold cursor-pointer transition ${
                  active
                    ? 'btn-3d btn-3d-primary'
                    : 'btn-3d btn-3d-ghost text-[#475569] dark:text-slate-300'
                }`}
              >
                {seg.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Documents Grid */}
      {filteredDocs.length === 0 ? (
        <div className="card-3d p-10 text-center space-y-3">
          <FileText className="w-9 h-9 text-[#4F46E5] dark:text-[#22D3EE] mx-auto" />
          <p className="text-sm font-extrabold">لا توجد ملفات مطابقة لبحثك</p>
          <button
            type="button"
            onClick={() => {
              setSegmentTab('all');
              setSubjFilter('all');
              setRawSearch('');
            }}
            className="btn-3d btn-3d-primary px-5 py-2 text-xs font-extrabold"
          >
            عرض جميع الملفات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredDocs.map((post) => {
            const bucket = mapCategoryBucket(post.category);
            const saved = bookmarkedIds.includes(post.id);
            const estMb = Math.max(1.2, ((post.pages_count || 24) * 0.14)).toFixed(1);

            return (
              <article
                key={post.id}
                className="card-3d p-5 flex flex-col justify-between gap-4 hover:-translate-y-1 transition-transform duration-200"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                      {bucket} · {post.subject}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(post.id)}
                      aria-label="حفظ في المفضلة"
                      className={`p-1.5 rounded-xl border transition cursor-pointer ${
                        saved
                          ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F59E0B]'
                          : 'border-slate-200 dark:border-slate-700 text-[#475569] dark:text-slate-400'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h2 className="font-display text-base font-extrabold line-clamp-2 leading-snug">
                    {post.title}
                  </h2>

                  <p className="text-xs text-[#475569] dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {post.description || post.author_name}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#475569] dark:text-slate-400 tabular-nums pt-1">
                    <span>{post.author_name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.pages_count || 24} صفحة</span>
                    <span aria-hidden="true">·</span>
                    <span>{estMb} MB</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openPdfReader(post)}
                    className="btn-3d btn-3d-primary py-2 px-2 text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>قراءة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(post)}
                    className="btn-3d btn-3d-ghost py-2 px-2 text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskZikoFromFile(post)}
                    className="btn-3d btn-3d-emerald py-2 px-2 text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>زيكو</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* IN-APP PDF READER MODAL */}
      {readerPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setReaderPost(null)}
        >
          <div
            className="max-w-3xl w-full max-h-[90vh] flex flex-col card-3d overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#4F46E5] dark:text-[#22D3EE]">
                  {mapCategoryBucket(readerPost.category)} · {readerPost.subject}
                </p>
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  {readerPost.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomPct((z) => Math.max(85, z - 15))}
                  className="btn-3d btn-3d-ghost p-2"
                  aria-label="تصغير"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-extrabold tabular-nums">{zoomPct}%</span>
                <button
                  type="button"
                  onClick={() => setZoomPct((z) => Math.min(145, z + 15))}
                  className="btn-3d btn-3d-ghost p-2"
                  aria-label="تكبير"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setReaderPost(null)}
                  className="btn-3d btn-3d-ghost p-2"
                  aria-label="إغلاق القارئ"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#EDF1F8] dark:bg-[#0B1220]">
              {readerPost.file_url && readerPost.file_url.toLowerCase().includes('.pdf') ? (
                <iframe
                  src={readerPost.file_url}
                  title={readerPost.title}
                  className="w-full h-[60vh] rounded-2xl border border-slate-300 dark:border-slate-700 bg-white"
                />
              ) : (
                <div
                  className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-lg leading-loose whitespace-pre-wrap"
                  style={{ fontSize: `${Math.round(14 * (zoomPct / 100))}px` }}
                >
                  {readerPost.content_preview || readerPost.description}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => toggleBookmark(readerPost.id)}
                className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Bookmark className={`w-4 h-4 ${bookmarkedIds.includes(readerPost.id) ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`} />
                <span>{bookmarkedIds.includes(readerPost.id) ? 'محفوظ في المفضلة' : 'حفظ علامة مرجعية'}</span>
              </button>

              <div className="flex items-center gap-2">
                {readerPost.file_url && (
                  <a
                    href={readerPost.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d btn-3d-ghost px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>فتح PDF خارجي</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const p = readerPost;
                    setReaderPost(null);
                    onAskZikoFromFile(p);
                  }}
                  className="btn-3d btn-3d-emerald px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>اشرح لي مع زيكو</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
