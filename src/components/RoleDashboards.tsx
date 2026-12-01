import React, { useEffect, useState } from 'react';
import {
  BookOpen, Video, Plus, Gift, Send, Trees, Flame, BarChart3, CheckCircle2,
} from 'lucide-react';
import { AdSettings, UserProfile } from '../types';
import { ALL_VALID_SUBJECT_NAMES, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { AvatarBadge } from './three/Avatar3D';
import { playChime } from '../utils/sound';

export const TeacherDashboardView: React.FC<{ user: UserProfile }> = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [liveClasses, setLiveClasses] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(ALL_VALID_SUBJECT_NAMES[0]);
  const [lesson, setLesson] = useState('');
  const [liveTitle, setLiveTitle] = useState('');
  const [schedule, setSchedule] = useState('النهاردة 9 مساءً');
  const [notice, setNotice] = useState('');

  const load = async () => {
    const data = await apiFetch('/teacher/hub');
    setCourses(data.courses || []);
    setLiveClasses(data.liveClasses || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const addCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/teacher/course', {
      method: 'POST',
      body: JSON.stringify({ title, subject, lesson_name: lesson, description: 'شرح وحل أسئلة' }),
    });
    setTitle('');
    setLesson('');
    setNotice('تم نشر الكورس بنجاح!');
    playChime(false);
    await load();
  };

  const addLive = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/teacher/live-class', {
      method: 'POST',
      body: JSON.stringify({ title: liveTitle, subject, schedule_text: schedule }),
    });
    setLiveTitle('');
    setNotice('تم جدولة الحصة اللايف!');
    await load();
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={addCourse} className="lg:col-span-6 vf-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold text-[#1A1A1A] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#E60000]" /> إضافة كورس / درس جديد (نظام الـ 4 مواد)
          </h3>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان الكورس"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-sm text-[#1A1A1A] outline-none focus:border-[#E60000]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-xs font-bold text-[#1A1A1A]">
              {ALL_VALID_SUBJECT_NAMES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="text"
              value={lesson}
              onChange={(e) => setLesson(e.target.value)}
              placeholder="اسم الدرس"
              className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-xs text-[#1A1A1A] outline-none focus:border-[#E60000]"
            />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl vf-btn-primary text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> نشر الكورس
          </button>
        </form>

        <form onSubmit={addLive} className="lg:col-span-6 vf-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold flex items-center gap-2 text-[#1A1A1A]">
            <Video className="w-5 h-5 text-[#E60000]" /> جدولة حصة لايف
          </h3>
          <input
            type="text"
            required
            value={liveTitle}
            onChange={(e) => setLiveTitle(e.target.value)}
            placeholder="عنوان الحصة المباشرة"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-sm text-[#1A1A1A] outline-none focus:border-[#E60000]"
          />
          <input
            type="text"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            placeholder="الميعاد"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-sm text-[#1A1A1A] outline-none focus:border-[#E60000]"
          />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <Plus className="w-4 h-4" /> حفظ الميعاد
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="vf-card p-5 space-y-3">
          <h4 className="font-extrabold text-base text-[#1A1A1A]">الكورسات المنشورة</h4>
          {courses.map((c) => (
            <div key={c.id} className="p-3.5 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB]">
              <span className="text-[11px] font-extrabold text-[#E60000]">{c.subject} · {c.students_count} طالب</span>
              <p className="font-bold text-sm text-[#1A1A1A]">{c.title}</p>
            </div>
          ))}
        </div>
        <div className="vf-card p-5 space-y-3">
          <h4 className="font-extrabold text-base text-[#1A1A1A]">جدول الحصص اللايف</h4>
          {liveClasses.map((lc) => (
            <div key={lc.id} className="p-3.5 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB] flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-[#1A1A1A]">{lc.title}</p>
                <span className="text-xs text-[#666666]">{lc.subject}</span>
              </div>
              <span className="text-xs font-extrabold text-[#E60000]">{lc.schedule_text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ParentDashboardView: React.FC = () => {
  const [report, setReport] = useState<any>(null);
  const [voiceMsg, setVoiceMsg] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    const data = await apiFetch('/parent/report');
    setReport(data);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const sendReward = async (giveTree: boolean) => {
    const res = await apiFetch('/parent/send-reward', {
      method: 'POST',
      body: JSON.stringify({ points: 50, giveTree }),
    });
    setNotice(res.message);
    playChime(true);
    await load();
  };

  const sendVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceMsg.trim()) return;
    const res = await apiFetch('/parent/voice-message', {
      method: 'POST',
      body: JSON.stringify({ message: voiceMsg.trim() }),
    });
    setVoiceMsg('');
    setNotice(res.message);
  };

  if (!report?.son) {
    return <div className="vf-card p-8 text-center text-sm font-bold text-[#666666]">جاري تحميل تقرير الطالب...</div>;
  }

  const son: UserProfile = report.son;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> <span>{notice}</span>
        </div>
      )}

      <div className="vf-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AvatarBadge name={son.name} avatarUrl={son.avatar_url} size={52} isPremium={Boolean(son.is_premium)} />
          <div>
            <h2 className="text-xl font-extrabold text-[#1A1A1A]">{son.name}</h2>
            <p className="text-xs text-[#666666]">
              {son.grade} · {getTrackConfig(son.track).nameAr} · اختياري: {son.elective_subject}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs tabular-nums font-extrabold">
          <span className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-1.5">
            <Trees className="w-4 h-4" /> {son.trees_completed} شجرة
          </span>
          <span className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-[#E60000] flex items-center gap-1.5">
            <Flame className="w-4 h-4" /> {son.streak_days} يوم التزام
          </span>
          <span className="px-3 py-2 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-[#1A1A1A]">
            تحسن أسبوعي: +{report.improvementPct}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="vf-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold flex items-center gap-2 text-[#1A1A1A]">
            <Gift className="w-5 h-5 text-[#E60000]" /> تشجيع ومكافأة فورية
          </h3>
          <p className="text-xs text-[#666666]">ابعت لابنك نقط أو شجرة هدية على مجهوده في المذاكرة.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => sendReward(false)} className="flex-1 py-2.5 rounded-xl bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#E5E7EB] text-[#1A1A1A] text-xs font-extrabold cursor-pointer">
              إرسال +50 نقطة
            </button>
            <button type="button" onClick={() => sendReward(true)} className="flex-1 py-2.5 rounded-xl vf-btn-primary text-xs font-extrabold cursor-pointer">
              إرسال +50 نقطة وشجرة
            </button>
          </div>
        </div>

        <form onSubmit={sendVoice} className="vf-card p-5 space-y-3">
          <h3 className="text-lg font-extrabold text-[#1A1A1A]">رسالة تشجيع توصل عبر زيكو</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={voiceMsg}
              onChange={(e) => setVoiceMsg(e.target.value)}
              placeholder="عاش يا بطل كمل مذاكرة..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F4F5F7] border border-[#E5E7EB] text-xs text-[#1A1A1A] outline-none focus:border-[#E60000]"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl vf-btn-primary text-xs font-extrabold flex items-center gap-1 cursor-pointer">
              <Send className="w-4 h-4" /> إرسال
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AdvertiserDashboardView: React.FC<{ ads: AdSettings | null }> = ({ ads }) => (
  <div className="vf-card p-6 space-y-4">
    <h2 className="text-xl font-extrabold text-[#1A1A1A] flex items-center gap-2">
      <BarChart3 className="w-5 h-5 text-[#E60000]" /> لوحة المعلنين — إحصائيات الحملة التعليمية
    </h2>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
      <div className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB]">
        <span className="text-xs text-[#666666] font-bold">مرات الظهور</span>
        <p className="text-2xl font-extrabold mt-1 text-[#1A1A1A]">{ads?.impressions || 0}</p>
      </div>
      <div className="p-4 rounded-2xl bg-[#F4F5F7] border border-[#E5E7EB]">
        <span className="text-xs text-[#666666] font-bold">النقرات</span>
        <p className="text-2xl font-extrabold mt-1 text-[#1A1A1A]">{ads?.clicks || 0}</p>
      </div>
      <div className="p-4 rounded-2xl bg-red-50 border border-red-200">
        <span className="text-xs text-[#E60000] font-bold">مشاهدات الهدايا</span>
        <p className="text-2xl font-extrabold mt-1 text-[#1A1A1A]">{ads?.rewarded_views || 0}</p>
      </div>
    </div>
  </div>
);
