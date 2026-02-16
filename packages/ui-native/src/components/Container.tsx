import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface ContainerProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export function Container({ children, padding = 'md', style }: ContainerProps) {
  const { colors } = useTheme();

  const getPadding = () => {
    switch (padding) {
      case 'none': return 0;
      case 'sm': return 8;
      case 'md': return 16;
      case 'lg': return 24;
      default: return 16;
    }
  };

  return (
    <View
      style={[
        {
          flex: 1,
          backgroundColor: colors.background,
          paddingHorizontal: getPadding(),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export default Container;

