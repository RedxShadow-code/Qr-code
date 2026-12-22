export type QrFramePresetId =
  | 'imperial-forest'
  | 'royal-saffron'
  | 'sandalwood-brass'
  | 'classic';

export interface QrFramePreset {
  id: QrFramePresetId;
  name: string;
  subtitle: string;
  imageUrl: string | null;
  accentColor: string;
  textColor: string;
  badgeBg: string;
}

export const QR_FRAME_PRESETS: Record<QrFramePresetId, QrFramePreset> = {
  'imperial-forest': {
    id: 'imperial-forest',
    name: 'Imperial Forest Lotus',
    subtitle: 'Deep green & brushed gold botanical border',
    imageUrl: '/images/qr-frames/imperial-forest-frame.jpg',
    accentColor: '#133223',
    textColor: '#133223',
    badgeBg: '#133223'
  },
  'royal-saffron': {
    id: 'royal-saffron',
    name: 'Royal Saffron Mandala',
    subtitle: 'Warm marigold & antique gold scalloped frame',
    imageUrl: '/images/qr-frames/royal-saffron-frame.jpg',
    accentColor: '#B45309',
    textColor: '#7C2D12',
    badgeBg: '#B45309'
  },
  'sandalwood-brass': {
    id: 'sandalwood-brass',
    name: 'Sandalwood Brass Jali',
    subtitle: 'Fine architectural lattice frame on warm ivory',
    imageUrl: '/images/qr-frames/sandalwood-brass-frame.jpg',
    accentColor: '#5C432D',
    textColor: '#3F2E1E',
    badgeBg: '#5C432D'
  },
  classic: {
    id: 'classic',
    name: 'Classic Ivory Card',
    subtitle: 'Minimalist clean border without artwork overlay',
    imageUrl: null,
    accentColor: '#1E3D2F',
    textColor: '#1F2937',
    badgeBg: '#1E3D2F'
  }
};

export const QR_FRAME_LIST: QrFramePreset[] = [
  QR_FRAME_PRESETS['imperial-forest'],
  QR_FRAME_PRESETS['royal-saffron'],
  QR_FRAME_PRESETS['sandalwood-brass'],
  QR_FRAME_PRESETS['classic']
];
