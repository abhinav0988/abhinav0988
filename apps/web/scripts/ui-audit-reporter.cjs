const fs=require('node:fs');const path=require('node:path');
class AuditReporter{
 constructor(){this.actions=[];this.tests=[];this.dir=path.resolve(process.cwd(),'../../docs/qa/evidence/complete-audit');fs.mkdirSync(this.dir,{recursive:true});this.file=path.join(this.dir,`interactions-${process.env.AUDIT_PLATFORM||'desktop'}.json`);}
 onStepEnd(test,result,step){if(step.category!=='pw:api'||step.error)return;const t=step.title;const match=t.match(/^(Click|Fill|Press|Check|Uncheck|Select|Tap|Set input files|Drag|Hover|Scroll|Navigate|Reload|Go back|Go forward|locator\.(?:click|fill|press|check|uncheck|selectOption|setInputFiles)|page\.(?:goto|reload|goBack|goForward))/i);if(match)this.actions.push({test:test.titlePath().slice(1),action:match[1],durationMs:step.duration});this.flush();}
 onTestEnd(test,result){this.tests.push({title:test.titlePath(),status:result.status});this.flush();}
 flush(){fs.writeFileSync(this.file,JSON.stringify({actions:this.actions,tests:this.tests},null,2));}
 onEnd(){this.flush();}
}module.exports=AuditReporter;
