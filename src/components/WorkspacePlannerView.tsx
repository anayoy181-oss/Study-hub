import React, { useEffect, useState } from 'react';
import {
  NotebookPen, CalendarDays, Clock, Plus, Trash2, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { TimetableEntry, UserNote, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface WorkspacePlannerViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
}

const DAYS_OF_WEEK = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

export const WorkspacePlannerView: React.FC<WorkspacePlannerViewProps> = ({ user, onUserUpdate }) => {
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);
  const [subTab, setSubTab] = useState<'notes' | 'timetable' | 'calendar'>('notes');
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [notice, setNotice] = useState('');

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
  }, []);

  useEffect(() => {
    if (!mySubjects.includes(noteSubject)) setNoteSubject(mySubjects[0]);
    if (!mySubjects.includes(ttSubject)) setTtSubject(mySubjects[0]);
  }, [user.track, user.elective_subject]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    playSoftClick();
    const res = await apiFetch('/notes', {
      method: 'POST',
      body: JSON.stringify({
        title: noteTitle.trim(),
        subject: noteSubject,
        template_type: noteTemplate,
        content: noteContent.trim(),
      }),
    });
    if (res.note) setNotes([res.note, ...notes]);
    setNoteTitle('');
    setNoteContent('');
    playChime(false);
    setNotice('تم حفظ الملاحظة!');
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
    playChime(false);
  };

  const handleSaveBacDate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/curriculum/set-bac-date', {
      method: 'POST',
      body: JSON.stringify({ bac_exam_date: bacDate }),
    });
    if (res.user) onUserUpdate(res.user);
    playChime(false);
    setNotice('تم تحديث موعد الامتحان النهائي والعد التنازلي!');
  };

  const bacDaysLeft = Math.max(
    1,
    Math.ceil((new Date(bacDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  // Smart late alert check: which of the 4 subjects has zero notes/timetable entries?
  const missingSubjects = mySubjects.filter(
    (s) => !timetable.some((t) => t.subject === s)
  );

  return (
    <div className="space-y-6">
      <section className="yn-hero-blue p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#FFFFFF] flex items-center gap-2">
            <NotebookPen className="w-6 h-6 text-[#FFC91F]" />
            <span>دفتر الملاحظات وجدول المذاكرة · {track.shortLabel}</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#FFFFFF]/95 mt-1">
            نظّم ملخصاتك وجدولك الأسبوعي لموادك الـ 4 فقط بدون أي تشتت.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-[#FFC91F] text-[#111111] text-center">
          <span className="text-[11px] font-bold block">باقي على الامتحان</span>
          <span className="text-xl font-extrabold tabular-nums">{bacDaysLeft} يوم</span>
        </div>
      </section>

      {notice && (
        <div className="p-3 rounded-2xl bg-[#FFC91F] text-[#111111] text-xs font-extrabold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FF2E4D]" />
          <span>{notice}</span>
        </div>
      )}

      {missingSubjects.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#FFFFFF] border-2 border-[#FF2E4D] flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-[#FF2E4D] shrink-0" />
          <p className="text-xs font-bold text-[#111111]">
            تنبيه تنظيم الجدول: لم تضف حصصاً أسبوعية بعد لـ ({missingSubjects.join(' · ')}).
          </p>
        </div>
      )}

      <div className="yn-card p-2.5 flex flex-wrap gap-2">
        {[
          { id: 'notes', label: 'الملاحظات والقوالب', icon: NotebookPen },
          { id: 'timetable', label: 'الجدول الأسبوعي', icon: Clock },
          { id: 'calendar', label: 'موعد الامتحان والعد التنازلي', icon: CalendarDays },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                subTab === t.id ? 'yn-btn-blue' : 'yn-subtle text-[#444444]'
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
          <form onSubmit={handleAddNote} className="lg:col-span-5 yn-card p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#111111]">ملاحظة جديدة</h3>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
              >
                {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={noteTemplate}
                onChange={(e) => setNoteTemplate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
              >
                <option value="lesson_note">ملخص درس</option>
                <option value="formula_sheet">ورقة قوانين ومفاهيم</option>
                <option value="mistake_log">أخطاء لا تتكرر</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="عنوان الملاحظة..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm font-bold"
            />
            <textarea
              rows={5}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="اكتب أهم القوانين والأفكار هنا..."
              className="w-full p-3.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs leading-relaxed"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> حفظ الملاحظة
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {notes.length === 0 ? (
              <div className="yn-card p-8 text-center text-xs font-bold text-[#444444]">
                لسه مفيش ملاحظات محفوظة — ابدأ بكتابة أول ملخص!
              </div>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="yn-card p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#2EA5E8]">{n.subject}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/notes/${n.id}`, { method: 'DELETE' });
                        setNotes(notes.filter((x) => x.id !== n.id));
                      }}
                      className="text-[#FF2E4D] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h4 className="font-extrabold text-base text-[#111111]">{n.title}</h4>
                  <p className="text-xs text-[#444444] whitespace-pre-wrap leading-relaxed">{n.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'timetable' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddTimetable} className="lg:col-span-4 yn-card p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#111111]">أضف حصة لجدولك</h3>
            <select value={ttDay} onChange={(e) => setTtDay(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold">
              {DAYS_OF_WEEK.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input
              type="text"
              value={ttSlot}
              onChange={(e) => setTtSlot(e.target.value)}
              placeholder="16:00 - 18:00"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs tabular-nums font-bold"
            />
            <select value={ttSubject} onChange={(e) => setTtSubject(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold">
              {mySubjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="text"
              value={ttNote}
              onChange={(e) => setTtNote(e.target.value)}
              placeholder="ملاحظة (حل تمارين / درس جديد)"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">
              إضافة للجدول
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {timetable.map((entry) => (
              <div key={entry.id} className="yn-card p-4 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold text-[#FF2E4D]">{entry.day_of_week} · {entry.time_slot}</span>
                  <h4 className="font-extrabold text-sm text-[#111111] mt-0.5">{entry.subject}</h4>
                  {entry.room_or_note && <p className="text-xs text-[#444444] mt-0.5">{entry.room_or_note}</p>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/timetable/${entry.id}`, { method: 'DELETE' });
                    setTimetable(timetable.filter((x) => x.id !== entry.id));
                  }}
                  className="text-[#FF2E4D] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'calendar' && (
        <form onSubmit={handleSaveBacDate} className="yn-card p-6 max-w-lg space-y-4">
          <h3 className="text-lg font-extrabold text-[#111111]">تحديد تاريخ امتحانك النهائي</h3>
          <input
            type="date"
            value={bacDate}
            onChange={(e) => setBacDate(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm font-bold"
          />
          <button type="submit" className="px-6 py-3 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
            حفظ وتحديث العد التنازلي
          </button>
        </form>
      )}
    </div>
  );
};
