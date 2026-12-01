import React from 'react';

interface StudyHubLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Bespoke 3D Isometric Prism Vector Emblem & Geometric "StudyHub" Wordmark
 * Strictly English "StudyHub" only.
 */
export const StudyHubLogo: React.FC<StudyHubLogoProps> = ({ size = 'md', className = '' }) => {
  const iconDim = size === 'sm' ? 32 : size === 'lg' ? 46 : 38;
  const textCls =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : 'text-lg sm:text-xl';

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none logo-shimmer-track rounded-xl px-1 py-0.5 ${className}`}
    >
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_10px_rgba(79,70,229,0.4)]"
      >
        <defs>
          <linearGradient id="sh_prism_top" x1="8" y1="6" x2="40" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="55%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id="sh_prism_left" x1="8" y1="16" x2="24" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4338CA" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="sh_prism_right" x1="24" y1="22" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id="sh_rim" x1="24" y1="6" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Isometric Outer Cube Faces */}
        <path d="M24 5L41 14.5L24 24L7 14.5L24 5Z" fill="url(#sh_prism_top)" />
        <path d="M7 14.5L24 24V43L7 33.5V14.5Z" fill="url(#sh_prism_left)" />
        <path d="M41 14.5L24 24V43L41 33.5V14.5Z" fill="url(#sh_prism_right)" />

        {/* Specular Top Rim & Graduation Cap Motif */}
        <path d="M24 6.4L38.6 14.5L24 22.6L9.4 14.5L24 6.4Z" stroke="url(#sh_rim)" strokeWidth="1.2" />
        <circle cx="24" cy="14.5" r="2.8" fill="#F59E0B" />
        <path d="M35.5 17.5V27.5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="35.5" cy="28.5" r="2" fill="#F59E0B" />
      </svg>

      <span className={`font-display font-black tracking-tight ${textCls} text-[#0F172A] dark:text-white`}>
        Study<span className="bg-gradient-to-r from-[#4F46E5] via-[#06B6D4] to-[#10B981] bg-clip-text text-transparent">Hub</span>
      </span>
    </span>
  );
};
