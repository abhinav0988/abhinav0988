import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { SKIN_DESIGN, SKIN_PACKAGING, type CareInput } from '@progressstack/shared';
import { cachedImage } from '@/core/files';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/ui/primitives';
export { Segmented, Button } from '../medicine/MedicineUI';
export { GymTrend as SkinTrend } from '../fitness/GymUI';
export function SkinMedia({entry,large=false}:{entry:Pick<CareInput,'title'|'fileKey'|'details'>;large?:boolean}){const [failed,setFailed]=useState(false);const image=useQuery({queryKey:['self-care','image',entry.fileKey],queryFn:()=>cachedImage(entry.fileKey!),enabled:Boolean(entry.fileKey)});useEffect(()=>setFailed(false),[entry.fileKey]);return <View style={{width:large?'100%':48,height:large?220:54,borderRadius:10,overflow:'hidden',alignItems:'center',justifyContent:'center',backgroundColor:SKIN_DESIGN.green+'12'}}>{image.data&&!failed?<Image accessibilityLabel={entry.title} source={{uri:image.data}} resizeMode="contain" style={{width:'100%',height:'100%'}} onError={()=>setFailed(true)}/>:<><Svg width={large?85:30} height={large?110:38} viewBox="0 0 64 80" fill="none" stroke={SKIN_DESIGN.green} strokeWidth={2}><Path d={SKIN_PACKAGING[String(entry.details.category)]??SKIN_PACKAGING.Other}/><Path d="M27 43h10m-10 5h10"/></Svg><Text variant="caption" style={{fontSize:large?12:8}}>{String(entry.details.category??'Skincare')}</Text></>}</View>;}
