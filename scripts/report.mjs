import {readFileSync,writeFileSync,statSync,existsSync} from "node:fs"
import {createHash} from "node:crypto"
const {release,files}=JSON.parse(readFileSync('docs/release.json','utf8'))
let total=0
for(const [path,hash] of Object.entries(files)){
 const contents=readFileSync('dist'+path)
 if(createHash("sha256").update(contents).digest("hex")!==hash)throw Error(path)
 total+=contents.byteLength
}
const rows=readFileSync('PROGRESS.md','utf8').split('\n').filter(line=>/^\| G\d\d \|/.test(line))
if(rows.length!==58)throw Error('Missing game')
let result='# Matice katalogu · '+release+'\n\n'+Object.keys(files).length+' ověřených souborů v soupisu, celkem '+total+' B. Samostatný sw.js má '+statSync('dist/sw.js').size+' B. Velikost dat na disku se může lišit.\n\n'
result+='Každá položka má test registrace, ilustrace, přítomnosti obou překladů a inicializace úrovní. Snímky pocházejí z prohlížečů na Macu. Dokládají otevření, úspěch jednotlivých scénářů je uveden v PROGRESS.md. Sloupec Výsledek označuje jen celý průchod přes rozhraní v testech. Pomlčka znamená, že takový průchod není doložen.\n\n'
result+='| Hra | Obsah a dílčí zkoušky | Snímek | Výsledek | Zbývá |\n|---|---|---|---|---|\n'
for(const [i,row] of rows.entries()){
 const [,id,checked,pending]=row.split('|').map(s=>s.trim())
 if(id!=='G'+String(i+1).padStart(2,'0')||!files['/assets/'+id+'.webp'])throw Error(id)
 const screenshot='screens/'+id+'.png'
 const preview=existsSync('docs/'+screenshot)?'[náhled]('+screenshot+')':'—'
 const end=({G01:'partie',G02:'1. úroveň',G26:'turnaj',G27:'turnaj',G08:'turnaj',G18:'turnaj',G30:'turnaj',G47:'galerie',G57:'ověřená trať',G58:'závěr a návrat'})[id]??'—'
 result+='| '+[id,checked,preview,end,pending].join(' | ')+' |\n'
}
writeFileSync('docs/matice.md',result)
console.log(release,total,'B',rows.length,'games')
