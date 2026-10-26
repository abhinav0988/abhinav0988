import { useTheme } from '@/theme/ThemeProvider';
import { View } from 'react-native';
import { careDashboardMetrics, type CareModule, type CareSummary } from '@progressstack/shared';
import { Card, Row, SectionHeader, Text } from '@/ui/primitives';
import { ErrorState, LoadingState } from '@/ui/states';
import { useCareInsights } from './api';

/** Category-specific, account-backed metrics shared with the web dashboards. */
export function RecordedInsights({module,summary}:{module:CareModule;summary:CareSummary}) {
  const {colors}=useTheme();
  const result=useCareInsights(summary.from,summary.to);
  if(result.isPending)return <LoadingState/>;
  if(result.isError)return <ErrorState compact error={result.error} onRetry={()=>result.refetch()}/>;
  return <Card><SectionHeader title={module==='health'?'Recorded Vitals':module==='medicine'?'Dose & Inventory Summary':module==='sleep'?'Reported Sleep':module==='food'?'Nutrition & Meals':module==='fitness'?'Training & Body Measurements':module==='reading'?'Reading Progress':module==='habits'?'Scheduled Habit Progress':'Recorded Summary'}/><Row wrap>{careDashboardMetrics(module,summary,result.data).map(metric=><View key={metric.label} style={{width:'47%',padding:12,marginBottom:8,borderRadius:12,backgroundColor:colors.muted}}><Text variant="caption" tone="muted">{metric.label}</Text><Text weight="700">{metric.value}</Text>{metric.caption&&<Text variant="caption" tone="muted">{metric.caption}</Text>}</View>)}</Row>{result.data.measurements.filter(row=>row.module===module).map(row=><View key={row.field} style={{paddingVertical:7}}><Text variant="caption">{row.field}: {row.value} · {row.date}</Text></View>)}</Card>;
}
