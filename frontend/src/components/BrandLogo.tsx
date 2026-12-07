import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Palette } from '@/constants/theme';

interface BrandLogoProps {
  size?: number;
}

/**
 * Custom vector emblem for AccessOne AI:
 * A rounded navy shield-badge housing a stylized multimodal eye/wave/bridge ring.
 */
export function BrandLogo({ size = 72 }: BrandLogoProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      accessibilityLabel="AccessOne AI Logo"
      accessible>
      <Rect x="4" y="4" width="88" height="88" rx="26" fill={Palette.navy800} />
      <Rect
        x="6"
        y="6"
        width="84"
        height="84"
        rx="24"
        stroke={Palette.blue400}
        strokeWidth="2.5"
        fill="none"
      />
      {/* Outer inclusive ring */}
      <Circle cx="48" cy="48" r="24" stroke={Palette.blue200} strokeWidth="3.5" fill="none" />
      {/* Multimodal wave arc */}
      <Path
        d="M28 50C33 38 40 34 48 34C56 34 63 38 68 50"
        stroke={Palette.white}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Center focus node */}
      <Circle cx="48" cy="52" r="7.5" fill={Palette.blue400} />
      <Circle cx="48" cy="52" r="3" fill={Palette.white} />
    </Svg>
  );
}
