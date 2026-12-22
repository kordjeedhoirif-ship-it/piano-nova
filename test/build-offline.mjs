import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files=readdirSync('dist',{recursive:true}).filter(f=>f!=='sw.js'&&/\.(js|html|mjs|css|webmanifest|ttf|pfb|png|svg|webp|mp3|txt)$/.test(f)).sort()
const h=createHash('sha256')
for(const f of files)h.update(f).update(readFileSync('dist/'+f))
writeFileSync('dist/sw.js','const files='+JSON.stringify(files)+',version="nova-pack-'+h.digest('hex').slice(0,14)+'"\n'+readFileSync('test/worker.txt','utf8'))
