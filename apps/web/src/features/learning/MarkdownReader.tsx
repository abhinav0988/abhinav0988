import { Fragment, type ReactNode } from 'react';
type Props={content:string;resolveLink?:(href:string)=>string|null;onInternalLink?:(key:string)=>void};
const tableCells=(s:string)=>s.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(x=>x.trim());
const isSeparator=(s:string)=>/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(s);
// Render plain React nodes. No dangerouslySetInnerHTML, raw HTML, script URLs or remote images.
export function MarkdownReader({content,resolveLink,onInternalLink}:Props){
 const inline=(text:string):ReactNode[]=>{
  const parts=text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\n]+\))/g);
  return parts.map((x,i)=>{
   if(x.startsWith('`')&&x.endsWith('`'))return <code key={i} className="rounded bg-muted px-1 font-mono text-[.9em]">{x.slice(1,-1)}</code>;
   if(x.startsWith('**')&&x.endsWith('**'))return <strong key={i}>{x.slice(2,-2)}</strong>;
   const m=x.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
   if(m){
    if(/^https?:\/\//i.test(m[2]))return <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-primary underline break-words">{m[1]}</a>;
    const target=resolveLink?.(m[2]);if(target&&onInternalLink)return <button type="button" key={i} className="text-primary underline text-left" onClick={()=>onInternalLink(target)}>{m[1]}</button>;
    return <span key={i} title="Source reference (not an external URL)" className="text-muted-foreground">{m[1]}</span>;
   }
   return <Fragment key={i}>{x}</Fragment>;
  });
 };
 function render(lines:string[],prefix='r'):ReactNode[]{
  const result:ReactNode[]=[];
  for(let i=0;i<lines.length;i++){
   const line=lines[i],k=prefix+i;
   if(!line.trim())continue;
   const fence=line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
   if(fence){const code:string[]=[];while(i+1<lines.length){i++;if(lines[i].trim().startsWith(fence[1]))break;code.push(lines[i]);}
    result.push(<div key={k} className="overflow-hidden rounded-xl border bg-slate-950 text-slate-100"><div className="flex justify-between border-b border-slate-700 px-4 py-2 text-xs text-slate-300"><span>{fence[2].trim()||'Code'}</span><button type="button" onClick={()=>void navigator.clipboard?.writeText(code.join('\n')).catch(()=>undefined)}>Copy code</button></div><pre className="overflow-x-auto p-4 text-[13px] leading-relaxed"><code>{code.join('\n')}</code></pre></div>);continue;}
   if(/^\s*<details(?:\s[^>]*)?>\s*$/i.test(line)){
    let label='Review explanation';const children:string[]=[];let depth=1;
    while(i+1<lines.length&&depth){i++;const l=lines[i];if(/^\s*<details/i.test(l))depth++;if(/^\s*<\/details>/i.test(l)){depth--;if(!depth)break;}const sm=l.match(/^\s*<summary>(.*?)<\/summary>\s*$/i);if(sm&&depth===1)label=sm[1];else children.push(l);}
    result.push(<details key={k} className="rounded-xl border p-3"><summary className="cursor-pointer font-medium text-primary">{label}</summary><div className="mt-3 space-y-3">{render(children,k+'d')}</div></details>);continue;
   }
   const heading=line.match(/^(#{1,6})\s+(.+)/);if(heading){const level=heading[1].length;result.push(level<3?<h2 key={k} className="mt-5 text-xl font-semibold">{inline(heading[2])}</h2>:<h3 key={k} className="mt-4 text-base font-semibold">{inline(heading[2])}</h3>);continue;}
   if(/^\s*---+\s*$/.test(line)){result.push(<hr key={k} className="my-4 border-border"/>);continue;}
   if(line.includes('|')&&i+1<lines.length&&isSeparator(lines[i+1])){
    const head=tableCells(line);i++;const rows:string[][]=[];while(i+1<lines.length&&/^\s*\|/.test(lines[i+1]))rows.push(tableCells(lines[++i]));
    result.push(<div key={k} className="overflow-x-auto rounded-lg border"><table className="min-w-full text-sm"><thead className="bg-muted"><tr>{head.map((v,j)=><th scope="col" className="p-2 text-left" key={j}>{inline(v)}</th>)}</tr></thead><tbody>{rows.map((r,j)=><tr key={j} className="border-t">{r.map((v,q)=><td className="p-2 align-top" key={q}>{inline(v)}</td>)}</tr>)}</tbody></table></div>);continue;
   }
   if(/^\s*[-*]\s+/.test(line)){const items=[line.replace(/^\s*[-*]\s+/,'')];while(i+1<lines.length&&/^\s*[-*]\s+/.test(lines[i+1]))items.push(lines[++i].replace(/^\s*[-*]\s+/,''));result.push(<ul key={k} className="list-disc space-y-1 pl-5">{items.map((v,j)=><li key={j}>{inline(v)}</li>)}</ul>);continue;}
   if(/^\s*\d+\.\s+/.test(line)){const items=[line.replace(/^\s*\d+\.\s+/,'')];while(i+1<lines.length&&/^\s*\d+\.\s+/.test(lines[i+1]))items.push(lines[++i].replace(/^\s*\d+\.\s+/,''));result.push(<ol key={k} className="list-decimal space-y-1 pl-5">{items.map((v,j)=><li key={j}>{inline(v)}</li>)}</ol>);continue;}
   result.push(<p key={k} className="whitespace-pre-wrap break-words leading-relaxed">{inline(line)}</p>);
  }
  return result;
 }
 return <article className="min-w-0 space-y-3 text-sm leading-relaxed">{render(content.split(/\r?\n/))}</article>;
}
