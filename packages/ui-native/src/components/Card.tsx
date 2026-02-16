import React from 'react';
import { View, ViewStyle, Pressable } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'elevated' | 'outlined' | 'filled';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export function Card({
  children,
  onPress,
  variant = 'elevated',
  padding = 'md',
  style,
}: CardProps) {
  const { isDark, colors } = useTheme();

  const getBackgroundColor = () => {
    switch (variant) {
      case 'elevated': return isDark ? '#1E293B' : '#FFFFFF';
      case 'outlined': return 'transparent';
      case 'filled': return isDark ? '#334155' : '#F8FAFC';
      default: return isDark ? '#1E293B' : '#FFFFFF';
    }
  };

  const getBorderStyle = () => {
    if (variant === 'outlined') {
      return {
        borderWidth: 1,
        borderColor: colors.border,
      };
    }
    return {};
  };

  const getShadow = () => {
    if (variant === 'elevated') {
      return {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.3 : 0.1,
        shadowRadius: 4,
        elevation: 3,
      };
    }
    return {};
  };

  const getPadding = () => {
    switch (padding) {
      case 'none': return 0;
      case 'sm': return 8;
      case 'md': return 16;
      case 'lg': return 24;
      default: return 16;
    }
  };

  const cardStyle: ViewStyle = {
    backgroundColor: getBackgroundColor(),
    borderRadius: 12,
    padding: getPadding(),
    ...getBorderStyle(),
    ...getShadow(),
    ...style,
  };

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [cardStyle, { opacity: pressed ? 0.9 : 1 }]}>
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

export default Card;

