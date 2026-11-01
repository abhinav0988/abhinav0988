import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { premium, PremiumLogo } from '@/features/auth/premium';
import { useNotifications } from '@/features/shell/TabHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Gradient } from '@/ui/Gradient';
import { illustrationArtwork } from '@/ui/illustrationArtwork';
import { IconButton, Text } from '@/ui/primitives';

export function DashboardTopBar({ onMenu }: { onMenu?: () => void }) {
  const router = useRouter();
  const unread = useNotifications().data?.unread ?? 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4, marginBottom: space.sm }}>
      <Pressable
        testID="dashboard-menu"
        accessibilityRole="button"
        accessibilityLabel="Customise dashboard"
        onPress={onMenu}
        hitSlop={10}
        style={styles.iconChip}
      >
        <Ionicons name="menu" size={22} color={premium.navy} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <PremiumLogo size={28} />
        <Text weight="800" style={{ color: premium.navy, fontSize: 16 }}>
          ProgressStack
        </Text>
      </View>
      <View>
        <IconButton
          testID="header-notifications"
          icon="notifications-outline"
          label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          onPress={() => router.push('/notifications')}
        />
        {unread > 0 ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              minWidth: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: premium.danger,
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

export function DashboardHero({ greeting, name, subtitle }: { greeting: string; name?: string; subtitle: string }) {
  const { scheme } = useTheme();
  return (
    <View
      testID="dashboard-hero"
      style={{
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: scheme === 'dark' ? '#1E1638' : '#FFE8DC',
        borderWidth: 1,
        borderColor: scheme === 'dark' ? '#3A2A5C' : '#FFD4C2',
        minHeight: 132,
        marginBottom: space.md,
      }}
    >
      <View style={{ padding: space.md, paddingRight: 120, gap: 6, zIndex: 1 }}>
        <Text weight="800" style={{ color: scheme === 'dark' ? '#F5F7FF' : premium.navy, fontSize: 22, letterSpacing: -0.3 }}>
          {greeting}
          {name ? `, ${name}` : ''}! 👋
        </Text>
        <Text variant="small" style={{ color: scheme === 'dark' ? '#A7B0C5' : premium.muted, lineHeight: 20 }}>
          {subtitle}
        </Text>
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', right: -8, bottom: -4, width: 150, height: 130, opacity: 0.95 }}
      >
        <SvgXml xml={illustrationArtwork.dashboard} width="100%" height="100%" />
      </View>
    </View>
  );
}

export function DashboardQuickActions({
  onAddApplication,
  onAddTopic,
}: {
  onAddApplication: () => void;
  onAddTopic: () => void;
}) {
  return (
    <View testID="dashboard-quick-actions-premium" style={{ flexDirection: 'row', gap: 10, marginBottom: space.md }}>
      <Pressable
        testID="dash-add-application"
        accessibilityRole="button"
        accessibilityLabel="Add Application"
        onPress={onAddApplication}
        style={{ flex: 1.2 }}
      >
        <Gradient colors={premium.gradient} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.primaryAction}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text weight="700" style={{ color: '#fff', fontSize: 14 }}>
            Add Application
          </Text>
        </Gradient>
      </Pressable>
      <Pressable
        testID="dash-add-topic"
        accessibilityRole="button"
        accessibilityLabel="Add Topic"
        onPress={onAddTopic}
        style={styles.secondaryAction}
      >
        <Ionicons name="book-outline" size={18} color={premium.purple} />
        <Text weight="700" style={{ color: premium.navy, fontSize: 14 }}>
          Add Topic
        </Text>
      </Pressable>
    </View>
  );
}

export function PremiumKpiCard({
  label,
  value,
  hint,
  icon,
  color,
  onPress,
  testID,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  color: string;
  onPress?: () => void;
  testID?: string;
}) {
  const cardStyle = {
    flex: 1,
    minWidth: '46%' as const,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: premium.border,
    padding: space.md,
    gap: 6,
    shadowColor: '#101744',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  };
  const inner = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: `${color}18`, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
        <Text variant="caption" style={{ color: premium.muted, flex: 1 }} numberOfLines={2}>
          {label}
        </Text>
      </View>
      <Text weight="800" style={{ color: premium.navy, fontSize: 24, letterSpacing: -0.4 }}>
        {value}
      </Text>
      {hint ? (
        <Text variant="caption" style={{ color: premium.muted }} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </>
  );
  if (!onPress) {
    return (
      <View testID={testID} style={cardStyle}>
        {inner}
      </View>
    );
  }
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} style={cardStyle}>
      {inner}
    </Pressable>
  );
}

export function ScheduleTaskCard({
  time,
  title,
  meta,
  color,
  done,
  onPress,
  onToggle,
  busy,
}: {
  time: string;
  title: string;
  meta?: string;
  color: string;
  done?: boolean;
  onPress: () => void;
  onToggle: () => void;
  busy?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: premium.border,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderLeftWidth: 4,
        borderLeftColor: color,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: !!done, busy: !!busy }}
        accessibilityLabel={`Mark ${title} ${done ? 'not done' : 'done'}`}
        onPress={onToggle}
        disabled={busy}
        hitSlop={8}
      >
        <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={done ? premium.success : premium.muted} />
      </Pressable>
      <Pressable onPress={onPress} style={{ flex: 1 }} accessibilityRole="button">
        <Text variant="caption" weight="600" style={{ color: premium.purple }}>
          {time}
        </Text>
        <Text weight="700" numberOfLines={1} style={{ color: done ? premium.muted : premium.navy, textDecorationLine: done ? 'line-through' : undefined }}>
          {title}
        </Text>
        {meta ? (
          <Text variant="caption" style={{ color: premium.muted }} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}

export function PremiumEmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.md, gap: 8 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: premium.softLavender, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="calendar-outline" size={28} color={premium.purple} />
      </View>
      <Text weight="700" style={{ color: premium.navy }}>
        {title}
      </Text>
      <Text variant="small" style={{ color: premium.muted, textAlign: 'center' }}>
        {body}
      </Text>
      {action}
    </View>
  );
}

const styles = {
  iconChip: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: premium.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryAction: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    width: '100%' as const,
  },
  secondaryAction: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: premium.border,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingHorizontal: 10,
  },
};
