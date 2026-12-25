import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import { BirthdayPhoto } from '../types/birthday';
import { CroppedPhoto } from './CroppedPhoto';

interface LightboxModalProps {
  photos: BirthdayPhoto[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
  onReplaceClick: () => void;
}

export function LightboxModal({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
  onReplaceClick,
}: LightboxModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.78, rotateY: -18, opacity: 0, y: 24 },
        { scale: 1, rotateY: 0, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.25)' },
      );
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % photos.length);
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, photos.length, onClose, onChangeIndex]);

  if (activeIndex === null || !photos[activeIndex]) return null;
  const photo = photos[activeIndex];

  return (
    <div
      className="perspective-stage fixed inset-0 z-50 flex items-center justify-center bg-[#06020b]/90 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      onClick={onClose}
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="photo-card-glow relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#f5c86b]/45 bg-[#120622] md:flex-row"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo preview"
          className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#07030d]/80 text-[#faf5ff] transition hover:border-[#f5c86b] hover:text-[#f5c86b]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Portrait frame with subtle continuous breathing motion */}
        <div className="relative h-[48vh] w-full shrink-0 overflow-hidden bg-[#090312] md:h-auto md:min-h-[460px] md:w-[58%]">
          <div
            className="h-full w-full"
            style={{
              animation: `floatPhoto${photo.variant} 9s ease-in-out infinite`,
            }}
          >
            <CroppedPhoto photo={photo} />
          </div>
        </div>

        {/* Details & navigation */}
        <div className="flex flex-1 flex-col justify-between gap-6 p-6 md:p-8">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#f5c86b]">
              Memory {activeIndex + 1} of {photos.length} · {photo.dateLabel}
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold leading-tight text-[#faf5ff]">
              {photo.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#e9d5ff]/85">
              {photo.caption}
            </p>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplaceClick();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#f5c86b]/35 bg-[#1f0d36] px-4 py-2.5 text-xs font-medium text-[#f5c86b] transition hover:bg-[#f5c86b] hover:text-[#140724]"
            >
              <ImagePlus className="h-4 w-4" />
              Replace or Add Photos
            </button>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + photos.length) % photos.length)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-[#faf5ff] transition hover:border-[#ff5c93]/60"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % photos.length)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-[#faf5ff] transition hover:border-[#ff5c93]/60"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
