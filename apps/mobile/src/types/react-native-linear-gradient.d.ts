// Type augmentation for react-native-linear-gradient
// Adds support for children and style props which exist at runtime

import { ViewStyle, StyleProp } from 'react-native';
import { ReactNode } from 'react';

declare module 'react-native-linear-gradient' {
  export interface LinearGradientProps {
    colors: (string | number)[];
    start?: { x: number; y: number };
    end?: { x: number; y: number };
    locations?: number[];
    useAngle?: boolean;
    angle?: number;
    angleCenter?: { x: number; y: number };
    style?: StyleProp<ViewStyle>;
    children?: ReactNode;
  }

  export default class LinearGradient extends React.Component<LinearGradientProps> {}
}
