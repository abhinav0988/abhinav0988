import Svg, { Circle, Path } from 'react-native-svg';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { MEDICINE_DESIGN } from '@progressstack/shared';
import { Button as BaseButton, Text } from '@/ui/primitives';
import { useTheme } from '@/theme/ThemeProvider';
export function Button({ style, variant = 'primary', ...props }: ComponentProps<typeof BaseButton>) {
    return <BaseButton {...props} variant={variant} style={[variant === 'primary' ? { backgroundColor: MEDICINE_DESIGN.primary } : undefined, style]}/>;
}
export function Segmented({ value, options, onChange }: {
    value: string;
    options: {
        value: string;
        label: string;
    }[];
    onChange: (value: string) => void;
}) {
    const { colors, scheme } = useTheme();
    return <View style={{ flexDirection: 'row', backgroundColor: colors.card, borderRadius: 10, padding: 3 }}>{options.map(option => <Pressable key={option.value} accessibilityRole="tab" accessibilityLabel={option.label} accessibilityState={{ selected: option.value === value }} onPress={() => onChange(option.value)} style={{ flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3, borderRadius: 8, backgroundColor: option.value === value ? (scheme === 'dark' ? '#302556' : MEDICINE_DESIGN.soft) : 'transparent' }}><Text variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ color: option.value === value ? (scheme === 'dark' ? '#c7b8ff' : MEDICINE_DESIGN.primary) : colors.textMuted }}>{option.label}</Text></Pressable>)}</View>;
}

/** Inline outcome rows follow the dose-log reference while keeping native touch targets. */
export function DoseOutcomeChoices({value,onChange}:{value:string;onChange:(value:string)=>void}) {
  const {colors,scheme}=useTheme();
  const choices=[['Taken',MEDICINE_DESIGN.completed],['Skipped','#8490aa'],['Snoozed',MEDICINE_DESIGN.scheduled],['Missed',MEDICINE_DESIGN.missed],['Pending',MEDICINE_DESIGN.primary]];
  return <View style={{gap:7}}><Text variant="small" weight="600">Status</Text>{choices.map(([label,color])=><Pressable key={label} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{selected:value===label}} onPress={()=>onChange(label)} style={{minHeight:44,paddingHorizontal:12,paddingVertical:9,borderRadius:10,borderWidth:1,borderColor:value===label?color:colors.border,backgroundColor:value===label?(scheme==='dark'?'#222841':`${color}0d`):colors.card,flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:22,height:22,borderRadius:11,backgroundColor:color,alignItems:'center',justifyContent:'center'}}><Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={12} r={8}/><Path d={label==='Taken'?'m8 12 3 3 5-6':label==='Missed'?'m9 9 6 6m0-6-6 6':label==='Snoozed'?'M12 7v5l3 2':label==='Skipped'?'M8 12h8':'M12 8v4'}/></Svg></View><Text variant="small" weight={value===label?'700':'400'} style={{flex:1}}>{label}</Text><View style={{width:14,height:14,borderRadius:7,borderWidth:1,borderColor:color,backgroundColor:value===label?color:'transparent'}}/></Pressable>)}</View>;
}
