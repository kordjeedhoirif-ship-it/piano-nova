import {course,hotspots} from '../dist/path.js'
import c from '../dist/music.js'
import h from '../dist/hits.js'
import {Lesson} from '../dist/engine.js'
import assert from 'node:assert/strict'
const path=course(c,h)
for(const {song,hand} of path){
 const l=new Lesson(song,[hand!==1,hand!==0])
 assert(l.groups.length)
 for(const g of l.groups)for(const n of g.notes)l.hit(n.p)
 assert.equal(l.idx,l.groups.length)
}
assert.equal(hotspots({s2:{spots:{'1.000':2,'5.300':6}}},c)[0].time,5.3)
console.log(path.length,'lessons OK')
