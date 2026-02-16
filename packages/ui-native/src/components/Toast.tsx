import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

interface ToastProps {
  visible: boolean;
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  onClose?: () => void;
}

export function Toast({
  visible,
  message,
  type = 'info',
  duration = 3000,
  onClose,
}: ToastProps) {
  const { isDark, colors } = useTheme();
  const translateY = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
      }).start();

      if (duration > 0) {
        const timer = setTimeout(() => {
          hideToast();
        }, duration);
        return () => clearTimeout(timer);
      }
    } else {
      hideToast();
    }
  }, [visible, duration]);

  const hideToast = () => {
    Animated.timing(translateY, {
      toValue: -100,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose?.();
    });
  };

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return { bg: isDark ? '#14532D' : '#DCFCE7', icon: 'checkmark-circle', iconColor: '#10B981' };
      case 'error':
        return { bg: isDark ? '#7F1D1D' : '#FEE2E2', icon: 'close-circle', iconColor: '#EF4444' };
      case 'warning':
        return { bg: isDark ? '#713F12' : '#FEF3C7', icon: 'warning', iconColor: '#F59E0B' };
      default:
        return { bg: isDark ? '#1E3A5F' : '#DBEAFE', icon: 'information-circle', iconColor: '#3B82F6' };
    }
  };

  const typeStyles = getTypeStyles();

  if (!visible) return null;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 60,
        left: 16,
        right: 16,
        transform: [{ translateY }],
        zIndex: 9999,
      }}
    >
      <View
        style={{
          backgroundColor: typeStyles.bg,
          borderRadius: 12,
          padding: 16,
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        <Ionicons name={typeStyles.icon as any} size={24} color={typeStyles.iconColor} />
        <Text
          style={{
            flex: 1,
            marginLeft: 12,
            color: colors.text,
            fontSize: 14,
          }}
        >
          {message}
        </Text>
        <TouchableOpacity onPress={hideToast}>
          <Ionicons name="close" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export default Toast;

