// ════════════════════════════════════════════════════════════
//  Quick Cuts — SVG Icons (Material Symbols accurate)
//  Inline SVG icons - no font dependencies
// ════════════════════════════════════════════════════════════

import React from 'react';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { iconSize } from '../theme/tokens';

interface IconProps {
  size?: number;
  color?: string;
  filled?: boolean;
}

// ─── Navigation Icons ──────────────────────────────────────

export const HomeIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M4 21V9L12 3L20 9V21H14V14H10V21H4Z"
        fill={color}
      />
    ) : (
      <Path
        d="M6 19H9V13H15V19H18V10L12 5.5L6 10V19ZM4 21V9L12 3L20 9V21H13V15H11V21H4Z"
        fill={color}
      />
    )}
  </Svg>
);

export const ExploreIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-3.5-5.5l7-3 3-7-7 3-3 7zm3.5-3a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"
        fill={color}
      />
    ) : (
      <Path
        d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-2a8 8 0 100-16 8 8 0 000 16zm-3.5-3.5l3-7 7-3-3 7-7 3zm3.5-3a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"
        fill={color}
      />
    )}
  </Svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M19 4H18V2H16V4H8V2H6V4H5C3.89 4 3 4.9 3 6V20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V10H19V20ZM19 8H5V6H19V8Z"
        fill={color}
      />
    ) : (
      <Path
        d="M19 4H18V2H16V4H8V2H6V4H5C3.89 4 3.01 4.9 3.01 6L3 20C3 21.1 3.89 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM19 20H5V9H19V20ZM19 7H5V6H19V7ZM7 11H12V16H7V11Z"
        fill={color}
      />
    )}
  </Svg>
);

export const ChatIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M20 2H4C2.9 2 2.01 2.9 2.01 4L2 22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2Z"
        fill={color}
      />
    ) : (
      <Path
        d="M20 2H4C2.9 2 2.01 2.9 2.01 4L2 22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2ZM20 16H5.17L4 17.17V4H20V16Z"
        fill={color}
      />
    )}
  </Svg>
);

export const PersonIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z"
        fill={color}
      />
    ) : (
      <Path
        d="M12 6C13.1 6 14 6.9 14 8C14 9.1 13.1 10 12 10C10.9 10 10 9.1 10 8C10 6.9 10.9 6 12 6ZM12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14ZM6 18C6.22 16.28 9.31 16 12 16C14.7 16 17.8 16.29 18 18H6Z"
        fill={color}
      />
    )}
  </Svg>
);

export const DashboardIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M3 13H11V3H3V13ZM3 21H11V15H3V21ZM13 21H21V11H13V21ZM13 3V9H21V3H13Z"
        fill={color}
      />
    ) : (
      <Path
        d="M3 13H11V3H3V13ZM5 5H9V11H5V5ZM3 21H11V15H3V21ZM5 17H9V19H5V17ZM13 3V9H21V3H13ZM19 7H15V5H19V7ZM13 21H21V11H13V21ZM15 13H19V19H15V13Z"
        fill={color}
      />
    )}
  </Svg>
);

