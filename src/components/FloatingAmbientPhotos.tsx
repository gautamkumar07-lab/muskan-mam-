import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { BirthdayPhoto, SceneId } from '../types/birthday';
import { CroppedPhoto } from './CroppedPhoto';

interface FloatingAmbientPhotosProps {
  photos: BirthdayPhoto[];
  sceneId: SceneId;
  onSelectPhoto: (index: number) => void;
}

const POSITIONS_BY_SCENE: Partial<
  Record<
    SceneId,
    { left?: string; right?: string; top: string; width: string; height: string; rot: number }[]
  >
> = {
  reveal: [
    { left: '4%', top: '20%', width: 'clamp(110px, 12vw, 168px)', height: 'clamp(146px, 16vw, 224px)', rot: -9 },
    { right: '4%', top: '22%', width: 'clamp(110px, 12vw, 168px)', height: 'clamp(146px, 16vw, 224px)', rot: 8 },
    { left: '8%', top: '54%', width: 'clamp(96px, 10vw, 144px)', height: 'clamp(128px, 13.5vw, 192px)', rot: 6 },
    { right: '8%', top: '56%', width: 'clamp(96px, 10vw, 144px)', height: 'clamp(128px, 13.5vw, 192px)', rot: -7 },
  ],
  letter: [
    { left: '3%', top: '24%', width: 'clamp(108px, 11vw, 156px)', height: 'clamp(144px, 14.5vw, 206px)', rot: -8 },
    { right: '3%', top: '28%', width: 'clamp(108px, 11vw, 156px)', height: 'clamp(144px, 14.5vw, 206px)', rot: 7 },
    { left: '6%', top: '58%', width: 'clamp(92px, 9.5vw, 132px)', height: 'clamp(122px, 12.5vw, 174px)', rot: 5 },
    { right: '6%', top: '60%', width: 'clamp(92px, 9.5vw, 132px)', height: 'clamp(122px, 12.5vw, 174px)', rot: -6 },
  ],
  finale: [
    { left: '4%', top: '18%', width: 'clamp(104px, 11vw, 162px)', height: 'clamp(138px, 14.5vw, 214px)', rot: -10 },
    { right: '4%', top: '20%', width: 'clamp(104px, 11vw, 162px)', height: 'clamp(138px, 14.5vw, 214px)', rot: 9 },
    { left: '12%', top: '56%', width: 'clamp(94px, 10vw, 144px)', height: 'clamp(126px, 13.5vw, 192px)', rot: 6 },
    { right: '11%', top: '54%', width: 'clamp(94px, 10vw, 144px)', height: 'clamp(126px, 13.5vw, 192px)', rot: -8 },
    { left: '26%', top: '16%', width: 'clamp(82px, 8.5vw, 124px)', height: 'clamp(110px, 11.5vw, 164px)', rot: 5 },
    { right: '25%', top: '16%', width: 'clamp(82px, 8.5vw, 124px)', height: 'clamp(110px, 11.5vw, 164px)', rot: -5 },
  ],
};

/**
 * Continuously moving, tilting, glowing ambient memory cards that fly into
 * Reveal, Letter, and Finale scenes so every photo moment feels alive.
 */
export function FloatingAmbientPhotos({ photos, sceneId, onSelectPhoto }: FloatingAmbientPhotosProps) {
  const slots = POSITIONS_BY_SCENE[sceneId];
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!slots) return;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const isLeft = slots[i]?.left !== undefined;
      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        {
          x: isLeft ? -160 : 160,
          y: 60,
          scale: 0.65,
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 1.0,
          delay: 0.25 + i * 0.14,
          ease: 'power3.out',
        },
      );
    });
  }, [sceneId, slots]);

  if (!slots || photos.length === 0) return null;

  return (
    <div className="perspective-stage pointer-events-none fixed inset-0 z-10 hidden md:block">
      {slots.map((slot, idx) => {
        const photoIdx = idx % photos.length;
        const photo = photos[photoIdx];
        return (
          <button
            key={`${sceneId}-${photo.id}-${idx}`}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            type="button"
            onClick={() => onSelectPhoto(photoIdx)}
            aria-label={`Open memory: ${photo.title}`}
            className="pointer-events-auto group absolute cursor-pointer"
            style={{
              left: slot.left,
              right: slot.right,
              top: slot.top,
              width: slot.width,
              height: slot.height,
            }}
          >
            <div
              className="photo-card-glow relative h-full w-full overflow-hidden rounded-[13px] border border-[#f5c86b]/45 bg-[#120620] transition-transform duration-300 group-hover:scale-110"
              style={{
                transform: `rotate(${slot.rot}deg)`,
                animation: `floatPhoto${photo.variant} ${photo.speed}s ease-in-out ${photo.delay}s infinite`,
              }}
            >
              <CroppedPhoto photo={photo} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07030d]/85 to-transparent px-2.5 pt-6 pb-2 text-left">
                <p className="font-display truncate text-xs font-semibold text-[#faf5ff]">
                  {photo.title}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
