import type { CareModule } from '@progressstack/shared';
// Display only the supplied illustration region. Source reference images remain unchanged.
const illustrations = {
  overview: { src: new URL('../../../../../progressDesign/Pastel Self-Care Wellness Dashboard.png', import.meta.url).href, box: '1080 55 570 115', width:1672,height:941 },
  medicine: { src:new URL('../../../../../progressDesign/ProgressStack Medicine Tracker UI Wireframes.png',import.meta.url).href,box:'740 65 277 73' },
  water: { src:new URL('../../../../../progressDesign/ProgressStack Water Tracking UI Suite.png',import.meta.url).href,box:'800 66 319 73' },
  food: { src:new URL('../../../../../progressDesign/ProgressStack Food Tracker UI Mockup.png',import.meta.url).href,box:'740 68 277 65' },
  fitness: { src:new URL('../../../../../progressDesign/Gym & Fitness Dashboard UI Wireframe.png',import.meta.url).href,box:'738 70 277 67' },
  skincare: { src:new URL('../../../../../progressDesign/Skincare Tracker UI Dashboard Mockup.png',import.meta.url).href,box:'740 65 300 70' },
  sleep: { src:new URL('../../../../../progressDesign/Sleep Tracker Dashboard Wireframe Collage.png',import.meta.url).href,box:'850 51 296 93' },
  reading: { src:new URL('../../../../../progressDesign/Reading Tracker Dashboard Montage.png',import.meta.url).href,box:'800 52 344 68' },
  study: { src:new URL('../../../../../progressDesign/Study Tracker Dashboard and Mobile App Mockup.png',import.meta.url).href,box:'840 50 350 75' },
  health: { src:new URL('../../../../../progressDesign/ProgressStack Health Records Dashboard.png',import.meta.url).href,box:'870 50 332 70' },
  appointments: { src:new URL('../../../../../progressDesign/Modern Appointments Dashboard UI.png',import.meta.url).href,box:'850 52 420 75' },
  habits: { src:new URL('../../../../../progressDesign/Pastel Habits and Reminders Dashboard.png',import.meta.url).href,box:'820 52 390 70' },
  reports: { src:new URL('../../../../../progressDesign/ProgressStack Health Analytics Dashboard.png',import.meta.url).href,box:'870 50 330 66' },
};
export function ReferenceArt({module}:{module:CareModule|'overview'|'reports'}) {
  const art=illustrations[module];
  return <svg className="care-reference-art" viewBox={art.box} preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href={art.src} width={'width' in art?art.width:1536} height={'height' in art?art.height:1024}/></svg>;
}
