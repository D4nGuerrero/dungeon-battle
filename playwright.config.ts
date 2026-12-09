import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',timeout:90_000,expect:{timeout:12_000},workers:1,
 reporter:[['list'],['html',{open:'never'}]],
 use:{...devices['Desktop Chrome'],baseURL:'http://127.0.0.1:5173',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:[
  {command:'npm run dev:server',url:'http://127.0.0.1:1999',timeout:90_000,reuseExistingServer:!process.env.CI},
  {command:'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',url:'http://127.0.0.1:5173',timeout:90_000,reuseExistingServer:!process.env.CI}
 ]
});