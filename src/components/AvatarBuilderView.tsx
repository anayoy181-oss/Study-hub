import React, { useState } from 'react';
import { Sparkles, Check, Lock, Gift, Coins, Crown } from 'lucide-react';
import { AvatarConfig, AvatarState, UserProfile } from '../types';
import { Avatar3D } from './three/Avatar3D';
import { apiFetch } from '../utils/api';
import { playChime, playSoftClick } from '../utils/sound';

interface AvatarBuilderViewProps {
  user: UserProfile;
  onUserUpdate: (u: UserProfile) => void;
  onWatchRewardedAd: (reward: 'outfit') => void;
  onOpenPremium?: () => void;
}

const SKIN_COLORS = ['#f6d5be', '#e0a986', '#c68652', '#8d5524', '#5c381c'];
const HAIR_COLORS = ['#1b1817', '#4a3222', '#8b5a2b', '#c68b3e', '#2f3e46'];

const TOP_ITEMS = [
  { id: 'tee_cream', label: 'تيشيرت بيج', cost: 0 },
  { id: 'tee_sage', label: 'تيشيرت أزرق فاتح', cost: 0 },
  { id: 'hoodie_forest', label: 'هودي سماوي', cost: 0 },
  { id: 'hoodie_orange', label: 'هودي أصفر', cost: 60 },
  { id: 'sweater_knit', label: 'بلوفر أحمر', cost: 80 },
  { id: 'varsity_pro', label: 'جاكيت التحدي', cost: 120 },
] as const;

const HAT_ITEMS = [
  { id: 'none', label: 'بدون', cost: 0 },
  { id: 'cap_forest', label: 'كاب سماوي', cost: 0 },
  { id: 'beanie_orange', label: 'أيس كاب أصفر', cost: 50 },
  { id: 'bucket_cream', label: 'باكت هات بيج', cost: 70 },
] as const;

const ACCESSORY_ITEMS = [
  { id: 'none', label: 'بدون', cost: 0 },
  { id: 'backpack_leather', label: 'شنطة مدرسة', cost: 0 },
  { id: 'smart_watch', label: 'ساعة ذكية', cost: 90 },
  { id: 'headband', label: 'هيد باند أحمر', cost: 45 },
] as const;

