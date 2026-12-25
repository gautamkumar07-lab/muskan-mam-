/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_CONFIG, DEFAULT_PHOTOS, DEFAULT_WISHES } from './data/defaults';
import { BirthdayConfig, BirthdayPhoto, SCENES, SceneId } from './types/birthday';
import { birthdayAudio } from './audio/birthdayAudio';
import { BirthdayStage, BirthdayStageHandle } from './three/BirthdayStage';
import { PhotoGallery3D } from './components/PhotoGallery3D';
import { FloatingAmbientPhotos } from './components/FloatingAmbientPhotos';
import { GiftRevealPhoto } from './components/GiftRevealPhoto';
import { BirthdayLetter } from './components/BirthdayLetter';
import { LightboxModal } from './components/LightboxModal';
import { CountdownOverlay } from './components/CountdownOverlay';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { BottomDock } from './components/BottomDock';

export default function App() {
  const stageRef = useRef<BirthdayStageHandle | null>(null);
  const [sceneId, setSceneId] = useState<SceneId>('gift');
  const [photos, setPhotos] = useState<BirthdayPhoto[]>(DEFAULT_PHOTOS);
  const [config, setConfig] = useState<BirthdayConfig>(DEFAULT_CONFIG);

  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [litCandles, setLitCandles] = useState(7);
  const [wishMadeBanner, setWishMadeBanner] = useState(false);

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [countdownOpen, setCountdownOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [wishIdx, setWishIdx] = useState(0);

  // Rotate glowing birthday wishes smoothly every 5.5s
  useEffect(() => {
    const id = window.setInterval(() => {
      setWishIdx((prev) => (prev + 1) % DEFAULT_WISHES.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  // Stop audio on unmount
  useEffect(() => {
    birthdayAudio.setVolume(volume);
    return () => {
      birthdayAudio.dispose();
    };
  }, []);

  const handleToggleMusic = useCallback(() => {
    const playing = birthdayAudio.toggleMusic();
    setIsMusicPlaying(playing);
  }, []);

  const handleVolumeChange = useCallback((v: number) => {
    setVolume(v);
    birthdayAudio.setVolume(v);
  }, []);

  const goToScene = useCallback((target: SceneId) => {
    setSceneId(target);
    if (target === 'reveal') {
      birthdayAudio.playGiftOpenSfx();
      if (!birthdayAudio.getIsPlaying()) {
        if (birthdayAudio.startMusic()) setIsMusicPlaying(true);
      }
    }
    if (target === 'cake') {
      setWishMadeBanner(false);
      setLitCandles(7);
      stageRef.current?.relightCandles();
    }
  }, []);

  const handlePrevScene = useCallback(() => {
    const idx = SCENES.findIndex((s) => s.id === sceneId);
    if (idx > 0) goToScene(SCENES[idx - 1].id);
  }, [sceneId, goToScene]);

  const handleNextScene = useCallback(() => {
    const idx = SCENES.findIndex((s) => s.id === sceneId);
    if (idx < SCENES.length - 1) goToScene(SCENES[idx + 1].id);
  }, [sceneId, goToScene]);

  const handleOpenGift = useCallback(() => {
    goToScene('reveal');
  }, [goToScene]);

  const handleCandleBlown = useCallback((remaining: number) => {
    setLitCandles(remaining);
    birthdayAudio.playBlowCandleSfx(remaining === 0);
    if (remaining === 0) {
      setWishMadeBanner(true);
    }
  }, []);

  const handleBlowAllCandles = useCallback(() => {
    stageRef.current?.blowOutAllCandles();
  }, []);

  const handleRelightCandles = useCallback(() => {
    setWishMadeBanner(false);
    stageRef.current?.relightCandles();
  }, []);

  const handleLaunchFireworks = useCallback(() => {
    if (!birthdayAudio.getIsPlaying()) {
      if (birthdayAudio.startMusic()) setIsMusicPlaying(true);
    }
    stageRef.current?.launchFireworkSalvo(5);
  }, []);

  const handleFireworkBloom = useCallback(() => {
    if (birthdayAudio.getIsPlaying()) {
      birthdayAudio.playFireworkBloomSfx();
    }
  }, []);

  const handleSelectPhoto = useCallback((idx: number) => {
    birthdayAudio.playPhotoChime();
    setLightboxIdx(idx);
  }, []);

  const handleReplaySurprise = useCallback(() => {
    setLightboxIdx(null);
    setCountdownOpen(false);
    setCustomizeOpen(false);
    setWishMadeBanner(false);
    setSceneId('gift');
    stageRef.current?.relightCandles();
  }, []);

  // Keyboard shortcuts: H hides dock, Left/Right moves between scenes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (lightboxIdx !== null || countdownOpen || customizeOpen) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        handleNextScene();
      } else if (e.key === 'ArrowLeft') {
        handlePrevScene();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, countdownOpen, customizeOpen, handleNextScene, handlePrevScene]);

  const currentMeta = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];
  const currentWish = DEFAULT_WISHES[wishIdx];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#07030d] text-[#faf5ff]">
      {/* Live Full-Viewport 3D Three.js Stage (isolated container ref) */}
      <BirthdayStage
        ref={stageRef}
        sceneId={sceneId}
        onGiftClick={handleOpenGift}
        onCandleBlown={handleCandleBlown}
        onFireworkBloom={handleFireworkBloom}
      />

      {/* Soft cinematic vignette frame for legibility without blocking 3D beauty */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(7, 3, 13, 0.52) 100%)',
        }}
        aria-hidden="true"
      />

      {/* ===== Clean 3-Zone Top Bar ===== */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-6 border-b border-white/8 bg-[#07030d]/72 px-4 py-3 sm:px-8">
        {/* Zone 1: Single-line display wordmark */}
        <button
          type="button"
          onClick={handleReplaySurprise}
          className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-wide text-[#f5c86b] transition hover:text-[#ffa8c8] sm:text-2xl"
        >
          Happy Birthday
        </button>

        {/* Zone 2: Clean single-line scene navigation links */}
        <nav className="hidden items-center gap-5 md:flex" aria-label="Birthday scenes">
          {SCENES.map((s) => {
            const active = s.id === sceneId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => goToScene(s.id)}
                className={`relative shrink-0 whitespace-nowrap py-1 text-xs font-medium tracking-wide transition ${
                  active ? 'text-[#f5c86b]' : 'text-[#e9d5ff]/72 hover:text-[#faf5ff]'
                }`}
              >
                {s.shortLabel}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-px bg-[#f5c86b]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action button */}
        <button
          type="button"
          onClick={handleReplaySurprise}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#f5c86b]/45 bg-[#1a0b2e]/90 px-3.5 py-1.5 text-xs font-medium text-[#f5c86b] transition hover:bg-[#f5c86b] hover:text-[#140724]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Replay
        </button>
      </header>

      {/* ===== Ambient Moving Floating Photos (Reveal, Letter, Finale) ===== */}
      <FloatingAmbientPhotos
        photos={photos}
        sceneId={sceneId}
        onSelectPhoto={handleSelectPhoto}
      />

      {/* ===== Foreground Scene Overlays ===== */}
      <main className="pointer-events-none relative z-20 flex h-full w-full flex-col">
        {/* Scene 1: Gift Box */}
        {sceneId === 'gift' && (
          <div className="flex h-full flex-col items-center justify-between px-6 pt-20 pb-28 text-center">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.18em] text-[#ffa8c8]">
                A Surprise Awaits You
              </p>
              <h1 className="font-display title-3d-float mt-2 text-[clamp(2.3rem,5.6vw,4.35rem)] font-semibold leading-[1.08] text-balance">
                <span className="emoji-color" aria-hidden="true">🎂</span>{' '}
                <span className="text-gold-shimmer">Happy Birthday, {config.recipientName}!</span>{' '}
                <span className="emoji-color" aria-hidden="true">❤️</span>
              </h1>
            </div>
            <p className="text-xs text-[#e9d5ff]/75">
              Tap the glowing 3D gift box or press Open the Gift below to begin
            </p>
          </div>
        )}

        {/* Scene 2: Reveal */}
        {sceneId === 'reveal' && (
          <div className="flex h-full flex-col items-center justify-between px-4 pt-18 pb-28 text-center sm:px-6 sm:pt-20">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.16em] text-[#f5c86b]">
                Balloons · Hearts · Confetti
              </p>
              <h1 className="font-display title-3d-float mt-1.5 text-[clamp(1.85rem,4.6vw,3.4rem)] font-semibold leading-[1.1] text-balance">
                <span className="text-gold-shimmer">
                  A Special Birthday Surprise for {config.recipientName}!
                </span>{' '}
                <span className="emoji-color" aria-hidden="true">🎁✨</span>
              </h1>
            </div>

            {photos[0] && (
              <GiftRevealPhoto
                photo={photos[0]}
                recipientName={config.recipientName}
                onClick={() => handleSelectPhoto(0)}
              />
            )}

            <div className="max-w-md space-y-1">
              <p className="text-xs text-[#e9d5ff]/85 sm:text-sm">{currentWish.text}</p>
              <p className="text-[11px] text-[#ffa8c8]/80">
                Tap the photo to preview it fullscreen
              </p>
            </div>
          </div>
        )}

        {/* Scene 3: Interactive 3D Birthday Cake */}
        {sceneId === 'cake' && (
          <div className="flex h-full flex-col items-center justify-between px-6 pt-20 pb-28 text-center">
            <div className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.16em] text-[#f5c86b]">
                {litCandles > 0
                  ? `${litCandles} Candle${litCandles === 1 ? '' : 's'} Lit`
                  : 'All Wishes Sent to the Stars'}
              </p>
              <h1 className="font-display title-3d-float mt-2 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.08] text-balance">
                {wishMadeBanner ? (
                  <>
                    <span className="text-gold-shimmer">
                      May Every Wish Come True, {config.recipientName}!
                    </span>{' '}
                    <span className="emoji-color" aria-hidden="true">✨</span>
                  </>
                ) : (
                  <>
                    <span className="text-gold-shimmer">
                      Happy Birthday {config.recipientName}
                    </span>{' '}
                    <span className="emoji-color" aria-hidden="true">❤️</span>
                  </>
                )}
              </h1>
            </div>
            <p className="text-xs text-[#e9d5ff]/80">
              {litCandles > 0
                ? 'Click any candle flame directly on the 3D cake, or blow them all out below'
                : 'Your wishes are soaring with confetti and starlight'}
            </p>
          </div>
        )}

        {/* Scene 4: Continuously Moving 3D Photo Gallery */}
        {sceneId === 'gallery' && (
          <PhotoGallery3D photos={photos} onSelectPhoto={handleSelectPhoto} />
        )}

        {/* Scene 5: Animated Birthday Letter */}
        {sceneId === 'letter' && (
          <BirthdayLetter
            config={config}
            onEditClick={() => setCustomizeOpen(true)}
          />
        )}

        {/* Scene 6: Grand Fireworks Celebration */}
        {sceneId === 'finale' && (
          <div className="flex h-full flex-col items-center justify-between px-6 pt-20 pb-28 text-center">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-[0.18em] text-[#f5c86b]">
                Tap the Sky for More Fireworks
              </p>
              <h1 className="font-display title-3d-float mt-2 text-[clamp(2.25rem,5.4vw,4.25rem)] font-semibold leading-[1.08] text-balance">
                <span className="text-gold-shimmer">
                  Once Again, Happy Birthday {config.recipientName}!
                </span>{' '}
                <span className="emoji-color" aria-hidden="true">🎂❤️✨</span>
              </h1>
              <div
                key={currentWish.id}
                className="mx-auto mt-4 max-w-lg rounded-xl border border-white/10 bg-[#120622]/75 px-5 py-3 transition-opacity duration-500"
              >
                <p className="font-display text-lg italic text-[#faf5ff]/95 sm:text-xl">
                  “{currentWish.text}”
                </p>
                <p className="mt-1 text-[11px] text-[#ffa8c8]/85">{currentWish.author}</p>
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLaunchFireworks}
                className="rounded-xl bg-gradient-to-r from-[#ff5c93] to-[#f5c86b] px-5 py-2.5 text-xs font-semibold text-[#140724] transition hover:brightness-110"
              >
                More Fireworks
              </button>
              <button
                type="button"
                onClick={handleReplaySurprise}
                className="flex items-center gap-1.5 rounded-xl border border-[#f5c86b]/45 bg-[#120622]/85 px-5 py-2.5 text-xs font-medium text-[#f5c86b] transition hover:bg-[#f5c86b] hover:text-[#140724]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay Surprise
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ===== Collapsible Bottom Control Dock ===== */}
      <BottomDock
        sceneId={sceneId}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        onPrevScene={handlePrevScene}
        onNextScene={handleNextScene}
        isMusicPlaying={isMusicPlaying}
        volume={volume}
        onToggleMusic={handleToggleMusic}
        onVolumeChange={handleVolumeChange}
        onOpenCountdown={() => setCountdownOpen(true)}
        onOpenCustomize={() => setCustomizeOpen(true)}
        litCandles={litCandles}
        onOpenGift={handleOpenGift}
        onBlowCandles={handleBlowAllCandles}
        onRelightCandles={handleRelightCandles}
        onLaunchFireworks={handleLaunchFireworks}
      />

      {/* ===== Animated Fullscreen Photo Lightbox ===== */}
      <LightboxModal
        photos={photos}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
        onReplaceClick={() => setCustomizeOpen(true)}
      />

      {/* ===== Birthday Countdown Modal ===== */}
      <CountdownOverlay
        isOpen={countdownOpen}
        onClose={() => setCountdownOpen(false)}
        targetDateIso={config.targetDateIso}
        recipientName={config.recipientName}
        onUpdateDate={(iso) => setConfig((prev) => ({ ...prev, targetDateIso: iso }))}
        onCelebrateNow={() => goToScene('finale')}
      />

      {/* ===== Customize Photos & Letter Modal ===== */}
      <CustomizeDrawer
        isOpen={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        photos={photos}
        config={config}
        onUpdatePhotos={setPhotos}
        onUpdateConfig={setConfig}
      />
    </div>
  );
}
