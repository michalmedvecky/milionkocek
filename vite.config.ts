import {defineConfig} from 'vite'
export default defineConfig({build:{target:'safari16',assetsInlineLimit:0},preview:{headers:{"Content-Security-Policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'","Referrer-Policy":"no-referrer","Cache-Control":"no-cache"}}})