export const GroupsIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M12 12.75C13.63 12.75 15.07 13.14 16.24 13.65C17.32 14.13 18 15.21 18 16.38V18H6V16.39C6 15.21 6.68 14.13 7.76 13.66C8.93 13.14 10.37 12.75 12 12.75ZM4 13C5.1 13 6 12.1 6 11C6 9.9 5.1 9 4 9C2.9 9 2 9.9 2 11C2 12.1 2.9 13 4 13ZM5.13 14.1C4.76 14.04 4.39 14 4 14C3.01 14 2.07 14.21 1.22 14.58C0.48 14.9 0 15.62 0 16.43V18H4.5V16.39C4.5 15.56 4.73 14.78 5.13 14.1ZM20 13C21.1 13 22 12.1 22 11C22 9.9 21.1 9 20 9C18.9 9 18 9.9 18 11C18 12.1 18.9 13 20 13ZM24 16.43C24 15.62 23.52 14.9 22.78 14.58C21.93 14.21 20.99 14 20 14C19.61 14 19.24 14.04 18.87 14.1C19.27 14.78 19.5 15.56 19.5 16.39V18H24V16.43ZM12 6C13.66 6 15 7.34 15 9C15 10.66 13.66 12 12 12C10.34 12 9 10.66 9 9C9 7.34 10.34 6 12 6Z"
        fill={color}
      />
    ) : (
      <Path
        d="M12 12.75C13.63 12.75 15.07 13.14 16.24 13.65C17.32 14.13 18 15.21 18 16.38V18H6V16.39C6 15.21 6.68 14.13 7.76 13.66C8.93 13.14 10.37 12.75 12 12.75ZM4 13C5.1 13 6 12.1 6 11C6 9.9 5.1 9 4 9C2.9 9 2 9.9 2 11C2 12.1 2.9 13 4 13ZM5.13 14.1C4.76 14.04 4.39 14 4 14C3.01 14 2.07 14.21 1.22 14.58C0.48 14.9 0 15.62 0 16.43V18H4.5V16.39C4.5 15.56 4.73 14.78 5.13 14.1ZM20 13C21.1 13 22 12.1 22 11C22 9.9 21.1 9 20 9C18.9 9 18 9.9 18 11C18 12.1 18.9 13 20 13ZM24 16.43C24 15.62 23.52 14.9 22.78 14.58C21.93 14.21 20.99 14 20 14C19.61 14 19.24 14.04 18.87 14.1C19.27 14.78 19.5 15.56 19.5 16.39V18H24V16.43ZM12 6C13.66 6 15 7.34 15 9C15 10.66 13.66 12 12 12C10.34 12 9 10.66 9 9C9 7.34 10.34 6 12 6ZM12 8C11.45 8 11 8.45 11 9C11 9.55 11.45 10 12 10C12.55 10 13 9.55 13 9C13 8.45 12.55 8 12 8ZM12 14.75C10.1 14.75 8 15.67 8 16.39V16H16V16.39C16 15.66 13.9 14.75 12 14.75Z"
        fill={color}
      />
    )}
  </Svg>
);

export const AnalyticsIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM9 17H7V10H9V17ZM13 17H11V7H13V17ZM17 17H15V13H17V17Z"
        fill={color}
      />
    ) : (
      <Path
        d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM19 19H5V5H19V19ZM7 10H9V17H7V10ZM11 7H13V17H11V7ZM15 13H17V17H15V13Z"
        fill={color}
      />
    )}
  </Svg>
);

// ─── Action Icons ──────────────────────────────────────────

export const SearchIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15.5 14H14.71L14.43 13.73C15.41 12.59 16 11.11 16 9.5C16 5.91 13.09 3 9.5 3C5.91 3 3 5.91 3 9.5C3 13.09 5.91 16 9.5 16C11.11 16 12.59 15.41 13.73 14.43L14 14.71V15.5L19 20.49L20.49 19L15.5 14ZM9.5 14C7.01 14 5 11.99 5 9.5C5 7.01 7.01 5 9.5 5C11.99 5 14 7.01 14 9.5C14 11.99 11.99 14 9.5 14Z"
      fill={color}
    />
  </Svg>
);

export const FilterIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 17V19H9V17H3ZM3 5V7H13V5H3ZM13 21V19H21V17H13V15H11V21H13ZM7 9V11H3V13H7V15H9V9H7ZM21 13V11H11V13H21ZM15 9H17V7H21V5H17V3H15V9Z"
      fill={color}
    />
  </Svg>
);

export const NotificationIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.9 22 12 22ZM18 16V11C18 7.93 16.37 5.36 13.5 4.68V4C13.5 3.17 12.83 2.5 12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.68C7.64 5.36 6 7.92 6 11V16L4 18V19H20V18L18 16Z"
        fill={color}
      />
    ) : (
      <Path
        d="M12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.89 22 12 22ZM18 16V11C18 7.93 16.36 5.36 13.5 4.68V4C13.5 3.17 12.83 2.5 12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.68C7.63 5.36 6 7.92 6 11V16L4 18V19H20V18L18 16ZM16 17H8V11C8 8.52 9.51 6.5 12 6.5C14.49 6.5 16 8.52 16 11V17Z"
        fill={color}
      />
    )}
  </Svg>
);

export const EditIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25ZM20.71 7.04C21.1 6.65 21.1 6.02 20.71 5.63L18.37 3.29C17.98 2.9 17.35 2.9 16.96 3.29L15.13 5.12L18.88 8.87L20.71 7.04Z"
      fill={color}
    />
  </Svg>
);

