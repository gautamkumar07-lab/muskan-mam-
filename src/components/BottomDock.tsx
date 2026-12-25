import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Gift,
  Images,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SCENES, SceneId } from '../types/birthday';

interface BottomDockProps {
  sceneId: SceneId;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  isMusicPlaying: boolean;
  volume: number;
  onToggleMusic: () => void;
  onVolumeChange: (v: number) => void;
  onOpenCountdown: () => void;
  onOpenCustomize: () => void;
  litCandles: number;
  onOpenGift: () => void;
  onBlowCandles: () => void;
  onRelightCandles: () => void;
  onLaunchFireworks: () => void;
}

export function BottomDock({
  sceneId,
  collapsed,
  onToggleCollapse,
  onPrevScene,
  onNextScene,
  isMusicPlaying,
  volume,
  onToggleMusic,
  onVolumeChange,
  onOpenCountdown,
  onOpenCustomize,
  litCandles,
  onOpenGift,
  onBlowCandles,
  onRelightCandles,
  onLaunchFireworks,
}: BottomDockProps) {
  const currentIdx = SCENES.findIndex((s) => s.id === sceneId);
  const currentScene = SCENES[currentIdx];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center transition-transform duration-300 ease-out ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
        className="pointer-events-auto flex items-center gap-1 rounded-t-lg border border-b-0 border-[#f5c86b]/28 bg-[#120622]/90 px-3.5 py-1 text-[11px] font-medium text-[#e9d5ff]/85 transition hover:text-[#f5c86b]"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {collapsed ? 'Show Controls' : 'Hide Controls'}
      </button>

      {/* Main single horizontal dock (solid/translucent RGBA, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-auto mb-3 flex w-[min(940px,95vw)] flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#f5c86b]/28 bg-[#120622]/92 px-3 py-2 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.85)] sm:flex-nowrap sm:px-4">
        {/* Scene Prev / Current / Next */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrevScene}
            disabled={currentIdx === 0}
            aria-label="Previous scene"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#faf5ff] transition hover:border-[#f5c86b]/55 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[84px] px-1.5 text-center text-xs font-medium whitespace-nowrap text-[#f5c86b]">
            {currentScene.index}. {currentScene.shortLabel}
          </span>
          <button
            type="button"
            onClick={onNextScene}
            disabled={currentIdx === SCENES.length - 1}
            aria-label="Next scene"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#faf5ff] transition hover:border-[#f5c86b]/55 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Context-aware primary scene action */}
        <div className="flex items-center justify-center">
          {sceneId === 'gift' && (
            <button
              type="button"
              onClick={onOpenGift}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff5c93] to-[#f5c86b] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#140724] transition hover:brightness-110"
            >
              <Gift className="h-3.5 w-3.5" />
              Open the Gift
            </button>
          )}
          {sceneId === 'cake' && (
            <button
              type="button"
              onClick={litCandles > 0 ? onBlowCandles : onRelightCandles}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff5c93] to-[#f5c86b] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#140724] transition hover:brightness-110"
            >
              <Flame className="h-3.5 w-3.5" />
              {litCandles > 0 ? `Blow Out Candles (${litCandles})` : 'Relight Candles'}
            </button>
          )}
          {sceneId === 'finale' && (
            <button
              type="button"
              onClick={onLaunchFireworks}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff5c93] to-[#f5c86b] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#140724] transition hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Launch Fireworks
            </button>
          )}
          {sceneId !== 'gift' && sceneId !== 'cake' && sceneId !== 'finale' && (
            <button
              type="button"
              onClick={onNextScene}
              disabled={currentIdx === SCENES.length - 1}
              className="flex items-center gap-1.5 rounded-xl border border-[#f5c86b]/40 bg-[#f5c86b]/14 px-4 py-2 text-xs font-medium whitespace-nowrap text-[#f5c86b] transition hover:bg-[#f5c86b] hover:text-[#140724]"
            >
              Next Scene
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Music, Countdown & Photos controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition ${
              isMusicPlaying
                ? 'border-[#ff5c93]/55 bg-[#ff5c93]/18 text-[#ffa8c8]'
                : 'border-white/12 bg-white/5 text-[#e9d5ff]/85 hover:border-[#f5c86b]/55'
            }`}
          >
            {isMusicPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">{isMusicPlaying ? 'Music On' : 'Play Music'}</span>
          </button>

          <div className="hidden items-center gap-1 px-1 lg:flex">
            {volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5 text-[#e9d5ff]/50" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#f5c86b]/80" />
            )}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              aria-label="Music volume"
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="h-1 w-14 cursor-pointer accent-[#f5c86b]"
            />
          </div>

          <button
            type="button"
            onClick={onOpenCountdown}
            aria-label="Open birthday countdown"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 text-xs font-medium whitespace-nowrap text-[#e9d5ff]/90 transition hover:border-[#f5c86b]/55 hover:text-[#f5c86b]"
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Countdown</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomize}
            aria-label="Replace photos or edit letter"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-2.5 text-xs font-medium whitespace-nowrap text-[#e9d5ff]/90 transition hover:border-[#f5c86b]/55 hover:text-[#f5c86b]"
          >
            <Images className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Photos</span>
          </button>
        </div>
      </div>
    </div>
  );
}
