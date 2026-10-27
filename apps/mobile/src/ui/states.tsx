import { useNetInfo } from '@react-native-community/netinfo';
import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { illustrationArtwork } from './illustrationArtwork';
import { artworkCategory } from './artworkCategory';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '@/core/api/client';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button, Icon, Text, type IconName } from './primitives';

export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: number | `${number}%`; style?: object }) {
  const { colors, reduceMotion } = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduceMotion]);
  return <Animated.View style={[{ height, width, borderRadius: radius.sm, backgroundColor: colors.muted, opacity }, style]} />;
}

export function LoadingState({ rows = 4 }: { rows?: number }) {
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar" style={{ gap: space.md, padding: space.lg }}>
      <Skeleton height={28} width="60%" />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={72} />
      ))}
    </View>
  );
}

/** `compact` is for empty sections inside a card rather than a whole screen. */
export function EmptyState({
  icon = 'sparkles-outline',
  title,
  body,
  actionLabel,
  onAction,
  compact,
  category: illustrationCategory,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  category?: string;
}) {
  const { colors, scheme } = useTheme();
  const size = compact ? 48 : 64;
  const category = illustrationCategory ? artworkCategory(illustrationCategory) : icon.includes('business') ? 'companies' : icon.includes('book') ? 'study-plan' : icon.includes('calendar') ? 'calendar' : icon.includes('chat') ? 'communication' : icon.includes('flag') ? 'targets' : 'tasks';
  return (
    <View style={{ alignItems: 'center', padding: compact ? space.md : space.xl, gap: compact ? space.sm : space.md }}>
      {!compact ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: '100%',
            maxWidth: 280,
            height: 132,
            borderRadius: radius.lg,
            overflow: 'hidden',
            backgroundColor: scheme === 'dark' ? colors.muted : colors.primarySoft,
            opacity: scheme === 'dark' ? 0.75 : 1,
          }}
        >
          <SvgXml xml={illustrationArtwork[category] ?? illustrationArtwork.tasks} width="100%" height="100%" />
        </View>
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={icon} size={22} color={colors.primary} />
        </View>
      )}
      <Text weight="800" center style={{ fontSize: compact ? 16 : 20, color: colors.text }}>
        {title}
      </Text>
      {body ? (
        <Text tone="muted" center style={{ lineHeight: 20, maxWidth: 320 }}>
          {body}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ alignSelf: 'stretch', paddingHorizontal: space.lg, maxWidth: 360, width: '100%' }}>
          <Button title={actionLabel} onPress={onAction} icon="add" style={{ alignSelf: 'stretch', width: '100%' }} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const { colors } = useTheme();
  const offline = error instanceof ApiError && error.isNetwork;
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  const size = compact ? 48 : 84;
  return (
    <View accessibilityRole="alert" style={{ alignItems: 'center', padding: compact ? space.md : space.xxl, gap: compact ? space.sm : space.md }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.dangerSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} size={compact ? 22 : 38} color={colors.danger} />
      </View>
      <Text variant="title" center>
        {offline ? "You're offline" : 'Something went wrong'}
      </Text>
      <Text tone="muted" center>
        {message}
      </Text>
      {onRetry ? <Button title="Try again" icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

/** Renders loading / error / data for a query, so every screen handles all three states the same way. */
export function QueryView<T>({ query, children, loading }: { query: UseQueryResult<T>; children: (data: T) => ReactNode; loading?: ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  return <>{loading ?? <LoadingState />}</>;
}

export function NotFound({ title = 'Not found', body = 'This page does not exist or was removed.' }: { title?: string; body?: string }) {
  return <EmptyState icon="help-circle-outline" title={title} body={body} />;
}

/** Floating, non-blocking notice; touches pass through to the screen underneath. */
export function OfflineBanner() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const net = useNetInfo();
  const offline = net.isConnected === false || net.isInternetReachable === false;
  if (!offline) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        zIndex: 10,
        left: space.lg,
        right: space.lg,
        bottom: insets.bottom + 72,
        backgroundColor: colors.warningSoft,
        borderColor: colors.warning,
        borderWidth: 1,
        borderRadius: radius.pill,
        paddingVertical: 8,
        paddingHorizontal: space.lg,
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
      }}
    >
      <Icon name="cloud-offline-outline" size={16} color={colors.warning} />
      <Text variant="caption" weight="600" tone="warning" style={{ flex: 1 }}>
        Offline: showing data loaded earlier. Changes are sent when you reconnect.
      </Text>
    </View>
  );
}
