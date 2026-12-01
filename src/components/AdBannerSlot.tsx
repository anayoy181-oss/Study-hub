import React, { useEffect, useRef } from 'react';
import { Crown, ExternalLink } from 'lucide-react';
import { AdSettings, UserProfile } from '../types';
import { apiFetch } from '../utils/api';

interface AdBannerSlotProps {
  user: UserProfile;
  ads: AdSettings | null;
  onUpgradeVip: () => void;
}

export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({ user, ads, onUpgradeVip }) => {
  const trackedRef = useRef(false);

  const isVip = Boolean(user.is_premium);
  const shouldShow = !isVip && ads && ads.ads_enabled && ads.placement !== 'disabled';

  useEffect(() => {
    if (shouldShow && !trackedRef.current) {
      trackedRef.current = true;
      apiFetch('/ads/track', {
        method: 'POST',
        body: JSON.stringify({ type: 'impression' }),
      }).catch(() => {});
    }
  }, [shouldShow]);

  if (!shouldShow || !ads) return null;

  const handleTrackClick = () => {
    apiFetch('/ads/track', {
      method: 'POST',
      body: JSON.stringify({ type: 'click' }),
    }).catch(() => {});
  };

  return (
    <div className="sh-card p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        {ads.sponsor_banner_url && (
          <img
            src={ads.sponsor_banner_url}
            alt={ads.banner_title}
            referrerPolicy="no-referrer"
            className="w-16 h-12 rounded-xl object-cover border border-[var(--sh-border)] shrink-0"
          />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--sh-muted)]">
            <span>إعلان برعاية</span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--sh-text)] font-bold truncate">{ads.banner_title}</span>
          </div>
          <p className="text-xs text-[var(--sh-muted)] mt-1 line-clamp-2">{ads.banner_subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
        {ads.sponsor_link ? (
          <a
            href={ads.sponsor_link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleTrackClick}
            className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            <span>{ads.banner_cta || 'عرض التفاصيل'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : (
          <button
            type="button"
            onClick={handleTrackClick}
            className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <span>{ads.banner_cta || 'عرض التفاصيل'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onUpgradeVip}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#6D28D9]/30 bg-[#6D28D9]/10 text-[#6D28D9] dark:text-[#A3E635] text-xs font-bold cursor-pointer hover:bg-[#6D28D9] hover:text-white transition whitespace-nowrap"
        >
          <Crown className="w-3.5 h-3.5" />
          <span>إخفاء الإعلانات</span>
        </button>
      </div>
    </div>
  );
};
