import {styles,chooseSongs} from '../dist/catalog.js'
import hits from '../dist/hits.js'
import music from '../dist/music.js'
import assert from 'node:assert/strict'
const songs=[...music,...hits]
assert.equal(new Set(songs.map(t=>t.id)).size,213)
assert(songs.every(t=>styles.includes(t.genre)))
const fresh=chooseSongs(songs,{fresh:true})
assert.equal(new Set(fresh.map(t=>t.name)).size,74)
assert.equal(fresh.filter(t=>t.study&&t.source).length,34)
assert.equal(chooseSongs(songs,{query:'beyonce crazy rnb'})[0].name,'Crazy in Love')
for(const genre of ['Pop','R&B','Gospel','Latino']){
 const list=chooseSongs(songs,{genre,fresh:true,order:'bpm'})
 assert(list.length>=14&&list.every((v,i)=>!i||v.bpm>=list[i-1].bpm))
 console.log(genre,list.length)
}
