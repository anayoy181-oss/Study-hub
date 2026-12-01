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
        className="shrink-0 drop-shadow-[0_4px_10px_rgba(109,40,217,0.4)]"
      >
        <defs>
          <linearGradient id="sh_prism_top" x1="8" y1="6" x2="40" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="55%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#A3E635" />
          </linearGradient>
          <linearGradient id="sh_prism_left" x1="8" y1="16" x2="24" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5B21B6" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="sh_prism_right" x1="24" y1="22" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#84CC16" />
            <stop offset="100%" stopColor="#4D7C0F" />
          </linearGradient>
          <linearGradient id="sh_rim" x1="24" y1="6" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F3FF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F5F3FF" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Isometric Outer Cube Faces */}
        <path d="M24 5L41 14.5L24 24L7 14.5L24 5Z" fill="url(#sh_prism_top)" />
        <path d="M7 14.5L24 24V43L7 33.5V14.5Z" fill="url(#sh_prism_left)" />
        <path d="M41 14.5L24 24V43L41 33.5V14.5Z" fill="url(#sh_prism_right)" />

        {/* Specular Top Rim & Graduation Cap Motif */}
        <path d="M24 6.4L38.6 14.5L24 22.6L9.4 14.5L24 6.4Z" stroke="url(#sh_rim)" strokeWidth="1.2" />
        <circle cx="24" cy="14.5" r="2.8" fill="#A3E635" />
        <path d="M35.5 17.5V27.5" stroke="#A3E635" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="35.5" cy="28.5" r="2" fill="#A3E635" />
      </svg>

      <span className={`font-display font-black tracking-tight ${textCls} text-[#1A1625] dark:text-[#F5F3FF]`}>
        Study<span className="bg-gradient-to-r from-[#6D28D9] via-[#8B5CF6] to-[#A3E635] bg-clip-text text-transparent">Hub</span>
      </span>
    </span>
  );
};