export const LocationIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2ZM12 11.5C10.62 11.5 9.5 10.38 9.5 9C9.5 7.62 10.62 6.5 12 6.5C13.38 6.5 14.5 7.62 14.5 9C14.5 10.38 13.38 11.5 12 11.5Z"
        fill={color}
      />
    ) : (
      <Path
        d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2ZM7 9C7 6.24 9.24 4 12 4C14.76 4 17 6.24 17 9C17 11.88 14.12 16.19 12 18.88C9.92 16.21 7 11.85 7 9ZM9.5 9C9.5 10.38 10.62 11.5 12 11.5C13.38 11.5 14.5 10.38 14.5 9C14.5 7.62 13.38 6.5 12 6.5C10.62 6.5 9.5 7.62 9.5 9Z"
        fill={color}
      />
    )}
  </Svg>
);

export const StarIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFD700',
  filled = true 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M12 17.27L18.18 21L16.54 13.97L22 9.24L14.81 8.63L12 2L9.19 8.63L2 9.24L7.46 13.97L5.82 21L12 17.27Z"
        fill={color}
      />
    ) : (
      <Path
        d="M22 9.24L14.81 8.62L12 2L9.19 8.63L2 9.24L7.46 13.97L5.82 21L12 17.27L18.18 21L16.54 13.97L22 9.24ZM12 15.4L8.24 17.67L9.24 13.39L5.92 10.51L10.3 10.13L12 6.1L13.71 10.14L18.09 10.52L14.77 13.4L15.77 17.68L12 15.4Z"
        fill={color}
      />
    )}
  </Svg>
);

export const BoltIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#3CBCB0' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 21H13L13.5 15H17L10 3V9H7L11 21Z"
      fill={color}
    />
  </Svg>
);

export const AddIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 13H13V19H11V13H5V11H11V5H13V11H19V13Z"
      fill={color}
    />
  </Svg>
);

export const RemoveIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 13H5V11H19V13Z"
      fill={color}
    />
  </Svg>
);

export const ArrowForwardIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 4L10.59 5.41L16.17 11H4V13H16.17L10.59 18.59L12 20L20 12L12 4Z"
      fill={color}
    />
  </Svg>
);

export const ArrowBackIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 11H7.83L13.42 5.41L12 4L4 12L12 20L13.41 18.59L7.83 13H20V11Z"
      fill={color}
    />
  </Svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10 6L8.59 7.41L13.17 12L8.59 16.59L10 18L16 12L10 6Z"
      fill={color}
    />
  </Svg>
);

export const CloseIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12L19 6.41Z"
      fill={color}
    />
  </Svg>
);

export const CheckIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 16.17L4.83 12L3.41 13.41L9 19L21 7L19.59 5.59L9 16.17Z"
      fill={color}
    />
  </Svg>
);

export const StorefrontIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF',
  filled = false 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path
        d="M18.36 9L18.96 12H5.04L5.64 9H18.36ZM20 4H4V6H20V4ZM20 7H4L3 12V14H4V20H14V14H18V20H20V14H21V12L20 7ZM6 18V14H12V18H6Z"
        fill={color}
      />
    ) : (
      <Path
        d="M18.36 9L18.96 12H5.04L5.64 9H18.36ZM20 4H4V6H20V4ZM20 7H4L3 12V14H4V20H14V14H18V20H20V14H21V12L20 7ZM12 18H6V14H12V18Z"
        fill={color}
      />
    )}
  </Svg>
);

export const ChairIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 13C7 11.9 7.9 11 9 11H15C16.1 11 17 11.9 17 13V15H19V9H5V15H7V13ZM15 4H9C7.34 4 6 5.34 6 7V8H18V7C18 5.34 16.66 4 15 4ZM5 16V17H6.29L6 19H8L8.5 17H15.5L16 19H18L17.71 17H19V16H5Z"
      fill={color}
    />
  </Svg>
);

