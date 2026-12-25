import { useEffect, useState } from 'react';
import { FastForward, Pause, PenLine, Play, RotateCcw } from 'lucide-react';
import { BirthdayConfig } from '../types/birthday';

interface BirthdayLetterProps {
  config: BirthdayConfig;
  onEditClick: () => void;
}

export function BirthdayLetter({ config, onEditClick }: BirthdayLetterProps) {
  const fullText = config.letterBody;
  const [charCount, setCharCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    setCharCount(0);
    setIsPlaying(true);
  }, [fullText]);

  useEffect(() => {
    if (!isPlaying || charCount >= fullText.length) return;
    const ch = fullText[charCount];
    // Natural pause after punctuation so the letter reads like a heartfelt human typing
    const delay = ch === '\n' ? 240 : ch === '.' || ch === '!' || ch === '?' ? 190 : ch === ',' ? 110 : 28;
    const timer = window.setTimeout(() => {
      setCharCount((c) => Math.min(c + 1, fullText.length));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [charCount, isPlaying, fullText]);

  const finished = charCount >= fullText.length;
  const visibleText = fullText.slice(0, charCount);

  return (
    <div className="pointer-events-auto relative z-20 mx-auto flex h-full w-full max-w-2xl items-center justify-center px-4 pt-16 pb-28">
      <article className="relative flex max-h-[72vh] w-full flex-col overflow-hidden rounded-2xl border border-[#f5c86b]/35 bg-[#120622]/90 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.88),0_0_40px_rgba(255,92,147,0.16)]">
        {/* Subtle gold hairline top trim */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#f5c86b]/70 to-transparent" />

        <div className="custom-scroll flex-1 overflow-y-auto px-7 py-8 sm:px-10 sm:py-10">
          <p className="text-xs font-medium tracking-wide text-[#f5c86b]">
            A Letter for {config.recipientName}
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold text-[#faf5ff] sm:text-4xl">
            {config.letterTitle}
          </h2>

          <div className="mt-6 whitespace-pre-wrap text-[15px] leading-[1.85] text-[#f3e8ff]/90 sm:text-base">
            {visibleText}
            {!finished && (
              <span
                className="animate-cursor-blink ml-0.5 inline-block h-[1.15em] w-[2px] translate-y-[3px] bg-[#f5c86b]"
                aria-hidden="true"
              />
            )}
          </div>

          <div
            className="mt-8 border-t border-white/10 pt-5 transition-opacity duration-700"
            style={{ opacity: finished ? 1 : 0.25 }}
          >
            <p className="font-display text-xl italic text-[#ffa8c8]">{config.letterSignOff}</p>
            <p className="mt-1 text-xs font-medium text-[#f5c86b]">{config.senderName}</p>
          </div>
        </div>

        {/* Clean playback toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0b0416]/85 px-5 py-3">
          <div className="flex items-center gap-1.5">
            {!finished && (
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#faf5ff] transition hover:border-[#f5c86b]/55"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause' : 'Resume'}
              </button>
            )}
            {!finished && (
              <button
                type="button"
                onClick={() => setCharCount(fullText.length)}
                className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#e9d5ff]/85 transition hover:border-[#f5c86b]/55 hover:text-[#faf5ff]"
              >
                <FastForward className="h-3.5 w-3.5" />
                Show All
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCharCount(0);
                setIsPlaying(true);
              }}
              className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#e9d5ff]/85 transition hover:border-[#f5c86b]/55 hover:text-[#faf5ff]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay Letter
            </button>
          </div>

          <button
            type="button"
            onClick={onEditClick}
            className="flex items-center gap-1.5 rounded-lg border border-[#f5c86b]/35 bg-[#f5c86b]/12 px-3 py-1.5 text-xs font-medium text-[#f5c86b] transition hover:bg-[#f5c86b] hover:text-[#120622]"
          >
            <PenLine className="h-3.5 w-3.5" />
            Edit Message
          </button>
        </div>
      </article>
    </div>
  );
}
