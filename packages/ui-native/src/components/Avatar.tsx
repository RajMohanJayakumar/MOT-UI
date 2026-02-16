import React from 'react';
import { View, Text, Image, ViewStyle } from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
}

export function Avatar({ src, name, size = 'md', style }: AvatarProps) {
  const { isDark, colors } = useTheme();

  const getSizeValue = () => {
    switch (size) {
      case 'sm': return 32;
      case 'md': return 40;
      case 'lg': return 56;
      case 'xl': return 80;
      default: return 40;
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'sm': return 12;
      case 'md': return 14;
      case 'lg': return 20;
      case 'xl': return 28;
      default: return 14;
    }
  };

  const sizeValue = getSizeValue();

  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (src) {
    return (
      <Image
        source={{ uri: src }}
        style={[
          {
            width: sizeValue,
            height: sizeValue,
            borderRadius: sizeValue / 2,
          },
          style,
        ]}
      />
    );
  }

  return (
    <View
      style={[
        {
          width: sizeValue,
          height: sizeValue,
          borderRadius: sizeValue / 2,
          backgroundColor: colors.primary.DEFAULT,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text
        style={{
          color: '#FFFFFF',
          fontSize: getFontSize(),
          fontWeight: '600',
        }}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

export default Avatar;