export const NotificationActiveIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 16V11C18 7.93 16.37 5.36 13.5 4.68V4C13.5 3.17 12.83 2.5 12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.68C7.64 5.36 6 7.92 6 11V16L4 18V19H20V18L18 16ZM12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.9 22 12 22ZM7.58 4.08L6.15 2.65C3.75 4.48 2.17 7.3 2.03 10.5H4.03C4.18 7.85 5.54 5.53 7.58 4.08ZM19.97 10.5H21.97C21.82 7.3 20.24 4.48 17.85 2.65L16.43 4.08C18.45 5.53 19.82 7.85 19.97 10.5Z"
      fill={color}
    />
  </Svg>
);

export const HistoryIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M13 3C8.03 3 4 7.03 4 12H1L4.89 15.89L4.96 16.03L9 12H6C6 8.13 9.13 5 13 5C16.87 5 20 8.13 20 12C20 15.87 16.87 19 13 19C11.07 19 9.32 18.21 8.06 16.94L6.64 18.36C8.27 19.99 10.51 21 13 21C17.97 21 22 16.97 22 12C22 7.03 17.97 3 13 3ZM12 8V13L16.28 15.54L17 14.33L13.5 12.25V8H12Z"
      fill={color}
    />
  </Svg>
);

export const QueueIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 10.5C3.17 10.5 2.5 11.17 2.5 12C2.5 12.83 3.17 13.5 4 13.5C4.83 13.5 5.5 12.83 5.5 12C5.5 11.17 4.83 10.5 4 10.5ZM4 4.5C3.17 4.5 2.5 5.17 2.5 6C2.5 6.83 3.17 7.5 4 7.5C4.83 7.5 5.5 6.83 5.5 6C5.5 5.17 4.83 4.5 4 4.5ZM4 16.5C3.17 16.5 2.5 17.18 2.5 18C2.5 18.82 3.18 19.5 4 19.5C4.82 19.5 5.5 18.82 5.5 18C5.5 17.18 4.83 16.5 4 16.5ZM7 19H21V17H7V19ZM7 13H21V11H7V13ZM7 5V7H21V5H7Z"
      fill={color}
    />
  </Svg>
);

export const CalendarAddIcon: React.FC<IconProps> = ({ 
  size = iconSize.md, 
  color = '#FFFFFF' 
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 3H18V1H16V3H8V1H6V3H5C3.89 3 3.01 3.9 3.01 5L3 19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM19 19H5V8H19V19ZM11 10H13V13H16V15H13V18H11V15H8V13H11V10Z"
      fill={color}
    />
  </Svg>
);

// ─── Profile & Settings Icons ──────────────────────────────

export const EmailIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 4H4C2.9 4 2.01 4.9 2.01 6L2 18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4ZM20 8L12 13L4 8V6L12 11L20 6V8Z" fill={color} />
  </Svg>
);

export const PhoneIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6.62 10.79C8.06 13.62 10.38 15.94 13.21 17.38L15.41 15.18C15.69 14.9 16.08 14.82 16.43 14.93C17.55 15.3 18.75 15.5 20 15.5C20.55 15.5 21 15.95 21 16.5V20C21 20.55 20.55 21 20 21C10.61 21 3 13.39 3 4C3 3.45 3.45 3 4 3H7.5C8.05 3 8.5 3.45 8.5 4C8.5 5.25 8.7 6.45 9.07 7.57C9.18 7.92 9.1 8.31 8.82 8.59L6.62 10.79Z" fill={color} />
  </Svg>
);

export const CameraIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 15.2C13.77 15.2 15.2 13.77 15.2 12C15.2 10.23 13.77 8.8 12 8.8C10.23 8.8 8.8 10.23 8.8 12C8.8 13.77 10.23 15.2 12 15.2ZM9 2L7.17 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4H16.83L15 2H9ZM12 17C9.24 17 7 14.76 7 12C7 9.24 9.24 7 12 7C14.76 7 17 9.24 17 12C17 14.76 14.76 17 12 17Z" fill={color} />
  </Svg>
);

