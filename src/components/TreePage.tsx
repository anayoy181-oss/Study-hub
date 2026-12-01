import React, { useState } from 'react';
import {
  Droplets, Trees, Share2, Download, MessageCircle, Coins, Gift, CheckCircle2, Skull, Users,
} from 'lucide-react';
import { UserProfile } from '../types';
import { FocusTree3D, getTreeStage } from './three/FocusTree3D';
import { AvatarBadge } from './three/Avatar3D';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface TreePageProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onWatchRewardedAd: (reward: 'water' | 'coins') => void;
  onSharedToGroup: () => void;
}

export const TreePage: React.FC<TreePageProps> = ({
  user,
  onUserUpdate,
  onWatchRewardedAd,
  onSharedToGroup,
}) => {
  const [waterTrigger, setWaterTrigger] = useState(0);
  const [notice, setNotice] = useState('');
  const [sharing, setSharing] = useState(false);

  const isPremium = Boolean(user.is_premium);
  const targetSec = user.study_mode === 'nocam_5h' ? 18000 : 7200;
  const targetHoursLabel = user.study_mode === 'nocam_5h' ? '5.00' : '2.00';
  const pct = Math.min(100, Math.round((user.current_tree_seconds / targetSec) * 100));
  const stage = getTreeStage(pct);

  const handleWater = async () => {
    playSoftClick();
    setNotice('');
    try {
      const res = await apiFetch('/tree/water', { method: 'POST' });
      setWaterTrigger((w) => w + 1);
      onUserUpdate(res.user);
      playChime(Boolean(res.examReady));
      setNotice(
        res.examReady
          ? 'وصلت 100%! ادخل صفحة المذاكرة واجتز امتحان الشجرة لاستلامها!'
          : 'تم سقي الشجرة (+15 دقيقة نمو)!'
      );
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const handleBuyWater = async (pack: 'bottle' | 'jerrycan' | 'golden') => {
    playSoftClick();
    try {
      const res = await apiFetch('/tree/buy-water', {
        method: 'POST',
        body: JSON.stringify({ pack }),
      });
      onUserUpdate(res.user);
      playChime(false);
      setNotice('تم شراء المياه بنجاح!');
    } catch (err: any) {
      setNotice(err.message);
    }
  };

  const handleShareWhatsApp = () => {
    const text = `أنا ${user.name.split(' ')[0]} على منصة يلا نذاكر — خلصت ${user.trees_completed} شجرة وسلسلة التزام ${user.streak_days} يوم! جرب تذاكر معايا بكود الدعوة: ${user.referral_code}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleShareToGroup = async () => {
    playSoftClick();
    setSharing(true);
    try {
      await apiFetch('/community/message', {
        method: 'POST',
        body: JSON.stringify({
          message: `عاش يا أبطال! خلصت ${user.trees_completed} شجرة وسلسلة ${user.streak_days} يوم — مين هيكمل تركيزه النهاردة؟`,
          shared_tree_stage: stage,
        }),
      });
      playChime(false);
      onSharedToGroup();
      setNotice('تم نشر تقدمك في الجروب العام!');
    } finally {
      setSharing(false);
    }
  };

  const handleDownloadShareCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0, 0, 900, 900);
    ctx.fillStyle = '#FFF8E7';
    ctx.beginPath();
    ctx.roundRect(60, 60, 780, 780, 40);
    ctx.fill();

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 46px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('يلا نذاكر — غابتي', 450, 160);

    ctx.fillStyle = '#6ED95B';
    ctx.font = 'bold 120px Cairo, sans-serif';
    ctx.fillText(`${user.trees_completed}`, 450, 360);

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 34px Cairo, sans-serif';
    ctx.fillText('شجرة مكتملة بالتركيز الحقيقي', 450, 430);
    ctx.fillText(`${user.name}`, 450, 520);
    ctx.fillStyle = '#444444';
    ctx.font = '28px Cairo, sans-serif';
    ctx.fillText(`سلسلة الالتزام: ${user.streak_days} يوم · المرحلة: ${stage} (${pct}%)`, 450, 590);
    ctx.fillText(`كود الدعوة: ${user.referral_code}`, 450, 720);

    const link = document.createElement('a');
    link.download = `yalla-nzaker-tree-${user.trees_completed}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const treesKilled = user.trees_killed ?? 0;

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3.5 rounded-2xl bg-[#FFC91F] text-xs sm:text-sm font-extrabold text-[#111111] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#FF2E4D] shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Forest Real-World Group Planting Banner */}
      <div className="yn-hero-blue p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#6ED95B] text-[#111111] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#FFFFFF]">غابة يلا نذاكر الجماعية</h2>
            <p className="text-xs text-[#FFFFFF]/90">
              كل شجرة مكتملة بتركيزك الحقيقي بتتضاف لغابتك وللغابة الجماعية، وتقدر تشاركها مع شلتك!
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-extrabold">
          <span className="px-3 py-2 rounded-xl bg-[#6ED95B] text-[#111111] tabular-nums">
            أشجار حية: {user.trees_completed}
          </span>
          <span className="px-3 py-2 rounded-xl bg-[#FF2E4D] text-[#FFFFFF] tabular-nums">
            أشجار ميتة: {treesKilled}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 yn-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AvatarBadge config={user.avatar} size={46} isPremium={isPremium} />
              <div>
                <h2 className="text-xl font-extrabold text-[#111111]">
                  شجرتي الحالية: {stage} {isPremium ? '👑' : ''}
                </h2>
                <p className="text-xs text-[#444444]">
                  إجمالي الأشجار المكتملة: <span className="tabular-nums font-extrabold text-[#2EA5E8]">{user.trees_completed} شجرة</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleWater}
              className="px-4 py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Droplets className="w-4 h-4 text-[#2EA5E8]" />
              <span>اسقِ الآن ({user.water_drops})</span>
            </button>
          </div>

          <FocusTree3D progressPercent={pct} waterTrigger={waterTrigger} isPremium={isPremium} heightClass="h-80" />

          <div>
            <div className="flex items-center justify-between text-xs tabular-nums font-extrabold mb-1.5 text-[#111111]">
              <span>نمو الشجرة: {pct}%</span>
              <span>{(user.current_tree_seconds / 3600).toFixed(2)} / {targetHoursLabel} ساعة</span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#FFF2D1] overflow-hidden">
              <div className={`h-full transition-all ${isPremium ? 'bg-[#FFC91F]' : 'bg-[#6ED95B]'}`} style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="pt-2 border-t border-[#111111]/10 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={sharing}
              onClick={handleShareToGroup}
              className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl yn-btn-blue text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>مشاركة في الجروب العام</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 text-xs font-extrabold flex items-center justify-center gap-1.5 hover:border-[#2EA5E8] cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#2EA5E8]" />
              <span>واتساب / سناب شات</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadShareCard}
              className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl yn-btn-red text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تحميل صورة لإنستجرام</span>
            </button>
          </div>
        </div>

        {/* Right Side: Full Forest Gallery + Dead Trees + Water Shop */}
        <div className="lg:col-span-5 space-y-6">
          <div className="yn-card-blue p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#111111]">معرض الغابة الكامل</h3>
              <span className="text-xs tabular-nums font-extrabold text-[#2EA5E8]">
                {user.trees_completed} مزدهرة · {treesKilled} ذابلة
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2.5">
              {Array.from({ length: Math.min(20, Math.max(5, user.trees_completed + treesKilled)) }).map((_, idx) => {
                const isAlive = idx < user.trees_completed;
                const isDead = idx >= user.trees_completed && idx < user.trees_completed + treesKilled;
                return (
                  <div
                    key={idx}
                    className={`aspect-square rounded-2xl flex flex-col items-center justify-center border ${
                      isAlive
                        ? isPremium
                          ? 'bg-[#FFF4CC] border-[#FFC91F] text-[#111111]'
                          : 'bg-[#6ED95B]/25 border-[#6ED95B] text-[#111111]'
                        : isDead
                        ? 'bg-[#FF2E4D]/10 border-[#FF2E4D] text-[#FF2E4D]'
                        : 'bg-[#FFF8E7] border-dashed border-[#111111]/15 text-[#444444]/40'
                    }`}
                  >
                    {isDead ? (
                      <Skull className="w-5 h-5 text-[#FF2E4D]" />
                    ) : (
                      <Trees className={`w-6 h-6 ${isAlive ? (isPremium ? 'text-[#FFC91F]' : 'text-[#6ED95B]') : ''}`} />
                    )}
                    <span className="text-[10px] tabular-nums font-extrabold mt-1">
                      {isDead ? 'ماتت' : `#${idx + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="yn-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#111111]">متجر مياه الشجرة</h3>
              <span className="px-2.5 py-1 rounded-xl bg-[#FFC91F] text-xs tabular-nums font-extrabold text-[#111111] flex items-center gap-1">
                <Coins className="w-4 h-4 text-[#FF2E4D]" /> {user.coins} نقطة
              </span>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => handleBuyWater('bottle')}
                className="w-full p-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 flex items-center justify-between hover:border-[#2EA5E8] cursor-pointer"
              >
                <span className="text-sm font-extrabold">زجاجة مياه (+1 قطرة)</span>
                <span className="text-xs tabular-nums font-extrabold text-[#2EA5E8]">20 نقطة</span>
              </button>
              <button
                type="button"
                onClick={() => handleBuyWater('jerrycan')}
                className="w-full p-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 flex items-center justify-between hover:border-[#2EA5E8] cursor-pointer"
              >
                <span className="text-sm font-extrabold">جركن تركيز (+3 قطرات)</span>
                <span className="text-xs tabular-nums font-extrabold text-[#2EA5E8]">50 نقطة</span>
              </button>
              <button
                type="button"
                onClick={() => handleBuyWater('golden')}
                className="w-full p-3 rounded-xl bg-[#FFF8E7] border border-[#111111]/15 flex items-center justify-between hover:border-[#2EA5E8] cursor-pointer"
              >
                <span className="text-sm font-extrabold">إكسير ذهبي (+7 قطرات)</span>
                <span className="text-xs tabular-nums font-extrabold text-[#2EA5E8]">100 نقطة</span>
              </button>
              {!isPremium && (
                <button
                  type="button"
                  onClick={() => onWatchRewardedAd('water')}
                  className="w-full p-3 rounded-xl yn-btn-yellow flex items-center justify-between cursor-pointer"
                >
                  <span className="text-sm font-extrabold flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#FF2E4D]" /> شاهد إعلان هدية (+2 مياه)
                  </span>
                  <span className="text-xs font-extrabold">مجاناً</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
