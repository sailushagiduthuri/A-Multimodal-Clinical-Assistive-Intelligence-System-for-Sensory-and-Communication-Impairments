import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { Palette } from '@/constants/theme';
import { HandLandmarkPoint } from '@/types/sign';

interface SignPoseDiagramProps {
  poseKey: string;
  size?: number;
}

/**
 * Clean vector ISL hand posture demonstration card icon.
 * Renders finger extension patterns and directional motion arrows.
 */
export function SignPoseDiagram({ poseKey, size = 76 }: SignPoseDiagramProps) {
  const fingers = {
    thumb: ['open_palm', 'thumbs_up', 'call_hand', 'chin_forward', 'chest_circle'].includes(poseKey),
    index: [
      'open_palm',
      'one_finger',
      'two_fingers',
      'three_fingers',
      'four_fingers',
      'chin_forward',
      'chest_circle',
      'roof',
    ].includes(poseKey),
    middle: [
      'open_palm',
      'two_fingers',
      'three_fingers',
      'four_fingers',
      'chin_forward',
      'chest_circle',
      'roof',
    ].includes(poseKey),
    ring: ['open_palm', 'three_fingers', 'four_fingers', 'chin_forward', 'chest_circle'].includes(
      poseKey
    ),
    pinky: ['open_palm', 'four_fingers', 'call_hand', 'chin_forward', 'chest_circle'].includes(
      poseKey
    ),
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <Rect x="2" y="2" width="76" height="76" rx="18" fill={Palette.navy900} />
      {/* Palm base */}
      <Rect x="25" y="38" width="30" height="24" rx="10" fill={Palette.blue400} />
      {/* Thumb */}
      {fingers.thumb ? (
        <Line
          x1="27"
          y1="48"
          x2={poseKey === 'thumbs_up' ? 32 : 16}
          y2={poseKey === 'thumbs_up' ? 22 : 38}
          stroke={Palette.white}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      ) : (
        <Line
          x1="28"
          y1="48"
          x2="40"
          y2="48"
          stroke={Palette.navy800}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      )}
      {/* Index */}
      <Line
        x1="31"
        y1="38"
        x2="31"
        y2={fingers.index ? 15 : 33}
        stroke={fingers.index ? Palette.white : Palette.blue200}
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Middle */}
      <Line
        x1="38"
        y1="38"
        x2="38"
        y2={fingers.middle ? 12 : 33}
        stroke={fingers.middle ? Palette.white : Palette.blue200}
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Ring */}
      <Line
        x1="45"
        y1="38"
        x2="45"
        y2={fingers.ring ? 15 : 33}
        stroke={fingers.ring ? Palette.white : Palette.blue200}
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Pinky */}
      <Line
        x1="52"
        y1="38"
        x2="52"
        y2={fingers.pinky ? 20 : 33}
        stroke={fingers.pinky ? Palette.white : Palette.blue200}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* Motion hint arc for dynamic signs */}
      {(poseKey === 'chest_circle' || poseKey === 'chin_forward') && (
        <Path
          d="M 18 66 Q 40 73 62 66"
          stroke={Palette.blue200}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {poseKey === 'pinch' && (
        <Circle cx="40" cy="24" r="6" fill={Palette.white} />
      )}
    </Svg>
  );
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

interface HandLandmarkOverlayProps {
  landmarks: HandLandmarkPoint[];
}

/**
 * Draws the 21 MediaPipe hand landmarks & bone connections directly over a photo.
 */
export function HandLandmarkOverlay({ landmarks }: HandLandmarkOverlayProps) {
  if (landmarks.length < 21) return null;

  return (
    <Svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {HAND_CONNECTIONS.map(([a, b]) => (
        <Line
          key={`${a}-${b}`}
          x1={landmarks[a].x * 100}
          y1={landmarks[a].y * 100}
          x2={landmarks[b].x * 100}
          y2={landmarks[b].y * 100}
          stroke={Palette.blue400}
          strokeWidth="1.2"
        />
      ))}
      {landmarks.map((pt, idx) => (
        <Circle
          key={idx}
          cx={pt.x * 100}
          cy={pt.y * 100}
          r={idx === 0 ? 2.2 : 1.5}
          fill={idx % 4 === 0 && idx > 0 ? Palette.white : Palette.blue200}
        />
      ))}
    </Svg>
  );
}
