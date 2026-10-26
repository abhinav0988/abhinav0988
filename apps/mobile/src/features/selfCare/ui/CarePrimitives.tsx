import { useState, type ReactNode } from 'react';
import { Image, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';
import { Badge, Button, Card, Icon, Row, Stack, Text, type IconName } from '@/ui/primitives';
import { Ring, BarChart } from '@/ui/charts';
import { EmptyState } from '@/ui/states';
import { CARE, CARE_DESIGN, type CareModule } from '@progressstack/shared';
import medicineHeroImage from '../../../../assets/illustrations/care-medicine-hero.png';
import overviewHeroImage from '../../../../assets/illustrations/care-overview-hero.png';
import { careHeroArtwork } from '../artwork';

export function CareScreenHeader({
  module,
  title,
  subtitle,
  actions,
}: {
  module?: CareModule;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const color = module ? CARE[module].color : undefined;
  return (
    <Card style={{ overflow: 'hidden', paddingBottom: space.md }}>
      <Row style={{ alignItems: 'flex-start', gap: space.md }}>
        {module ? (
          <View style={{ backgroundColor: `${color}18`, padding: 12, borderRadius: 14 }}>
            <Icon name={moduleIcon(module)} color={color} size={24} />
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="caption" tone="muted" weight="700" style={{ letterSpacing: 1.1 }}>
            SELF-CARE & WELLNESS
          </Text>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {actions}
      </Row>
    </Card>
  );
}

export function CareHeroBanner({ module, title, subtitle }: { module: CareModule | 'overview' | 'reports'; title: string; subtitle: string }) {
  const { colors, scheme } = useTheme();
  const [heroFailed, setHeroFailed] = useState(false);
  const color = module in CARE ? CARE[module as CareModule].color : module === 'overview' ? scheme === 'dark' ? CARE_DESIGN.primaryTextDark : CARE_DESIGN.primary : colors.primary;
  const art = careHeroArtwork[module] ?? careHeroArtwork.overview;
  return (
    <View
      style={{
        minHeight: 128,
        borderRadius: CARE_DESIGN.radius,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: module === 'overview' && scheme === 'light' ? CARE_DESIGN.heroLight : colors.card,
        padding: space.lg,
        overflow: 'hidden',
        justifyContent: 'center',
      }}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', right: 0, bottom: 0, width: 155, height: 128, opacity: scheme === 'dark' ? 0.32 : 0.72 }}
      >
        <>{(module === 'overview' || module === 'medicine') && !heroFailed ? <Image source={module === 'medicine' ? medicineHeroImage : overviewHeroImage} resizeMode="contain" onError={() => setHeroFailed(true)} style={{ width: '100%', height: '100%' }} /> : <SvgXml xml={art} width="100%" height="100%" />}</>
      </View>
      <View style={{ maxWidth: '62%', gap: space.xs }}>
        {module === 'overview' && <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: CARE_DESIGN.heartSoft }}><Icon name="heart-outline" color={CARE_DESIGN.heart} size={25} /></View>}
        <Text variant="caption" weight="700" style={{ color, letterSpacing: 1.1 }}>
          SELF-CARE & WELLNESS
        </Text>
        <Text variant={module === 'overview' ? 'title' : 'heading'} weight="700" accessibilityRole="header">
          {title}
        </Text>
        <Text variant={module === 'overview' ? 'caption' : 'small'} tone="muted">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

export function CareStatCard({
  label,
  value,
  caption,
  color,
  icon,
  onPress,
}: {
  label: string;
  value: string;
  caption?: string;
  color: string;
  icon: IconName;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const box: ViewStyle = { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: CARE_DESIGN.radius, padding: space.md, gap: space.sm, flexBasis: '47%', flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 120 };
  const body = <>
    <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: `${color}18`, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={color} size={18} /></View>
    <Text variant="caption" tone="muted">{label}</Text>
    <Text weight="700" variant="title" numberOfLines={2}>{value}</Text>
    {caption ? <Text variant="caption" tone="muted" numberOfLines={2}>{caption}</Text> : null}
  </>;
  if (!onPress) return <View style={box}>{body}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" style={box}>{body}</Pressable>;
}

export function CareProgressRing({
  percent,
  label,
  sublabel,
  color,
  size = 180,
}: {
  percent: number;
  label: string;
  sublabel: string;
  color: string;
  size?: number;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.md }}>
      <Ring percent={percent} size={size} color={color} label={label} sublabel={sublabel} stroke={14} />
    </View>
  );
}

export function CareQuickAction({
  title,
  icon,
  color,
  onPress,
  disabled,
}: {
  title: string;
  icon: IconName;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: '30%',
        minHeight: TOUCH + 28,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: `${color}33`,
        backgroundColor: `${color}12`,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        padding: space.sm,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <Icon name={icon} color={color} size={22} />
      <Text variant="caption" weight="600" center numberOfLines={2} style={{ color: colors.text }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function CareTimeline({
  rows,
  color,
  onOpen,
  onToggle,
  busy,
}: {
  rows: { id: string; time: string; title: string; meta: string; done: boolean }[];
  color: string;
  onOpen: (id: string) => void;
  onToggle?: (id: string, done: boolean) => void;
  busy?: boolean;
}) {
  const { colors } = useTheme();
  if (!rows.length) {
    return <CareEmptyState title="Nothing logged yet" body="Add your next activity to begin this period." />;
  }
  return (
    <Stack gap={0}>
      {rows.map((row) => (
        <View key={row.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Text variant="caption" tone="muted" numberOfLines={1} adjustsFontSizeToFit style={{ width: 56 }}>
            {row.time}
          </Text>
          <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: color, backgroundColor: row.done ? color : 'transparent' }} />
          <Pressable onPress={() => onOpen(row.id)} style={{ flex: 1 }} accessibilityRole="button">
            <Text weight="600" numberOfLines={1}>
              {row.title}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {row.meta}
            </Text>
          </Pressable>
          {onToggle ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={row.done ? `Mark ${row.title} planned` : `Mark ${row.title} complete`}
              disabled={busy}
              onPress={() => onToggle(row.id, row.done)}
              style={{
                width: TOUCH,
                height: TOUCH,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: row.done ? colors.success : colors.border,
                backgroundColor: row.done ? colors.success : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {row.done ? <Icon name="checkmark" color="#fff" size={16} /> : null}
            </Pressable>
          ) : null}
        </View>
      ))}
    </Stack>
  );
}

export function CareHistoryList({
  rows,
  onOpen,
}: {
  rows: { id: string; title: string; meta: string; badge?: string }[];
  onOpen: (id: string) => void;
}) {
  if (!rows.length) return <CareEmptyState title="No history yet" body="Completed activity will appear here." />;
  return (
    <Stack>
      {rows.map((row) => (
        <Card key={row.id} onPress={() => onOpen(row.id)} accessibilityLabel={row.title}>
          <Row>
            <View style={{ flex: 1 }}>
              <Text weight="700">{row.title}</Text>
              <Text variant="caption" tone="muted">
                {row.meta}
              </Text>
            </View>
            {row.badge ? <Badge label={row.badge} tone={row.badge === 'completed' || row.badge === 'active' ? 'success' : 'neutral'} /> : null}
          </Row>
        </Card>
      ))}
    </Stack>
  );
}

export function CareEmptyState({ title, body, actionLabel, onAction }: { title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  return <EmptyState compact title={title} body={body} actionLabel={actionLabel} onAction={onAction} />;
}

export function CareFormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <Stack>
        <Text variant="title">{title}</Text>
        {children}
      </Stack>
    </Card>
  );
}

export function CareReminderRow({
  title,
  meta,
  enabled,
  onToggle,
  onEdit,
}: {
  title: string;
  meta: string;
  enabled: boolean;
  onToggle: (value: boolean) => void;
  onEdit: () => void;
}) {
  return (
    <Card>
      <Stack>
        <Row>
          <View style={{ flex: 1 }}>
            <Text weight="700">{title}</Text>
            <Text variant="caption" tone="muted">
              {meta}
            </Text>
          </View>
          <Badge label={enabled ? 'On' : 'Paused'} tone={enabled ? 'success' : 'neutral'} />
        </Row>
        <Row>
          <Button small title={enabled ? 'Pause' : 'Enable'} variant="secondary" style={{ flex: 1 }} onPress={() => onToggle(!enabled)} />
          <Button small title="Edit" variant="ghost" style={{ flex: 1 }} onPress={onEdit} />
        </Row>
      </Stack>
    </Card>
  );
}

export function CareStatusBadge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'primary' }) {
  return <Badge label={label} tone={tone} />;
}

export function CareChart({
  title,
  data,
  format,
}: {
  title: string;
  data: { label: string; value: number; color?: string }[];
  format?: (v: number) => string;
}) {
  return (
    <Card>
      <Stack>
        <Text variant="title">{title}</Text>
        <BarChart title={title} data={data} format={format} />
      </Stack>
    </Card>
  );
}

export function CareSection({ title, action, children, style }: { title: string; action?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Card style={[{ borderRadius: CARE_DESIGN.radius }, style]}>
      <Stack>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="title">{title}</Text>
          {action}
        </Row>
        {children}
      </Stack>
    </Card>
  );
}

export function moduleIcon(module: CareModule): IconName {
  const map: Record<CareModule, IconName> = {
    medicine: 'medical-outline',
    water: 'water-outline',
    food: 'restaurant-outline',
    fitness: 'barbell-outline',
    skincare: 'sparkles-outline',
    sleep: 'moon-outline',
    reading: 'book-outline',
    study: 'school-outline',
    health: 'heart-outline',
    appointments: 'calendar-outline',
    habits: 'leaf-outline',
  };
  return map[module];
}

export function fmtAmount(n: number) {
  return Number(n.toFixed(1)).toLocaleString();
}
