import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, Layers, Orbit, Sparkles } from 'lucide-react';
import { BirthdayPhoto, GalleryMode } from '../types/birthday';
import { CroppedPhoto } from './CroppedPhoto';

interface PhotoGallery3DProps {
  photos: BirthdayPhoto[];
  onSelectPhoto: (index: number) => void;
}

const ACCENT_RING: Record<BirthdayPhoto['accent'], string> = {
  gold: 'border-[#f5c86b]/55 shadow-[0_18px_46px_-10px_rgba(0,0,0,0.8),0_0_26px_rgba(245,200,107,0.28)]',
  rose: 'border-[#ff5c93]/55 shadow-[0_18px_46px_-10px_rgba(0,0,0,0.8),0_0_26px_rgba(255,92,147,0.3)]',
  violet: 'border-[#c084fc]/55 shadow-[0_18px_46px_-10px_rgba(0,0,0,0.8),0_0_26px_rgba(192,132,252,0.3)]',
};

// Pre-computed asymmetric orbital positions for Floating Orbit mode (never a static grid!)
const ORBIT_SLOTS = [
  { x: -38, y: -22, z: -20, rotY: 16, rotX: -5, scale: 0.96 },
  { x: -12, y: -28, z: 45, rotY: 7, rotX: 3, scale: 1.04 },
  { x: 18, y: -22, z: -10, rotY: -10, rotX: -4, scale: 0.92 },
  { x: 39, y: -14, z: 22, rotY: -18, rotX: 4, scale: 0.98 },
  { x: -35, y: 18, z: 32, rotY: 14, rotX: 6, scale: 0.95 },
  { x: -8, y: 20, z: -25, rotY: 3, rotX: -5, scale: 0.94 },
  { x: 16, y: 18, z: 58, rotY: -6, rotX: 2, scale: 1.05 },
  { x: 38, y: 20, z: -18, rotY: -16, rotX: -3, scale: 0.9 },
];

