import {readFileSync, readdirSync,writeFileSync} from "node:fs"
import {createHash} from "node:crypto"
function digest(bytes){return createHash("sha256").update(bytes).digest("hex")}
const files=Object.fromEntries(readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{
 const name=f.parentPath+'/'+f.name
 return [name.slice(name.indexOf("dist/")+4),digest(readFileSync(name))]
}))
const template=readFileSync('scripts/worker.js','utf8')
const release=digest(JSON.stringify(files)+template).slice(0,16)
writeFileSync("dist/sw.js", 'const release='+JSON.stringify(release)+', files='+JSON.stringify(files)+';\n'+template)
writeFileSync('docs/release.json',JSON.stringify({release,files},null,2))
console.log(release,Object.keys(files).length,'offline files')
