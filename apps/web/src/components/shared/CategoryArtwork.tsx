import { NAV_MAIN, NAV_DEV, NAV_SETTINGS } from '@/components/layout/nav';
import { Layers } from 'lucide-react';

const assets = import.meta.glob<string>('../../assets/illustrations/*.svg', { eager: true, query: '?url', import: 'default' });

export function categoryForTitle(title: string) {
  const normalized = ['Profile', 'Account Settings'].includes(title) ? 'Settings' : title;
  const item = [...NAV_MAIN, ...NAV_DEV, NAV_SETTINGS].find((entry) => entry.label.toLowerCase() === normalized.toLowerCase());
  return { key: item?.to.replace(/^\//, '') || 'dashboard', Icon: item?.icon ?? Layers };
}

/** Decorative only: page text and controls remain usable if an asset cannot load. */
export function CategoryArtwork({ category, className }: { category: string; className?: string }) {
  const src = assets[`../../assets/illustrations/${category}.svg`];
  return src ? <img src={src} width={480} height={200} alt="" aria-hidden="true" draggable={false} className={className} /> : null;
}
