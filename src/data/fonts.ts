export interface FontOption {
  label: string;
  value: string;
  weights: number[];
}

export const FONTS: FontOption[] = [
  { label: 'Inter', value: "'Inter', sans-serif", weights: [400, 500, 600, 700, 800, 900] },
  { label: 'Space Grotesk', value: "'Space Grotesk', sans-serif", weights: [400, 500, 600, 700] },
  { label: 'Anton', value: "'Anton', sans-serif", weights: [400] },
  { label: 'Bebas Neue', value: "'Bebas Neue', sans-serif", weights: [400] },
  { label: 'Playfair Display', value: "'Playfair Display', serif", weights: [400, 600, 700, 800] },
  { label: 'Instrument Serif', value: "'Instrument Serif', serif", weights: [400] },
  { label: 'Syne', value: "'Syne', sans-serif", weights: [400, 500, 600, 700, 800] },
  { label: 'JetBrains Mono', value: "'JetBrains Mono', monospace", weights: [400, 500, 700] },
];

export const FORMAT_PRESETS = [
  { label: 'Instagram Post', shortLabel: 'Instagram Post', width: 1080, height: 1080, category: 'Social' },
  { label: 'Instagram Story', shortLabel: 'Story 9:16', width: 1080, height: 1920, category: 'Social' },
  { label: 'X / Twitter Post', shortLabel: 'X Post 16:9', width: 1600, height: 900, category: 'Social' },
  { label: 'YouTube Thumbnail', shortLabel: 'YouTube Thumb', width: 1280, height: 720, category: 'Video' },
  { label: 'LinkedIn Banner', shortLabel: 'LinkedIn Banner', width: 1584, height: 396, category: 'Social' },
  { label: 'Facebook Cover', shortLabel: 'FB Cover', width: 1640, height: 624, category: 'Social' },
  { label: 'Poster 4:5', shortLabel: 'Poster 4:5', width: 1080, height: 1350, category: 'Print' },
  { label: 'Presentation 16:9', shortLabel: 'Slide 16:9', width: 1920, height: 1080, category: 'Presentation' },
];

export const SWATCH_COLORS = [
  '#111111', '#1F2430', '#4B5563', '#9CA3AF', '#E5E7EB', '#F2EDE4', '#FFFFFF',
  '#E63B2E', '#F97316', '#F5C518', '#E8FF3A', '#16A34A', '#0D9488', '#38BDF8',
  '#2563EB', '#6E56CF', '#A855F7', '#EC4899', '#FB7185', '#7C2D12', '#D6C7B2', '#2B1D16',
];

export const GRADIENT_PRESETS = [
  'linear-gradient(135deg, #6E56CF 0%, #2E1065 100%)',
  'linear-gradient(135deg, #F43F5E 0%, #FB923C 100%)',
  'linear-gradient(135deg, #0F172A 0%, #334155 100%)',
  'linear-gradient(135deg, #E0E7FF 0%, #FCE7F3 100%)',
  'linear-gradient(160deg, #0B0B10 0%, #2A1B4E 60%, #6E56CF 100%)',
  'linear-gradient(135deg, #0F766E 0%, #34D399 100%)',
  'linear-gradient(180deg, #F5F0E6 0%, #E2D5BE 100%)',
  'linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #38BDF8 100%)',
];
