import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'tests',workers:1,webServer:{command:'npm run preview -- --port 4279 --strictPort',url:'http://localhost:4279',reuseExistingServer:true},use:{baseURL:'http://localhost:4279',channel:'chrome',hasTouch:true,viewport:{width:390,height:844},isMobile:true}})
