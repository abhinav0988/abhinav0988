import { useEffect,useRef,useState } from 'react';
import { Mic,Square,Volume2,Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import type { CoachSession } from '@progressstack/shared';

async function toWav(blob:Blob){
 const ctx=new AudioContext();
 try{
  const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());
  const length=Math.min(960000,Math.floor(decoded.duration*16000));
  if(length<1)throw new Error('Recording is empty.');
  const buf=new ArrayBuffer(44+length*2),v=new DataView(buf);
  const str=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
  str(0,'RIFF');v.setUint32(4,buf.byteLength-8,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,length*2,true);
  const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
  for(let i=0;i<length;i++){const pos=i*decoded.sampleRate/16000,j=Math.floor(pos),a=pos-j;let x=0;for(const ch of channels)x+=(ch[j]??0)*(1-a)+(ch[Math.min(j+1,ch.length-1)]??0)*a;x=Math.max(-1,Math.min(1,x/channels.length));v.setInt16(44+i*2,x<0?x*32768:x*32767,true);}
  const bytes=new Uint8Array(buf);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);
 }finally{await ctx.close();}
}
export function CoachVoice({session,question,disabled,onText,onBusy}:{session:CoachSession;question:string;disabled:boolean;onText:(text:string)=>void;onBusy:(busy:boolean)=>void}){
 const [state,setState]=useState<'idle'|'starting'|'recording'|'ready'|'sending'>('idle'),[clip,setClip]=useState<Blob|null>(null),[url,setUrl]=useState(''),[error,setError]=useState('');
 const rec=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),mounted=useRef(true),busyRef=useRef(onBusy);busyRef.current=onBusy;
 function stopTracks(){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(timer.current)clearTimeout(timer.current);timer.current=null;}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(rec.current?.state==='recording')rec.current.stop();stopTracks();window.speechSynthesis?.cancel();busyRef.current(false);};},[]);
 useEffect(()=>{if(!clip){setUrl('');return;}const u=URL.createObjectURL(clip);setUrl(u);return()=>URL.revokeObjectURL(u);},[clip]);
 useEffect(()=>{if(disabled&&rec.current?.state==='recording')rec.current.stop();},[disabled]);
 async function start(){
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setError('Recording is unavailable in this browser. Type your answer.');return;}
  setError('');setClip(null);setState('starting');onBusy(true);
  try{
   const media=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current){media.getTracks().forEach(t=>t.stop());return;}stream.current=media;
   const r=new MediaRecorder(media),chunks:Blob[]=[];rec.current=r;
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   r.onstop=()=>{stopTracks();if(!mounted.current)return;const b=new Blob(chunks,{type:r.mimeType});setClip(b.size?b:null);setState(b.size?'ready':'idle');onBusy(false);};
   r.onerror=()=>{stopTracks();if(mounted.current){setError('Recording failed.');setState('idle');onBusy(false);}};
   r.start();setState('recording');timer.current=setTimeout(()=>{if(r.state==='recording')r.stop();},60000);
  }catch{stopTracks();if(mounted.current){setError('Microphone permission denied or recording unavailable.');setState('idle');onBusy(false);}}
 }
 async function transcribe(){
  if(!clip||!session.asrAvailable||!window.confirm('Send this audio clip to the configured Cloudflare speech-to-text model? This uses AI quota. Review the transcript before submitting. Do not record confidential or personal information.'))return;
  setError('');setState('sending');onBusy(true);
  try{const audio=await toWav(clip);const result=await api.post<{text:string}>('/interview-coach/sessions/'+session.id+'/transcribe',{version:session.version,requestId:crypto.randomUUID(),consent:true,audio});if(mounted.current)onText(result.text);}
  catch(e){if(mounted.current)setError((e as Error).message);}
  finally{if(mounted.current){setState('ready');onBusy(false);}}
 }
 return <div className="space-y-3 rounded-xl border bg-card p-3"><div className="flex flex-wrap gap-2 items-center">
 <Button variant="outline" size="sm" disabled={disabled||state==='recording'||state==='starting'||state==='sending'||!('speechSynthesis' in window)} onClick={()=>{window.speechSynthesis.cancel();window.speechSynthesis.speak(new SpeechSynthesisUtterance(question));}}><Volume2/> Read question</Button>
 {state==='recording'?<Button size="sm" variant="destructive" onClick={()=>rec.current?.stop()}><Square/> Stop recording</Button>:<Button size="sm" variant="outline" disabled={disabled||state==='starting'||state==='sending'} onClick={()=>void start()}><Mic/> {state==='starting'?'Opening microphone…':'Record (60s max)'}</Button>}
 {clip&&<Button variant="ghost" size="sm" disabled={state==='sending'} onClick={()=>{setClip(null);setState('idle');}}><Trash2/> Discard</Button>}</div>
 {url&&<audio className="w-full" src={url} controls preload="metadata"/>}
 {clip&&session.asrAvailable&&<Button size="sm" disabled={disabled||state==='sending'} loading={state==='sending'} onClick={()=>void transcribe()}>Transcribe clip (optional)</Button>}
 <p className="text-xs text-muted-foreground">{state==='recording'?'Recording locally; stops automatically after 60 seconds.':session.asrAvailable?'Audio stays local unless you explicitly send it for transcription.':'Local voice rehearsal only. Speech-to-text model is not configured; type your answer.'}</p>
 {error&&<p className="text-sm text-destructive" role="alert">{error}</p>}</div>;
}
