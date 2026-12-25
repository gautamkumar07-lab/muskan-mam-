import { useEffect, useState } from 'react';
import { Calendar, PartyPopper, X } from 'lucide-react';

interface CountdownOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  targetDateIso: string;
  recipientName: string;
  onUpdateDate: (iso: string) => void;
  onCelebrateNow: () => void;
}

function getTimeLeft(iso: string) {
  const target = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.max(0, isNaN(target) ? 0 : target - now);
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    reached: diff === 0,
  };
}

export function CountdownOverlay({
  isOpen,
  onClose,
  targetDateIso,
  recipientName,
  onUpdateDate,
  onCelebrateNow,
}: CountdownOverlayProps) {
  const [left, setLeft] = useState(() => getTimeLeft(targetDateIso));

  useEffect(() => {
    setLeft(getTimeLeft(targetDateIso));
    const id = window.setInterval(() => {
      setLeft(getTimeLeft(targetDateIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetDateIso]);

  if (!isOpen) return null;

  const units = [
    { label: 'Days', value: String(left.days).padStart(2, '0') },
    { label: 'Hours', value: String(left.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(left.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(left.seconds).padStart(2, '0') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06020b]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Birthday Countdown"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl border border-[#f5c86b]/40 bg-[#120622] p-6 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.9)] sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close countdown"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#e9d5ff] transition hover:border-[#f5c86b] hover:text-[#f5c86b]"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium text-[#f5c86b]">Birthday Countdown</p>
        <h2 className="font-display mt-1 text-3xl font-semibold text-[#faf5ff]">
          {left.reached ? `It is ${recipientName}'s Moment` : `Counting Down for ${recipientName}`}
        </h2>

        <div className="mt-6 grid grid-cols-4 gap-3">
          {units.map((u) => (
            <div
              key={u.label}
              className="flex flex-col items-center rounded-xl border border-[#f5c86b]/25 bg-[#1b0a31] px-2 py-4"
            >
              <span
                key={`${u.label}-${u.value}`}
                className="font-mono-num animate-digit-flip text-2xl font-semibold text-[#faf5ff] sm:text-4xl"
              >
                {u.value}
              </span>
              <span className="mt-1.5 text-[11px] font-medium text-[#ffa8c8]/85">{u.label}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
          <label className="flex flex-col gap-1.5 text-xs text-[#e9d5ff]/80">
            <span className="flex items-center gap-1.5 font-medium text-[#f5c86b]">
              <Calendar className="h-3.5 w-3.5" />
              Set Celebration Date & Time
            </span>
            <input
              type="datetime-local"
              value={targetDateIso}
              onChange={(e) => onUpdateDate(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#090312] px-3 py-2 text-xs text-[#faf5ff] [color-scheme:dark]"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              onClose();
              onCelebrateNow();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ff5c93] to-[#f5c86b] px-4 py-2.5 text-xs font-semibold text-[#140724] transition hover:brightness-110"
          >
            <PartyPopper className="h-4 w-4" />
            Launch Fireworks Celebration Now
          </button>
        </div>
      </div>
    </div>
  );
}
