import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

interface ActionSheetOption {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  options: ActionSheetOption[];
  cancelLabel?: string;
}

export function ActionSheet({
  visible,
  onClose,
  title,
  options,
  cancelLabel = 'Cancel',
}: ActionSheetProps) {
  const { isDark, colors } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <TouchableWithoutFeedback>
            <View style={{ paddingHorizontal: 8, paddingBottom: 24 }}>
              {/* Options */}
              <View
                style={{
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  borderRadius: 16,
                  overflow: 'hidden',
                }}
              >
                {title && (
                  <View
                    style={{
                      padding: 16,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <Text
                      style={{
                        textAlign: 'center',
                        fontSize: 14,
                        color: colors.textMuted,
                      }}
                    >
                      {title}
                    </Text>
                  </View>
                )}
                {options.map((option, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => {
                      option.onPress();
                      onClose();
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 16,
                      borderTopWidth: index > 0 ? 1 : 0,
                      borderTopColor: colors.border,
                    }}
                  >
                    {option.icon && (
                      <Ionicons
                        name={option.icon}
                        size={20}
                        color={option.destructive ? colors.error.DEFAULT : colors.primary.DEFAULT}
                        style={{ marginRight: 8 }}
                      />
                    )}
                    <Text
                      style={{
                        fontSize: 18,
                        color: option.destructive ? colors.error.DEFAULT : colors.primary.DEFAULT,
                      }}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Cancel Button */}
              <TouchableOpacity
                onPress={onClose}
                style={{
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  borderRadius: 16,
                  marginTop: 8,
                  padding: 16,
                }}
              >
                <Text
                  style={{
                    textAlign: 'center',
                    fontSize: 18,
                    fontWeight: '600',
                    color: colors.primary.DEFAULT,
                  }}
                >
                  {cancelLabel}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export default ActionSheet;

