export function course(c,h){
 const song=id=>h.find(t=>t.id==='repertoire-'+id)
 return [
 [c[17],1,'Repérer les touches blanches'],
 [c[16],1,'Répéter une mélodie'],
 [c[2],0,'Installer la basse'],
 [c[2],2,'Coordonner les deux mains'],
 [song('shape'),1,'Garder une pulsation régulière'],
 [song('always'),2,'Accompagner une ballade'],
 [song('lovely'),1,'Jouer des intervalles ensemble'],
 [song('worth'),2,'Placer les accords en contretemps'],
 [song('crazy'),2,'Enchaîner des croches']
 ].map(([song,hand,goal])=>({song,hand,goal,key:song.id+'-'+hand}))
}
export function hotspots(stats,songs){
 return songs.flatMap(song=>Object.entries(stats[song.id]?.spots||{}).map(([time,count])=>({song,time:+time,count}))).sort((a,b)=>b.count-a.count).slice(0,3)
}
