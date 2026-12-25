import { BirthdayConfig, BirthdayPhoto, WishItem } from '../types/birthday';

/**
 * Easily swap or add your own photo paths or URLs below!
 * The primary photo uses the uploaded portrait right out of the box with
 * cropSideBars: true so the blurred vertical bars on the original screenshot are hidden cleanly.
 */
export const ATTACHED_PORTRAIT_URL = '/assets/aistudio/Screenshot_2026-12-25_184751_b5b68441.png';

export const DEFAULT_PHOTOS: BirthdayPhoto[] = [
  {
    id: 'photo-1',
    src: ATTACHED_PORTRAIT_URL,
    title: 'Under the Fairy Lights',
    caption: 'That unforgettable smile that turns an ordinary evening into pure magic.',
    dateLabel: 'Golden Hour Memory',
    cropSideBars: true,
    objectPosition: '50% 42%',
    zoom: 1.0,
    accent: 'gold',
    speed: 6.4,
    delay: 0,
    variant: 'A',
  },
  {
    id: 'photo-2',
    src: ATTACHED_PORTRAIT_URL,
    title: 'Radiant Smile',
    caption: 'Every room feels warmer the moment you walk in and laugh.',
    dateLabel: 'Close Portrait',
    cropSideBars: true,
    objectPosition: '49% 30%',
    zoom: 1.55,
    filter: 'contrast(1.06) saturate(1.12) brightness(1.03)',
    accent: 'rose',
    speed: 7.2,
    delay: -1.4,
    variant: 'B',
  },
  {
    id: 'photo-3',
    src: ATTACHED_PORTRAIT_URL,
    title: 'Evening Starlight',
    caption: 'Warm lights above, calm grace below — timeless in every single frame.',
    dateLabel: 'Rose Glow Edition',
    cropSideBars: true,
    objectPosition: '50% 38%',
    zoom: 1.22,
    filter: 'sepia(0.14) hue-rotate(-14deg) saturate(1.22) contrast(1.05)',
    accent: 'violet',
    speed: 5.8,
    delay: -2.6,
    variant: 'C',
  },
  {
    id: 'photo-4',
    src: '',
    title: 'Midnight Sparkles',
    caption: 'Replace this card with your favorite night out or celebration snapshot.',
    dateLabel: 'Add Your Photo',
    accent: 'gold',
    speed: 6.9,
    delay: -0.9,
    variant: 'B',
    isPlaceholderArt: true,
    artTheme: 'lanterns',
  },
  {
    id: 'photo-5',
    src: '',
    title: 'Velvet Twilight',
    caption: 'Click "Replace Photos" in the dock to drop in another cherished memory.',
    dateLabel: 'Add Your Photo',
    accent: 'rose',
    speed: 7.8,
    delay: -3.2,
    variant: 'A',
    isPlaceholderArt: true,
    artTheme: 'blossom',
  },
  {
    id: 'photo-6',
    src: '',
    title: 'Golden Horizon',
    caption: 'A space waiting for the next adventure we are about to capture together.',
    dateLabel: 'Add Your Photo',
    accent: 'violet',
    speed: 6.1,
    delay: -1.9,
    variant: 'C',
    isPlaceholderArt: true,
    artTheme: 'stardust',
  },
  {
    id: 'photo-7',
    src: ATTACHED_PORTRAIT_URL,
    title: 'Memories Sign',
    caption: 'Literally glowing under a sign of memories — here is to a thousand more.',
    dateLabel: 'Champagne Tint',
    cropSideBars: true,
    objectPosition: '50% 24%',
    zoom: 1.18,
    filter: 'brightness(1.06) contrast(1.04) sepia(0.18) saturate(1.18)',
    accent: 'gold',
    speed: 7.5,
    delay: -4.1,
    variant: 'A',
  },
  {
    id: 'photo-8',
    src: '',
    title: 'Forever Moments',
    caption: 'Upload any portrait or landscape memory to watch it float in 3D.',
    dateLabel: 'Add Your Photo',
    accent: 'rose',
    speed: 6.6,
    delay: -2.2,
    variant: 'C',
    isPlaceholderArt: true,
    artTheme: 'twilight',
  },
];

export const DEFAULT_WISHES: WishItem[] = [
  {
    id: 'w1',
    text: 'May your days sparkle brighter than the fairy lights above your smile.',
    author: 'Wish for Joy',
  },
  {
    id: 'w2',
    text: 'May every quiet dream in your heart unfold effortlessly this year.',
    author: 'Wish for Grace',
  },
  {
    id: 'w3',
    text: 'May laughter find you often, love surround you deeply, and peace stay close.',
    author: 'Wish for Love',
  },
  {
    id: 'w4',
    text: 'Here is to bold adventures, soft evenings, and memories worth keeping forever.',
    author: 'Wish for Wonder',
  },
  {
    id: 'w5',
    text: 'Never lose the warmth and kindness that make the world better just by having you in it.',
    author: 'Wish for Light',
  },
];

// Default target date set to next birthday moment (24 hours ahead so countdown ticks dramatically right away!)
function getDefaultTargetDate(): string {
  const d = new Date();
  d.setHours(d.getHours() + 18, d.getMinutes() + 42, d.getSeconds() + 15, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const DEFAULT_CONFIG: BirthdayConfig = {
  recipientName: 'Muskan Mam',
  senderName: 'With Warmest Wishes',
  occasionTitle: 'Happy Birthday, Muskan Mam',
  targetDateIso: getDefaultTargetDate(),
  letterTitle: 'Dear Muskan Mam,',
  letterBody:
    'Wishing you a very Happy Birthday! 🎂❤️\n\nMay your special day be filled with happiness, beautiful memories, success, and endless smiles.\n\nMay all your dreams come true.\n\nStay happy, keep smiling, and have a wonderful year ahead! ✨🎉',
  letterSignOff: 'Happy Birthday, Muskan Mam! ❤️',
};
