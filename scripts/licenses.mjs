import {readFileSync,writeFileSync} from "node:fs"
let out="# Licence a původ\n\nHerní pravidla v kódu, vektorová grafika, ikona kočky, zvukové efekty a hudební smyčka vznikly přímo pro tento projekt. Ilustrace knihovny a jejich zdrojové soubory jsou popsány v ilustrace.md. Za běhu se nenačítají žádná externí média.\n\n"
for (const name of ["chess.js","react","react-dom","scheduler","idb","zod","lucide-react","@fontsource-variable/nunito","@fontsource-variable/fraunces"]){
 const dir='node_modules/'+name+'/'
 const pkg=JSON.parse(readFileSync(dir+'package.json'))
 out+='## '+name+' '+pkg.version+' · '+pkg.license+'\n\n'+readFileSync(dir+'LICENSE','utf8')+'\n\n'
}
writeFileSync("docs/LICENSES.md",out.replace(/[ \t]+$/gm,"").trimEnd()+"\n")
