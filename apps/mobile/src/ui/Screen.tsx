import { useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

interface ScreenProps {
  children: ReactNode;
  /** Pull-to-refresh handler; the spinner shows until the promise settles. */
  onRefresh?: () => Promise<unknown>;
  scroll?: boolean;
  /** Rendered outside the scroll view (e.g. a floating action button). */
  overlay?: ReactNode;
  /** Adds top safe-area padding for screens without a navigation header (tabs). */
  topInset?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Screen({ children, onRefresh, scroll = true, overlay, topInset, contentStyle, testID }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const root = useRef<View>(null);
  const [top, setTop] = useState(0);
  const refresh = onRefresh
    ? async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      }
    : undefined;
  // Extra bottom padding clears the tab bar + gesture inset so list CTAs / FABs stay reachable.
  const padding: ViewStyle = {
    padding: space.lg,
    paddingTop: (topInset ? insets.top : 0) + space.lg,
    paddingBottom: space.xxl * 2 + Math.max(insets.bottom, 8),
    gap: space.md,
  };
  return (
    // Android runs edge-to-edge (`edgeToEdgeEnabled`), so `adjustResize` no longer shrinks the window for the keyboard.
    // The avoiding view measures itself relative to its parent, so it is offset by its distance from the window top (the header).
    <View ref={root} style={{ flex: 1 }} onLayout={() => root.current?.measureInWindow((_x, y) => setTop(Math.max(0, Math.round(y))))}>
      <KeyboardAvoidingView testID={testID} style={{ flex: 1, backgroundColor: colors.background }} behavior="padding" keyboardVerticalOffset={top}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[padding, contentStyle]}
            refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
        {overlay}
      </KeyboardAvoidingView>
    </View>
  );
}
