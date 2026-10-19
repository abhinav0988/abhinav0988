"""Standalone Self-Care hero illustrations — no UI mockup chrome or text."""
from pathlib import Path
import json

root = Path(__file__).resolve().parents[3]
web = root / 'apps/web/src/assets/illustrations/care'
web.mkdir(parents=True, exist_ok=True)

def svg(body: str, w=480, h=200) -> str:
  return (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none">'
    '<defs>'
    '<linearGradient id="sky" x2="1" y2="1"><stop stop-color="#E8F4FF"/><stop offset=".5" stop-color="#F3EEFF"/><stop offset="1" stop-color="#FFEFE3"/></linearGradient>'
    '<linearGradient id="hill" x2="0" y2="1"><stop stop-color="#C9B8F5"/><stop offset="1" stop-color="#DCEEFF"/></linearGradient>'
    '</defs>'
    '<path d="M28 200C-4 152 57 130 48 83C34 12 146 1 211 32C295 70 343-18 418 23C476 55 490 139 463 200Z" fill="url(#sky)"/>'
    '<circle cx="380" cy="48" r="26" fill="#FFF3D0"/>'
    '<path d="M0 200C98 131 175 178 246 152C335 112 405 160 480 129V200Z" fill="url(#hill)"/>'
    f'{body}'
    '<ellipse cx="240" cy="188" rx="140" ry="8" fill="#8C8AC4" opacity=".12"/>'
    '</svg>'
  )

def drop(cx, cy, r, fill):
  return f'<path d="M{cx} {cy-r*1.4}C{cx-r*.9} {cy-r*.2} {cx-r} {cy+r*.2} {cx} {cy+r}C{cx+r} {cy+r*.2} {cx+r*.9} {cy-r*.2} {cx} {cy-r*1.4}Z" fill="{fill}"/>'

