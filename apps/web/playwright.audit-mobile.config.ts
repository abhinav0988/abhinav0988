import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({
 ...base,
 outputDir:'../../docs/qa/evidence/complete-audit/mobile-test-results',
 projects:[
  {name:'setup',testMatch:/auth\.setup\.ts/},
  {name:'mweb',dependencies:['setup'],testMatch:/smoke\//,testIgnore:/auth\.spec\.ts/,use:{...devices['Pixel 7'],viewport:{width:390,height:700},storageState:'e2e/.auth/user.json'}},
  {name:'mweb-auth',dependencies:['setup'],testMatch:/smoke\/auth\.spec\.ts/,use:{...devices['Pixel 7'],viewport:{width:390,height:700},storageState:{cookies:[],origins:[]}}},
 ],
});
