import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';

export type IconName =
  | 'camera'
  | 'mic'
  | 'keyboard'
  | 'minus'
  | 'plus'
  | 'close'
  | 'today'
  | 'health'
  | 'document'
  | 'me';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorToken;
}

/**
 * Decorative only: always inside a labelled control, which is what screen readers announce.
 * A small hand-drawn set (1.75 stroke, round caps) so icons match the type, not a library. */
export function Icon({ name, size = 22, color = 'text' }: IconProps) {
  const stroke = colors[color];
  const common = {
    stroke,
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'camera' ? (
        <>
          <Path
            d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"
            {...common}
          />
          <Circle cx={12} cy={12.5} r={3.25} {...common} />
        </>
      ) : null}
      {name === 'mic' ? (
        <>
          <Path d="M9 6.5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z" {...common} />
          <Path d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3" {...common} />
        </>
      ) : null}
      {name === 'keyboard' ? (
        <>
          <Path
            d="M5.5 6h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"
            {...common}
          />
          <Path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8" {...common} />
        </>
      ) : null}
      {name === 'minus' ? <Path d="M6 12h12" {...common} /> : null}
      {name === 'plus' ? <Path d="M12 6v12M6 12h12" {...common} /> : null}
      {name === 'close' ? <Path d="M7 7l10 10M17 7L7 17" {...common} /> : null}
      {name === 'today' ? (
        <>
          <Circle cx={12} cy={12} r={7.5} {...common} />
          <Path d="M12 8v4l2.5 2" {...common} />
        </>
      ) : null}
      {name === 'health' ? <Path d="M3.5 12h4l2-5 4 10 2-5h5" {...common} /> : null}
      {name === 'me' ? (
        <>
          <Circle cx={12} cy={8.5} r={3.5} {...common} />
          <Path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" {...common} />
        </>
      ) : null}
      {name === 'document' ? (
        <>
          <Path
            d="M7 3.5h6.5L18 8v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"
            {...common}
          />
          <Path d="M13 3.5V8h5M9 13h6M9 16.5h4" {...common} />
        </>
      ) : null}
    </Svg>
  );
}
