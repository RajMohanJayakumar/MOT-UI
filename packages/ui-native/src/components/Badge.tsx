import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  style,
}: BadgeProps) {
  const { isDark, colors } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'primary':
        return { bg: isDark ? '#1E3A5F' : '#DBEAFE', text: isDark ? '#60A5FA' : '#1D4ED8' };
      case 'secondary':
        return { bg: isDark ? '#2D1B69' : '#EDE9FE', text: isDark ? '#A78BFA' : '#6D28D9' };
      case 'success':
        return { bg: isDark ? '#14532D' : '#DCFCE7', text: isDark ? '#4ADE80' : '#166534' };
      case 'warning':
        return { bg: isDark ? '#713F12' : '#FEF3C7', text: isDark ? '#FBBF24' : '#B45309' };
      case 'error':
        return { bg: isDark ? '#7F1D1D' : '#FEE2E2', text: isDark ? '#F87171' : '#B91C1C' };
      default:
        return { bg: isDark ? '#334155' : '#F1F5F9', text: isDark ? '#CBD5E1' : '#475569' };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return { paddingVertical: 2, paddingHorizontal: 6, fontSize: 10 };
      case 'md':
        return { paddingVertical: 4, paddingHorizontal: 8, fontSize: 12 };
      case 'lg':
        return { paddingVertical: 6, paddingHorizontal: 12, fontSize: 14 };
      default:
        return { paddingVertical: 4, paddingHorizontal: 8, fontSize: 12 };
    }
  };

  const colorScheme = getColors();
  const sizeStyles = getSizeStyles();

  return (
    <View
      style={[
        {
          backgroundColor: colorScheme.bg,
          borderRadius: 9999,
          paddingVertical: sizeStyles.paddingVertical,
          paddingHorizontal: sizeStyles.paddingHorizontal,
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <Text
        style={{
          color: colorScheme.text,
          fontSize: sizeStyles.fontSize,
          fontWeight: '500',
        }}
      >
        {children}
      </Text>
    </View>
  );
}

export default Badge;

