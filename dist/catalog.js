export const styles=['Classique','Pop','R&B','Latino','Gospel','Cinéma','Jazz & blues','Traditionnel','Électro']
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
export function chooseSongs(songs,{genre='Tous',level=0,query='',fresh=false,order='',favs=new Set()}={}){
 const words=query.split(/\s+/).map(norm).filter(Boolean)
 const result=songs.filter(t=>{
  if(level&&t.level!==level||fresh&&!t.fresh)return false
  if(!(genre==='Tous'||genre===t.genre||genre==='Titres connus'&&t.study||genre==='Favoris'&&favs.has(t.id)))return false
  if(!words.length)return true
  const key=norm([t.name,t.artist,t.genre,t.genre==='R&B'?'rnb soul':'',t.bpm+' bpm'].join(' '))
  return words.every(w=>key.includes(w))
 })
 if(order==='name')result.sort((a,b)=>a.name.localeCompare(b.name,'fr'))
 if(['duration','bpm','level'].includes(order))result.sort((a,b)=>a[order]-b[order]||a.bpm-b.bpm)
 return result
}
