// Independently voiced piano studies of song harmonies. Links point to the score
// catalogue and, where available, to the harmony reference used for the study.
import {event} from './music.js'
const nov='https://www.noviscore.fr/partition-piano-'
const pn='https://www.pianote.com/blog/'
const riffs='https://www.8notes.com/school/riffs/piano/'
const chords={ 'Gb':[42,58,61,66], 'Gm':[43,58,62,67],
 'Fm':[41,60,65,68],'Db':[49,61,65,68],'Ab':[44,60,63,68],'Eb':[51,58,63,67],
 'Bbm':[46,58,61,65],'Cm':[48,60,63,67],'Bb':[46,58,62,65],
 'Cmaj7':[48,60,64,67,71],'Gmaj7':[43,59,62,66,67],'Am7':[45,60,64,67,69],'Bm7':[47,59,62,66,69],
 'Am':[45,60,64,69],'A':[45,61,64,69],'E':[40,59,64,68],'B6':[47,59,63,66,68],
 'C#m7':[49,59,61,64,68],'F#m':[42,61,66,69],'Bm':[47,59,62,66],'D':[50,62,66,69],
 'G':[43,59,62,67],'C':[48,60,64,67],'Em':[40,59,64,67],'F':[41,60,65,69],
 'Dm':[50,62,65,69],'Dm7':[50,60,65,69],'Bbmaj9':[46,60,65,69],
 'C#m/G#':[44,61,64,68],'Bbm/Db':[49,58,61,65],'Bbm/Eb':[51,58,61,65],
 'E7':[40,59,62,68],'Em7':[40,59,62,67],'Gsus4':[43,60,62,67]
}
const hits=[]
function study(id,name,artist,genre,art,bpm,style,grid,source,ref,level=2,beats=4){
 const notes=[],changes=[],beat=60/bpm
 let t=0
 const seq=grid.split(' ')
 for(let round=0;round<Math.max(1,Math.ceil(12/seq.length));round++){
  for(const entry of seq){
   const [ch,span]=entry.split(':'),[bass,...v]=chords[ch]
   const len=+span||beats
   changes.push({t:t*beat,name:ch.replace(/b/g,'♭').replace(/#/g,'♯')})
   function add(p,x,d,h,vel){
    const n=event(p,(t+x)*beat,d*beat,h,vel)
    n.beats=d>=.75?Math.max(1,Math.round(d)):.5
    if(['all','hello','clocks','lights','way','loved','deep','years','unfaithful','umbrella','easy'].includes(id))n.flat=true
    notes.push(n)
   }
   const rh=(idx,x,d=.46)=>add(v[idx%v.length],x,d,1,.75+(x===0?.1:0))
   const support=(x,d)=>add(bass,x,d,0,.62)
   support(0,len*.84)
   if(style==='clock'){
    const a=ch==='Eb'?[75,70,67]:ch==='Bbm'?[73,70,65]:[72,68,65]
    ;[0,1,2,0,1,2,0,1].forEach((j,k)=>add(a[j],k/2,.45,1,.85-(j*.08)))
   }else if(style==='waltz'){
    const a=v.slice().sort((x,y)=>x-y)
    for(let i=0;i<6;i++)add(a[[a.length-1,1,0,a.length-1,1,0][i]],i/2,.46,1,.79)
   }else if(style==='wave'){
    const pattern={A:[57,61,64],'C#m/G#':[56,61,64],'F#m':[54,61,66],D:[57,62,66],E:[56,59,64]}[ch]
    for(let i=0;i<2*len;i++)add(pattern[[0,1,2,1][i%4]],i/2,.46,1,i%4?.74:.87)
   }else if(style==='pop'){
    for(let i=0;i<len;i++){rh(i%2?1:2,i,.82);if(round>0&&i%2===0)rh(0,i,.82)}
   }else if(style==='soul'){
    for(const i of [0,1.5,2.5].filter(i=>i<len)){
     rh(i===1.5?1:0,i,.68);rh(v.length-1,i,.68)
    }
   }else if(style==='pulse'){
    for(let i=0;i<len;i++)rh([0,2,1,2][i%4],i,.85)
   }else if(style==='club'){
    for(let i=0;i<2*len;i++)rh([2,0,2,1,2,1,0,1][i],i/2,.37)
   }else if(style==='ballad'){
    rh(0,0,.84);rh(1,len/4,.75);rh(2,len/2,len*.46)
    if(round>0)rh(0,len/2,len*.41)
   }else if(style==='six'){
    ;[0,1,2,2,1,0].forEach((n,j)=>rh(n,j/2,.43))
   }else if(style==='hold'){
    v.forEach((_,j)=>rh(j,0,len-.22))
   }else{
    rh(0,0,len*.44);rh(2,len/2,len*.4)
    if(round>0)rh(1,len/2,len*.4)
   }
   t+=len
  }
 }
 notes.sort((a,b)=>a.t-b.t||a.p-b.p)
 hits.push({id:'repertoire-'+id,name,artist,genre,bpm,art,level,beats,notes,duration:t*beat,changes,source,ref,study:true})
}
study('all','All of Me','John Legend','R&B',5,63,'ballad','Fm Db Ab Eb Fm Db Ab Eb Fm Db Ab Eb Fm Db Ab Eb Bbm Ab Eb:8 Bbm Ab Eb:8 Ab Fm Bbm/Db Bbm/Eb:2 Eb:2 Ab Fm Bbm/Db Bbm/Eb:2 Eb:2 Fm Db Ab Eb Fm Db Ab Eb',nov+'chant-all-of-me-john-legend','https://pianoo.de/app/uploads/2024/02/All-Of-Me-Piano-Chord-Leadsheet.pdf',1)
study('like','Someone Like You','Adele','Pop',0,68,'wave','A C#m/G# F#m D A C#m/G# F#m D A E F#m D',nov+'chant-someone-like-you-adele',pn+'how-to-play-someone-like-you-adele/')
study('got','If I Ain’t Got You','Alicia Keys','R&B',8,68,'waltz','Cmaj7 Bm7 Am7 Gmaj7 Am7 Bm7 Gmaj7 Am7 Bm7 Am7 Gmaj7 Am7 Bm7 Cmaj7 Bm7 Am7',nov+'if-i-ain-t-got-you-alicia-keys',riffs+'alicia_keys_if_I_aint.asp',3,3)
study('perfect','Perfect','Ed Sheeran','Pop',6,95,'six','G Em C D G Em C D Em C G D',nov+'perfect-ed-sheeran',pn+'perfect-song-tutorial/',2,3)
study('stay','Stay','Rihanna & Mikky Ekko','R&B',1,92,'pulse','C:3 Dm:1 Am:3 Gsus4:1 Am:3 Gsus4:1 Am:3 Gsus4:1 F Dm Am:3 Gsus4:1 Am:3 Gsus4:1 F Dm Am G C Dm Am F C Dm Am F F Am Dm7 Em7 F Dm Am Am F Dm G G C Dm Am F','https://www.oktav.com/fr/d/d1e6bc64',pn+'?p=67',1)
study('clocks','Clocks','Coldplay','Pop',14,118,'clock','Eb Bbm Bbm Fm','https://www.oktav.com/fr/d/94fa6a8b',riffs+'coldplay_clocks.asp',3)
study('halo','Halo','Beyoncé','R&B',7,84,'soul','A Bm F#m D','https://bach.oktav.com/fr/9ecb8e03.pdf',pn+'?p=6716')
study('lights','Blinding Lights','The Weeknd','Pop',4,86,'club','Fm Cm Eb Bb','https://www.musicnotes.com/sheetmusic/the-weeknd/blinding-lights/MN0219044','https://www.pianokeyboardnotes.com/blinding-lights-the-weeknd-piano.html',2)
study('fallin','Fallin’','Alicia Keys','R&B',9,66,'waltz','Em Bm7',nov+'fallin-alicia-keys',riffs+'alicia_keys_fallin.asp',2,3)
study('hello','Hello','Adele','Pop',12,78,'simple','Fm Ab Eb Db Fm Eb Cm Ab Fm Eb Db Db Fm Db Ab Eb',nov+'hello-adele','https://formation-clavier.com/jouer-hello-de-adele-au-piano-tutoriel/',1)
study('noone','No One','Alicia Keys','R&B',2,88,'hold','E B6 C#m7 A','https://www.halleonard.com/product/353700/no-one',null,3)
study('way','Just the Way You Are','Bruno Mars','Pop',15,100,'pop','F Dm7 Bbmaj9 F','https://www.halleonard.com/product/354126/just-the-way-you-are',riffs+'bruno_mars_just_the_way.asp',1)
study('with','Stay With Me','Sam Smith','Pop',11,84,'hold',[
 'Am7:2 F:2 C '.repeat(6),'Am:2 F:2 C Am:2 F:2 C Am:2 F:2 C:2 E7:2 Am:2 F:2 C ',
 'Am7:2 F:2 C '.repeat(4),'Am:2 F:2 C Am:2 F:2 C Am:2 F:2 C:2 E7:2 Am:2 F:2 C ',
 'Am:2 F:2 C '.repeat(4),'Am:2 F:2 C Am:2 F:2 C Am:2 F:2 C:2 E7:2 Am:2 F:2 C '.repeat(2)].join('').trim(),nov+'stay-with-me-sam-smith','https://d1923uyy6spedc.cloudfront.net/pianote-method-stay-with-me-chord-sheet-1684072003.pdf',2)
export default hits

study("let","Let It Be","The Beatles","Pop",6,74,"pop","C G Am F C G F:2 C:2 C G Am F C G F:2 C:2 Am G F C C G F:2 C:2","https://www.noviscore.fr/partition-piano-let-it-be-the-beatles",null,2,4)
study("imagine","Imagine","John Lennon","Pop",1,76,"pulse","C:2 Cmaj7:2 F C:2 Cmaj7:2 F C:2 Cmaj7:2 F C:2 Cmaj7:2 F F Am Dm G F:2 G:2 C:2 E7:2 F:2 G:2 C","https://www.noviscore.fr/partition-piano-chant-imagine-john-lennon",null,2,4)
study("loved","Someone You Loved","Lewis Capaldi","Pop",8,110,"ballad","Db Ab Bbm Gb Db Ab Bbm Gb Db Ab Bbm Gb Gb Bbm Ab Ab Db Ab Bbm Gb","https://www.noviscore.fr/partition-piano-chant-someone-you-loved-lewis-capaldi-version-noviscore",null,2,4)
study("shallow","Shallow","Lady Gaga & Bradley Cooper","Pop",13,96,"pulse","Em:2 D:2 G C G:2 D:2 Em:2 D:2 G C G:2 D:2 Am D G:2 D:2 Em Am D G","https://www.noviscore.fr/partition-piano-chant-shallow-lady-gaga-bradley-cooper",null,2,4)
study("easy","Easy On Me","Adele","Pop",2,71,"ballad","F Dm7 Am Bb F Dm7 Am Bb F Dm7 C Bb F C Dm7 Bb","https://www.noviscore.fr/partition-piano-4-mains-easy-on-me-adele",null,2,4)
study("years","A Thousand Years","Christina Perri","Pop",12,93,"six","Bb F Gm F Eb Bb Cm F Bb Gm Eb F Bb Gm Eb F","https://www.noviscore.fr/partition-piano-a-thousand-years-christina-perri",null,2,3)
study("man","When I Was Your Man","Bruno Mars","R&B",11,73,"hold","Dm F C G Am C Dm G G C Am C Dm G G C F G C Am F G C","https://www.noviscore.fr/partition-piano-when-i-was-your-man-bruno-mars",null,2,4)
study("deep","Rolling in the Deep","Adele","Pop",5,105,"club","Cm Gm Bb Gm Cm Gm Bb Gm Ab Bb Gm Ab Cm Bb Ab Bb Cm Bb Ab Bb","https://www.noviscore.fr/partition-piano-rolling-in-the-deep-adele",null,2,4)
study("unfaithful","Unfaithful","Rihanna","R&B",9,72,"pulse","Cm Ab Fm G Cm Ab Fm G Ab Bb Cm Cm Ab Bb Cm G","https://www.noviscore.fr/partition-piano-chant-unfaithful-rihanna",null,2,4)
study("umbrella","Umbrella","Rihanna","R&B",4,87,"soul","Db Ab Eb Fm Db Ab Eb Fm Db Ab Eb Fm Db Ab Eb Fm","https://www.oktav.com/fr/d/549b6ecd",null,2,4)
study("stand","Stand by Me","Ben E. King","R&B",3,118,"pop","A A F#m F#m D E A A A A F#m F#m D E A A","https://www.oktav.com/fr/d/c715acf3",null,2,4)
study("sunshine","Ain’t No Sunshine","Bill Withers","R&B",10,78,"soul","Am Am Em:2 G:2 Am Am Am Em:2 G:2 Am Em Dm Am Em:2 G:2 Am","https://cahierdupianiste.com/aint-no-sunshine-de-bill-withers/",null,2,4)
hits.unshift(...hits.splice(-12))
study("scientist","The Scientist","Coldplay","Pop",1,73,"ballad","Dm Bb F F Dm Bb F F Bb F C C Bb F F F","https://www.noviscore.fr/partition-piano-the-scientist-coldplay",null,1,4)
study("diamonds","Diamonds","Rihanna","R&B",8,92,"soul","G Bm A A G Bm A F#m","https://www.noviscore.fr/partition-piano-diamonds-rihanna",null,2,4)
study("havana","Havana","Camila Cabello","Latino",15,105,"soul","Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1 Gm:2 Eb:1 D:1","https://www.noviscore.fr/partition-piano-havana-camila-cabello",null,2,4)
study("lean","Lean On Me","Bill Withers","R&B",6,74,"hold","C:2 Dm:1 Em:1 F F:1 Em:1 Dm:1 C:1 C:3 G:1 C:2 Dm:1 Em:1 F F:1 Em:1 Dm:1 C:1 G:2 C:2","https://www.oktav.com/fr/d/61732155",null,2,4)
study("danse","Dernière danse","Indila","Pop",13,100,"pulse","Fm Bbm Eb Ab Fm Bbm Eb Ab Bbm Fm C Fm","https://www.noviscore.fr/partition-piano-derniere-danse-indila",null,1,4)
study("backblack","Back to Black","Amy Winehouse","R&B",4,100,"soul","Dm Gm Bb A Dm Gm Bb A Dm Gm Bb A","https://www.oktav.com/fr/d/afd373ab",null,2,4)
study("despacito","Despacito","Luis Fonsi & Daddy Yankee","Latino",11,89,"club","Bm G D A","https://www.noviscore.fr/partition-piano-despacito-luis-fonsi-feat-daddy-yankee",null,2,4)
study("yourself","Love Yourself","Justin Bieber","Pop",2,100,"simple","C:2 G:2 Am Dm:2 C:2 G C:2 G:2 Am Dm:2 C:2 G Am F C G","https://www.noviscore.fr/partition-piano-chant-love-yourself-justin-bieber",null,1,4)
study("something","Say Something","A Great Big World & Christina Aguilera","Pop",9,86,"ballad","Bm G D A Bm G D A D F#m G D A","https://www.noviscore.fr/partition-piano-chant-say-something-a-great-big-world-christina-aguilera",null,1,4)
study("viva","Viva la Vida","Coldplay","Pop",0,138,"pop","Db Eb Ab Fm","https://www.oktav.com/fr/d/f411b892",null,2,4)
study("rose","La vie en rose","Édith Piaf","Pop",7,78,"ballad","C Cmaj7 Am7 Dm7 G G C C Dm7 G Dm7 G C Am7 Dm7 G C","https://www.noviscore.fr/partition-piano-chant-la-vie-en-rose-edith-piaf",null,1,4)
study("formidable","Formidable","Stromae","Pop",14,116,"pulse","Am F C G Am F C G Dm F Am G","https://www.noviscore.fr/partition-piano-chant-formidable-stromae",null,1,4)
study("boheme","La Bohème","Charles Aznavour","Pop",5,118,"waltz","Dm Am E7 Am Dm Am E7 Am Dm G C F Dm E7 Am Am","https://www.noviscore.fr/partition-piano-chant-la-boheme-charles-aznavour",null,2,3)
study("mots","Je te laisserai des mots","Patrick Watson","Pop",12,98,"six","Bm A D G Bm A D G G A Bm F#m G A D D","https://www.noviscore.fr/partition-piano-chant-je-te-laisserai-des-mots-patrick-watson",null,2,3)
hits.unshift(...hits.splice(-14))
// Short, simplified accompaniment studies, including transpositions.
study('thinking','Thinking Out Loud','Ed Sheeran','Pop',6,79,'pop','D:2 D:2 G:2 A:2 D:2 D:2 G:2 A:2 Em A D Em A D','https://bach.oktav.com/en/ee75e9bd.pdf#page=2',null,2)
study('worth','A Woman’s Worth','Alicia Keys','R&B',8,75,'soul','Em Bm7 Am7 Bm7 Em Bm7 Am7 Bm7 Cmaj7 Bm7 Am7 Bm7','https://bach.oktav.com/fr/a730a46b.pdf#page=1',null,2)
study('shape','Shape of You','Ed Sheeran','Pop',4,96,'pulse','C#m7:2 F#m:2 A:2 B6:2 C#m7:2 F#m:2 A:2 B6:2','https://bach.oktav.com/fr/d2070adc.pdf#page=1',null,1)
study('lovely','Isn’t She Lovely','Stevie Wonder','R&B',15,100,'soul','C#m7 F#m B6 E C#m7 F#m B6 E A E C#m7 F#m B6 E','https://bach.oktav.com/fr/b2dd1467.pdf#page=1',null,2)
study('always','I Will Always Love You','Whitney Houston','R&B',11,68,'ballad','A F#m D E A F#m D E A F#m D E A','https://bach.oktav.com/fr/007e8ed3.pdf#page=1',null,1)
study('crazy','Crazy in Love','Beyoncé & Jay-Z','R&B',3,99,'club','Dm Bb Gm Bb Dm Bb Gm Bb Dm Bb Gm Bb','https://www.oktav.com/fr/d/30bfc743',null,3)
hits.unshift(...hits.splice(-6))
study("v12-0","Fix You","Coldplay","Pop",0,69,"ballad","Eb Gm Cm Bb Eb Gm Cm Bb Ab Eb Bb Bb Ab Eb Bb Bb","https://www.oktav.com/fr/d/31e004da",null,1,4)
study("v12-1","Photograph","Ed Sheeran","Pop",5,108,"pulse","E C#m7 B6 A E C#m7 B6 A C#m7 A E B6 E B6 C#m7 A","https://www.oktav.com/en/d/57c2feba",null,1,4)
study("v12-2","Yellow","Coldplay","Pop",10,88,"simple","G G D D C C G G C Em D C Em D G G","https://www.oktav.com/fr/d/cde0b07f",null,1,4)
study("v12-3","A Sky Full of Stars","Coldplay","Pop",15,125,"club","Am F C Em","https://bach.oktav.com/it/4948e6e9.pdf#page=2",null,3,4)
study("v12-4","Hallelujah","Leonard Cohen","Pop",4,90,"six","C Am C Am F G C G C F G Am F G E7 Am F Am F C G C","https://www.oktav.com/fr/d/562be441",null,2,3)
study("v12-5","You Raise Me Up","Josh Groban","Pop",9,68,"ballad","C F C G Am F C G Am F C G C F G C","https://www.oktav.com/fr/d/4dfd6ab7",null,1,4)
study("v12-6","Respect","Aretha Franklin","R&B",14,115,"pop","G F G F G F G F C F C F C F C F","https://www.oktav.com/fr/d/47bb7393",null,2,4)
study("v12-7","Superstition","Stevie Wonder","R&B",3,100,"soul","Em Em Em Em Em Em Em Em B6 Bb A Ab B6 Bb A Em","https://www.oktav.com/fr/d/0355c6ae",null,2,4)
study("v12-8","My Girl","The Temptations","R&B",8,104,"pulse","C F C F C F C F C Dm F G C Dm F G","https://www.oktav.com/en/d/392e27b2",null,1,4)
study("v12-9","No Scrubs","TLC","R&B",13,93,"soul","Gm D F Cm","https://bach.oktav.com/fr/544f0871.pdf#page=2",null,2,4)
study("v12-10","End of the Road","Boyz II Men","R&B",2,75,"ballad","C G Am Em F C Dm G C G Am Em F C Dm G","https://bach.oktav.com/en/c9e31f63.pdf#page=2",null,1,4)
study("v12-11","Just the Two of Us","Grover Washington Jr. & Bill Withers","R&B",7,95,"soul","Db C Fm Eb:2 Ab:2 Db C Fm Fm","https://bach.oktav.com/es/de7c84b3.pdf#page=2",null,2,4)
study("v12-12","Bésame Mucho","Consuelo Velázquez","Latino",12,86,"ballad","Dm Dm Gm Gm A A Dm Dm Gm Dm A Dm Bb A Dm Dm","https://bach.oktav.com/en/cfe82c57.pdf#page=2",null,1,4)
study("v12-13","La Bamba","Ritchie Valens","Latino",1,144,"pop","C:2 F:2 G C:2 F:2 G C:2 F:2 G C:2 F:2 G C:2 F:2 G C:2 F:2 G","https://bach.oktav.com/en/c88b699c.pdf#page=2",null,2,4)
study("v12-14","Oye Como Va","Santana","Latino",6,126,"soul","Am7 D Am7 D Am7 D Am7 D Am7 D Am7 D Am7 D","https://bach.oktav.com/fr/4f966168.pdf#page=2",null,2,4)
study("v12-15","La Cucaracha","Traditionnel","Latino",11,110,"pulse","C C G G G G C C C C G G G G C C","https://bach.oktav.com/en/28b01ae3.pdf#page=2",null,1,4)
study("v12-16","Oh Happy Day","Traditionnel","Gospel",0,102,"soul","C F C F C Am Dm G C F C Am Dm G C C","https://www.oktav.com/fr/d/bc40b682",null,2,4)
study("v12-17","Down by the Riverside","Traditionnel","Gospel",5,118,"pop","C C C C G G C C C C F F C G C C","https://www.oktav.com/fr/d/66046597",null,2,4)
study("v12-18","Go Down, Moses","Spiritual traditionnel","Gospel",10,74,"hold","Dm A Dm Dm Gm Dm A Dm Dm Gm Dm A Dm Gm A Dm","https://www.oktav.com/en/d/65fd469e",null,2,4)
study("v12-19","Nobody Knows the Trouble I’ve Seen","Spiritual traditionnel","Gospel",15,72,"simple","C F C C C Am Dm G C F C Am F G C C","https://bach.oktav.com/es/bf47a38a.pdf#page=2",null,1,4)
study("v12-20","When I Survey the Wondrous Cross","Lowell Mason","Gospel",4,76,"hold","F Bb F C F Bb C F Dm Gm C F Bb F C F","https://www.oktav.com/en-gb/d/6b23a946",null,2,4)
hits.unshift(...hits.splice(-21))
for(const item of hits)if(item.id.startsWith('repertoire-v12-'))item.fresh=true
study("v17-0","Billie Jean","Michael Jackson","Pop",0,117,"club","F#m F#m F#m F#m Bm Bm F#m F#m D Bm F#m F#m D Bm C#m7 C#m7","https://www.oktav.com/fr/d/d908568f",null,3,4)
study("v17-1","Smooth Operator","Sade","R&B",5,119,"soul","Dm Am Gm Am Dm Am Gm Am Bb Am Gm A","https://bach.oktav.com/en/5971d9ba.pdf#page=2",null,2,4)
study("v17-2","Careless Whisper","George Michael","Pop",10,76,"ballad","Dm Gm Bb Am","https://bach.oktav.com/de/77b69a83.pdf#page=2",null,1,4)
study("v17-3","Purple Rain","Prince","R&B",15,57,"hold","Bb Gm F Eb","https://www.oktav.com/fr/d/1e88aff5",null,2,4)
study("v17-4","I Have Nothing","Whitney Houston","R&B",4,76,"ballad","G Em C D G Em C D Am Bm C D","https://bach.oktav.com/fr/29af6134.pdf#page=2",null,1,4)
study("v17-5","Un-Break My Heart","Toni Braxton","R&B",9,55,"pulse","Bm Em A D G Em F#m F#m Bm Em A D","https://bach.oktav.com/de/275a7752.pdf#page=2",null,1,4)
study("v17-6","Hello","Lionel Richie","R&B",14,79,"simple","Am G F G Am G F G Dm G C F Dm E7 Am Am","https://www.oktav.com/fr/d/16baca4d",null,1,4)
study("v17-7","Let Her Go","Passenger","Pop",3,75,"pulse","F C G Am F C G G F C G Am F G Am Am","https://bach.oktav.com/fr/8b632f99.pdf#page=2",null,1,4)
study("v17-8","Dance Monkey","Tones and I","Pop",8,98,"pop","F#m D A E","https://bach.oktav.com/fr/68d6ae4a.pdf#page=2",null,2,4)
study("v17-9","Tears in Heaven","Eric Clapton","Pop",13,80,"ballad","A E F#m A D A E E F#m C#m7 Em F#m Bm E A A","https://bach.oktav.com/de/89e0260c.pdf#page=2",null,1,4)
study("v17-10","Yesterday","The Beatles","Pop",2,90,"simple","F Em:2 A:2 Dm Bb C F Dm G Bb F","https://bach.oktav.com/de/0c2fae05.pdf#page=2",null,1,4)
study("v17-11","What a Wonderful World","Louis Armstrong","Jazz & blues",7,68,"ballad","F Am Bb Am Gm F A Dm Db Gm C F","https://bach.oktav.com/it/589d1e41.pdf#page=2",null,1,4)
study("v17-12","Can’t Help Falling in Love","Elvis Presley","Pop",12,96,"six","C Em Am Am F C G G F G Am F C G C C","https://bach.oktav.com/fr/f5556b1a.pdf#page=1",null,2,3)
hits.unshift(...hits.splice(-13))
for(const item of hits.slice(0,13))item.fresh=true