export const AvatarBuilderView: React.FC<AvatarBuilderViewProps> = ({
  user,
  onUserUpdate,
  onWatchRewardedAd,
  onOpenPremium,
}) => {
  const isPremium = Boolean(user.is_premium);
  const [draft, setDraft] = useState<AvatarConfig>(user.avatar);
  const [previewState, setPreviewState] = useState<AvatarState>('idle');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const saveAvatar = async (next: AvatarConfig, unlockItemId?: string, unlockCost?: number) => {
    setSaving(true);
    setNotice('');
    try {
      const res = await apiFetch('/avatar', {
        method: 'PUT',
        body: JSON.stringify({ avatar: next, unlockItemId, unlockCost }),
      });
      onUserUpdate(res.user);
      setDraft(res.user.avatar);
      playChime(false);
      setNotice('تم تحديث الأفاتار في المنصة كلها فوراً!');
    } catch (err: any) {
      setNotice(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEquip = (key: keyof AvatarConfig, id: string, cost: number) => {
    playSoftClick();
    const isUnlocked = isPremium || cost === 0 || user.unlocked_items.includes(id);
    const next = { ...draft, [key]: id } as AvatarConfig;
    setDraft(next);
    if (isUnlocked) {
      saveAvatar(next);
    } else {
      saveAvatar(next, id, cost);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 3D Avatar Preview & Live States */}
        <div className="lg:col-span-5 yn-card-blue p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#0F2B46]">الأفاتار 3D الخاص بيك</h2>
              <p className="text-xs text-[#536475]">بيظهر في الجروب والترتيب والمزرعة فوراً</p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#FEF3C7] text-xs tabular-nums font-extrabold text-[#182534] flex items-center gap-1">
              <Coins className="w-4 h-4 text-[#DC2626]" /> {user.coins} نقطة
            </span>
          </div>

          <Avatar3D config={draft} state={previewState} heightClass="h-80" />

          <div className="grid grid-cols-4 gap-2">
            {([
              { id: 'idle', label: 'عادي' },
              { id: 'focusing', label: 'بيركز' },
              { id: 'celebrating', label: 'بيحتفل' },
              { id: 'sleeping', label: 'نايم' },
            ] as const).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setPreviewState(st.id)}
                className={`py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  previewState === st.id ? 'yn-btn-blue' : 'bg-[#FFFDF8] text-[#536475]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {!isPremium ? (
            <>
              <button
                type="button"
                onClick={() => onWatchRewardedAd('outfit')}
                className="w-full py-2.5 rounded-xl yn-btn-yellow text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Gift className="w-4 h-4 text-[#DC2626]" />
                <span>شاهد إعلان وافتح لبس بريميوم مجاناً</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenPremium?.()}
                className="w-full py-2.5 rounded-xl yn-btn-red text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>اشترك بريميوم لفتح الدولاب كله مجاناً (300 ج.م)</span>
              </button>
            </>
          ) : (
            <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#FACC15] text-xs font-extrabold text-[#182534] flex items-center justify-center gap-1.5">
              <Crown className="w-4 h-4 text-[#DC2626]" />
              <span>دولاب الملابس والإكسسوارات مفتوح مجاناً بالكامل (بريميوم)</span>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#FACC15] text-xs font-bold text-[#182534]">
              {notice}
            </div>
          )}
        </div>

        {/* Customization Controls */}
        <div className="lg:col-span-7 yn-card p-6 space-y-5">
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold">ملامح الوجه والشعر</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#536475] mb-1.5">لون البشرة</label>
                <div className="flex gap-2">
                  {SKIN_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraft({ ...draft, skinColor: c })}
                      className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                        draft.skinColor === c ? 'border-[#0F2B46] scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#536475] mb-1.5">لون الشعر</label>
                <div className="flex gap-2">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraft({ ...draft, hairColor: c })}
                      className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                        draft.hairColor === c ? 'border-[#DC2626] scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#536475] mb-1">شكل الوجه</label>
                <select
                  value={draft.faceShape}
                  onChange={(e) => setDraft({ ...draft, faceShape: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE6] border border-[#0F2B46]/15 text-xs font-bold"
                >
                  <option value="oval">بيضاوي</option>
                  <option value="square">مربع</option>
                  <option value="round">دائري</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#536475] mb-1">الشعر / الحجاب</label>
                <select
                  value={draft.hairStyle}
                  onChange={(e) => setDraft({ ...draft, hairStyle: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE6] border border-[#0F2B46]/15 text-xs font-bold"
                >
                  <option value="short_fade">قصير مودرن</option>
                  <option value="curly">كيرلي</option>
                  <option value="spiky">سبايكي</option>
                  <option value="long_wave">طويل ويفي</option>
                  <option value="bob">بوب</option>
                  <option value="bun">كحكة</option>
                  <option value="hijab">حجاب</option>
                  <option value="bald">بدون شعر</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#536475] mb-1">النظارة</label>
                <select
                  value={draft.glasses}
                  onChange={(e) => setDraft({ ...draft, glasses: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE6] border border-[#0F2B46]/15 text-xs font-bold"
                >
                  <option value="none">بدون</option>
                  <option value="wayfarer">كلاسيك سودا</option>
                  <option value="round_gold">دائرية دهبي</option>
                  <option value="rimmed">إطار رفيع</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#536475] mb-1">الدقن</label>
                <select
                  value={draft.beard}
                  onChange={(e) => setDraft({ ...draft, beard: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE6] border border-[#0F2B46]/15 text-xs font-bold"
                >
                  <option value="none">بدون</option>
                  <option value="stubble">خفيفة</option>
                  <option value="trimmed">متهذبة</option>
                  <option value="full">كاملة</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveAvatar(draft)}
              className="px-5 py-2.5 rounded-xl yn-btn-blue text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ الملامح'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-[#0F2B46]/10 space-y-4">
            <h3 className="text-lg font-extrabold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#DC2626]" />
              <span>دولاب الملابس والإكسسوارات</span>
            </h3>

            <div>
              <p className="text-xs font-bold text-[#536475] mb-2">التيشيرتات والهوديز</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TOP_ITEMS.map((item) => {
                  const unlocked = isPremium || item.cost === 0 || user.unlocked_items.includes(item.id);
                  const active = draft.top === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleEquip('top', item.id, item.cost)}
                      className={`p-2.5 rounded-xl border text-right text-xs font-bold flex items-center justify-between cursor-pointer ${
                        active
                          ? 'yn-btn-blue border-[#5EB3EA]'
                          : 'bg-[#F5EFE6] border-[#0F2B46]/15'
                      }`}
                    >
                      <span>{item.label}</span>
                      {!unlocked && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] tabular-nums text-[#DC2626]">
                          <Lock className="w-3 h-3" /> {item.cost}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold text-[#536475] mb-2">القبعات</p>
                <div className="grid grid-cols-2 gap-2">
                  {HAT_ITEMS.map((item) => {
                    const unlocked = isPremium || item.cost === 0 || user.unlocked_items.includes(item.id);
                    const active = draft.hat === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleEquip('hat', item.id, item.cost)}
                        className={`p-2 rounded-xl border text-right text-xs font-bold flex items-center justify-between cursor-pointer ${
                          active ? 'yn-btn-blue border-[#5EB3EA]' : 'bg-[#F5EFE6] border-[#0F2B46]/15'
                        }`}
                      >
                        <span>{item.label}</span>
                        {!unlocked && <span className="text-[11px] tabular-nums text-[#DC2626]">{item.cost}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#536475] mb-2">الإكسسوارات</p>
                <div className="grid grid-cols-2 gap-2">
                  {ACCESSORY_ITEMS.map((item) => {
                    const unlocked = isPremium || item.cost === 0 || user.unlocked_items.includes(item.id);
                    const active = draft.accessory === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleEquip('accessory', item.id, item.cost)}
                        className={`p-2 rounded-xl border text-right text-xs font-bold flex items-center justify-between cursor-pointer ${
                          active ? 'yn-btn-blue border-[#5EB3EA]' : 'bg-[#F5EFE6] border-[#0F2B46]/15'
                        }`}
                      >
                        <span>{item.label}</span>
                        {!unlocked && <span className="text-[11px] tabular-nums text-[#DC2626]">{item.cost}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
