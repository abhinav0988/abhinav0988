"""Generate original, text-free vector scenes for both presentation clients."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[3]
assets=root/'apps/web/src/assets/illustrations';assets.mkdir(parents=True,exist_ok=True)
scenes={
'companies':'city','applications':'checklist','interviews':'meeting','salary-intelligence':'growth','study-plan':'study','daily-log':'clock','targets':'target','schedule':'planner','tasks':'board','analytics':'chart','calendar':'calendar','notes':'notebook','resources':'books','dev':'code','code-changes':'branches','journal':'journal','weak-points':'steps','communication':'speech','settings':'settings','dashboard':'workspace'}
def rect(x,y,w,h,fill,r=8):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"/>'
art={}
for name,motif in scenes.items():
 s='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="200" viewBox="0 0 480 200" fill="none"><defs><linearGradient id="sky" x2="1" y2="1"><stop stop-color="#DFE9FF"/><stop offset=".55" stop-color="#EEE4FF"/><stop offset="1" stop-color="#FFE9D6"/></linearGradient><linearGradient id="hill" x2="0" y2="1"><stop stop-color="#C4B5FD"/><stop offset="1" stop-color="#DCE8FF"/></linearGradient><linearGradient id="ink" x2="1" y2="1"><stop stop-color="#8175FF"/><stop offset="1" stop-color="#4F46C9"/></linearGradient></defs>'
 s+='<path d="M28 200C-4 152 57 130 48 83C34 12 146 1 211 32C295 70 343-18 418 23C476 55 490 139 463 200Z" fill="url(#sky)"/><circle cx="361" cy="57" r="28" fill="#FFF5DC"/><path d="M8 184L91 97L143 146L205 93L306 184Z" fill="#D5D0F5"/><path d="M0 200C98 131 175 178 246 152C335 112 405 160 480 129V200Z" fill="url(#hill)"/>'
 # Distant office windows, common visual rhythm.
 for x,y,w,h in [(58,100,30,67),(99,81,37,86),(147,115,27,52)]:
  s+=rect(x,y,w,h,'#B9C7EE',3)
  for dx in [8,20]:
   for dy in range(10,h-5,14):s+=rect(x+dx,y+dy,4,6,'#EAF0FF',1)
 s+='<ellipse cx="309" cy="184" rx="132" ry="10" fill="#8C8AC4" opacity=".14"/>'
 # Leaf forms frame the scene.
 s+='<path d="M431 180V108" stroke="#527E82" stroke-width="3"/><path d="M430 150C402 149 405 123 430 145M432 134C452 133 458 112 432 126M430 119C410 116 412 95 430 112M432 160C454 158 460 139 432 152" fill="#7EAEA3"/>'+rect(419,169,25,20,'#DDA692',4)
 if motif in ('workspace', 'study', 'meeting'):
  # A restrained editorial workstation: human figure, angled laptop and desk.
  s+=rect(213,140,185,9,'#8B79B9',3)+rect(229,149,7,33,'#8B79B9',2)+rect(376,149,7,33,'#8B79B9',2)
  s+='<path d="M315 139V110C315 86 355 85 362 111L374 140Z" fill="#6D67B3"/><path d="M330 96L329 82H347L349 102Z" fill="#DDA38D"/><ellipse cx="337" cy="69" rx="17" ry="23" fill="#E7B39B"/><path d="M320 71C302 41 340 33 353 50L354 73L345 65L340 56C331 65 322 58 320 71Z" fill="#353954"/><path d="M322 115L309 135L283 135" stroke="#E7B39B" stroke-width="10" stroke-linecap="round"/>'
  s+='<path d="M242 104H289L303 138H253Z" fill="#6273BC"/><path d="M247 108H286L296 133H257Z" fill="#DFE9FF"/>'+rect(251,137,62,4,'#4B5792',2)
  s+='<path d="M264 116L260 120L265 124M278 116L282 120L278 124" stroke="#9C8BD6" stroke-width="2" stroke-linecap="round"/>'
  s+=rect(380,121,12,18,'#E8BD9A',3)
  if motif=='study':
   for y,c in [(94,'#A596D3'),(103,'#EBC8AF'),(112,'#86A7B1')]:s+=rect(205,y,35,8,c,2)
   s+='<path d="M213 94V58H235" stroke="#708C94" stroke-width="3"/><path d="M225 58L242 58L247 69H220Z" fill="#E6BD86"/>'
  if motif=='meeting':
   s+=rect(207,43,84,51,'#FAF8FF',8)+rect(214,50,31,35,'#D6DFF5',4)+rect(251,50,32,35,'#E7DDF4',4)
   for x in [229,267]:s+=f'<circle cx="{x}" cy="60" r="6" fill="#BC9F97"/><path d="M{x-9} 79V74Q{x} 63 {x+9} 74V79Z" fill="#8C81B9"/>'
 elif motif in ('planner','board','chart','journal'):
  s+=rect(214,45,176,125,'#AEA5D8',12)+rect(208,39,176,125,'#FFFCFD',12)+rect(222,53,148,8,'#E5DFF4',3)
  if motif=='chart':
   for y in [84,110,138]:s+=f'<path d="M225 {y}H369" stroke="#E6EAF2" stroke-dasharray="3 5"/>'
   s+='<path d="M225 135L252 116L277 124L305 83L336 98L367 72V150H225Z" fill="#EBE7FC"/><path d="M225 135L252 116L277 124L305 83L336 98L367 72" stroke="#8F7AD5" stroke-width="4" stroke-linejoin="round"/>'
  elif motif=='journal':
   s+='<path d="M293 72V151" stroke="#DAD5EC" stroke-width="2"/>'
   for y in [85,101,117,133]:s+=f'<path d="M226 {y}H278M308 {y}H363" stroke="#DADDEB" stroke-width="4" stroke-linecap="round"/>'
   s+='<path d="M355 147L380 82" stroke="#D49B7F" stroke-width="7" stroke-linecap="round"/>'
  elif motif=='planner':
   for y,c,w in [(76,'#DCD5F4',101),(103,'#D4E9E5',70),(130,'#FAE4D0',113)]:
    s+=rect(251,y,w,18,c,5)+f'<circle cx="232" cy="{y+9}" r="4" fill="#A297C9"/>'
  else:
   for x in [223,273,323]:
    s+=rect(x,76,42,5,'#C8BCE9',2)
    for y in [90,120]:s+=rect(x,y,42,23,'#EBE7F7' if x!=273 else '#DCEDEA',5)
 elif motif=='city':
  for x,y,w,h in [(230,75,51,101),(286,45,59,131),(350,99,46,77)]:
   s+=rect(x,y,w,h,'url(#ink)',4)
   for dx in range(10,w-4,15):
    for dy in range(12,h-5,20):s+=rect(x+dx,y+dy,6,9,'#D9DCFF',1)
 elif motif in ('checklist','notebook','calendar','settings'):
  s+='<g transform="rotate(-7 302 112)">'+rect(239,44,128,133,'#ACA3E8',12)+rect(230,36,128,133,'#FFFDFD',12)
  if motif=='calendar':
   s+=rect(230,36,128,31,'url(#ink)',10)
   for x in [247,278,309]:
    for y in [84,112,140]:s+=rect(x,y,17,14,'#E5E4FC',4)
   s+=rect(278,112,17,14,'#8B7DF0',4)
  elif motif=='settings':
   for y in [69,99,129]:s+=rect(251,y,84,5,'#DFE4F4',2)+f'<circle cx="{278 if y==99 else 313}" cy="{y+2}" r="9" fill="#8175EF"/>'
  else:
   for y in [65,95,125]:
    s+=rect(247,y,17,17,'#E9E5FF',5)+rect(277,y+3,59,5,'#D7DAED',2)+rect(277,y+12,42,4,'#EBEDF5',2)
    if motif=='checklist':s+=f'<path d="M251 {y+8}l4 4 6-8" stroke="#8070D8" stroke-width="2" stroke-linecap="round"/>'
  s+='</g>'
 elif motif=='target':
  for r,c in [(62,'#C0B7F1'),(49,'#FFFCFA'),(35,'#9D8CE5'),(21,'#FFFCFA'),(9,'#8772DA')]:s+=f'<circle cx="302" cy="108" r="{r}" fill="{c}"/>'
  s+='<path d="M303 107L363 47M345 47H363V65" stroke="#E89B82" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
 elif motif=='clock':
  s+='<circle cx="300" cy="107" r="62" fill="#ADA3E6"/><circle cx="295" cy="102" r="56" fill="#FFFCFA"/><circle cx="295" cy="102" r="47" stroke="#E9E5F8" stroke-width="2"/><path d="M295 70V103L318 118" stroke="#7967CE" stroke-width="6" stroke-linecap="round"/><circle cx="295" cy="102" r="5" fill="#7967CE"/>'
 elif motif in ('growth','steps'):
  for x,y,h in [(230,132,43),(267,106,69),(304,78,97),(341,48,127)]:s+=rect(x,y,25,h,'#9A8CE7',5)+rect(x,y,25,7,'#BFB3F8',4)
  s+='<path d="M230 109L276 81L311 91L370 31M351 31H370V50" stroke="#598F8D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
 elif motif=='books':
  for x,y,w,c in [(225,151,144,'#A091DB'),(238,129,118,'#FFFBF4'),(231,107,132,'#7DA5BB')]:s+=rect(x,y,w,20,c,4)+rect(x+10,y+5,w-20,3,'#E3E4EF',1)
  s+=rect(276,47,24,60,'#A99ADD',4)+rect(303,39,24,68,'#E8B99C',4)
 elif motif in ('speech','meeting'):
  s+=rect(218,47,116,74,'#FFFCFA',18)+rect(286,102,100,64,'url(#ink)',18)+'<path d="M239 116L234 135L262 118" fill="#FFFCFA"/><path d="M363 160L372 179L344 163" fill="#6455CB"/>'
  for x in [246,275,304]:s+=f'<circle cx="{x}" cy="83" r="6" fill="#AFA1E6"/>'
  s+='<path d="M307 126H363M307 139H348" stroke="#D5CDF7" stroke-width="5" stroke-linecap="round"/>'
 elif motif=='branches':
  s+='<path d="M260 61V152M260 123C260 93 340 123 340 78" stroke="#9180DC" stroke-width="9"/>'
  for x,y in [(260,61),(260,152),(340,78)]:s+=f'<circle cx="{x}" cy="{y}" r="16" fill="#FFFDFB" stroke="#9180DC" stroke-width="6"/>'
 else:
  s+=rect(222,53,159,104,'#565482',10)+rect(230,61,143,86,'#EFEEFF',5)+'<path d="M267 88L250 103L267 118M333 88L350 103L333 118M308 81L291 125" stroke="#9080D9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'+rect(284,157,35,14,'#8880AF',2)+rect(259,171,86,6,'#8880AF',3)
 s+='<circle cx="202" cy="54" r="4" fill="#D8A897"/><path d="M397 79V91M391 85H403" stroke="#B4A5DB" stroke-width="2" stroke-linecap="round"/></svg>'
 (assets/f'{name}.svg').write_text(s)
 art[name]=s
(root/'apps/mobile/src/ui/illustrationArtwork.ts').write_text('// Original generated vector artwork. Regenerate with apps/web/scripts/generate-illustrations.py.\nexport const illustrationArtwork: Record<string, string> = '+json.dumps(art,indent=2)+';\n')
print(f'Generated {len(art)} category scenes for web and native')
