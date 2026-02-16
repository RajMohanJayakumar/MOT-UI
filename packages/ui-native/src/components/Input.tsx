import React, { forwardRef } from 'react';
import {
  View,
  TextInput,
  Text,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      containerStyle,
      style,
      ...props
    },
    ref
  ) => {
    const { isDark, colors } = useTheme();

    const hasError = !!error;

    return (
      <View style={containerStyle}>
        {label && (
          <Text
            style={{
              fontSize: 14,
              fontWeight: '500',
              marginBottom: 8,
              color: colors.text,
            }}
          >
            {label}
          </Text>
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: hasError
              ? colors.error.DEFAULT
              : colors.border,
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          {leftIcon && <View style={{ marginRight: 12 }}>{leftIcon}</View>}
          <TextInput
            ref={ref}
            placeholderTextColor={colors.textMuted}
            style={[
              {
                flex: 1,
                fontSize: 16,
                color: colors.text,
              },
              style,
            ]}
            {...props}
          />
          {rightIcon && <View style={{ marginLeft: 12 }}>{rightIcon}</View>}
        </View>
        {(error || helperText) && (
          <Text
            style={{
              fontSize: 12,
              marginTop: 4,
              color: hasError ? colors.error.DEFAULT : colors.textMuted,
            }}
          >
            {error || helperText}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

export default Input;