export const GiftIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 6H17.82C17.93 5.69 18 5.35 18 5C18 3.34 16.66 2 15 2C13.95 2 13.04 2.54 12.5 3.35L12 4.02L11.5 3.34C10.96 2.54 10.05 2 9 2C7.34 2 6 3.34 6 5C6 5.35 6.07 5.69 6.18 6H4C2.89 6 2.01 6.89 2.01 8L2 19C2 20.11 2.89 21 4 21H20C21.11 21 22 20.11 22 19V8C22 6.89 21.11 6 20 6ZM15 4C15.55 4 16 4.45 16 5C16 5.55 15.55 6 15 6C14.45 6 14 5.55 14 5C14 4.45 14.45 4 15 4ZM9 4C9.55 4 10 4.45 10 5C10 5.55 9.55 6 9 6C8.45 6 8 5.55 8 5C8 4.45 8.45 4 9 4ZM20 19H4V17H20V19ZM20 14H4V8H9.08L7 10.83L8.62 12L11 8.76L12 7.4L13 8.76L15.38 12L17 10.83L14.92 8H20V14Z" fill={color} />
  </Svg>
);

export const HeartIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
  filled = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {filled ? (
      <Path d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z" fill={color} />
    ) : (
      <Path d="M16.5 3C14.76 3 13.09 3.81 12 5.09C10.91 3.81 9.24 3 7.5 3C4.42 3 2 5.42 2 8.5C2 12.28 5.4 15.36 10.55 20.04L12 21.35L13.45 20.03C18.6 15.36 22 12.28 22 8.5C22 5.42 19.58 3 16.5 3ZM12.1 18.55L12 18.65L11.9 18.55C7.14 14.24 4 11.39 4 8.5C4 6.5 5.5 5 7.5 5C9.04 5 10.54 5.99 11.07 7.36H12.94C13.46 5.99 14.96 5 16.5 5C18.5 5 20 6.5 20 8.5C20 11.39 16.86 14.24 12.1 18.55Z" fill={color} />
    )}
  </Svg>
);

export const LockIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8H17V6C17 3.24 14.76 1 12 1C9.24 1 7 3.24 7 6V8H6C4.9 8 4 8.9 4 10V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V10C20 8.9 19.1 8 18 8ZM12 17C10.9 17 10 16.1 10 15C10 13.9 10.9 13 12 13C13.1 13 14 13.9 14 15C14 16.1 13.1 17 12 17ZM15.1 8H8.9V6C8.9 4.29 10.29 2.9 12 2.9C13.71 2.9 15.1 4.29 15.1 6V8Z" fill={color} />
  </Svg>
);

export const LogoutIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 7L15.59 8.41L18.17 11H8V13H18.17L15.59 15.58L17 17L22 12L17 7ZM4 5H12V3H4C2.9 3 2 3.9 2 5V19C2 20.1 2.9 21 4 21H12V19H4V5Z" fill={color} />
  </Svg>
);

export const SunIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6.76 4.84L4.96 3.05L3.55 4.46L5.34 6.25L6.76 4.84ZM4 10.5H1V12.5H4V10.5ZM13 0.55H11V3.5H13V0.55ZM20.45 4.46L19.04 3.05L17.25 4.84L18.66 6.25L20.45 4.46ZM17.24 18.16L19.03 19.96L20.44 18.55L18.64 16.76L17.24 18.16ZM20 10.5V12.5H23V10.5H20ZM12 5.5C8.41 5.5 5.5 8.41 5.5 12C5.5 15.59 8.41 18.5 12 18.5C15.59 18.5 18.5 15.59 18.5 12C18.5 8.41 15.59 5.5 12 5.5ZM11 22.45H13V19.5H11V22.45ZM3.55 18.54L4.96 19.95L6.75 18.15L5.34 16.74L3.55 18.54Z" fill={color} />
  </Svg>
);

export const MoonIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M10 2C8.18 2 6.47 2.53 5.01 3.43C7.58 5.07 9.28 7.95 9.28 11.25C9.28 14.56 7.58 17.43 5.01 19.07C6.47 19.97 8.18 20.5 10 20.5C15.52 20.5 20 16.02 20 10.5C20 4.98 15.52 0.5 10 0.5C9.97 0.5 10 2 10 2Z" fill={color} />
  </Svg>
);

export const TagIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21.41 11.58L12.41 2.58C12.05 2.22 11.55 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.55 2.22 12.05 2.59 12.42L11.59 21.42C11.95 21.78 12.45 22 13 22C13.55 22 14.05 21.78 14.41 21.41L21.41 14.41C21.78 14.05 22 13.55 22 13C22 12.45 21.77 11.94 21.41 11.58ZM5.5 7C4.67 7 4 6.33 4 5.5C4 4.67 4.67 4 5.5 4C6.33 4 7 4.67 7 5.5C7 6.33 6.33 7 5.5 7Z" fill={color} />
  </Svg>
);

