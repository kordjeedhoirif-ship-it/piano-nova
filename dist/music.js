// Scores contain seconds, MIDI pitch, duration and hand (0 = left).
const catalogue = []
const token = /^([a-gA-G])([#b]?)(-?\d+)?$/
export function pitch(v,base=4){
  const [,letter,alt,oct] = token.exec(v)
  return 12*(1+(oct===undefined ? base+(letter===letter.toLowerCase()?1:0) : +oct)) + {C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter.toUpperCase()] + (alt==='#'?1:alt==='b'?-1:0)
}
export function event(p,t,d,h,v=.8){return {p,t:+t.toFixed(5),d:+d.toFixed(5),h,v}}
function score(name,artist,genre,art,bpm,level,beats=4){
 const notes=[]
 const sp=60/bpm
 function add(n,t,d,h,v){notes.push(event(typeof n==='number'?n:pitch(n,3+h),t*sp,d*sp,h,v??(h?.83:.66)))}
 function line(str,h=1,start=0,unit=1){
  let t=start
  for(const s of str.trim().split(/[\s|]+/).filter(Boolean)){
   const [ns,l]=s.split(':'),d=unit*(l===undefined?1:+l)
   if(ns!=='-') for(const n of ns.split('+'))add(n,t,d*.91,h)
   t+=d
  }
  return t
 }
 function finish(length=0){
  // Avoid assigning a sounding key to both hands at once.
  const right=notes.filter(n=>n.h)
  for(const n of notes)if(!n.h&&n.p>=33&&right.some(r=>r.p===n.p&&n.t<r.t+r.d&&r.t<n.t+n.d))n.p-=12
  notes.sort((a,b)=>a.t-b.t||a.p-b.p)
  const duration=notes.reduce((e,n)=>Math.max(e,n.t+n.d),length*sp)
  catalogue.push({id:'s'+catalogue.length,name,artist,art,genre,bpm,level,beats,notes,duration})
 }
 return {add,line,finish}
}
{
 const {line,add,finish}=score('Canon de Pachelbel','Johann Pachelbel','Classique',0,78,1)
 // A simplified canon in C with a ground bass and four melodic variations.
 const bass='C G A E F C F G'.split(' ')
 const voices=['e d c B A G A B','c B A G F E F D','G G e e c c A d','e d c B A G A B'].map(s=>s.split(' '))
 const chord=['G c e','B d g','A c e','G B e','A c f','G c e','A c f','B d g'].map(s=>s.split(' '))
 for(let i=0;i<32;i++){
  const t=2*i,k=i%8,r=i>>3,tri=chord[k]
  add(bass[k],t,[1.55,1.15,1.48,1.02][k%4],0)
  if(r===0){
   add(voices[0][k],t+.5,k%2===0?1.32:.76,1)
   if(k%2===1)add(tri[0],t+1.5,.44,1)
  }else if(r===1){
   add(voices[1][k],t,1.32,1)
   add(tri[1],t+1.5,.4,1)
  }else if(r===2){
   tri.forEach((v,j)=>add(v,t+.5*j,.42,1))
   add(tri[1],t+1.5,.4,1)
  }else{
   add(voices[3][k],t,1.75,1)
   add(pitch(bass[k],3)+7,t+1,.78,0,.53)
  }
 }
 add('C',64,3.8,0);add('c',64,3.8,1);finish(68)
}
function theme(name,artist,art,bpm,level,melody,bass,unit=1,bar=4,repeat=1,genre='Classique'){
 const {line,finish}=score(name,artist,genre,art,bpm,level,bar)
 let end=0
 for(let r=0;r<repeat;r++){
  const a=line(melody,1,end,unit)
  const b=line(bass,0,end,bar)
  end=Math.max(a,b)
 }
 finish(end)
}
const beethoven='Ludwig van Beethoven', mozart='Wolfgang Amadeus Mozart', bach='Jean-Sébastien Bach',trad='Air traditionnel'
const elise='e d# e d# e B d c A:3 - C E A B:3 - E G# B c:3 - E e d# e d# e B d c A:3 - C E A B:3 - E c B A:4'
theme('Lettre à Élise',beethoven,3,106,2,elise,'-:1.333 A2 E A2 -:1.333 A2 E A2',.5,3,2)
theme('Ode à la joie',beethoven,3,100,1,'E E F G G F E D C C D E E:1.5 D:.5 D:2 | E E F G G F E D C C D E D:1.5 C:.5 C:2 | D D E C D E:.5 F:.5 E C D E:.5 F:.5 E D C D G3:2 | E E F G G F E D C C D E D:1.5 C:.5 C:2','C G C G C G C C G C G G C G C C')
{
 const {line,finish}=score('Prélude en do majeur',bach,'Classique',12,66,2)
 const chords=['C3 E3 G3 C E','C3 D3 A3 D F','B2 D3 G3 D F','C3 E3 G3 C E','C3 E3 A3 E A','C3 D3 F#3 A3 D','B2 D3 G3 D G','B2 C3 E3 G3 C','A2 C3 E3 G3 C','D2 A2 D3 F#3 C','G2 B2 D3 G3 B3','G2 Bb2 E3 G3 C#','F2 A2 D3 A3 D','F2 Ab2 D3 F3 B3','E2 G2 C3 G3 C','E2 F2 A2 C3 F3','D2 F2 A2 C3 F3','G2 B2 D3 G3 F']
 let t=0
 for(const c of chords){
  const [a,b,x,y,z]=c.split(' ')
  for(let i=0;i<2;i++){
   line(a+':.25 '+b+':1.65',0,t);line([x,y,z,x,y,z].join(' '),1,t+.5,.25);t+=2
  }
 }
 line('C3:4',0,t);line('C+E+G:4',1,t);finish(t+4)
}
theme('Sonate au clair de lune',beethoven,1,58,3,
 'G#3 C# E G#3 C# E G#3 C# E G#3 C# E | G#3 C# E G#3 C# E G#3 C# E G#3 C# E | A3 C# E A3 C# E A3 D F# A3 D F# | G#3 B3 E G#3 C# E G#3 C# D# F#3 B#3 D# | E3 G#3 C# G#3 C# E G#3 C# E G#3 C# E | G#3 B3 D# G#3 B3 D# G#3 B3 D# G#3 B3 D# | A3 C# E A3 C# E G#3 C# E G#3 C# E | G#3 C# D# G#3 B#3 D# G#3 C# E G#3 C# E',
 'C# B2 A2:.5 F#2:.5 G#2 C# B2 A2:.5 G#2:.5 G#2:.5 C#:.5',1/3,4,2)
theme('Menuet en sol majeur','Christian Petzold',2,108,2,
 'd G:.5 A:.5 B:.5 c:.5 | d G G | e c:.5 d:.5 e:.5 f#:.5 | g G G | c d:.5 c:.5 B:.5 A:.5 | B c:.5 B:.5 A:.5 G:.5 | F# G:.5 A:.5 B:.5 G:.5 | A:3 | d G:.5 A:.5 B:.5 c:.5 | d G G | e c:.5 d:.5 e:.5 f#:.5 | g G G | c d:.5 c:.5 B:.5 A:.5 | B c:.5 B:.5 A:.5 G:.5 | A B:.5 A:.5 G:.5 F#:.5 | G:3',
 'G B C G A G D D G B C G A G D G',1,3,2)
theme('La Marche turque',mozart,12,100,3,
 'B A G# A c:2 -:2 | d c B c e:2 -:2 | f e d# e B A G# A | B A G# A c:4 | A:2 c:2 B:2 A:2 | G:2 F:2 E:4 | B A G# A c:2 -:2 | d c B c e:2 -:2 | f e d# e B A G# A | B c d B A:4',
 'A E D A F G:.5 C:.5 A E D E:.5 A:.5',.5,4,2)
theme('Une petite musique de nuit',mozart,2,130,2,
 'G:1.5 D:.5 G:1.5 D:.5 | G:.5 D:.5 G:.5 B:.5 d:2 | c:1.5 A:.5 c:1.5 A:.5 | c:.5 A:.5 F#:.5 A:.5 D:2 | G G:.5 G:.5 B:.5 A:.5 G:.5 A:.5 | B B:.5 B:.5 d:.5 c:.5 B:.5 c:.5 | d G:1.5 B:.5 A:.5 F#:.5 | G:4','G G D D G G D G',1,4,2)
theme('Le Printemps','Antonio Vivaldi',13,102,2,
 'G E E E D:.5 C:.5 G:2 - | G E E E D:.5 C:.5 G:2 - | G F:.5 E:.5 F A G:2 -:2 | G F:.5 E:.5 F A G:2 -:2 | E G A G E:.5 D:.5 C:2 - | E G A G E:.5 D:.5 C:2 -',
 'C C C C F G F G C C C C',1,4,2)
theme('Symphonie nº 5',beethoven,3,96,1,
 '- G G G Eb:8 | - F F F D:8 | - G G G Eb:2 Ab Ab Ab F:2 Bb Bb Bb G:4 | - G G G Eb:2 C C C Ab3:3 F F F D:2 G:6',
 '-:.5 C -:.5 G2 C F Bb2 C F G2',.5,4,2)
theme('La Symphonie du Nouveau Monde','Antonín Dvořák',11,76,1,
 'E:1.5 G:.5 G:2 E:1.5 D:.5 C:2 | D:1.5 E:.5 G:1.5 E:.5 D:4 | E:1.5 G:.5 G:2 E:1.5 D:.5 C:2 | D E D:1.5 C:.5 C:4 | A:1.5 c:.5 c:2 A G E:2 | G A G E D:4 | E:1.5 G:.5 G:2 E D C:2 | D E D:1.5 C:.5 C:4',
 'C C G G C C G C F C G G C C G C')
theme('La Valse du Danube bleu','Johann Strauss fils',0,118,2,
 'C:2 E G:3 G:2 - -:3 | G:2 E E:2 - -:3 -:3 | C:2 E G:3 G:2 - -:3 | A:2 F F:2 - -:3 -:3 | D:2 F A:3 A:2 - -:3 | B:2 G G:2 - -:3 -:3 | D:2 F A:3 A:2 G E:3 | G:2 C C:3 -:3 -:3',
 'C C E G C G C G C C E G F C F C D D F A G D G D G G G C C G C C',1,3)
theme('Marche nuptiale','Richard Wagner',12,78,1,
 'G3:2 C:1.5 C:.5 C:3 G3 | D:2 C:1.5 B3:.5 C:4 | G3:2 C:1.5 E:.5 E:3 C | A3:2 D:1.5 E:.5 C:4','C C G C C C F:.5 G:.5 C',1,4,2)
theme('Le Lac des cygnes','Piotr I. Tchaïkovski',1,82,2,
 'A3:2 D E | F G A:2 | F:2 A F | A:2 F D | F:1.5 D:.5 A3:2 | D:2 E F | G A Bb:2 | A:4 | A3:2 D E | F G A:2 | F:2 A F | A:2 F D | F:1.5 D:.5 A3:2 | D:2 F E | D C# D E | D:4',
 'D D F C D D G A D D F C D D A D')
theme('Habanera','Georges Bizet',5,87,2,
 'd:1.5 c#:.5 c:1.5 B:.5 | Bb:1.5 A:.5 Ab G | F# G A Bb | A:4 | c:1.5 B:.5 Bb:1.5 A:.5 | Ab:1.5 G:.5 F# F | E F G A | D:4',
 'D A D A D G A D',1,4,2)
theme('Dans l’antre du roi de la montagne','Edvard Grieg',11,104,2,
 'A3 B3 C D E C E:2 | D# B3 D#:2 D Bb3 D:2 | A3 B3 C D E C E A | G E C E G:4 | A3 B3 C D E C E:2 | D# B3 D#:2 D Bb3 D:2 | A3 B3 C D E C E A | G E C E A:4',
 'A2 E A2 C A2 E A2 A2',.5,4,2)
const folk=(n,a,b,m,l,u=1,bar=4,by=trad)=>theme(n,by,a,b,1,m,l,u,bar,2,'Traditionnel')
folk('Frère Jacques',13,88,'C D E C C D E C E F G:2 E F G:2 G:.5 A:.5 G:.5 F:.5 E C G:.5 A:.5 G:.5 F:.5 E C C G3 C:2 C G3 C:2','C C C C C C C C')
folk('Au clair de la lune',1,78,'C C C D E:2 D:2 C E D D C:4 C C C D E:2 D:2 C E D D C:4 D D D D A3:2 A3:2 D C B3 A3 G3:4 C C C D E:2 D:2 C E D D C:4','C G G C C G G C D D G G C G G C')
folk('Ah ! vous dirai-je, maman',7,94,'C C G G A A G:2 F F E E D D C:2 G G F F E E D:2 G G F F E E D:2 C C G G A A G:2 F F E E D D C:2','C F:.5 C:.5 F:.5 C:.5 G:.5 C:.5 C:.5 F:.5 C:.5 G:.5 C:.5 F:.5 C:.5 G:.5 C F:.5 C:.5 F:.5 C:.5 G:.5 C:.5')
folk('Joyeux anniversaire',4,90,'G3:.75 G3:.25 A3 G3 C B3:2 G3:.75 G3:.25 A3 G3 D C:2 G3:.75 G3:.25 G E C B3 A3 F:.75 F:.25 E C D C:2','-:.333 C G G C C F C:.5 G:.5 C:.667',1,3,'Patty et Mildred Hill')
folk('Les Anges dans nos campagnes',2,94,'E E E G G:1.5 F:.5 E:2 E D E G E:1.5 D:.5 C:2 G G F E F:1.5 E:.5 D:2 E D E G E:1.5 D:.5 C:2','C C C C C F G C')
folk('Vive le vent',4,112,'E E E:2 E E E:2 E G C:1.5 D:.5 E:4 F F F:1.5 F:.5 F E E E:.5 E:.5 E D D E D:2 G:2 E E E:2 E E E:2 E G C:1.5 D:.5 E:4 F F F:1.5 F:.5 F E E E:.5 E:.5 G G F D C:4','C C C C F C G G C C C C F C G C',1,4,'James Lord Pierpont')
folk('Amazing Grace',0,76,'G3 C:2 E:.5 C:.5 E:2 D C:2 A3 G3:2 G3 C:2 E:.5 C:.5 E:2 D G:3 -:2 E G:2 E:.5 C:.5 E:2 D C:2 A3 G3:2 G3 C:2 E:.5 C:.5 E:2 D C:3 -:2','-:.333 C C F C C C G G C C F C C G C:1.667',1,3)
folk('Greensleeves',13,99,'A3 C:2 D E:1.5 F:.5 E D:2 B3 G3:1.5 A3:.5 B3 C:2 A3 A3:1.5 G#3:.5 A3 B3:2 G#3 E3:2 A3 C:2 D E:1.5 F:.5 E D:2 B3 G3:1.5 A3:.5 B3 C:1.5 B3:.5 A3 G#3:1.5 F#3:.5 G#3 A3:3 A3:2','-:.333 A2 A2 G2 G2 A2 A2 E E A2 A2 G2 G2 A2 E A2:1.667',1,3)
folk('Bella ciao',5,104,'E A B c A:4 | E A B c A:4 | E A B c B A c B | A e e e d d:3 | d e f f f e d f | e:4 c c B A | E A B c B:2 G#:2 | A:8','A A A D D A E A',.5)
folk('Le Temps des cerises',5,96,'G3 C:2 D E:2 F G:3 E:2 G A:2 G F:2 E D:3 -:2 G3 C:2 D E:2 F G:3 E:2 C D:2 E F:2 D C:3 -:2','-:.333 C C C C F F G G C C C C G G C:1.667',1,3,'Antoine Renard')
folk('Douce nuit',1,76,'G:1.5 A:.5 G E:3 G:1.5 A:.5 G E:3 d:2 d B:3 c:2 c G:3 A:2 A c:1.5 B:.5 A G:1.5 A:.5 G E:3 A:2 A c:1.5 B:.5 A G:1.5 A:.5 G E:3 d:2 d f:1.5 d:.5 B c:3 e:3 c G E G:1.5 F:.5 D C:3 -:3','C C C C G G C C F F C C F F C C G G C C C G C C',1,3,'Franz Xaver Gruber')
folk('Sur le pont d’Avignon',15,96,'C C C D E:2 G:2 E D C D E:2 G:2 C C C D E:2 G:2 E D C D C:4 D D D D D:2 E:2 C C C C C:2 D:2','C C C C C C G C G G C G')


// Original miniatures. Melody digits are degrees, dots sustain, rests use a dash.
// Each phrase has a written eight-bar melody, changes, and its own bass rhythm.
const rhythms={
 pop:[[0,0,1.5],[2,7,1],[3.5,12,.45]],
 soft:[[0,0,2.6],[3,7,.8]],
 soul:[[0,0,1.3],[1.75,7,.63],[2.75,12,.94]],
 slow:[[0,0,2.35],[2.5,7,1.25]],
 club:[[0,0,.7],[1,12,.65],[2,0,.68],[3,7,.65]],
 tumbao:[[0,0,.68],[1.5,7,.82],[3,0,.9]],
 bachata:[[0,0,.86],[1,7,.75],[2,0,.93],[3.5,12,.42]],
 kompa:[[0,0,1.1],[1.5,12,.9],[2.75,7,.71],[3.5,0,.45]],
 kiz:[[0,0,1.29],[1.5,7,.4],[2,0,1.2]],
 bossa:[[0,0,1.18],[1.5,0,.4],[2,7,1.1],[3.5,7,.4]],
 blues:[[0,0,.85],[1,7,.8],[2,9,.82],[3,7,.72]],
 jazz:[[0,0,1.7],[2,7,.91],[3.33,12,.56]],
 film:[[0,0,3.8]],wave:[[0,0,.8],[1,7,.8],[2,12,.8],[3,7,.8]]
}
function original(genre,name,art,bpm,style,key,changes,a,b){
 const minor=key.endsWith('m'),scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]
 const root=57+(pitch(key.replace('m',''))-45)%12
 const degree=(d)=>root+scale[(d+6)%7]+12*Math.floor((d-1)/7)
 const level=['soft','slow','film'].includes(style)?1:['kompa','blues','club','tumbao','bossa'].includes(style)?3:2
 const {add,finish}=score(name,'Piano Nova',genre,art,bpm,level)
 const bars=[...a.split(' '),...b.split(' ')]
 const progression=changes.split('').map(Number)
 for(let bar=0;bar<16;bar++){
  const ix=[0,1,2,3,4,5,6,7,0,1,2,3,4,5,2,7][bar]
  const lead=bars[ix]
  if(lead.length!==8)throw Error('Motif '+name+' '+lead)
  const base=degree(progression[ix])
  const bass=base-root>5?base-24:base-12
  const pat=rhythms[style]
  for(const [t,i,d] of pat){
   if(level===1&&bar<4&&t>0)continue
   if(bar===15&&t>0)continue
   const interval=i===7 && (base-root)%12===(minor?2:11)?6:i
   add(bass+interval,4*bar+t,bar===15?3.4:d,0,t===0?.68:.54)
  }
  for(let j=0;j<8;j++){
   if(!/\d/.test(lead[j]))continue
   const start=j/2+(style==='jazz'||style==='blues'?j%2*.16:style==='soul'?j%2*.07:0)
   let len=1
   while(lead[j+len]==='.')len++
   let n=degree(+lead[j])
   if(bar>=8&&bar<=11&&n<=root+2&&level!==1)n+=12
   if(bar>=12&&bar<15&&len>=3&&level===3)add(n-5,bar*4+start,len*.41,1,.48)
   add(n,bar*4+start,Math.max(.24,len*.475-(start-j/2)),1,.72+(!j?.11:0))
  }
 }
 add(root-12,64,3,0);add(root,64,3,1);finish(67)
}
function collection(genre,rows){
 for(const [title,art,bpm,style,k,c,s1,s2] of rows)original(genre,title,art,bpm,style,k,c,s1,s2)
}
collection('Pop',[
 ['Premier soleil',15,96,'soft','C','15644151','3...5.6. 2...5... 6.5.3... 4...3.2.','4.6.5.4. 3...8... 7.5.2... 1.......'],
 ['Tout contre toi',5,84,'slow','G3','61456151','-356.... 3.2.1... -4.5.6.. 5...2...','6..58.6. 5.3.2.1. 2...3.2. 1.......'],
 ['Ligne de fuite',14,118,'pop','D','14561451','-35.3.5. 6..54.3. 2.5.57.. 6...3.2.','1..23.5. 4.68.6.4 57.52... 3.2.1...'],
 ['Cœurs de papier',7,104,'pop','F3','16451251','1.1.3.5. 6..53... -46.6.5. 5.2.3.2.','8.7.5.3. 4.3.2.4. 5..7.5.. 8.......'],
 ['Dernier métro',8,116,'club','A3m','16731651','1.3.55.. -66.5.3. 7.5.4.2. 3...-23.','5.53.1.. 6.5.3.1. 2.5.75.2 1.......'],
 ['Ailleurs',0,72,'soft','D','16454151','5...3... 3...1.3. 4.6.8... 7.......','6.5.4... 3...1... 2...7... 8.......'],
 ['Été polaire',7,112,'pop','C','41564151','6.5.4.1. -33.2.1. 2.5.7... 8..65.3.','4.68.6.. 5.3.2.3. 5..7.9.7 8.......'],
 ['On recommence',4,126,'club','E3m','13761371','1.1.5.3. 3.5.7.8. -77.4.2. 6..3.1..','1.3.5.8. 7.53.5.. 2.4.7.9. 8.......']
])
collection('R&B',[
 ['Velours',8,74,'soul','A3m','14651471','-35..87. 6.4..3.1 -13..56. 5...-32.','1..3.5.7 -86..54. 2..4.7.2 3.2.1...'],
 ['Minuit passé',1,68,'slow','D4m','16741651','3...5.4. 3..1.6.. 7.5.2... 4...1...','5.3..5.8 6..5.3.. 2...5.2. 1.......'],
 ['Café crème',9,89,'soul','F3','25162511','-24.68.. -57.9.75 3..23.5. 6...-35.','4..6.8.6 7.5..27. 8..5.3.2 1.......'],
 ['Reflets mauves',8,82,'soul','C4m','64156451','6..8.65. 4.3.1... -35.7.8. 5.2..35.','8...6.53 4..61... 5..7.2.5 1.......'],
 ['Soie',5,70,'soft','E3m','14731451','1...3.5. 6...4... 7..54.2. 3.......','5..7.8.. 6...4.1. 2.3.5... 1.......'],
 ['Après la pluie',2,91,'jazz','G3','36251451','3..5.7.5 8.6..35. 4.2..46. 5...2.7.','8..5.31. 6.4..68. 7.5.2.7. 8.......'],
 ['À voix basse',12,78,'slow','B3m','61456171','-35.6... 5...3.1. 4...6..4 5...-35.','6..8.6.. 5..3.1.. 2.4..72. 1.......'],
 ['Doux vertige',7,96,'soul','Bb3','42514251','6..5.46. 8..6.4.2 -59.75.. 3.5.8...','-64..86. 4..24.6. 7..52.7. 8.......']
])
collection('Latino',[
 ['Bachata Rosa del Sur',5,116,'bachata','A3m','16731651','8.75.3.5 -66.8.6. 7.42.4.7 5...-35.','8.5.31.3 6..3.5.6 5.27.5.2 1.......'],
 ['Salsa en la calle',15,158,'tumbao','C','14511451','-35.8.35 -46.8.46 -57.9.75 -83.5.31','-53.1.35 -86.4.68 -75.2.57 8..5.3.1'],
 ['Kompa soleil',6,92,'kompa','G3','15641541','3.53.8.3 2..5.72. 6.86.3.1 4..6.54.','3..5.8.5 7.57.9.5 6.46.8.4 3.2.1...'],
 ['Kizomba de Luanda',11,88,'kiz','D4m','17461751','5...3.1. 2..4.7.. 4.6..81. 3..5.6..','5.3..5.8 7..4.2.. 5.2..75. 1.......'],
 ['Bossa du matin',13,118,'bossa','F3','12561451','3..5.3.1 -24.68.. 7..5.2.7 6.5..31.','5..8.53. -46.86.. 7..9.75. 8.......'],
 ['Son de la Habana',9,132,'tumbao','G3','15141541','-13.53.5 -72.57.2 1..35.8. -46.86.4','-83.53.1 -25.97.5 -64.86.4 3..2.1..'],
 ['Gouyad du soir',8,94,'kompa','A3m','14671451','-13.5.35 6.4..61. 3..6.83. -74.27..','5..38.5. 6.8.64.1 -25.75.2 1..3.1..'],
 ['Rumba de verano',6,108,'bachata','C','61546151','6..53.1. 3.5.85.3 7..52.5. 4.68.6..','8.63.5.3 1..35.8. 7.57.9.2 1.......']
])
collection('Jazz & blues',[
 ['Club de minuit',10,106,'jazz','C','25162511','2.46.8.6 7.5..27. 3..5.7.8 6..3.1.3','2..46.8. -57.97.5 8..53.1. 1.......'],
 ['Blue Note',9,98,'blues','A3m','11414511','1.35.73. 5..3.1.. 4.68.64. 5.31.3..','4..6.8.6 5.75.2.5 1.35.73. 1.......'],
 ['Le Chat du quai',10,124,'jazz','F3','16251451','3..1.53. 6.83.5.6 4..24.8. 7.5..27.','3.58.75. 6..4.1.6 5..7.95. 8.......'],
 ['Dimanche à Paris',12,75,'soft','D','14514151','5...3.1. 4..5.6.. 7...2.5. 3.......','6..4.1.. 3.5.8... 7.5.7... 8.......'],
 ['Train de Memphis',9,128,'blues','D4m','14115451','1.33.5.7 6.44.1.. 3.55.7.8 5..3.1..','5.77.5.2 4.66.4.1 2.55.7.5 1.......'],
 ['Les Petites Heures',8,94,'jazz','Bb3','36252511','7..5.35. 6.83.61. 2..4.68. 7.5..2..','8..6.42. 7.59.75. 3..2.3.5 1.......']
])
collection('Cinéma',[
 ['Les Hautes Terres',11,66,'film','A3m','16371651','1....... 3...6... 5..7.8.. 7.......','5...3... 6...8.6. 5...2... 1.......'],
 ['Dans la brume',2,82,'wave','D4m','14731451','1.3.5.8. 6...4.1. 2.4.7.9. 5...3...','5.8.7.5. 6...8.6. 5..2.5.. 1.......'],
 ['La Dernière Lettre',12,60,'film','C','16451651','3...5... 6...3... 4...1... 2.......','3...8... 6...5.3. 2...7... 8.......'],
 ['Gravité',1,96,'wave','E3m','16741651','5.3.1.5. 6.3.1.6. 7.4.2.7. 6.4.1.4.','8...5.3. 6...8.6. 5.7.5.2. 1.......'],
 ['Les Jours dorés',0,78,'soft','G3','41564151','6...8.6. 5...3... 2.5.7... 6.......','4...1... 3...5.8. 7.5.2... 1.......'],
 ['Orbite',14,114,'wave','B3m','13671351','1.53.5.8 7.53.5.7 6.83.8.6 7.42.4.7','5...8... 7.5.3... 2..5.7.. 8.......']
])
collection('Électro',[
 ['Néon',14,124,'club','A3m','16741671','-15.35.1 -16.36.1 -27.47.2 -14.64.1','-38.58.3 -36.86.3 -47.97.4 8.......'],
 ['Disco Mirage',4,116,'pop','G3','16451651','3.55.8.5 6.33.1.3 4.66.8.6 5.77.9.7','8..53.5. 6..38.6. 7.55.2.7 8.......'],
 ['Impulsion',7,130,'club','C4m','13761351','1.35.1.5 3.57.3.7 2.47.2.7 1.36.1.6','1.58.3.8 3.57.3.7 2.57.2.5 1.......'],
 ['Autoroute',15,118,'pop','C','41564151','4.6.8.6. 3.5.8.5. 2.5.7.5. 1.3.6.3.','4..68.6. 8..53.1. 7..52.5. 8.......'],
 ['Éclipse',11,120,'wave','D4m','17641751','1.31.5.3 2.42.7.4 1.31.6.3 1.41.6.4','5...8.5. 7...4.2. 5..7.5.. 1.......'],
 ['Lumière noire',8,128,'club','E3m','61476151','6.36.8.6 5.35.8.5 4.14.6.4 7.47.9.7','8..63.6. 5..31.3. 2.57.5.2 1.......']
])
export default catalogue

// Short, two-hand arrangements. Append to keep all saved identifiers stable.
for(const [name,bpm,mel,bass,art] of [
 ['À la claire fontaine',92,'C C C D E E D E F E D C D D C:2 E E E F G G F E F E D C D D C:2','C G C G C F G C',6],
 ['Meunier, tu dors',102,'G G G A B c G:2 A G F E D:2 G:2 G G G A B c G:2 A G F E D:2 C:2','C C F G C C G C',3],
 ['London Bridge',90,'G:1.5 A:0.5 G F E F G:2 D E F:2 E F G:2 G:1.5 A:0.5 G F E F G:2 D:2 G:2 E C:3','C C G C C C G C',14],
 ['Oh ! Susanna',108,'C D E G G:1.5 A:0.5 G E C:1.5 D:0.5 E E D:4 C D E G G:1.5 A:0.5 G E C:1.5 D:0.5 E D C:4','C C C G C C G C',13],
 ['Mary Had a Little Lamb',94,'E D C D E E E:2 D D D:2 E G G:2 E D C D E E E E D D E D C:4','C C G C C C G C',7],
 ['Jolly Old Saint Nicholas',100,'E E E E D D D:2 C C C C B3:4 A3 A3 A3 A3 G3 G3 G3:2 D D D D C:4','C G C G A3 C G C',15],
 ['When the Saints Go Marching In',106,'C E F G:5 C E F G:5 C E F G:2 E C E D:8 E E D C:4 C E G G F:4 E F G E C D C:6','C C C C C C G G C C F F C G C',2],
 ['Old MacDonald',110,'C C C G3 A3 A3 G3:2 E E D D C:4 G3 C C C G3 A3 A3 G3 E E D D C:4','C F C C C F G C',0]
]){
 const {line,finish}=score(name,'Traditionnel','Traditionnel',art,bpm,1)
 const length=line(mel)
 line(bass,0,0,4)
 finish(length)
}
collection('Latino',[
 ['Kizomba • Minuit à Praia',4,86,'kiz','A3m','16451751','3..5.8.. 6.5..3.. 4.68.4.. 5..2.7..','8..5.3.. 7.42.7.. 5..7.5.2 1.......'],
 ['Bachata • Brisa',15,112,'bachata','C','15641451','3.5.8..5 7.5.2.57 6..8.6.3 4.68.64.','5..3.1.3 4.6.8.6. 7..52.75 8.......'],
 ['Kompa • Gouyad du soir',3,94,'kompa','D4m','17461561','5..3.5.8 7..4.7.2 6.48.6.4 3..6.3..','8..53.5. 7.52.5.. 6..8.6.3 1.......'],
 ['Salsa • Calle Luna',9,146,'tumbao','G3','14511541','-58.3.15 -68.4.86 -75.2.57 -83.5.31','-35.8.35 -57.2.75 -46.8.46 5.3.1...'],
 ['Kizomba • Sillage',12,82,'kiz','G3','61456151','6...8.5. 3..5.8.. 4...6.8. 7..5.2..','3.6..8.. 5..3.1.. 2.5..7.. 8.......'],
 ['Bachata • Dos pasos',8,124,'bachata','D4m','16751651','1.35.8.5 6..38.63 7.4.2..4 5..7.5.2','3..5.81. 6.83.6.. 5.2.75.2 1.......']
])
collection('R&B',[
 ['Dernier métro',4,72,'slow','A3m','16451751','3...5.8. 6..5.3.. 4.6..8.. 7.5.2...','1..35.8. 7...4.2. 5.2..7.. 8.......'],
 ['Sous les néons',1,88,'soul','D4m','17461561','-35.8.53 7..42.47 6.4.86.. 3..6.3..','5..8.53. -72.57.. 6.8.3.6. 1.......'],
 ['Message vocal',9,79,'soul','C','62516151','6.86.3.. 4..6.82. 7.52.57. 3...8.5.','-68.3.56 5..83.1. 2..57.52 1.......'],
 ['Pluie sur Rennes',12,66,'slow','F3','14516151','1.2.3... 4...6.8. 7..5.2.. 3...1...','6..58.6. 5..3.1.. 2.5.7... 8.......'],
 ['À demi-voix',8,94,'soul','G3','25166451','2..46.82 -57.2.75 8.53.5.. 6..8.36.','8.6.35.. 4.86.4.. 5..2.7.5 3.2.1...']
])
collection('Pop',[
 ['Au large',13,96,'soft','C','15644151','1.3.5... 2.5.7... 8...6.3. 4...6...','8.6.4... 3.5.8... 7..52... 1.......'],
 ['Encore un été',15,112,'pop','G3','16451451','3..5.8.5 6.36.86. 4.6.8..6 -57.5.2.','5.83.5.1 4..6.8.4 7.52.5.7 8.......'],
 ['Sans réseau',0,104,'pop','A3m','16731651','8.5.3.1. -68.6.3. 7..4.2.4 3..5.3..','1..3.5.8 6..8.36. 5..72.57 8.......'],
 ['Feux de ville',7,122,'club','D','14516151','-35.8.35 4..68.64 7.5.2.57 8...5.3.','6.86.3.6 5..83.15 7..52.57 8.5.3.1.'],
 ['Le jour se lève',6,82,'soft','F3','12516451','3...2.1. 2.4.6... 5...7... 8...5...','6...8.6. 4.6.8... 7.5.2... 1.......']
])

// V12. Eight-bar themes, with a second phrase and a closing cadence.
// The letters index the onset pattern for successive scale degrees.
const attacks={a:[0,2,4],b:[0,3,6],c:[1,3,4,6],d:[0,2,5,7],e:[0,4],f:[0,1,3,5,6],g:[0,2,4,6],h:[1,2,4,7],i:[0],j:[0,3,4,6],k:[0,2,3,6,7]}
function motif(code){
 const slots=attacks[code[0]]
 if(slots.length!==code.length-1)throw Error(code)
 const bar=Array(8).fill('.')
 bar.fill('-',0,slots[0]);slots.forEach((v,i)=>bar[v]=code[i+1])
 return bar.join('')
}
const themes=`Pop
Une autre rive|82 soft C 15644151|a135 e72 b685 e64 a468 a531 b275 i8
Ligne 12|105 pop G3 16452511|j3585 d6386 c4686 a752 b246 g9752 a853 e21
La première étoile|72 slow F3 14516451|e35 a468 e75 b853 a368 e64 a257 i8
Photo floue|112 pop D 61456151|d6836 j5813 h4648 a975 k68356 b531 c7527 e81
Septembre à vélo|96 soft G3 12564151|a321 b246 e57 a863 b468 e53 a275 i1
Battement de cœur|124 club A3m 17461561|f85315 c7427 g4684 j3863 d5358 h7252 k63853 a531
Dernière escale|91 soft D4m 16741551|b581 a683 e74 a648 e53 a257 b752 i1
Les fenêtres bleues|102 pop C 45162511|c4864 j5797 a835 d6835 h2464 b752 g8532 i1
Demain au large|118 pop F3 15641451|g1358 h7572 d6386 c4684 a581 k46864 b752 e31
Grand angle|128 club G3 64151451|h6386 g4684 k85315 d7257 c3538 j6486 f97527 e81
R&B
Satin bleu|76 soul D4m 17461751|c3583 b742 h4864 e36 j8535 c7424 d5275 i1
Quai de nuit|68 slow C 62514151|e68 b642 a579 e85 b468 a531 e72 i1
Vocal à minuit|87 soul A3m 14651751|h5358 c6846 b386 f25752 d8531 a427 c7527 e81
Les mots cachés|73 slow G3 25162511|a246 e75 b853 e63 a642 b579 e85 a321
Blue hour|92 soul F3 16452151|j3853 c6386 g4686 b752 d2462 h3583 k52752 i1
Les yeux fermés|64 soft A3m 16471551|e13 b368 a864 e72 b531 a257 e75 i8
Côté cour|98 soul D 62514151|d6386 j2464 h5752 e83 f46864 b531 c2752 i1
Sans prévenir|81 soul G3 14561451|a853 c4864 d7525 h6836 b135 g8646 j5797 i8
Entre deux trains|70 slow D4m 17461551|b318 e74 a648 b386 e53 b725 a752 e31
Ce qu’il reste|89 soul C 25161451|c2468 f97527 a853 j6386 d3585 h6468 b752 i1
Gospel
Voix du matin|74 slow C 14511451|a135 e68 a975 e83 a358 b468 e75 i8
Chœur de lumière|98 soul F3 14162511|c1355 g6864 j8535 b638 d2468 c7527 a853 e21
Rise Together|114 pop G3 14564151|g1355 b688 d9757 a863 c4686 j5358 a752 i1
Au bord du fleuve|80 soft D 11412511|e13 a535 b468 e85 a246 e75 b321 i1
Alléluia du soir|70 slow F3 16411451|b358 a863 e64 a531 e35 b468 a975 i8
Les voix réunies|106 soul C 45164511|h4688 d7579 j8531 a638 c8646 f75257 g8532 i1
Sunday Steps|122 blues G3 11441511|f13553 d8531 c4648 b686 j3585 k75257 a853 e31
Un même chant|86 soft G3 12561451|a531 b246 e75 a863 e35 a468 b975 i8
Réponds au chœur|110 soul D 14151451|c3538 g8646 h3153 e72 j5358 d6468 c9757 i8
Amen du dimanche|96 pop C 16412511|g1358 d6836 b864 a531 j2462 c5797 a853 i1
Latino
Kizomba • Miradouro|89 kiz A3m 17461751|b538 c7424 e68 j3863 a853 h4274 d5275 i1
Kizomba • Baie de nuit|84 kiz D4m 16471561|d3583 e68 b486 c7427 j8535 a257 h6386 e31
Kompa • Pétion-Ville|94 kompa C 15641451|j3583 h7257 d6386 g4684 c5358 k64864 a752 i1
Kompa • Gouyad créole|98 kompa G3 61456151|c6386 f35853 h4648 b752 j3863 d5315 k25752 i1
Bachata • Camino rojo|117 bachata D4m 16741561|g8531 c6386 f74247 a468 k85315 d7257 h6836 i1
Bachata • Otra vez|126 bachata A3m 17461551|j1358 h7424 d6864 g3863 c5358 f75257 b975 i8
Salsa • Barrio Sur|156 tumbao C 14511451|c3583 h4684 c5797 k85315 h3158 c8646 f75257 a831
Salsa • Clave de sol|168 tumbao F3 15141541|h1358 c7527 f85315 h4686 c5358 k72579 c8646 e31
Bossa • Ipanema au matin|112 bossa G3 25162511|d2464 c5797 b853 j6836 h2468 g9752 a531 i1
Son • Café cubano|138 tumbao D 14515141|c1353 k46864 h5797 d8535 c7527 f31583 h6468 a531`
let section,artIndex=0
for(const row of themes.split('\n')){
 if(!row.includes('|')){section=row;continue}
 const [name,settings,phrase]=row.split('|'),[bpm,style,key,changes]=settings.split(' ')
 const bars=phrase.split(' ').map(motif)
 original(section,name,artIndex++*7%16,+bpm,style,key,changes,bars.slice(0,4).join(' '),bars.slice(4).join(' '))
 catalogue.at(-1).fresh=true
}
