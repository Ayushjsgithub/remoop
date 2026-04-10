import { Platform } from 'react-native';

export const Colors = {
  // ─── Backgrounds (True OLED) ───────────────────────────────────────
  background:    '#000000',   // Screen background — pure OLED black
  surface:       '#0D0D0D',   // Card / container background
  surfaceRaised: '#141414',   // Input fields, inactive chips
  border:        '#1F1F1F',   // All borders, dividers

  // ─── Pastel Accent Palette ─────────────────────────────────────────
  pastelMint:     '#A8EDC5',  // Primary: progress, active states
  pastelLavender: '#C4B5FD',  // Calendar markers, notifications
  pastelPeach:    '#FDBA74',  // Overdue / warnings
  pastelSky:      '#93C5FD',  // Secondary actions, links
  pastelPink:     '#F9A8D4',  // Extra color option
  brand:          '#C4B5FD',  // NEW: Primary brand accent (Lavender)

  // ─── Semantic Colors ───────────────────────────────────────────────
  danger:        '#FF6B6B',   // Softer red (not harsh EF4444)
  success:       '#A8EDC5',   // Alias of pastelMint

  // ─── Text Hierarchy ────────────────────────────────────────────────
  textPrimary:   '#FFFFFF',   // Main content
  textSecondary: '#6B7280',   // Subtitles, labels
  textMuted:     '#3B3B3B',   // Placeholder text, disabled

  // ─── Backward-compatible aliases ───────────────────────────────────
  accent:        '#A8EDC5',   // → pastelMint
  accentLight:   '#D1FAE5',   // Lighter mint tint
  white:         '#FFFFFF',
  card:          '#0D0D0D',   // → surface
  cardBorder:    '#1F1F1F',   // → border
  inputBg:       '#141414',   // → surfaceRaised
  bannerBg:      '#A8EDC5',   // Kept for SummaryBanner compat

  // ─── User-Selectable Palette (Profile Setup) ───────────────────────
  palette: {
    green:  '#A8EDC5',  // Pastel mint
    orange: '#FDBA74',  // Pastel peach
    blue:   '#93C5FD',  // Pastel sky
    pink:   '#F9A8D4',  // Pastel pink
    purple: '#C4B5FD',  // Pastel lavender
    yellow: '#FDE68A',  // Pastel cream
    cyan:   '#A5F3FC',  // Pastel cyan
    red:    '#FCA5A5',  // Pastel red
  }
};

export const Spacing = {
  xs: 4, 
  sm: 8, 
  md: 12, 
  lg: 16, 
  xl: 20, 
  xxl: 24, 
  huge: 32, 
  massive: 48
};

export const Radius = {
  xs: 4, 
  sm: 8, 
  md: 12, 
  lg: 16, 
  xl: 24, 
  xxl: 28, 
  pill: 999
};

// Shadows removed — they're invisible on OLED. 
// Use colored glow shadows only on specific elevated elements via inline styles if needed.
export const Shadows = {
  none: {},
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  }),
  // Simple dark shadow for contrast on non-black backgrounds (like tab bar)
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  }
};

export const Fonts = {
  // Loaded via useFonts() in _layout.tsx
  regular:   'DM_Sans_400Regular',
  medium:    'DM_Sans_500Medium',
  bold:      'DM_Sans_700Bold',
  extraBold: 'DM_Sans_800ExtraBold',

  // Fallback while fonts load or for UI that needs system default
  sans: Platform.select({ ios: 'System', default: 'normal' }),
};
