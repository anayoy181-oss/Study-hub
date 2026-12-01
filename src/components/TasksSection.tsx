import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Check, Clock, Edit3, X } from 'lucide-react';
import { TaskItem, TrackId, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface TasksSectionProps {
  tasks: TaskItem[];
  trackId?: TrackId;
  electiveSubject?: string;
  isPremium?: boolean;
  onTasksChange: (tasks: TaskItem[]) => void;
  onUserUpdate: (u: UserProfile) => void;
  compact?: boolean;
}

export const TasksSection: React.FC<TasksSectionProps> = ({
  tasks,
  trackId = 'engineering',
  electiveSubject,
  isPremium = false,
  onTasksChange,
  onUserUpdate,
  compact = false,
}) => {
  const trackSubjects = getStudentSubjects(trackId, electiveSubject);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(trackSubjects[0]);
  const [minutes, setMinutes] = useState(30);
  const [priority, setPriority] = useState<'عالية' | 'متوسطة' | 'هادئة'>('عالية');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!trackSubjects.includes(subject)) {
      setSubject(trackSubjects[0]);
    }
  }, [trackId, electiveSubject]);

  const resetForm = () => {
    setTitle('');
    setSubject(trackSubjects[0]);
    setMinutes(30);
    setPriority('عالية');
    setEditingId(null);
    setShowForm(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    playSoftClick();
    if (!title.trim()) return;
    if (editingId) {
      const res = await apiFetch(`/tasks/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify({ title, subject, estimated_minutes: minutes, priority }),
      });
      onTasksChange(tasks.map((t) => (t.id === editingId ? res.task : t)));
    } else {
      const res = await apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, subject, estimated_minutes: minutes, priority }),
      });
      onTasksChange([res.task, ...tasks]);
    }
    resetForm();
  };

  const handleToggle = async (task: TaskItem) => {
    playSoftClick();
    const res = await apiFetch(`/tasks/${task.id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: !task.completed }),
    });
    onTasksChange(tasks.map((t) => (t.id === task.id ? res.task : t)));
    if (res.user) onUserUpdate(res.user);
    if (res.rewardMsg) {
      playChime(false);
      setToast(res.rewardMsg);
      setTimeout(() => setToast(''), 3500);
    }
  };

  const handleDelete = async (id: number) => {
    playSoftClick();
    await apiFetch(`/tasks/${id}`, { method: 'DELETE' });
    onTasksChange(tasks.filter((t) => t.id !== id));
  };

  const startEdit = (task: TaskItem) => {
    setEditingId(task.id);
    setTitle(task.title);
    setSubject(trackSubjects.includes(task.subject) ? task.subject : trackSubjects[0]);
    setMinutes(task.estimated_minutes);
    setPriority(task.priority);
    setShowForm(true);
  };

  const visibleTasks = compact ? tasks.slice(0, 4) : tasks;

  return (
    <div className="yn-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-extrabold text-[#444444]">3. المهام · {getTrackConfig(trackId).shortLabel}</span>
          <h3 className="text-lg font-extrabold text-[#111111]">مهام المذاكرة اليومية</h3>
          <p className="text-xs text-[#444444]">
            {isPremium
              ? 'تخليص أي مهمة بيديك +50 نقطة (×2 بريميوم) وبيسقي شجرتك'
              : 'تخليص أي مهمة بيديك +25 نقطة وبيسقي شجرتك'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
          className="px-3.5 py-2 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إلغاء' : 'مهمة جديدة'}</span>
        </button>
      </div>

      {toast && (
        <div className="p-2.5 rounded-xl bg-[#FFC91F] text-xs font-extrabold text-[#111111]">
          {toast}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="p-4 rounded-2xl bg-[#E0F4FE] space-y-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان المهمة (مثال: حل 20 سؤال على الدرس الأول)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-sm focus:outline-none"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
            >
              {trackSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input
              type="number"
              min={5}
              max={240}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs tabular-nums font-bold"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'عالية' | 'متوسطة' | 'هادئة')}
              className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
            >
              <option value="عالية">عالية</option>
              <option value="متوسطة">متوسطة</option>
              <option value="هادئة">هادئة</option>
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl yn-btn-green text-xs font-extrabold cursor-pointer">
            {editingId ? 'حفظ التعديل' : 'إضافة المهمة'}
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        {visibleTasks.length === 0 ? (
          <p className="text-center py-6 text-xs text-[#444444]">مفيش مهام دلوقتي — أضف أول مهمة مذاكرة!</p>
        ) : (
          visibleTasks.map((task) => {
            const done = Boolean(task.completed);
            return (
              <div
                key={task.id}
                className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                  done
                    ? 'bg-[#6ED95B]/20 border-[#6ED95B] opacity-80'
                    : 'bg-[#FFF8E7] border-[#111111]/10'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(task)}
                    className={`w-5 h-5 mt-0.5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                      done
                        ? 'bg-[#6ED95B] border-[#6ED95B] text-[#111111]'
                        : 'bg-[#FFFFFF] border-[#111111]/30'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0">
                    <p className={`text-sm font-extrabold truncate ${done ? 'line-through text-[#444444]' : 'text-[#111111]'}`}>
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#444444] mt-0.5">
                      <span className="font-extrabold text-[#2EA5E8]">{task.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" /> {task.estimated_minutes} د
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-extrabold ${
                          task.priority === 'عالية'
                            ? 'text-[#FF2E4D]'
                            : task.priority === 'متوسطة'
                            ? 'text-[#2EA5E8]'
                            : 'text-[#444444]'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(task)}
                    className="p-1.5 rounded-lg text-[#444444] hover:bg-[#FFFFFF] cursor-pointer"
                    title="تعديل"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="p-1.5 rounded-lg text-[#FF2E4D] hover:bg-[#FF2E4D]/10 cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
