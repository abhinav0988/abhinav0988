import { useEffect,useRef,useState } from 'react';
import { Mic,Square,Download,Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
/** Local, temporary rehearsal recording. No upload, storage, browser speech recognition or AI audio scoring. */
export function VoiceRehearsal({question,disabled=false}:{question:string;disabled?:boolean}){
 const [recording,setRecording]=useState(false),[starting,setStarting]=useState(false),[url,setUrl]=useState(''),[ext,setExt]=useState('webm'),[error,setError]=useState('');
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timeout=useRef<ReturnType<typeof setTimeout>|null>(null),urlRef=useRef(''),mounted=useRef(true),fileParts=useRef<Blob[]>([]);
 const disabledRef=useRef(disabled);disabledRef.current=disabled;
 const stop=()=>{if(timeout.current)clearTimeout(timeout.current);timeout.current=null;if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;};
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;stop();if(urlRef.current)URL.revokeObjectURL(urlRef.current);if('speechSynthesis' in window)window.speechSynthesis.cancel();};},[]);
 useEffect(()=>{if(disabled)stop();},[disabled]);
 async function record(){
  if(starting||recording||disabled)return;
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setError('Microphone recording requires a supported browser and secure origin.');return;}
  setStarting(true);setError('');
  try{
   const s=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(!mounted.current||disabledRef.current){s.getTracks().forEach(t=>t.stop());return;}
   stream.current=s;const r=new MediaRecorder(s,{audioBitsPerSecond:64000});recorder.current=r;fileParts.current=[];
   r.ondataavailable=e=>{if(e.data.size)fileParts.current.push(e.data);};
   r.onerror=()=>{stop();if(mounted.current){setRecording(false);setError('Audio recording failed.');}};
   r.onstop=()=>{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(!mounted.current)return;setRecording(false);const type=r.mimeType||'audio/webm',blob=new Blob(fileParts.current,{type});if(urlRef.current)URL.revokeObjectURL(urlRef.current);const next=URL.createObjectURL(blob);urlRef.current=next;setUrl(next);setExt(type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm');};
   r.start(1000);setRecording(true);timeout.current=setTimeout(stop,180000);
  }catch{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(mounted.current)setError('Microphone access was unavailable or denied. You can still type your answer.');}
  finally{if(mounted.current)setStarting(false);}
 }
 return <div className="rounded-xl border p-3 space-y-2"><h3 className="text-sm font-semibold">Voice rehearsal</h3><p className="text-xs text-muted-foreground">Record up to 3 minutes on this device, then listen or download. Audio is not uploaded, transcribed or AI-scored; it is discarded when you leave this question unless downloaded.</p><div className="flex flex-wrap gap-2">{'speechSynthesis'in window&&<Button variant="outline" size="sm" onClick={()=>{window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(question);utterance.lang='en-IN';window.speechSynthesis.speak(utterance);}}><Volume2/> Read question</Button>}{recording?<Button variant="outline" size="sm" onClick={stop}><Square/> Stop recording</Button>:<Button variant="outline" size="sm" disabled={starting||disabled} onClick={()=>void record()}><Mic/> {starting?'Requesting permission…':'Record answer'}</Button>}{recording&&<span className="self-center text-xs text-destructive">● Recording</span>}</div>{url&&<div className="space-y-2"><audio controls src={url} className="max-w-full"/><a href={url} download={'interview-rehearsal.'+ext} className="text-sm font-medium text-primary inline-flex gap-2 items-center"><Download className="size-4"/> Save audio locally</a></div>}{error&&<p role="alert" className="text-xs text-destructive">{error}</p>}</div>;
}
