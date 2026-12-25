import { useState } from 'react';
import { BirthdayPhoto } from '../types/birthday';

interface CroppedPhotoProps {
  photo: BirthdayPhoto;
  className?: string;
}

function PlaceholderArt({ photo }: { photo: BirthdayPhoto }) {
  const theme = photo.artTheme ?? 'twilight';

  const palettes: Record<string, { bg: string; glow1: string; glow2: string; stroke: string }> = {
    lanterns: {
      bg: 'radial-gradient(circle at 30% 20%, #3b175c 0%, #160727 55%, #090312 100%)',
      glow1: '#f5c86b',
      glow2: '#ff5c93',
      stroke: 'rgba(245,200,107,0.45)',
    },
    blossom: {
      bg: 'radial-gradient(circle at 70% 25%, #591844 0%, #1e0826 55%, #0a0312 100%)',
      glow1: '#ffa8c8',
      glow2: '#c084fc',
      stroke: 'rgba(255,168,200,0.45)',
    },
    stardust: {
      bg: 'radial-gradient(circle at 50% 35%, #2b1663 0%, #110626 58%, #07030d 100%)',
      glow1: '#d8b4fe',
      glow2: '#f5c86b',
      stroke: 'rgba(216,180,254,0.45)',
    },
    twilight: {
      bg: 'radial-gradient(circle at 25% 75%, #4a154b 0%, #19092b 50%, #07030d 100%)',
      glow1: '#ff5c93',
      glow2: '#f5c86b',
      stroke: 'rgba(255,92,147,0.45)',
    },
  };

  const p = palettes[theme];

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4 text-center"
      style={{ background: p.bg }}
    >
      <svg
        viewBox="0 0 240 300"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`orb-${photo.id}-a`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.glow1} stopOpacity="0.6" />
            <stop offset="100%" stopColor={p.glow1} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`orb-${photo.id}-b`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.glow2} stopOpacity="0.45" />
            <stop offset="100%" stopColor={p.glow2} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="66" cy="84" r="76" fill={`url(#orb-${photo.id}-a)`} />
        <circle cx="182" cy="196" r="90" fill={`url(#orb-${photo.id}-b)`} />
        {/* Delicate celestial frame line */}
        <rect
          x="18"
          y="18"
          width="204"
          height="264"
          rx="10"
          fill="none"
          stroke={p.stroke}
          strokeWidth="0.9"
          strokeDasharray="4 4"
        />
        {/* Starlight lines */}
        <path
          d="M120 76 L124 94 L142 98 L124 102 L120 120 L116 102 L98 98 L116 94 Z"
          fill={p.glow1}
          opacity="0.88"
        />
        <circle cx="82" cy="64" r="2.2" fill="#fff4d6" opacity="0.8" />
        <circle cx="164" cy="78" r="1.8" fill="#ffa8c8" opacity="0.75" />
        <circle cx="72" cy="212" r="2.0" fill="#f5c86b" opacity="0.7" />
        <circle cx="174" cy="142" r="1.6" fill="#e9d5ff" opacity="0.8" />
        <path
          d="M120 176 C96 156 96 138 110 138 C116 138 120 144 120 147 C120 144 124 138 130 138 C144 138 144 156 120 176 Z"
          fill="none"
          stroke={p.glow1}
          strokeWidth="1.2"
          opacity="0.75"
        />
      </svg>

      <div className="relative z-10 mt-14 px-2">
        <p className="font-display text-xl font-semibold tracking-wide text-[#faf5ff]">
          {photo.title}
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#f5c86b]/85">
          Tap to preview or replace with your photo
        </p>
      </div>
    </div>
  );
}

/**
 * Renders a photo with clean CSS side-bar cropping (for attached screenshots)
 * and a rich celestial fallback canvas when empty or if an image fails to load.
 */
export function CroppedPhoto({ photo, className = '' }: CroppedPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (!photo.src || photo.isPlaceholderArt || failed) {
    return (
      <div className={`relative h-full w-full overflow-hidden ${className}`}>
        <PlaceholderArt photo={photo} />
      </div>
    );
  }

  // Original attached screenshot has blurred side bars on outer ~17% left and ~19% right;
  // with object-cover on portrait cards (~71% width already visible), a gentle 1.24x scale
  // trims out the blurred edges while preserving the full portrait and fairy lights.
  const baseScale = photo.cropSideBars ? 1.24 : 1;
  const totalScale = baseScale * (photo.zoom ?? 1);

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#120620] ${className}`}>
      <img
        src={photo.src}
        alt={photo.title}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 ease-out"
        style={{
          objectPosition: photo.objectPosition ?? '50% 40%',
          transform: `scale(${totalScale})`,
          transformOrigin: photo.objectPosition ?? '50% 40%',
          filter: photo.filter ?? 'none',
        }}
      />
    </div>
  );
}
