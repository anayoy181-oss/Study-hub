import React, { useEffect, useState } from 'react';
import {
  Send, Bell, Music, Settings, Sparkles, Plus, CheckCircle2, Volume2, Crown, CalendarCheck,
} from 'lucide-react';
import { SayedSettings, UserProfile } from '../types';
import { getStudentSubjects, getTrackConfig } from '../constants/tracks';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface SayedViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onOpenPremium?: () => void;
}

const SAYED_STYLES = [
  { id: 'egyptian_cap', label: 'شاب مصري بكاب' },
  { id: 'robot', label: 'روبوت ذكي' },
  { id: 'girl', label: 'بنت متفوقة' },
  { id: 'anime', label: 'شخصية أنمي' },
  { id: 'sheikh', label: 'حكيم زمانه' },
] as const;

const PERSONALITIES = [
  { id: 'funny', label: 'فرفوش وبيهزر' },
  { id: 'motivating', label: 'حماسي وبيديك طاقة' },
  { id: 'serious', label: 'جد ومنظم' },
  { id: 'calm', label: 'هادي ومطمن' },
] as const;

export const SayedView: React.FC<SayedViewProps> = ({ user, onUserUpdate, onOpenPremium }) => {
  const isPremium = Boolean(user.is_premium);
  const track = getTrackConfig(user.track);
  const mySubjects = getStudentSubjects(user.track, user.elective_subject);

  const [messages, setMessages] = useState<Array<{ id: number; sender: string; content: string }>>([]);
  const [reminders, setReminders] = useState<Array<{ id: number; title: string; time_str: string }>>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<SayedSettings>(user.sayed);

  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('19:00');
  const [songLesson, setSongLesson] = useState(mySubjects[0]);
  const [songText, setSongText] = useState('');
  const [songLoading, setSongLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [premiumPlan, setPremiumPlan] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!mySubjects.includes(songLesson)) {
      setSongLesson(mySubjects[0]);
    }
  }, [user.track, user.elective_subject]);

  const loadState = async () => {
    const data = await apiFetch('/sayed/state');
    setMessages(data.messages || []);
    setReminders(data.reminders || []);
  };

  useEffect(() => {
    loadState().catch(() => {});
  }, []);

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || sending) return;
    playSoftClick();
    setSending(true);
    setInput('');
    setMessages((prev) => [...prev, { id: Date.now(), sender: 'student', content: textToSend }]);
    try {
      const res = await apiFetch('/sayed/chat', {
        method: 'POST',
        body: JSON.stringify({ message: textToSend }),
      });
      setMessages((prev) => [...prev, { id: Date.now() + 1, sender: 'sayed', content: res.reply }]);
      playChime(false);
    } finally {
      setSending(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/sayed/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
    onUserUpdate(res.user);
    setShowSettings(false);
    setNotice('تم تحديث شخصية واسم مساعدك!');
    setTimeout(() => setNotice(''), 3000);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    await apiFetch('/sayed/reminder', {
      method: 'POST',
      body: JSON.stringify({ title: remTitle.trim(), time_str: remTime }),
    });
    setRemTitle('');
    await loadState();
  };

  const handleMakeSong = async (e: React.FormEvent) => {
    e.preventDefault();
    setSongLoading(true);
    try {
      const res = await apiFetch('/sayed/song', {
        method: 'POST',
        body: JSON.stringify({ lesson: songLesson }),
      });
      setSongText(res.song);
    } finally {
      setSongLoading(false);
    }
  };

  const speakArabic = (txt: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = 'ar-EG';
      window.speechSynthesis.speak(u);
    }
  };

  const handleGeneratePremiumPlan = async (goalType: 'today' | 'weekly_plan') => {
    playSoftClick();
    if (!isPremium) {
      onOpenPremium?.();
      return;
    }
    setPlanLoading(true);
    try {
      const res = await apiFetch('/ai/premium-plan', {
        method: 'POST',
        body: JSON.stringify({ goalType }),
      });
      setPremiumPlan(res.plan || '');
      playChime(false);
    } catch (err: any) {
      setNotice(err.message);
    } finally {
      setPlanLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-xl bg-[#FFC91F] text-xs font-extrabold text-[#111111] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FF2E4D]" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 yn-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#111111]/10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#38BDF8] text-[#111111] flex items-center justify-center font-extrabold text-lg">
                {(user.sayed?.custom_name || 'سيد').slice(0, 2)}
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#111111]">
                  {user.sayed?.custom_name || 'سيد'} — {isPremium ? 'المدرس الذكي الخارق 👑' : 'صاحبك في المذاكرة'}
                </h2>
                <p className="text-xs text-[#444444]">
                  {track.nameAr} · {SAYED_STYLES.find((s) => s.id === user.sayed?.avatar_style)?.label} ·{' '}
                  {PERSONALITIES.find((p) => p.id === user.sayed?.personality_style)?.label}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="px-3.5 py-2 rounded-xl yn-subtle text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>تخصيص {user.sayed?.custom_name || 'سيد'}</span>
            </button>
          </div>

          {showSettings && (
            <form onSubmit={handleSaveSettings} className="p-4 rounded-2xl bg-[#E0F4FE] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">اسم المساعد</label>
                  <input
                    type="text"
                    value={settings.custom_name}
                    onChange={(e) => setSettings({ ...settings, custom_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">الشخصية</label>
                  <select
                    value={settings.avatar_style}
                    onChange={(e) => setSettings({ ...settings, avatar_style: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
                  >
                    {SAYED_STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-[#444444] mb-1">الأسلوب</label>
                  <select
                    value={settings.personality_style}
                    onChange={(e) => setSettings({ ...settings, personality_style: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111]/15 text-xs font-bold"
                  >
                    {PERSONALITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer">
                حفظ الإعدادات
              </button>
            </form>
          )}

          <div className="flex flex-wrap gap-2">
            {[
              'تعبان ومش قادر أركز، شجعني',
              `اشرحلي أهم نقط ${mySubjects[0]} النهاردة`,
              `اعملّي سؤال تدريب سريع في ${mySubjects[3]}`,
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-3 py-1.5 rounded-xl bg-[#E0F4FE] text-xs font-extrabold text-[#111111] hover:bg-[#38BDF8] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pl-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                  m.sender === 'student'
                    ? 'bg-[#E0F4FE] border border-[#38BDF8] text-[#111111] mr-8'
                    : 'bg-[#FFF8E7] border border-[#111111]/12 ml-8'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-extrabold opacity-75">
                    {m.sender === 'student' ? 'إنت' : user.sayed?.custom_name || 'سيد'}
                  </span>
                  {m.sender === 'sayed' && (
                    <button
                      type="button"
                      onClick={() => speakArabic(m.content)}
                      className="text-[#FF2E4D] cursor-pointer"
                      title="اسمع الرد"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            ))}
            {sending && <p className="text-xs text-[#444444] font-bold">سيد بيفكر...</p>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`اسأل ${user.sayed?.custom_name || 'سيد'} في موادك الـ 4...`}
              className="flex-1 px-4 py-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-sm focus:outline-none"
            />
            <button type="submit" disabled={sending} className="px-4 py-3 rounded-xl yn-btn-blue text-sm font-extrabold flex items-center gap-1.5 cursor-pointer">
              <Send className="w-4 h-4" /> إرسال
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="yn-card p-5 border-2 border-[#FFC91F] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#111111] flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#FF2E4D]" />
                <span>خطة التفوق لموادك الـ 4 ({track.shortLabel})</span>
              </h3>
              {isPremium ? (
                <span className="px-2 py-0.5 rounded-md bg-[#FFC91F] text-[#111111] text-[10px] font-extrabold inline-flex items-center gap-1">
                  <Crown className="w-3 h-3 text-[#FF2E4D]" />
                  AI خارق
                </span>
              ) : (
                <span className="text-[11px] font-extrabold text-[#FF2E4D]">بريميوم</span>
              )}
            </div>
            <p className="text-xs text-[#444444]">
              توزيع مذاكرة اليوم والأسبوع على: {mySubjects.map((s) => s.split(' - ')[0]).join(' · ')}.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={planLoading}
                onClick={() => handleGeneratePremiumPlan('today')}
                className="py-2.5 px-3 rounded-xl yn-btn-yellow text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {planLoading ? 'جاري التحليل...' : 'أذاكر إيه النهاردة؟'}
              </button>
              <button
                type="button"
                disabled={planLoading}
                onClick={() => handleGeneratePremiumPlan('weekly_plan')}
                className="py-2.5 px-3 rounded-xl yn-btn-blue text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                خطة الأسبوع كاملة
              </button>
            </div>
            {!isPremium && (
              <button
                type="button"
                onClick={() => onOpenPremium?.()}
                className="w-full py-2 rounded-xl bg-[#E0F4FE] text-[#111111] text-xs font-extrabold hover:bg-[#38BDF8] cursor-pointer"
              >
                افتح المدرس الأذكى باشتراك البريميوم (300 ج.م فودافون كاش)
              </button>
            )}
            {premiumPlan && (
              <div className="p-3.5 rounded-2xl bg-[#FFF8E7] border border-[#111111]/12 text-xs leading-relaxed whitespace-pre-wrap">
                {premiumPlan}
              </div>
            )}
          </div>

          <div className="yn-card-blue p-5 space-y-4">
            <h3 className="text-lg font-extrabold text-[#111111] flex items-center gap-2">
              <Music className="w-5 h-5 text-[#FF2E4D]" />
              <span>أغنية حفظ القوانين والمنهج</span>
            </h3>
            <form onSubmit={handleMakeSong} className="flex gap-2">
              <input
                type="text"
                required
                value={songLesson}
                onChange={(e) => setSongLesson(e.target.value)}
                placeholder="اسم الدرس أو القانون"
                className="flex-1 px-3 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-bold"
              />
              <button type="submit" disabled={songLoading} className="px-4 py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1 cursor-pointer">
                <Sparkles className="w-3.5 h-3.5" /> {songLoading ? '...' : 'ألفها'}
              </button>
            </form>
            {songText && (
              <div className="p-4 rounded-2xl bg-[#FFF8E7] text-sm leading-relaxed whitespace-pre-wrap">
                {songText}
              </div>
            )}
          </div>

          <div className="yn-card p-5 space-y-4">
            <h3 className="text-lg font-extrabold flex items-center gap-2 text-[#111111]">
              <Bell className="w-5 h-5 text-[#FFC91F]" />
              <span>تذكيرات سيد اليومية</span>
            </h3>
            <form onSubmit={handleAddReminder} className="flex gap-2">
              <input
                type="text"
                required
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="ميعاد مراجعة أو واجب..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs"
              />
              <input
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className="px-2 py-2 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs tabular-nums"
              />
              <button type="submit" className="p-2.5 rounded-xl yn-btn-blue cursor-pointer">
                <Plus className="w-4 h-4" />
              </button>
            </form>
            <div className="space-y-2">
              {reminders.map((r) => (
                <div key={r.id} className="p-3 rounded-xl yn-subtle flex items-center justify-between text-xs font-bold">
                  <span>{r.title}</span>
                  <span className="tabular-nums text-[#FF2E4D]">{r.time_str}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
