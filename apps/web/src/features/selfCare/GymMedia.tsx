import { useEffect, useState } from 'react';
import { GYM_BODY_OUTLINE, GYM_MUSCLE_PATHS, GYM_ANATOMY_LINES, gymExercise } from '@progressstack/shared';
import { fileUrl } from '@/lib/api';
const photos = import.meta.glob('../../../../../packages/shared/assets/gym/*.webp', { eager:true, query:'?url', import:'default' }) as Record<string,string>;
export function MuscleIcon({ muscle, size=48 }:{muscle:string;size?:number}) { return <svg width={size} height={size} viewBox="0 0 64 96" aria-label={`${muscle} muscle illustration`} role="img"><path d={GYM_BODY_OUTLINE} fill="#f2f0ff" stroke="#a3a9bd" strokeWidth="1.1"/><path d={GYM_MUSCLE_PATHS[muscle]??GYM_MUSCLE_PATHS.Core} fill="#FF4D65" opacity=".9"/><path d={GYM_ANATOMY_LINES[muscle==='Back'?'back':'front']} fill="none" stroke="#a3a9bd" strokeWidth=".65"/></svg>; }
export function ExerciseMedia({title,muscle='Core',large=false,fileKey}:{title:string;muscle?:string;large?:boolean;fileKey?:string|null}) {
 const [failed,setFailed]=useState(false),exercise=gymExercise(title),src=fileKey?fileUrl(fileKey):exercise?Object.entries(photos).find(([path])=>path.endsWith(`/${exercise.mediaId}.webp`))?.[1]:undefined;
 useEffect(()=>setFailed(false),[fileKey,title]);
 return <div className={`gym-exercise-media ${large?'large':''}`}>{src&&!failed?<img src={src} alt={title} loading="lazy" width={large?640:80} height={large?426:60} onError={()=>setFailed(true)}/>:<MuscleIcon muscle={exercise?.muscle??muscle} size={large?110:34}/>}</div>;
}