export const BadgeIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20 7H16V5L14 3H10L8 5V7H4C2.9 7 2 7.9 2 9V14C2 15.11 2.89 16 4 16H9.5V14H4V9H20V14H14.5V16H20C21.1 16 22 15.1 22 14V9C22 7.9 21.1 7 20 7ZM14 7H10V5H14V7Z" fill={color} />
    <Path d="M12 18L15 16H9L12 18ZM12 14L9 16H15L12 14Z" fill={color} />
  </Svg>
);

export const ContentCutIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9.64 7.64C9.87 7.14 10 6.59 10 6C10 3.79 8.21 2 6 2C3.79 2 2 3.79 2 6C2 8.21 3.79 10 6 10C6.59 10 7.14 9.87 7.64 9.64L10 12L7.64 14.36C7.14 14.13 6.59 14 6 14C3.79 14 2 15.79 2 18C2 20.21 3.79 22 6 22C8.21 22 10 20.21 10 18C10 17.41 9.87 16.86 9.64 16.36L12 14L19 21H22V20L9.64 7.64ZM6 8C4.9 8 4 7.11 4 6C4 4.89 4.9 4 6 4C7.1 4 8 4.89 8 6C8 7.11 7.1 8 6 8ZM6 20C4.9 20 4 19.11 4 18C4 16.89 4.9 16 6 16C7.1 16 8 16.89 8 18C8 19.11 7.1 20 6 20ZM12 12.5C11.72 12.5 11.5 12.28 11.5 12C11.5 11.72 11.72 11.5 12 11.5C12.28 11.5 12.5 11.72 12.5 12C12.5 12.28 12.28 12.5 12 12.5ZM19 3L14.01 8L16.01 10.01L22 4V3H19Z" fill={color} />
  </Svg>
);

export const ShieldCheckIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1ZM10 17L6 13L7.41 11.59L10 14.17L16.59 7.58L18 9L10 17Z" fill={color} />
  </Svg>
);

export const TicketIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22 10V6C22 4.89 21.1 4 20 4H4C2.9 4 2.01 4.89 2.01 6V10C3.11 10 4 10.9 4 12C4 13.1 3.11 14 2 14V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V14C20.9 14 20 13.1 20 12C20 10.9 20.9 10 22 10ZM20 8.54C18.81 9.23 18 10.53 18 12C18 13.47 18.81 14.77 20 15.46V18H4V15.46C5.19 14.77 6 13.47 6 12C6 10.52 5.2 9.23 4.01 8.54L4 6H20V8.54Z" fill={color} />
  </Svg>
);

// ─── Additional Icons for Dashboard & New Screens ──────────

export const TuneIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 17V19H9V17H3ZM3 5V7H13V5H3ZM13 21V19H21V17H13V15H11V21H13ZM7 9V11H3V13H7V15H9V9H7ZM21 13V11H11V13H21ZM15 9H17V7H21V5H17V3H15V9Z" fill={color} />
  </Svg>
);

export const BarChartIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 9.2H8V19H5V9.2ZM10.6 5H13.4V19H10.6V5ZM16.2 13H19V19H16.2V13Z" fill={color} />
  </Svg>
);

export const TrendingUpIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M16 6L18.29 8.29L13.41 13.17L9.41 9.17L2 16.59L3.41 18L9.41 12L13.41 16L19.71 9.71L22 12V6H16Z" fill={color} />
  </Svg>
);

export const CurrencyRupeeIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13.66 7C13.1 5.82 11.9 5 10.5 5H6V7H10.5C11.33 7 12 7.67 12 8.5C12 9.33 11.33 10 10.5 10H6V12H9.74L14 19H16.28L12.1 12.37C13.38 11.75 14.23 10.45 14.23 8.95C14.23 8.21 14.03 7.53 13.66 7ZM6 13V15H10.5C11.33 15 12 14.33 12 13.5H6Z" fill={color} />
  </Svg>
);

