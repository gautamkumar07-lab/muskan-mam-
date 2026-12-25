import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { BirthdayPhoto } from '../types/birthday';
import { CroppedPhoto } from './CroppedPhoto';

interface GiftRevealPhotoProps {
  photo: BirthdayPhoto;
  recipientName: string;
  onClick: () => void;
}

/**
 * Hero portrait that rises straight out of the opened 3D gift box during Scene 2
 * on both mobile and desktop, then continuously floats with smooth 3D tilt & glow.
 */
export function GiftRevealPhoto({ photo, recipientName, onClick }: GiftRevealPhotoProps) {
  const wrapRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      {
        y: 150,
        scale: 0.24,
        rotateY: -26,
        rotateZ: -8,
        opacity: 0,
      },
      {
        y: 0,
        scale: 1,
        rotateY: 0,
        rotateZ: 0,
        opacity: 1,
        duration: 1.15,
        delay: 0.42,
        ease: 'back.out(1.45)',
      },
    );
  }, [photo.id]);

  return (
    <div className="perspective-stage pointer-events-none flex flex-1 items-center justify-center py-2">
      <button
        ref={wrapRef}
        type="button"
        onClick={onClick}
        aria-label={`View birthday photo of ${recipientName}`}
        className="pointer-events-auto group relative cursor-pointer focus:z-30"
      >
        <div
          className="photo-card-glow relative h-[clamp(220px,36vh,340px)] w-[clamp(168px,27vh,256px)] overflow-hidden rounded-[18px] border-2 border-[#f5c86b]/75 bg-[#120620] shadow-[0_24px_60px_-10px_rgba(0,0,0,0.85),0_0_48px_rgba(245,200,107,0.42)] transition-transform duration-300 group-hover:scale-105"
          style={{
            animation: `floatPhoto${photo.variant} 6s ease-in-out infinite`,
          }}
        >
          <CroppedPhoto photo={photo} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07030d]/92 via-[#07030d]/45 to-transparent px-3 pt-10 pb-3 text-center">
            <p className="font-display text-lg font-semibold text-[#faf5ff]">
              {recipientName}{' '}
              <span className="emoji-color" aria-hidden="true">❤️</span>
            </p>
            <p className="text-[11px] text-[#f5c86b]/90">Tap to view fullscreen</p>
          </div>
        </div>
      </button>
    </div>
  );
}
