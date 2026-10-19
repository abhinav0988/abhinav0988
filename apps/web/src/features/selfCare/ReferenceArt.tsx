import { useState } from 'react';
import type { CareModule } from '@progressstack/shared';

const MODULES = [
  'overview',
  'medicine',
  'water',
  'food',
  'fitness',
  'skincare',
  'sleep',
  'reading',
  'study',
  'health',
  'appointments',
  'habits',
  'reports',
] as const;

type ArtKey = (typeof MODULES)[number];

const sources: Record<ArtKey, string> = {
  overview: new URL('../../assets/illustrations/care/overview.svg', import.meta.url).href,
  medicine: new URL('../../assets/illustrations/care/medicine.svg', import.meta.url).href,
  water: new URL('../../assets/illustrations/care/water.svg', import.meta.url).href,
  food: new URL('../../assets/illustrations/care/food.svg', import.meta.url).href,
  fitness: new URL('../../assets/illustrations/care/fitness.svg', import.meta.url).href,
  skincare: new URL('../../assets/illustrations/care/skincare.svg', import.meta.url).href,
  sleep: new URL('../../assets/illustrations/care/sleep.svg', import.meta.url).href,
  reading: new URL('../../assets/illustrations/care/reading.svg', import.meta.url).href,
  study: new URL('../../assets/illustrations/care/study.svg', import.meta.url).href,
  health: new URL('../../assets/illustrations/care/health.svg', import.meta.url).href,
  appointments: new URL('../../assets/illustrations/care/appointments.svg', import.meta.url).href,
  habits: new URL('../../assets/illustrations/care/habits.svg', import.meta.url).href,
  reports: new URL('../../assets/illustrations/care/reports.svg', import.meta.url).href,
};

/** Standalone module illustrations — no cropped mockup UI chrome. */
export function ReferenceArt({ module }: { module: CareModule | 'overview' | 'reports' }) {
  const [failed, setFailed] = useState(false);
  const key: ArtKey = MODULES.includes(module as ArtKey) ? (module as ArtKey) : 'overview';
  const src = failed ? sources.overview : sources[key];
  return (
    <img
      className="care-reference-art"
      src={src}
      alt=""
      aria-hidden="true"
      width={480}
      height={200}
      onError={() => setFailed(true)}
    />
  );
}
