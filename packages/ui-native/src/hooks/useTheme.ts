import { useColorScheme } from 'react-native';
import { colors, theme } from '../theme';

export function useTheme() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return {
    isDark,
    colorScheme,
    theme,
    colors: {
      ...colors,
      background: isDark ? colors.background.dark : colors.background.light,
      surface: isDark ? colors.surface.dark : colors.surface.light,
      text: isDark ? colors.text.primary.dark : colors.text.primary.light,
      textSecondary: isDark ? colors.text.secondary.dark : colors.text.secondary.light,
      textMuted: isDark ? colors.text.muted.dark : colors.text.muted.light,
      border: isDark ? colors.border.dark : colors.border.light,
    },
  };
}

export default useTheme;