export const TimerIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 1H9V3H15V1ZM11 14H13V8H11V14ZM19.03 7.39L20.45 5.97C20.02 5.46 19.55 4.98 19.04 4.56L17.62 5.98C16.07 4.74 14.12 4 12 4C7.03 4 3 8.03 3 13C3 17.97 7.02 22 12 22C16.98 22 21 17.97 21 13C21 10.88 20.26 8.93 19.03 7.39ZM12 20C8.13 20 5 16.87 5 13C5 9.13 8.13 6 12 6C15.87 6 19 9.13 19 13C19 16.87 15.87 20 12 20Z" fill={color} />
  </Svg>
);

export const PersonAddIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M15 12C17.21 12 19 10.21 19 8C19 5.79 17.21 4 15 4C12.79 4 11 5.79 11 8C11 10.21 12.79 12 15 12ZM6 10V7H4V10H1V12H4V15H6V12H9V10H6ZM15 14C12.33 14 7 15.34 7 18V20H23V18C23 15.34 17.67 14 15 14Z" fill={color} />
  </Svg>
);

export const RocketLaunchIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2.5C12 2.5 7 7.03 7 11.5C7 14.26 8.81 16.59 11.35 17.35L8.35 20.35L9.76 21.76L12 19.52L14.24 21.76L15.65 20.35L12.65 17.35C15.19 16.59 17 14.26 17 11.5C17 7.03 12 2.5 12 2.5ZM12 15.5C10.07 15.5 8.5 13.93 8.5 12C8.5 10.07 10.07 8.5 12 8.5C13.93 8.5 15.5 10.07 15.5 12C15.5 13.93 13.93 15.5 12 15.5ZM12 10.5C11.17 10.5 10.5 11.17 10.5 12C10.5 12.83 11.17 13.5 12 13.5C12.83 13.5 13.5 12.83 13.5 12C13.5 11.17 12.83 10.5 12 10.5Z" fill={color} />
  </Svg>
);

export const AddPhotoIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 7V5H17V7H15V9H17V11H19V9H21V7H19ZM16 14.5C16 13.12 14.88 12 13.5 12C12.12 12 11 13.12 11 14.5C11 15.88 12.12 17 13.5 17C14.88 17 16 15.88 16 14.5ZM20 4H16.83L15 2H9L7.17 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V9L20 11V18H4V6H8.05L9.88 4H14V3H9L7.17 4H4Z" fill={color} />
  </Svg>
);

export const WifiIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M1 9L3 11C7.97 6.03 16.03 6.03 21 11L23 9C17.03 3.03 6.97 3.03 1 9ZM9 17L12 20L15 17C13.35 15.34 10.66 15.34 9 17ZM5 13L7 15C9.76 12.24 14.24 12.24 17 15L19 13C15.14 9.14 8.87 9.14 5 13Z" fill={color} />
  </Svg>
);

export const LocalParkingIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M13 3H6V21H10V15H13C16.31 15 19 12.31 19 9C19 5.69 16.31 3 13 3ZM13.2 11H10V7H13.2C14.3 7 15.2 7.9 15.2 9C15.2 10.1 14.3 11 13.2 11Z" fill={color} />
  </Svg>
);

export const AcUnitIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22 11H17.83L21.07 7.76L19.66 6.34L15 11H13V9L17.66 4.34L16.24 2.93L13 6.17V2H11V6.17L7.76 2.93L6.34 4.34L11 9V11H9L4.34 6.34L2.93 7.76L6.17 11H2V13H6.17L2.93 16.24L4.34 17.66L9 13H11V15L6.34 19.66L7.76 21.07L11 17.83V22H13V17.83L16.24 21.07L17.66 19.66L13 15V13H15L19.66 17.66L21.07 16.24L17.83 13H22V11Z" fill={color} />
  </Svg>
);

export const DomainIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 7V3H2V21H22V7H12ZM6 19H4V17H6V19ZM6 15H4V13H6V15ZM6 11H4V9H6V11ZM6 7H4V5H6V7ZM10 19H8V17H10V19ZM10 15H8V13H10V15ZM10 11H8V9H10V11ZM10 7H8V5H10V7ZM20 19H12V17H14V15H12V13H14V11H12V9H20V19ZM18 11H16V13H18V11ZM18 15H16V17H18V15Z" fill={color} />
  </Svg>
);

export const NearMeIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 3L3 10.53V11.51L9.84 14.16L12.48 21H13.46L21 3Z" fill={color} />
  </Svg>
);