export function PhotoGallery3D({ photos, onSelectPhoto }: PhotoGallery3DProps) {
  const [mode, setMode] = useState<GalleryMode>('carousel');
  const [rotationDeg, setRotationDeg] = useState(0);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [viewportW, setViewportW] = useState(typeof window !== 'undefined' ? window.innerWidth : 1280);

  const draggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const velocityRef = useRef(0);
  const rotRef = useRef(0);
  const dragMovedRef = useRef(false);
  const flyingRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Mouse 3D parallax tilt
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ x, y });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Continuous smooth 3D auto-rotation + drag inertia loop for carousel
  useEffect(() => {
    if (mode !== 'carousel') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!draggingRef.current && focusedIdx === null) {
        // Auto-rotate smoothly + smoothly bleed off user drag momentum
        rotRef.current += (velocityRef.current + 12) * dt;
        velocityRef.current *= Math.pow(0.18, dt);
      }
      setRotationDeg(rotRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [mode, focusedIdx]);

  // GSAP staggered directional fly-in choreography when entering Flying mode
  useEffect(() => {
    if (mode !== 'flying') return;
    const nodes = flyingRefs.current.filter(Boolean) as HTMLButtonElement[];
    nodes.forEach((el, i) => {
      const dir = i % 4;
      const startX = dir === 0 ? -620 : dir === 1 ? 620 : (Math.random() - 0.5) * 420;
      const startY = dir === 2 ? -420 : dir === 3 ? 420 : (Math.random() - 0.5) * 280;
      const startRot = dir % 2 === 0 ? -42 : 42;
      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        {
          x: startX,
          y: startY,
          z: -620,
          rotation: startRot,
          scale: 0.45,
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          z: 0,
          rotation: (i % 2 === 0 ? -1 : 1) * (2 + (i % 3) * 1.4),
          scale: 1,
          opacity: 1,
          duration: 1.05,
          delay: i * 0.14,
          ease: 'back.out(1.25)',
        },
      );
    });
  }, [mode, photos.length]);

  const count = photos.length;
  const angleStep = 360 / Math.max(count, 1);
  const isMobile = viewportW < 640;
  const radius = isMobile ? 210 : viewportW < 1024 ? 320 : 410;
  const cardW = isMobile ? 148 : 206;
  const cardH = isMobile ? 204 : 276;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (mode !== 'carousel') return;
    draggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragMovedRef.current = false;
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current || mode !== 'carousel') return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 4) dragMovedRef.current = true;
    dragStartXRef.current = e.clientX;
    rotRef.current += dx * 0.36;
    velocityRef.current = dx * 2.2;
    setRotationDeg(rotRef.current);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const nudgeCarousel = (dir: -1 | 1) => {
    setFocusedIdx(null);
    const target = rotRef.current + dir * angleStep;
    gsap.to(rotRef, {
      current: target,
      duration: 0.65,
      ease: 'power3.out',
      onUpdate: () => setRotationDeg(rotRef.current),
    });
  };

  const handleCardClick = (idx: number) => {
    if (dragMovedRef.current) return;
    if (mode === 'carousel') {
      // Zoom clicked card toward front first, then open fullscreen animated preview
      const targetAngle = -idx * angleStep;
      const diff = ((((targetAngle - rotRef.current) % 360) + 540) % 360) - 180;
      setFocusedIdx(idx);
      gsap.to(rotRef, {
        current: rotRef.current + diff,
        duration: 0.55,
        ease: 'power3.out',
        onUpdate: () => setRotationDeg(rotRef.current),
        onComplete: () => {
          onSelectPhoto(idx);
          window.setTimeout(() => setFocusedIdx(null), 260);
        },
      });
    } else {
      onSelectPhoto(idx);
    }
  };

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center px-4 pt-16 pb-28"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Top interactive mode switcher */}
      <div className="pointer-events-auto z-20 mb-4 flex items-center gap-1 rounded-xl border border-[#f5c86b]/25 bg-[#120622]/85 p-1">
        <button
          type="button"
          onClick={() => {
            setMode('carousel');
            setFocusedIdx(null);
          }}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            mode === 'carousel'
              ? 'bg-[#f5c86b] text-[#140724]'
              : 'text-[#e9d5ff]/80 hover:text-[#faf5ff]'
          }`}
        >
          <Orbit className="h-3.5 w-3.5" />
          3D Carousel
        </button>
        <button
          type="button"
          onClick={() => setMode('floating')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            mode === 'floating'
              ? 'bg-[#ff5c93] text-white'
              : 'text-[#e9d5ff]/80 hover:text-[#faf5ff]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Floating Orbit
        </button>
        <button
          type="button"
          onClick={() => setMode('flying')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            mode === 'flying'
              ? 'bg-[#c084fc] text-[#140724]'
              : 'text-[#e9d5ff]/80 hover:text-[#faf5ff]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Flying Entry
        </button>
      </div>

      {/* ===== MODE 1: TRUE 3D ROTATING CIRCULAR CAROUSEL ===== */}
      {mode === 'carousel' && (
        <div className="perspective-stage relative flex w-full max-w-6xl flex-1 cursor-grab items-center justify-center active:cursor-grabbing">
          <div
            className="preserve-3d relative"
            style={{
              width: cardW,
              height: cardH,
              transform: `rotateX(${-6 - parallax.y * 8}deg) rotateY(${rotationDeg + parallax.x * 10}deg)`,
              transition: draggingRef.current ? 'none' : 'transform 120ms linear',
            }}
          >
            {photos.map((photo, idx) => {
              const theta = idx * angleStep;
              const worldAngle = (((theta + rotationDeg) % 360) + 360) % 360;
              const frontness = Math.cos((worldAngle * Math.PI) / 180); // 1 front, -1 back
              const isFocused = focusedIdx === idx;
              const zOffset = radius + (isFocused ? 85 : 0);
              const opacity = 0.48 + ((frontness + 1) / 2) * 0.52;

              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => handleCardClick(idx)}
                  aria-label={`Preview photo: ${photo.title}`}
                  className={`photo-card-glow group absolute inset-0 overflow-hidden rounded-[14px] border bg-[#120620] text-left transition-all duration-300 ${ACCENT_RING[photo.accent]}`}
                  style={{
                    transform: `rotateY(${theta}deg) translateZ(${zOffset}px) scale(${isFocused ? 1.12 : 1})`,
                    opacity,
                    animationDuration: `${photo.speed}s`,
                    animationDelay: `${photo.delay}s`,
                    backfaceVisibility: 'visible',
                  }}
                >
                  {/* Continuous inner alive bob & subtle tilt so no card ever sits still */}
                  <div
                    className="h-full w-full"
                    style={{
                      animation: `floatPhoto${photo.variant} ${photo.speed}s ease-in-out ${photo.delay}s infinite`,
                    }}
                  >
                    <CroppedPhoto photo={photo} className="group-hover:scale-105 transition-transform duration-500" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07030d]/90 via-[#07030d]/45 to-transparent px-3 pt-10 pb-3">
                      <p className="font-display truncate text-base font-semibold text-[#faf5ff]">
                        {photo.title}
                      </p>
                      <p className="truncate text-[11px] text-[#f5c86b]/85">{photo.dateLabel}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Left / Right carousel controls */}
          <button
            type="button"
            onClick={() => nudgeCarousel(1)}
            aria-label="Previous photo"
            className="pointer-events-auto absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5c86b]/35 bg-[#120622]/80 text-[#f5c86b] transition hover:scale-105 hover:bg-[#f5c86b] hover:text-[#120622] md:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => nudgeCarousel(-1)}
            aria-label="Next photo"
            className="pointer-events-auto absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5c86b]/35 bg-[#120622]/80 text-[#f5c86b] transition hover:scale-105 hover:bg-[#f5c86b] hover:text-[#120622] md:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* ===== MODE 2: INDEPENDENT FLOATING 3D ORBIT ===== */}
      {mode === 'floating' && (
        <div
          className="perspective-stage relative flex w-full max-w-6xl flex-1 items-center justify-center"
          style={{
            transform: `rotateX(${-parallax.y * 5}deg) rotateY(${parallax.x * 7}deg)`,
            transition: 'transform 160ms ease-out',
          }}
        >
          {photos.map((photo, idx) => {
            const slot = ORBIT_SLOTS[idx % ORBIT_SLOTS.length];
            const spreadScale = isMobile ? 0.8 : 1;
            return (
              <div
                key={photo.id}
                className="pointer-events-auto absolute"
                style={{
                  width: isMobile ? 122 : 172,
                  height: isMobile ? 168 : 230,
                  left: `calc(50% + ${slot.x * spreadScale}%)`,
                  top: `calc(50% + ${slot.y * 0.9}%)`,
                  transform: `translate(-50%, -50%) translateZ(${slot.z}px) rotateY(${slot.rotY}deg) rotateX(${slot.rotX}deg) scale(${slot.scale})`,
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelectPhoto(idx)}
                  aria-label={`Preview photo: ${photo.title}`}
                  className={`photo-card-glow group relative h-full w-full overflow-hidden rounded-[14px] border bg-[#120620] text-left transition-transform duration-300 hover:z-30 hover:scale-110 ${ACCENT_RING[photo.accent]}`}
                  style={{
                    animation: `floatPhoto${photo.variant} ${photo.speed}s ease-in-out ${photo.delay}s infinite`,
                  }}
                >
                  <CroppedPhoto photo={photo} />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07030d]/90 via-[#07030d]/40 to-transparent px-2.5 pt-8 pb-2.5">
                    <p className="font-display truncate text-sm font-semibold text-[#faf5ff]">
                      {photo.title}
                    </p>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ===== MODE 3: STAGGERED FLYING PHOTO STREAM ===== */}
      {mode === 'flying' && (
        <div
          className="perspective-stage relative flex w-full max-w-6xl flex-1 flex-wrap items-center justify-center gap-5 overflow-y-auto px-2 py-4 custom-scroll md:gap-8"
          style={{
            transform: `rotateX(${-parallax.y * 4}deg) rotateY(${parallax.x * 5}deg)`,
          }}
        >
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              ref={(el) => {
                flyingRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onSelectPhoto(idx)}
              aria-label={`Preview photo: ${photo.title}`}
              className="pointer-events-auto group relative h-[196px] w-[146px] shrink-0 focus:z-30 sm:h-[228px] sm:w-[172px]"
            >
              <div
                className={`photo-card-glow relative h-full w-full overflow-hidden rounded-[14px] border bg-[#120620] text-left transition-transform duration-300 group-hover:scale-110 ${ACCENT_RING[photo.accent]}`}
                style={{
                  animation: `floatPhoto${photo.variant} ${photo.speed}s ease-in-out ${photo.delay}s infinite`,
                }}
              >
                <CroppedPhoto photo={photo} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#07030d]/90 via-[#07030d]/45 to-transparent px-3 pt-8 pb-2.5">
                  <p className="font-display truncate text-sm font-semibold text-[#faf5ff]">
                    {photo.title}
                  </p>
                  <p className="truncate text-[10px] text-[#f5c86b]/85">{photo.dateLabel}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <p className="pointer-events-none z-10 mt-2 text-center text-xs text-[#e9d5ff]/65">
        {mode === 'carousel'
          ? 'Drag or swipe to spin the 3D carousel · Click any moving photo to zoom'
          : mode === 'floating'
            ? 'Every memory floats at its own rhythm · Move cursor for 3D parallax'
            : 'Photos fly in from every direction · Click any card for fullscreen preview'}
      </p>
    </div>
  );
}
