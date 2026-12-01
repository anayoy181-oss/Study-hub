import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlarmClock,
  AlertTriangle,
  CheckCircle2,
  Crown,
  Lock,
  Radar,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { UserAlarmItem, UserProfile, WeakPointRadarEntry } from '../types';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface VipWeakRadarViewProps {
  user: UserProfile;
  onOpenVip: () => void;
  onOpenEmtihanak: () => void;
  onOpenZiko: () => void;
}

export const VipWeakRadarView: React.FC<VipWeakRadarViewProps> = ({
  user,
  onOpenVip,
  onOpenEmtihanak,
  onOpenZiko,
}) => {
  const isVip = Boolean(user.is_premium);
  const [radar, setRadar] = useState<WeakPointRadarEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [createdAlarms, setCreatedAlarms] = useState<UserAlarmItem[]>([]);
  const [syncMessage, setSyncMessage] = useState('');

  useEffect(() => {
    if (!isVip) return;
    setLoading(true);
    apiFetch('/vip/weak-radar')
      .then((res) => setRadar(res.radar || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isVip]);

  const handleSyncRescuePlan = async () => {
    playSoftClick();
    setSyncing(true);
    setSyncMessage('');
    try {
      const res = await apiFetch('/vip/rescue-plan/sync-alarms', { method: 'POST' });
      setCreatedAlarms(res.createdAlarms || []);
      setSyncMessage(res.message || 'تم توليد خطة الإنقاذ ومزامنتها في المنبه الذكي!');
      playChime(true);
    } catch (err: any) {
      setSyncMessage(err.message);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
            <Crown className="w-4 h-4" />
            <span>باقة يلا نذاكر VIP الحصرية</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            رادار الضعف وخطة الإنقاذ التلقائية
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            يرصد أخطائك في الاختبارات والبطاقات لحساب نسبة الإتقان في كل درس وتوليد جدول إنقاذ مجدول مباشرة في المنبه الذكي.
          </p>
        </div>

        {isVip && (
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncRescuePlan}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <AlarmClock className="w-4 h-4" />
            <span>{syncing ? 'جاري جدولة خطة الإنقاذ...' : 'توليد خطة الإنقاذ ومزامنة المنبه الذكي'}</span>
          </button>
        )}
      </section>

      {!isVip && (
        <div className="rounded-2xl border border-amber-500/40 bg-white dark:bg-[#111827] p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            رادار الضعف وخطة الإنقاذ متاحة لمشتركي VIP فقط
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            اكتشف بالضبط الدروس التي تسببت في ضياع درجاتك مع مؤشر الإتقان الدقيق، وحوّلها لجدول مراجعة تلقائي داخل منبه زيكو الذكي.
          </p>
          <button
            type="button"
            onClick={onOpenVip}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Crown className="w-4 h-4" />
            <span>ترقية إلى VIP لفتح الميزة</span>
          </button>
        </div>
      )}

      {isVip && syncMessage && (
        <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-300">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {syncMessage}
            </span>
            <button
              type="button"
              onClick={onOpenZiko}
              className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
            >
              فتح المنبه الذكي في زيكو
            </button>
          </div>
          {createdAlarms.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {createdAlarms.map((al) => (
                <div
                  key={al.id}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] text-xs"
                >
                  <p className="font-bold text-slate-900 dark:text-white">{al.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {new Date(al.trigger_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })} · يومياً
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isVip && (
        <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Radar className="w-5 h-5 text-indigo-500" />
              <span>خريطة الإتقان ونقاط الضعف عبر موادك</span>
            </h2>
            <button
              type="button"
              onClick={onOpenEmtihanak}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>عالج الأخطاء في امتحانك الآن</span>
            </button>
          </div>

          {loading ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">جاري تحليل نتائجك وبناء الرادار...</p>
          ) : radar.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              لا توجد نقاط ضعف مسجلة حتى الآن — ابدأ بحل الاختبارات وتحديات الـ 60 ثانية لتغذية الرادار.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {radar.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1120] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-indigo-500">{item.subject}</span>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{item.lesson_name}</h3>
                    </div>
                    <span
                      className={`text-xs font-bold inline-flex items-center gap-1 ${
                        item.severity === 'critical'
                          ? 'text-rose-500'
                          : item.severity === 'moderate'
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                      }`}
                    >
                      {item.severity === 'critical' ? (
                        <>
                          <ShieldAlert className="w-3.5 h-3.5" /> تدخل عاجل
                        </>
                      ) : item.severity === 'moderate' ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" /> يحتاج تثبيت
                        </>
                      ) : (
                        <>
                          <Activity className="w-3.5 h-3.5" /> مستوى قوي
                        </>
                      )}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        أخطاء نشطة: {item.mistakes_count} · متقن: {item.mastered_count}
                      </span>
                      <strong className="text-slate-900 dark:text-white">{item.mastery_pct}% إتقان</strong>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${
                          item.severity === 'critical'
                            ? 'bg-rose-500'
                            : item.severity === 'moderate'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${item.mastery_pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
