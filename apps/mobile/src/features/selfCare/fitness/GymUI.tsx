import { useTheme } from '@/theme/ThemeProvider';
import gymBenchPress from '../../../../../../packages/shared/assets/gym/bench-press.webp';
import gymInclineDumbbellPress from '../../../../../../packages/shared/assets/gym/incline-dumbbell-press.webp';
import gymShoulderPress from '../../../../../../packages/shared/assets/gym/shoulder-press.webp';
import gymLatPulldown from '../../../../../../packages/shared/assets/gym/lat-pulldown.webp';
import gymSeatedRow from '../../../../../../packages/shared/assets/gym/seated-row.webp';
import gymBicepCurl from '../../../../../../packages/shared/assets/gym/bicep-curl.webp';
import gymTricepsPushdown from '../../../../../../packages/shared/assets/gym/triceps-pushdown.webp';
import gymSquat from '../../../../../../packages/shared/assets/gym/squat.webp';
import gymLegPress from '../../../../../../packages/shared/assets/gym/leg-press.webp';
import gymPlank from '../../../../../../packages/shared/assets/gym/plank.webp';
import { useEffect, useState, type ComponentProps } from 'react';
import { View, Image, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { GYM_DESIGN, GYM_BODY_OUTLINE, GYM_MUSCLE_PATHS, GYM_ANATOMY_LINES, gymExercise } from '@progressstack/shared';
import { Button as BaseButton, Text } from '@/ui/primitives';
import { useQuery } from '@tanstack/react-query';
import { cachedImage } from '@/core/files';
export { Segmented } from '../medicine/MedicineUI';
export function Button({variant='primary',style,...props}:ComponentProps<typeof BaseButton>){return <BaseButton {...props} variant={variant} style={[variant==='primary'?{backgroundColor:GYM_DESIGN.primary}:undefined,style]}/>;}
export function MuscleIcon({muscle,size=48}:{muscle:string;size?:number}){return <Svg width={size} height={size} viewBox="0 0 64 96" accessibilityLabel={`${muscle} muscle illustration`}><Path d={GYM_BODY_OUTLINE} fill="#f2f0ff" stroke="#a3a9bd" strokeWidth={1.1}/><Path d={GYM_MUSCLE_PATHS[muscle]??GYM_MUSCLE_PATHS.Core} fill="#ff4d65" opacity={.9}/><Path d={GYM_ANATOMY_LINES[muscle==='Back'?'back':'front']} fill="none" stroke="#a3a9bd" strokeWidth={.65}/></Svg>;}
const photos:Record<string,ImageSourcePropType>={'bench-press':gymBenchPress,'incline-dumbbell-press':gymInclineDumbbellPress,'shoulder-press':gymShoulderPress,'lat-pulldown':gymLatPulldown,'seated-row':gymSeatedRow,'bicep-curl':gymBicepCurl,'triceps-pushdown':gymTricepsPushdown,'squat':gymSquat,'leg-press':gymLegPress,'plank':gymPlank};
export function ExerciseMedia({title,muscle='Core',large=false,fileKey}:{title:string;muscle?:string;large?:boolean;fileKey?:string|null}){
 const [failed,setFailed]=useState(false),photo=photos[gymExercise(title)?.mediaId??''];
 const custom=useQuery({queryKey:['self-care','image',fileKey],queryFn:()=>cachedImage(fileKey!),enabled:Boolean(fileKey)});
 useEffect(()=>setFailed(false),[fileKey,title]);
 const source=custom.data?{uri:custom.data}:photo;
 return <View style={{width:large?'100%':54,height:large?220:46,borderRadius:9,overflow:'hidden',backgroundColor:'#edeaf8',alignItems:'center',justifyContent:'center'}}>{source&&!failed?<Image accessibilityLabel={title} source={source} resizeMode="cover" onError={()=>setFailed(true)} style={{width:'100%',height:'100%'}}/>:<MuscleIcon muscle={gymExercise(title)?.muscle??muscle} size={large?100:36}/>}</View>;
}

/** Measurement axes follow the recorded range; a single record remains visible as a dot. */
export function GymTrend({data,title}:{data:{date:string;value:number}[];title:string}) {
 const {colors}=useTheme();
 if(!data.length)return <Text tone="muted">No measurements recorded in this period.</Text>;
 const values=data.map(e=>e.value),low=Math.min(...values),high=Math.max(...values),padding=Math.max((high-low)*.2,high*.01,.1),min=low-padding,max=high+padding;
 const x=(i:number)=>36+(data.length===1?130:i/(data.length-1)*260),y=(v:number)=>14+(max-v)/(max-min)*120;
 return <View accessible accessibilityLabel={`${title}: ${data.map(e=>`${e.date}: ${e.value}`).join(', ')}`}><Svg width="100%" height={170} viewBox="0 0 320 170">{[0,.5,1].map(f=><G key={f}><Path d={`M36 ${14+120*f}H305`} stroke={colors.border}/><SvgText x={30} y={18+120*f} fill={colors.textMuted} fontSize={9} textAnchor="end">{(max-(max-min)*f).toFixed(1)}</SvgText></G>)}{data.length>1&&<Polyline points={data.map((e,i)=>`${x(i)},${y(e.value)}`).join(' ')} fill="none" stroke={GYM_DESIGN.primary} strokeWidth={2}/ >}{data.map((e,i)=><Circle key={`${e.date}-${i}`} cx={x(i)} cy={y(e.value)} r={3} fill={GYM_DESIGN.primary}/>)}<SvgText x={36} y={156} fontSize={9} fill={colors.textMuted}>{data[0].date.slice(5)}</SvgText><SvgText x={300} y={156} textAnchor="end" fontSize={9} fill={colors.textMuted}>{data[data.length-1].date.slice(5)}</SvgText></Svg></View>;
}
