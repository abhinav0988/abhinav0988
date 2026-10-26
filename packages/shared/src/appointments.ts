import type { CareEntry, CareInput } from './selfCare';
/** Shared 24px outline geometry keeps dental semantics identical on both platforms. */
export const APPOINTMENT_TOOTH_PATH='M12 4C8 1 4 3 4 7c0 3 2 5 2 8 0 4 1 6 3 6 1 0 1-7 3-7s2 7 3 7c2 0 3-2 3-6 0-3 2-5 2-8 0-4-4-6-8-3Z';
export const APPOINTMENT_TYPES = [
 {value:'Doctor consultation',label:'Doctor Consultation',caption:'General or specialist',color:'#635BFF',background:'#F1EDFF',icon:'doctor'},
 {value:'Lab test',label:'Lab Test',caption:'Blood, urine or imaging',color:'#F43F5E',background:'#FFF0F3',icon:'lab'},
 {value:'Physiotherapy',label:'Physiotherapy',caption:'Movement and recovery',color:'#10B981',background:'#E7FBF4',icon:'physio'},
 {value:'Dental',label:'Dental Checkup',caption:'Dental care',color:'#F97316',background:'#FFF5EC',icon:'dental'},
 {value:'Eye checkup',label:'Eye Checkup',caption:'Vision care',color:'#2563EB',background:'#EDF4FF',icon:'eye'},
 {value:'Other',label:'Other',caption:'Personal or custom',color:'#626C98',background:'#F3F5FE',icon:'other'},
] as const;
export function appointmentType(row:Pick<CareEntry,'details'>){return APPOINTMENT_TYPES.find(t=>t.value===row.details.type)??APPOINTMENT_TYPES[5];}
export function appointmentLabel(row:Pick<CareEntry,'details'>){return row.details.type==='Other'&&row.details.customType?String(row.details.customType):appointmentType(row).label;}
export function appointmentOffsets(value:unknown):number[]{if(value===undefined||value==='')return [];if(typeof value!=='string')throw Error('Reminder offsets must be comma-separated minutes');const offsets=value.split(',').map(v=>Number(v.trim()));if(offsets.length>8||offsets.some(v=>!Number.isInteger(v)||v<1||v>43200))throw Error('Choose up to eight reminder offsets from 1 to 43200 minutes');return [...new Set(offsets)].sort((a,b)=>b-a);}
export function appointmentOffsetLabel(minutes:number){return minutes%1440===0?`${minutes/1440} day${minutes===1440?'':'s'} before`:minutes%60===0?`${minutes/60} hour${minutes===60?'':'s'} before`:`${minutes} minutes before`;}
/** Wall times are stored with a per-visit IANA zone. Never use the device zone implicitly. */
export function appointmentInstant(row:Pick<CareEntry,'date'|'time'|'details'>,fallback='UTC'){
 const zone=String(row.details.timezone||fallback),wall=Date.parse(`${row.date}T${row.time}:00Z`);
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const offset=(ms:number)=>{const p=Object.fromEntries(fmt.formatToParts(ms).map(p=>[p.type,p.value]));return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`)-Math.floor(ms/60000)*60000;};
 const candidates=[wall-offset(wall-43200000),wall-offset(wall+43200000)];
 const valid=candidates.filter(ms=>{const p=Object.fromEntries(fmt.formatToParts(ms).map(p=>[p.type,p.value]));return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`===`${row.date} ${row.time}`;});
 return valid.length?Math.min(...valid):NaN;
}
export function appointmentRows(rows:CareEntry[],timezone='UTC'){
 return rows.filter(r=>r.module==='appointments'&&r.kind==='log')
  .map(row=>({row,at:appointmentInstant(row,timezone)}))
  .sort((a,b)=>(Number.isFinite(a.at)&&Number.isFinite(b.at)?a.at-b.at:0)||a.row.date.localeCompare(b.row.date)||a.row.time.localeCompare(b.row.time)||a.row.id.localeCompare(b.row.id))
  .map(({row})=>row);
}
export function appointmentUpcoming(row:CareEntry,now=Date.now(),timezone='UTC'){return row.status==='planned'&&appointmentInstant(row,timezone)>=now;}
export function newAppointment(date:string,time:string,timezone:string,type='Doctor consultation'):CareInput{return {module:'appointments',kind:'log',title:'',date,time,amount:1,status:'planned',repeat:'none',parentId:null,notes:'',fileKey:null,fileName:null,details:{type,visitType:'In person',duration:30,timezone,reminderEnabled:'No',reminderOffsets:'1440,120,10'}};}
