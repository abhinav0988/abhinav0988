import { revisionStep,type RevisionCard,type RevisionRating } from '@progressstack/shared';
import { addDays,todayIn } from './dates';
import type { Ctx } from './crud';
import { conflict,notFound,newId } from './http';
export const REVIEW_SELECT='SELECT id,concept,prompt,answer,due_date AS dueDate,step,version,source_kind AS sourceKind,source_key AS sourceKey,archived_at AS archivedAt,updated_at AS updatedAt FROM learning_reviews';
export async function rateReview(c:Ctx,id:string,version:number,rating:RevisionRating){
 const user=c.get('userId'),row=await c.env.DB.prepare(REVIEW_SELECT+' WHERE user_id=? AND id=?').bind(user,id).first<RevisionCard>();
 if(!row)throw notFound('Review');if(row.version!==version||row.archivedAt!==null)throw conflict('Review changed or archived. Reload.');
 const today=todayIn(c.get('tz')),next=revisionStep(row.step,rating),date=addDays(today,next.days),now=Date.now();
 const batch=await c.env.DB.batch([
  c.env.DB.prepare('UPDATE learning_reviews SET step=?,due_date=?,version=version+1,updated_at=? WHERE user_id=? AND id=? AND version=? AND archived_at IS NULL').bind(next.step,date,now,user,id,version),
  c.env.DB.prepare('INSERT INTO revision_events(id,user_id,card_id,card_version,rating,source_kind,rated_date,previous_step,next_step,next_due_date,created_at) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE changes()>0').bind(newId(),user,id,version,rating,row.sourceKind,today,row.step,next.step,date,now)
 ]);
 if(!batch[0]!.meta.changes)throw conflict('Review changed. Reload.');
 return {ok:true,dueDate:date,step:next.step};
}
export async function revisionTaskId(user:string,today:string){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([user,'revision-plan',today])));
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
