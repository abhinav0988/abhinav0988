import { d1Files } from './fileStore';
import type { Ctx } from './crud';
/** Only remove an unreferenced, owned document after its metadata mutation succeeds. */
export async function removeUnreferencedHealthFile(c:Ctx,key:unknown) {
  if(typeof key!=='string'||!key.startsWith(c.get('userId')+'/docs/'))return;
  const found=await c.env.DB.prepare(`SELECT (EXISTS(SELECT 1 FROM care_entries WHERE file_key=?) OR EXISTS(SELECT 1 FROM documents WHERE r2_key=?) OR EXISTS(SELECT 1 FROM resources WHERE r2_key=?) OR EXISTS(SELECT 1 FROM salary_resumes WHERE file_key=?) OR EXISTS(SELECT 1 FROM companies WHERE logo_key=?) OR EXISTS(SELECT 1 FROM users WHERE avatar_key=?)) AS referenced`).bind(key,key,key,key,key,key).first<{referenced:number}>();
  if(!found?.referenced)await d1Files(c.env.DB).delete(key);
}
