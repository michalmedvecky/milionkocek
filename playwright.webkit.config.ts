import config from './playwright.config'
import {defineConfig} from '@playwright/test'
export default defineConfig({...config,outputDir:'test-results-webkit',use:{...config.use,browserName:'webkit',channel:undefined},grepInvert:/multitouch|minute limit|isolated favorites|phone and tablet/})
