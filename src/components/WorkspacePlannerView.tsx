import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bold,
  CalendarDays,
  CheckCircle2,
  Clock,
  Highlighter,
  List,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Underline,
  X,
} from 'lucide-react';
import { TimetableEntry, UserNote, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { getSubjectTheme } from '../constants/subjectTheme';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';
import { EmptyState, useToast } from './ToastProvider';

interface WorkspacePlannerViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

const DAYS_OF_WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

export const WorkspacePlannerView: React.FC<WorkspacePlannerViewProps> = ({ user, onUserUpdate }) => {
  const { showToast } = useToast();
  const track = getTrackConfig(user.track);
  const mySubjects = useMemo(() => getStudentSubjects(user.track, user.elective_subject), [user.track, user.elective_subject]);

  const [subTab, setSubTab] = useState<'notes' | 'timetable' | 'calendar'>('notes');
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [searchNotes, setSearchNotes] = useState('');
  const [pinnedIds, setPinnedIds] = useState<number[]>([]);
  const [noteTag, setNoteTag] = useState<'ملخص' | 'قوانين' | 'أخطاء'>('ملخص');
  const [autoSaveState, setAutoSaveState] = useState<'جاهز' | 'جاري الحفظ...' | 'تم الحفظ التلقائي'>('جاهز');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Note form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState(mySubjects[0]);
  const [noteTemplate, setNoteTemplate] = useState('lesson_note');
  const [noteContent, setNoteContent] = useState('');

  // Timetable form
  const [ttDay, setTtDay] = useState(DAYS_OF_WEEK[0]);
  const [ttSlot, setTtSlot] = useState('16:00 - 18:00');
  const [ttSubject, setTtSubject] = useState(mySubjects[0]);
  const [ttNote, setTtNote] = useState('');

  // Exam Date
  const [bacDate, setBacDate] = useState(user.bac_exam_date || '2027-06-15');

  const loadAll = async () => {
    const [nRes, tRes] = await Promise.all([apiFetch('/notes'), apiFetch('/timetable')]);
    setNotes(nRes.notes || []);
    setTimetable(tRes.entries || []);
  };

  useEffect(() => {
    loadAll().catch(() => {});
    try {
      const draft = localStorage.getItem('studyhub_note_draft');
      if (draft) setNoteContent(draft);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!mySubjects.includes(noteSubject)) setNoteSubject(mySubjects[0]);
    if (!mySubjects.includes(ttSubject)) setTtSubject(mySubjects[0]);
  }, [mySubjects, noteSubject, ttSubject]);

  useEffect(() => {
    if (!noteContent) return;
    setAutoSaveState('جاري الحفظ...');
    const t = setTimeout(() => {
      try {
        localStorage.setItem('studyhub_note_draft', noteContent);
      } catch {
        // ignore
      }
      setAutoSaveState('تم الحفظ التلقائي');
    }, 500);
    return () => clearTimeout(t);
  }, [noteContent]);

  const insertFormat = (prefix: string, suffix: string) => {
    playSoftClick();
    const el = textareaRef.current;
    if (!el) {
      setNoteContent((c) => `${c}${prefix}نص مهم${suffix}`);
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selected = noteContent.slice(start, end) || 'نص مهم';
    const next = noteContent.slice(0, start) + prefix + selected + suffix + noteContent.slice(end);
    setNoteContent(next);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    playSoftClick();
    const res = await apiFetch('/notes', {
      method: 'POST',
      body: JSON.stringify({
        title: `[${noteTag}] ${noteTitle.trim()}`,
        subject: noteSubject,
        template_type: noteTemplate,
        content: noteContent.trim(),
      }),
    });
    if (res.note) setNotes([res.note, ...notes]);
    setNoteTitle('');
    setNoteContent('');
    try {
      localStorage.removeItem('studyhub_note_draft');
    } catch {
      // ignore
    }
    playChime(true);
    showToast('تم حفظ الملاحظة في دفترك الذكي!', 'xp', 10);
  };

  const handleAddTimetable = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    const res = await apiFetch('/timetable', {
      method: 'POST',
      body: JSON.stringify({
        day_of_week: ttDay,
        time_slot: ttSlot,
        subject: ttSubject,
        room_or_note: ttNote.trim(),
      }),
    });
    if (res.entry) setTimetable([res.entry, ...timetable]);
    setTtNote('');
    playChime(true);
    showToast('تمت إضافة الحصة إلى جدولك الأسبوعي', 'success');
  };

  const handleSaveBacDate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/curriculum/set-bac-date', {
      method: 'POST',
      body: JSON.stringify({ bac_exam_date: bacDate }),
    });
    if (res.user) onUserUpdate(res.user);
    playChime(true);
    showToast('تم تحديث موعد الامتحان النهائي والعد التنازلي!', 'success');
  };

  const bacDaysLeft = Math.max(
    1,
    Math.ceil((new Date(bacDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  const missingSubjects = mySubjects.filter((s) => !timetable.some((t) => t.subject === s));

  const visibleNotes = useMemo(() => {
    const q = searchNotes.trim().toLowerCase();
    const filtered = q
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.subject.toLowerCase().includes(q)
        )
      : notes;
    return [...filtered].sort((a, b) => Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id)));
  }, [notes, searchNotes, pinnedIds]);

  return (
    <div className="space-y-6" dir="rtl">
      <section className="rounded-2xl bg-gradient-to-l from-[#6D28D9] via-[#5B21B6] to-[#3B0764] text-[#F5F3FF] p-6 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#A3E635]">
            <Sparkles className="w-3.5 h-3.5" /> مساحة التنظيم والملخصات · {track.shortLabel}
          </span>
          <h2 className="text-2xl font-extrabold flex items-center gap-2 mt-1">
            <NotebookPen className="w-6 h-6 text-[#A3E635]" />
            <span>دفتر الملاحظات والجدول الذكي</span>
          </h2>
          <p className="text-xs sm:text-sm text-violet-100 mt-1">
            سجّل ملخصاتك بتنسيق احترافي ونظّم جدولك الأسبوعي بدون تشتت.
          </p>
        </div>

        <div className="px-5 py-3 rounded-2xl bg-[#A3E635] text-[#1A1625] text-center shadow-lg">
          <span className="text-[11px] font-bold block">باقي على الامتحان</span>
          <span className="text-xl font-extrabold tabular-nums">{bacDaysLeft} يوم</span>
        </div>
      </section>

      {missingSubjects.length > 0 && (
        <div className="sh-card p-4 border-r-4 border-[#F59E0B] flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0" />
          <p className="text-xs font-bold">
            تنبيه توازن الجدول: لم تضف حصصاً أسبوعية بعد لـ ({missingSubjects.join(' · ')}).
          </p>
        </div>
      )}

      <div className="sh-card p-2.5 flex flex-wrap gap-2">
        {[
          { id: 'notes', label: 'الملاحظات المنسقة', icon: NotebookPen },
          { id: 'timetable', label: 'الجدول الأسبوعي', icon: Clock },
          { id: 'calendar', label: 'موعد الامتحان والعد التنازلي', icon: CalendarDays },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playSoftClick();
                setSubTab(t.id as any);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                subTab === t.id
                  ? 'bg-[#6D28D9] text-[#F5F3FF]'
                  : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddNote} className="lg:col-span-5 sh-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">ملاحظة جديدة</h3>
              <span className="text-[11px] font-bold text-[#10B981] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {autoSaveState}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
              >
                {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={noteTemplate}
                onChange={(e) => setNoteTemplate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
              >
                <option value="lesson_note">ملخص درس</option>
                <option value="formula_sheet">ورقة قوانين ومفاهيم</option>
                <option value="mistake_log">أخطاء لا تتكرر</option>
              </select>
            </div>

            {/* Folder Tag Chips */}
            <div className="flex items-center gap-1.5">
              {(['ملخص', 'قوانين', 'أخطاء'] as const).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNoteTag(tag)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                    noteTag === tag
                      ? 'bg-[#A3E635] text-[#1A1625]'
                      : 'bg-[var(--sh-elevated)] text-[var(--sh-muted)]'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>

            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="عنوان الملاحظة..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm font-bold"
            />

            {/* Formatting Toolbar */}
            <div className="flex items-center gap-1 p-1.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)]">
              <button type="button" onClick={() => insertFormat('**', '**')} className="btn-icon-sm p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10" title="عريض">
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => insertFormat('__', '__')} className="btn-icon-sm p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10" title="تسطير">
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => insertFormat('==', '==')} className="btn-icon-sm p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#F59E0B]" title="تمييز أصفر">
                <Highlighter className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => insertFormat('\n• ', '')} className="btn-icon-sm p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10" title="قائمة نقطية">
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <textarea
              ref={textareaRef}
              rows={5}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="اكتب أهم القوانين والأفكار هنا..."
              className="w-full p-3.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs leading-relaxed"
            />

            <button type="submit" className="btn-3d btn-3d-primary w-full py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> حفظ الملاحظة
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="sh-card p-3 flex items-center gap-2">
              <Search className="w-4 h-4 text-[var(--sh-muted)] shrink-0" />
              <input
                type="text"
                value={searchNotes}
                onChange={(e) => setSearchNotes(e.target.value)}
                placeholder="ابحث داخل ملاحظاتك بالاسم أو المادة..."
                className="flex-1 bg-transparent text-xs focus:outline-none"
              />
              {searchNotes && (
                <button type="button" onClick={() => setSearchNotes('')} className="btn-icon-sm text-[var(--sh-muted)]">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {visibleNotes.length === 0 ? (
              <EmptyState
                title="مفيش ملاحظات مطابقة"
                subtitle="اكتب أول ملاحظة منسقة على اليمين وهتظهر لك هنا فوراً مع إمكانية التثبيت."
              />
            ) : (
              visibleNotes.map((n) => {
                const subjTheme = getSubjectTheme(n.subject);
                const pinned = pinnedIds.includes(n.id);
                return (
                  <div key={n.id} className={`sh-card sh-card-hover p-5 space-y-2 ${pinned ? 'border-[#A3E635]' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg"
                        style={{ backgroundColor: `${subjTheme.hex}18`, color: subjTheme.hex }}
                      >
                        {n.subject}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            playSoftClick();
                            setPinnedIds((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id]));
                          }}
                          className={`btn-icon-sm p-1.5 rounded-lg cursor-pointer ${
                            pinned ? 'bg-[#A3E635] text-[#1A1625]' : 'text-[var(--sh-muted)]'
                          }`}
                          title="تثبيت"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/notes/${n.id}`, { method: 'DELETE' });
                            setNotes(notes.filter((x) => x.id !== n.id));
                            showToast('تم حذف الملاحظة', 'info');
                          }}
                          className="btn-icon-sm p-1.5 rounded-lg text-[#DC2626] cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-extrabold text-base">{n.title}</h4>
                    <p className="text-xs text-[var(--sh-muted)] whitespace-pre-wrap leading-relaxed">{n.content}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {subTab === 'timetable' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddTimetable} className="lg:col-span-4 sh-card p-5 space-y-3">
            <h3 className="text-base font-extrabold">أضف حصة لجدولك</h3>
            <select
              value={ttDay}
              onChange={(e) => setTtDay(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
            >
              {DAYS_OF_WEEK.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input
              type="text"
              value={ttSlot}
              onChange={(e) => setTtSlot(e.target.value)}
              placeholder="16:00 - 18:00"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs tabular-nums font-bold"
            />
            <select
              value={ttSubject}
              onChange={(e) => setTtSubject(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs font-bold"
            >
              {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="text"
              value={ttNote}
              onChange={(e) => setTtNote(e.target.value)}
              placeholder="ملاحظة (حل تمارين / درس جديد)"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-xs"
            />
            <button type="submit" className="btn-3d btn-3d-lime w-full py-2.5 text-xs font-extrabold">
              إضافة للجدول
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {timetable.length === 0 ? (
              <div className="sm:col-span-2">
                <EmptyState
                  title="الجدول الأسبوعي فارغ حالياً"
                  subtitle="أضف حصص المذاكرة الأسبوعية لموادك من النموذج الجانبي عشان تتابع التزامك."
                />
              </div>
            ) : (
              timetable.map((entry) => {
                const subjTheme = getSubjectTheme(entry.subject);
                return (
                  <div key={entry.id} className="sh-card p-4 flex items-center justify-between gap-2 border-r-4" style={{ borderRightColor: subjTheme.hex }}>
                    <div>
                      <span className="text-[11px] font-extrabold text-[#6D28D9] dark:text-[#A3E635]">
                        {entry.day_of_week} · {entry.time_slot}
                      </span>
                      <h4 className="font-extrabold text-sm mt-0.5">{entry.subject}</h4>
                      {entry.room_or_note && <p className="text-xs text-[var(--sh-muted)] mt-0.5">{entry.room_or_note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/timetable/${entry.id}`, { method: 'DELETE' });
                        setTimetable(timetable.filter((x) => x.id !== entry.id));
                        showToast('تمت إزالة الحصة من الجدول', 'info');
                      }}
                      className="btn-icon-sm text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {subTab === 'calendar' && (
        <form onSubmit={handleSaveBacDate} className="sh-card p-6 max-w-lg space-y-4">
          <h3 className="text-lg font-extrabold">تحديد تاريخ امتحانك النهائي</h3>
          <input
            type="date"
            value={bacDate}
            onChange={(e) => setBacDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[var(--sh-elevated)] border border-[var(--sh-border)] text-sm font-bold"
          />
          <button type="submit" className="btn-3d btn-3d-primary px-6 py-3 text-xs font-extrabold">
            حفظ وتحديث العد التنازلي
          </button>
        </form>
      )}
    </div>
  );
};