scenes = {
  'overview': (
    '<circle cx="250" cy="110" r="48" fill="#FFFCF8" stroke="#B8A8E8" stroke-width="3"/>'
    '<circle cx="250" cy="110" r="28" fill="#E8DFF8"/>'
    '<path d="M250 92v36M232 110h36" stroke="#7B6BC4" stroke-width="4" stroke-linecap="round"/>'
    '<circle cx="190" cy="70" r="10" fill="#F5B8A8"/><circle cx="310" cy="70" r="10" fill="#A8D4C8"/>'
    '<circle cx="190" cy="150" r="10" fill="#A8C4E8"/><circle cx="310" cy="150" r="10" fill="#E8C4A8"/>'
  ),
  'water': (
    drop(250, 105, 42, '#7EC8E8') + drop(250, 105, 28, '#B8E4F5') +
    '<path d="M230 120h40" stroke="#4A9FBF" stroke-width="3" stroke-linecap="round" opacity=".5"/>'
    '<rect x="320" y="70" width="36" height="70" rx="8" fill="#D6EEF8" stroke="#6BB5D4" stroke-width="2"/>'
    '<rect x="326" y="100" width="24" height="34" rx="4" fill="#7EC8E8"/>'
  ),
  'medicine': (
    '<rect x="210" y="70" width="80" height="90" rx="14" fill="#FFF8F8" stroke="#E8A0B0" stroke-width="3"/>'
    '<rect x="222" y="88" width="56" height="12" rx="4" fill="#F5C4CE"/>'
    '<circle cx="250" cy="128" r="18" fill="#F8D0D8"/><circle cx="250" cy="128" r="8" fill="#E87890"/>'
    '<ellipse cx="320" cy="100" rx="22" ry="12" fill="#E8B8C0" transform="rotate(-25 320 100)"/>'
    '<ellipse cx="320" cy="100" rx="10" ry="12" fill="#F5D8E0" transform="rotate(-25 320 100)"/>'
  ),
  'food': (
    '<ellipse cx="250" cy="130" rx="70" ry="18" fill="#E8D4B8"/>'
    '<ellipse cx="250" cy="118" rx="62" ry="14" fill="#FFF8F0"/>'
    '<circle cx="230" cy="108" r="14" fill="#E8A878"/><circle cx="265" cy="105" r="12" fill="#A8D0A0"/>'
    '<rect x="245" y="95" width="28" height="8" rx="3" fill="#F5D890"/>'
    '<path d="M320 80c0-20 28-28 28-8 0 18-14 40-28 52-14-12-28-34-28-52 0-20 28-12 28 8z" fill="#7EB888"/>'
  ),
  'fitness': (
    '<rect x="175" y="95" width="130" height="18" rx="9" fill="#5A5A6A"/>'
    '<rect x="160" y="82" width="22" height="44" rx="6" fill="#8A8A9A"/>'
    '<rect x="298" y="82" width="22" height="44" rx="6" fill="#8A8A9A"/>'
    '<circle cx="250" cy="104" r="14" fill="#FF8B4A"/>'
    '<path d="M210 150h80" stroke="#C4A890" stroke-width="6" stroke-linecap="round"/>'
  ),
  'skincare': (
    '<rect x="220" y="60" width="50" height="90" rx="12" fill="#FFF5F8" stroke="#E8A8C0" stroke-width="2"/>'
    '<rect x="230" y="72" width="30" height="8" rx="3" fill="#F5C0D0"/>'
    '<ellipse cx="245" cy="115" rx="14" ry="20" fill="#F8D0E0"/>'
    '<circle cx="300" cy="90" r="22" fill="#FFE8F0"/><path d="M300 78c-8 8-8 16 0 24 8-8 8-16 0-24z" fill="#E878A0"/>'
  ),
  'sleep': (
    '<path d="M200 140c0-50 40-70 70-70 0 35-20 55-40 70z" fill="#6B7AB8"/>'
    '<circle cx="300" cy="70" r="18" fill="#FFF3C0"/>'
    '<circle cx="292" cy="66" r="16" fill="url(#sky)"/>'
    '<path d="M180 150h160" stroke="#9AA8D0" stroke-width="4" stroke-linecap="round"/>'
    '<rect x="200" y="120" width="100" height="30" rx="8" fill="#D8E0F5" opacity=".7"/>'
  ),
  'reading': (
    '<path d="M200 70h50v90l-25-12-25 12z" fill="#E8D8C0"/><path d="M250 70h50v90l-25-12-25 12z" fill="#D8C8B0"/>'
    '<path d="M205 85h40M205 100h40M205 115h35" stroke="#C4B090" stroke-width="2"/>'
    '<path d="M255 85h40M255 100h40M255 115h35" stroke="#B8A888" stroke-width="2"/>'
    '<rect x="320" y="90" width="28" height="40" rx="2" fill="#7B6BC4"/>'
  ),
  'study': (
    '<rect x="200" y="75" width="120" height="80" rx="8" fill="#FFFCF8" stroke="#A898D8" stroke-width="2"/>'
    '<rect x="215" y="90" width="50" height="8" rx="2" fill="#D8D0F0"/>'
    '<rect x="215" y="108" width="90" height="6" rx="2" fill="#E8E4F5"/>'
    '<rect x="215" y="122" width="70" height="6" rx="2" fill="#E8E4F5"/>'
    '<circle cx="330" cy="100" r="16" fill="#FFB090"/>'
  ),
  'health': (
    '<rect x="210" y="65" width="90" height="100" rx="10" fill="#FFF8F8" stroke="#E8A0A8" stroke-width="2"/>'
    '<path d="M235 110h20l8-20 10 40 8-20h20" stroke="#E05060" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
    '<circle cx="330" cy="90" r="20" fill="#F5D0D0"/><path d="M330 80v20M320 90h20" stroke="#E05060" stroke-width="3"/>'
  ),
  'appointments': (
    '<rect x="200" y="55" width="110" height="110" rx="12" fill="#FFFCF8" stroke="#A8B8E8" stroke-width="2"/>'
    '<rect x="200" y="55" width="110" height="28" rx="12" fill="#7B8FD0"/>'
    '<rect x="200" y="70" width="110" height="13" fill="#7B8FD0"/>'
    '<rect x="220" y="100" width="22" height="18" rx="4" fill="#D0D8F0"/>'
    '<rect x="250" y="100" width="22" height="18" rx="4" fill="#7B8FD0"/>'
    '<rect x="280" y="100" width="22" height="18" rx="4" fill="#D0D8F0"/>'
    '<rect x="220" y="128" width="22" height="18" rx="4" fill="#D0D8F0"/>'
  ),
  'habits': (
    '<rect x="195" y="70" width="140" height="90" rx="14" fill="#F0FFF5" stroke="#90D0A8" stroke-width="2"/>'
    '<circle cx="220" cy="100" r="8" fill="#90D0A8"/><circle cx="250" cy="100" r="8" fill="#90D0A8"/><circle cx="280" cy="100" r="8" fill="#D0E8D8"/>'
    '<circle cx="220" cy="130" r="8" fill="#90D0A8"/><circle cx="250" cy="130" r="8" fill="#D0E8D8"/><circle cx="280" cy="130" r="8" fill="#90D0A8"/>'
  ),
  'reports': (
    '<rect x="190" y="55" width="150" height="110" rx="12" fill="#FFFCF8" stroke="#B8A8E0" stroke-width="2"/>'
    '<path d="M210 130 L235 105 L260 115 L290 75 L320 95" stroke="#7B6BC4" stroke-width="4" fill="none" stroke-linecap="round"/>'
    '<rect x="215" y="140" width="18" height="15" rx="2" fill="#C8B8F0"/>'
    '<rect x="245" y="125" width="18" height="30" rx="2" fill="#A898E0"/>'
    '<rect x="275" y="110" width="18" height="45" rx="2" fill="#7B6BC4"/>'
  ),
}

art = {}
for name, body in scenes.items():
  s = svg(body)
  (web / f'{name}.svg').write_text(s)
  art[name] = s

mobile = root / 'apps/mobile/src/features/selfCare/artwork.ts'
mobile.write_text(
  '// Original Self-Care hero artwork. Regenerate with apps/web/scripts/generate-care-illustrations.py.\n'
  'export const careHeroArtwork: Record<string, string> = ' + json.dumps(art, indent=2) + ';\n'
)
print(f'Generated {len(art)} care illustrations')
