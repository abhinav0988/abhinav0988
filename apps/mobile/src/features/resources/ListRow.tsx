import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Badge, Card, Icon, ProgressBar, Row, Text, type IconName } from '@/ui/primitives';
import type { RowView } from './types';

export function ListRow({ view, icon, onPress, testID }: { view: RowView; icon?: IconName; onPress?: () => void; testID?: string }) {
  const { colors } = useTheme();
  const accent = view.color ?? colors.primary;
  return (
    <Card onPress={onPress} testID={testID} accessibilityLabel={[view.title, view.subtitle, view.badge?.label].filter(Boolean).join(', ')} style={{ padding: space.md }}>
      <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
        {icon ? (
          <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: `${accent}1F`, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={20} color={accent} />
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Text weight="600" numberOfLines={2} style={{ flex: 1 }}>
              {view.title}
            </Text>
            {view.badge ? <Badge label={view.badge.label} tone={view.badge.tone} color={view.badge.color} /> : null}
          </Row>
          {view.subtitle ? (
            <Text variant="small" tone="muted" numberOfLines={2}>
              {view.subtitle}
            </Text>
          ) : null}
          {view.meta ? (
            <Text variant="caption" tone="faint" numberOfLines={1}>
              {view.meta}
            </Text>
          ) : null}
          {view.progress !== null && view.progress !== undefined ? <ProgressBar value={view.progress} color={accent} height={6} label={`${view.title} progress`} /> : null}
        </View>
        {onPress ? <Icon name="chevron-forward" size={18} color={colors.textFaint} /> : null}
      </Row>
    </Card>
  );
}
