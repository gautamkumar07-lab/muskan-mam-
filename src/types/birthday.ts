export type SceneId =
  | 'gift'
  | 'reveal'
  | 'cake'
  | 'gallery'
  | 'letter'
  | 'finale';

export type GalleryMode = 'carousel' | 'floating' | 'flying';

export interface BirthdayPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  dateLabel: string;
  /** Optional subtle visual framing so sample portraits feel varied and cinematic */
  filter?: string;
  /** Set true on screenshots with vertical pillar bars to cleanly center-crop out sidebars */
  cropSideBars?: boolean;
  /** Focus point (object-position) */
  objectPosition?: string;
  /** Extra zoom inside the frame (applied on top of side-bar crop if needed) */
  zoom?: number;
  /** Accent tint used for glowing frame borders and fallback gradients */
  accent: 'gold' | 'rose' | 'violet';
  /** Individual continuous float animation settings */
  speed: number;
  delay: number;
  variant: 'A' | 'B' | 'C';
  isPlaceholderArt?: boolean;
  artTheme?: 'twilight' | 'lanterns' | 'stardust' | 'blossom';
}

export interface BirthdayConfig {
  recipientName: string;
  senderName: string;
  occasionTitle: string;
  targetDateIso: string;
  letterTitle: string;
  letterBody: string;
  letterSignOff: string;
}

export interface WishItem {
  id: string;
  text: string;
  author: string;
}

export const SCENES: { id: SceneId; label: string; shortLabel: string; index: string; headline: string }[] = [
  { id: 'gift', label: 'The Gift', shortLabel: 'Gift', index: '01', headline: 'A Surprise Awaits You' },
  { id: 'reveal', label: 'The Reveal', shortLabel: 'Reveal', index: '02', headline: 'Make a Golden Entrance' },
  { id: 'cake', label: 'Birthday Cake', shortLabel: 'Cake', index: '03', headline: 'Close Your Eyes & Wish' },
  { id: 'gallery', label: 'Moving Memories', shortLabel: 'Gallery', index: '04', headline: 'Every Moment Alive in 3D' },
  { id: 'letter', label: 'Birthday Letter', shortLabel: 'Letter', index: '05', headline: 'Words From the Heart' },
  { id: 'finale', label: 'Grand Finale', shortLabel: 'Finale', index: '06', headline: 'Happy Birthday Forever' },
];