export const ScheduleIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11.99 2C6.47 2 2 6.48 2 12C2 17.52 6.47 22 11.99 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 11.99 2ZM12 20C7.58 20 4 16.42 4 12C4 7.58 7.58 4 12 4C16.42 4 20 7.58 20 12C20 16.42 16.42 20 12 20ZM12.5 7H11V13L16.25 16.15L17 14.92L12.5 12.25V7Z" fill={color} />
  </Svg>
);

export const RepeatIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M7 7H17V10L21 6L17 2V5H5V11H7V7ZM17 17H7V14L3 18L7 22V19H19V13H17V17Z" fill={color} />
  </Svg>
);

export const CelebrationIcon: React.FC<IconProps> = ({
  size = iconSize.md,
  color = '#FFFFFF',
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M2 22L3.5 14.5L9.5 20.5L2 22ZM4.51 15.49L8.51 19.49L5.5 20.5L3.5 18.5L4.51 15.49Z" fill={color} />
    <Path d="M14 9L9 14L10.42 15.42L15.42 10.42L14 9Z" fill={color} />
    <Path d="M16.89 7.11C17.28 6.72 17.28 6.09 16.89 5.7C16.5 5.31 15.87 5.31 15.48 5.7L13.71 7.47L14.42 8.18L16.89 7.11Z" fill={color} />
    <Path d="M20.29 3.71C19.9 3.32 19.27 3.32 18.88 3.71L17.12 5.47L18.53 6.88L20.29 5.12C20.68 4.73 20.68 4.1 20.29 3.71Z" fill={color} />
    <Path d="M7.41 18.59L5.12 20.88C4.73 21.27 4.73 21.9 5.12 22.29C5.51 22.68 6.14 22.68 6.53 22.29L8.3 20.53L7.41 18.59Z" fill={color} />
    <Path d="M8.29 11.71C7.9 11.32 7.27 11.32 6.88 11.71L5.12 13.47L6.53 14.88L8.29 13.12C8.68 12.73 8.68 12.1 8.29 11.71Z" fill={color} />
  </Svg>
);

// Export all icons
export const Icons = {
  Home: HomeIcon,
  Explore: ExploreIcon,
  Calendar: CalendarIcon,
  Chat: ChatIcon,
  Person: PersonIcon,
  Dashboard: DashboardIcon,
  Groups: GroupsIcon,
  Analytics: AnalyticsIcon,
  Search: SearchIcon,
  Filter: FilterIcon,
  Notification: NotificationIcon,
  Edit: EditIcon,
  Location: LocationIcon,
  Star: StarIcon,
  Bolt: BoltIcon,
  Add: AddIcon,
  Remove: RemoveIcon,
  ArrowForward: ArrowForwardIcon,
  ArrowBack: ArrowBackIcon,
  ChevronRight: ChevronRightIcon,
  Close: CloseIcon,
  Check: CheckIcon,
  Storefront: StorefrontIcon,
  Chair: ChairIcon,
  NotificationActive: NotificationActiveIcon,
  History: HistoryIcon,
  Queue: QueueIcon,
  CalendarAdd: CalendarAddIcon,
  Email: EmailIcon,
  Phone: PhoneIcon,
  Camera: CameraIcon,
  Gift: GiftIcon,
  Heart: HeartIcon,
  Lock: LockIcon,
  Logout: LogoutIcon,
  Sun: SunIcon,
  Moon: MoonIcon,
  Tag: TagIcon,
  Badge: BadgeIcon,
  ContentCut: ContentCutIcon,
  ShieldCheck: ShieldCheckIcon,
  Ticket: TicketIcon,
  Tune: TuneIcon,
  BarChart: BarChartIcon,
  TrendingUp: TrendingUpIcon,
  CurrencyRupee: CurrencyRupeeIcon,
  Timer: TimerIcon,
  PersonAdd: PersonAddIcon,
  RocketLaunch: RocketLaunchIcon,
  AddPhoto: AddPhotoIcon,
  Wifi: WifiIcon,
  LocalParking: LocalParkingIcon,
  AcUnit: AcUnitIcon,
  Domain: DomainIcon,
  NearMe: NearMeIcon,
  Schedule: ScheduleIcon,
  Repeat: RepeatIcon,
  Celebration: CelebrationIcon,
};

export default Icons;
