import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { BirthdayConfig, BirthdayPhoto } from '../types/birthday';
import { CroppedPhoto } from './CroppedPhoto';

interface CustomizeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  photos: BirthdayPhoto[];
  config: BirthdayConfig;
  onUpdatePhotos: (photos: BirthdayPhoto[]) => void;
  onUpdateConfig: (config: BirthdayConfig) => void;
}

export function CustomizeDrawer({
  isOpen,
  onClose,
  photos,
  config,
  onUpdatePhotos,
  onUpdateConfig,
}: CustomizeDrawerProps) {
  const [tab, setTab] = useState<'photos' | 'details'>('photos');
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceIdxRef = useRef<number | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      if (replaceIdxRef.current !== null) {
        const idx = replaceIdxRef.current;
        const next = photos.map((p, i) =>
          i === idx
            ? {
                ...p,
                src: dataUrl,
                cropSideBars: false,
                zoom: 1,
                filter: 'none',
                isPlaceholderArt: false,
                dateLabel: 'Custom Memory',
              }
            : p,
        );
        onUpdatePhotos(next);
        replaceIdxRef.current = null;
      } else {
        const added: BirthdayPhoto = {
          id: `custom-${Date.now()}`,
          src: dataUrl,
          title: file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Sweet Memory',
          caption: 'A cherished moment floating forever in 3D.',
          dateLabel: 'Uploaded Photo',
          accent: (['gold', 'rose', 'violet'] as const)[photos.length % 3],
          speed: 6 + (photos.length % 4) * 0.55,
          delay: -(photos.length * 0.8),
          variant: (['A', 'B', 'C'] as const)[photos.length % 3],
        };
        onUpdatePhotos([...photos, added]);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddUrl = () => {
    const url = newUrl.trim();
    if (!url) return;
    const added: BirthdayPhoto = {
      id: `url-${Date.now()}`,
      src: url,
      title: newTitle.trim() || 'Special Memory',
      caption: 'Added to the floating 3D celebration.',
      dateLabel: 'Custom Memory',
      accent: (['gold', 'rose', 'violet'] as const)[photos.length % 3],
      speed: 6.2 + (photos.length % 3) * 0.6,
      delay: -(photos.length * 0.7),
      variant: (['A', 'B', 'C'] as const)[photos.length % 3],
    };
    onUpdatePhotos([...photos, added]);
    setNewUrl('');
    setNewTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06020b]/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Customize Birthday Surprise"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#f5c86b]/38 bg-[#120622] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#faf5ff]">
              Personalize Surprise
            </h2>
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#090312] p-0.5">
              <button
                type="button"
                onClick={() => setTab('photos')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  tab === 'photos' ? 'bg-[#f5c86b] text-[#140724]' : 'text-[#e9d5ff]/75 hover:text-white'
                }`}
              >
                Photos ({photos.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('details')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  tab === 'details' ? 'bg-[#f5c86b] text-[#140724]' : 'text-[#e9d5ff]/75 hover:text-white'
                }`}
              >
                Letter & Names
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization panel"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#faf5ff] transition hover:border-[#f5c86b] hover:text-[#f5c86b]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Body */}
        <div className="custom-scroll flex-1 overflow-y-auto p-6">
          {tab === 'photos' ? (
            <div className="space-y-5">
              {/* Upload / Add URL row */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#f5c86b]/25 bg-[#1b0a30] p-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => {
                    replaceIdxRef.current = null;
                    fileInputRef.current?.click();
                  }}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#f5c86b] px-4 py-2 text-xs font-semibold text-[#140724] transition hover:brightness-110"
                >
                  <Upload className="h-4 w-4" />
                  Upload Photo
                </button>
                <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder="Title (optional)"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#090312] px-3 py-2 text-xs text-[#faf5ff] placeholder:text-[#e9d5ff]/40 sm:w-32"
                  />
                  <input
                    type="url"
                    placeholder="Or paste image URL…"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="flex-1 rounded-lg border border-white/12 bg-[#090312] px-3 py-2 text-xs text-[#faf5ff] placeholder:text-[#e9d5ff]/40"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    className="flex shrink-0 items-center justify-center gap-1 rounded-lg border border-[#ff5c93]/55 bg-[#ff5c93]/18 px-3 py-2 text-xs font-medium text-[#ffa8c8] transition hover:bg-[#ff5c93] hover:text-white"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>

              {/* Editable list of current gallery slots */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {photos.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#170929] p-2.5"
                  >
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-[#f5c86b]/30">
                      <CroppedPhoto photo={p} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <input
                        type="text"
                        value={p.title}
                        onChange={(e) => {
                          const next = photos.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item,
                          );
                          onUpdatePhotos(next);
                        }}
                        className="w-full rounded bg-transparent px-1 py-0.5 text-xs font-semibold text-[#faf5ff] hover:bg-white/5 focus:bg-white/10"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            replaceIdxRef.current = idx;
                            fileInputRef.current?.click();
                          }}
                          className="rounded border border-[#f5c86b]/35 px-2 py-0.5 text-[11px] text-[#f5c86b] transition hover:bg-[#f5c86b] hover:text-[#120622]"
                        >
                          Replace
                        </button>
                        {photos.length > 2 && (
                          <button
                            type="button"
                            onClick={() => onUpdatePhotos(photos.filter((_, i) => i !== idx))}
                            aria-label={`Remove ${p.title}`}
                            className="rounded p-1 text-[#e9d5ff]/55 transition hover:text-[#ff5c93]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs">
                  <span className="font-medium text-[#f5c86b]">Recipient Name</span>
                  <input
                    type="text"
                    value={config.recipientName}
                    onChange={(e) => onUpdateConfig({ ...config, recipientName: e.target.value })}
                    className="rounded-lg border border-white/15 bg-[#090312] px-3 py-2 text-sm text-[#faf5ff]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs">
                  <span className="font-medium text-[#f5c86b]">Your Name / Sign-Off</span>
                  <input
                    type="text"
                    value={config.senderName}
                    onChange={(e) => onUpdateConfig({ ...config, senderName: e.target.value })}
                    className="rounded-lg border border-white/15 bg-[#090312] px-3 py-2 text-sm text-[#faf5ff]"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="font-medium text-[#f5c86b]">Letter Greeting</span>
                <input
                  type="text"
                  value={config.letterTitle}
                  onChange={(e) => onUpdateConfig({ ...config, letterTitle: e.target.value })}
                  className="rounded-lg border border-white/15 bg-[#090312] px-3 py-2 text-sm text-[#faf5ff]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="font-medium text-[#f5c86b]">Birthday Letter Message</span>
                <textarea
                  rows={8}
                  value={config.letterBody}
                  onChange={(e) => onUpdateConfig({ ...config, letterBody: e.target.value })}
                  className="custom-scroll rounded-lg border border-white/15 bg-[#090312] px-3 py-2.5 text-sm leading-relaxed text-[#faf5ff]"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="font-medium text-[#f5c86b]">Closing Line</span>
                <input
                  type="text"
                  value={config.letterSignOff}
                  onChange={(e) => onUpdateConfig({ ...config, letterSignOff: e.target.value })}
                  className="rounded-lg border border-white/15 bg-[#090312] px-3 py-2 text-sm text-[#faf5ff]"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
