import {localize} from './language.js'
import {targets,tuning,palm} from './mentor.js'
import {validate,combine,storeBackup} from './backup.js'
import {styles,chooseSongs} from './catalog.js'
import {downmix,refine} from './refine.js'
import {daily,record,plan} from './tutor.js'
import {course,hotspots} from './path.js'
import {acceptArrival} from './live.js'
import {Coach,roomFloor} from './coach.js'
let coach=new Coach()
function tempoNow(){return s.guided&&s.pref.autoTempo?coach.rate(s.pref.speed):s.pref.speed}
import catalogue from './music.js'
import hits from './hits.js'
import {readScore,arrangeScore} from './score.js'
import {scanFile,musical,guide,identify,balance} from './scan.js'
import {Staff} from './staff.js'

import {icon} from './icons.js'
import {Piano,Lesson,label,clamp} from './engine.js'
import {Stage,codePitches} from './view.js'
import {listen} from './listening.js'
const $=s=>document.getElementById(s)
const on=(id,fn)=>$(id).onclick=fn
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const art=a=>a==null?'background-image:linear-gradient(135deg,#384b83,#9f5d96)':'background-position:'+((a%4)*33.33)+'% '+(Math.floor(a/4)*33.33)+'%'
const cover=s=>'<span class="cover" style="'+art(s.art)+'">'+(s.art==null?icon('music',26):'')+'</span>'
const read=(k,obj)=>{try{return JSON.parse(localStorage.getItem('nova-'+k))??obj}catch{return obj}}
const save=(k,obj)=>{try{localStorage.setItem('nova-'+k,JSON.stringify(obj))}catch{}}
const fmt=x=>+(x.toFixed(2))+''
const pct=(el)=>el.style.setProperty('--pct',(el.value-el.min)/(el.max-el.min)*100+'%')
const levels=['','Facile','Intermédiaire','Avancé']
const piano=new Piano(),dialog=$('dialog'),pop=$('popup')
const s={pref:{letters:false,kb:false,scene:"nova",sparkles:true,names:true,fingers:true,guide:true,zoom:1,speed:1,volume:.83,multi:true,sensitivity:68,spacing:1,solfege:true,layout:innerHeight>710?'both':'roll',big:null,...read('pref',{})},hands:[true,true],base:60,playing:false,guided:true,loop:false,metro:false}
const lang=read('language',navigator.language?.startsWith('en')?'en':'fr')
if(lang==='en'){
 localize()
 if(!Object.hasOwn(read('pref',{}),'letters'))s.pref.letters=true
}
function changeLanguage(next){
 save('language',next);s.pref.letters=next==='en';storePref()
 save('last',s.song.id);persistTutor()
 try{sessionStorage.setItem('nova-switch',JSON.stringify([s.song.id,s.lesson.t]))}catch{}
 location.reload()
}
on('lang17',()=>changeLanguage(lang==='en'?'fr':'en'))
$('lang17').textContent=lang==='en'?'FR':'EN'
piano.setVolume(s.pref.volume)
const storePref=()=>save('pref',s.pref)
const stats=read('practice',{}),favs=new Set(read('favs',[]))
let imports=[],toastTimer,view,staff,lastFrame,lastBeat,session,modalCleanup=null,firstHint=true,statTimer,metroTime=0
let micReady=false,mic=null,midi=null,source='touch',requestNumber=0,latestMic=null
function toast(m,duration=2600){
 clearTimeout(toastTimer);$('toast').textContent=m;$('toast').classList.add('show')
 toastTimer=setTimeout(()=>$('toast').classList.remove('show'),duration)
}
function note(p,flat=s.flats){return label(p,s.pref.letters,true,flat)}
const shelf=[]
const genres=styles
const racks=genres.map(g=>catalogue.filter(t=>t.genre===g))
for(let i=0;racks.some(a=>a.length>i);i++)for(const rack of racks)if(rack[i])shelf.push(rack[i])
function all(){return imports.concat(shelf[0],hits,shelf.slice(1))}
function row(id,ic,title,detail='',active=false){
 return '<button class="row '+(active?'active':'')+'" id="'+id+'">'+icon(ic,22)+'<span><b>'+title+'</b>'+(detail?'<small>'+detail+'</small>':'')+'</span>'+(active?icon('check'):'')+'</button>'
}
function closePop(){pop.hidden=true;pop.innerHTML='';pop.dataset.anchor=''}
function showPop(id,body){
 if(pop.dataset.anchor===id&&!pop.hidden){closePop();return false}
 pop.innerHTML=body;pop.dataset.anchor=id;pop.hidden=false
 const r=$(id).getBoundingClientRect()
 pop.style.left=clamp(r.right-pop.offsetWidth,10,innerWidth-pop.offsetWidth-10)+'px'
 pop.style.top=clamp(['mode','layout'].includes(id)?r.bottom+9:r.top-pop.offsetHeight-9,8,innerHeight-pop.offsetHeight-8)+'px'
 return true
}
let resumeMic=false
function panel(title,content,wide=false,nav='studio'){
 if(!dialog.open)resumeMic=micReady&&!!mic
 closePop();pause();modalCleanup?.();modalCleanup=null
 dialog.className=wide?'wide':''
 $('panel').innerHTML='<div class="dhead"><h2>'+title+'</h2><button class="square" id="dismiss" aria-label="Fermer">'+icon('close',24)+'</button></div><div class="dbody">'+content+'</div>'
 on('dismiss',()=>dialog.close())
 for(const n of document.querySelectorAll('nav button'))n.classList.toggle('selected',n.id===nav)
 if(!dialog.open)dialog.showModal()
}
dialog.onclose=()=>{
 if(dialog.open)return
 if(resumeMic&&mic)micReady=true
 resumeMic=false
 modalCleanup?.();modalCleanup=null
 for(const n of document.querySelectorAll('nav button'))n.classList.toggle('selected',n.id==='studio')
}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!$(pop.dataset.anchor)?.contains(e.target))closePop()},true)
window.addEventListener('resize',closePop)
document.querySelectorAll('[data-i]').forEach(n=>n.insertAdjacentHTML('afterbegin',icon(n.dataset.i)))
function summary(k){
 const a=stats[k]||{ok:0,miss:0,done:0,step:0,date:0}
 return a
}
const route=course(catalogue,hits),passed=read('lessons7',{})
let exercise=null,steps=new Set()
function launchLesson(i){
 const item=route[i]
 dialog.close();s.guided=true;s.loop=false
 s.hands=[item.hand!==1,item.hand!==0]
 selectSong(item.song,0,true);exercise=item
 save('last',item.song.id);unlock()
 toast(item.goal+' · '+['Main gauche','Main droite','Deux mains'][item.hand],2500)
}
function lessons(){
 const done=route.filter(r=>passed[r.key]).length
 const next=route.findIndex(r=>!passed[r.key])
 panel('Mon parcours','<div class="route"><strong>'+done+' / '+route.length+' étapes validées</strong><progress value="'+done+'" max="'+route.length+'"></progress><p>Joue toutes les étapes du morceau en mode guidé avec les mains proposées. Tu peux te tromper et reprendre. Le tempo est libre.</p><button class="pill primary" id="continuePath">'+(next<0?'Rejouer le parcours':'Jouer l’étape '+(next+1))+'</button></div>'+route.map((r,i)=>'<button class="recent" data-step="'+i+'"><span class="lessonNo '+(passed[r.key]?'passed':'')+'">'+(passed[r.key]?'✓':i+1)+'</span><span class="cardtxt"><b>'+escape(r.song.name)+'</b><small>'+r.goal+' · '+['Gauche','Droite','Deux mains'][r.hand]+'</small></span>'+icon('play',16)+'</button>').join(''),false,'history')
 on('continuePath',()=>launchLesson(Math.max(0,next)))
 for(const b of dialog.querySelectorAll('[data-step]'))b.onclick=()=>launchLesson(+b.dataset.step)
}
const today=()=>new Date().toLocaleDateString('sv-SE')
let routine=daily(read('daily10',null),today()),lastTouch=null,waitingSince=null
function logPlay(due,p,t,ok){
 const now=performance.now(),a=summary(s.song.id)
 routine=daily(routine,today())
 const finished=routine.seconds>=routine.minutes*60
 record(a,routine,due,p,t,ok,lastTouch===null?0:(now-lastTouch)/1000,waitingSince===null?null:Math.max(0,(now-waitingSince)/1000))
 waitingSince=null;lastTouch=now
 if(!finished&&routine.seconds>=routine.minutes*60)setTimeout(()=>toast('Objectif atteint · '+routine.minutes+' min de pratique !'),150)
}
function persistTutor(){save('daily10',routine);save('practice',stats)}
window.addEventListener('pagehide',persistTutor)
function tip(a){
 const q=plan(a)
 if(q.confusion){
  const [wanted,heard]=q.confusion[0].split('-').map(Number)
  return 'Tu as joué '+note(heard)+' au lieu de '+note(wanted)+' ('+q.confusion[1]+' fois). Repère '+note(wanted)+' puis joue-la trois fois avant de reprendre.'
 }
 if(q.delay)return 'À '+time(+q.delay[0])+', prépare tes doigts une note plus tôt. Essaie trois passages à 75 % avant de remonter le tempo.'
 if(q.error)return 'Travaille l’accord à '+time(q.at)+' en séparant les mains, puis réunis les notes.'
 return a.ok?'Essaie de rejouer le passage sans regarder les touches éclairées.':'Commence par une main seule. Joue lentement et laisse chaque note sonner.'
}
function tutor(){
 routine=daily(routine,today())
 const a=summary(s.song.id),q=plan(a),min=routine.minutes,total=min*60
 const parts=min===5?[1,2,2]:min===10?[2,5,3]:[4,10,6]
 const phase=routine.seconds<parts[0]*60?0:routine.seconds<(parts[0]+parts[1])*60?1:2
 const hand=q.weaker??(s.available[1]?1:0)
 const title=['Échauffement · main '+(hand?'droite':'gauche'),'Passage ciblé · '+time(q.at),s.available.every(Boolean)?'Morceau entier · deux mains':'Morceau entier']
 panel('Mon professeur','<section class="route lessonDay"><strong>'+escape(s.song.name)+'</strong><p>Objectif quotidien · Tous les morceaux</p><div class="durations">'+[5,10,20].map(v=>'<button data-duration="'+v+'" aria-pressed="'+(v===min)+'">'+v+' min</button>').join('')+'</div><progress max="'+total+'" value="'+routine.seconds+'"></progress><b>'+time(routine.seconds)+' / '+min+':00 · '+(routine.seconds>=total?'Objectif atteint ✓':routine.correct+' notes justes')+'</b><p>Le temps compte entre deux notes en mode guidé, hors pauses de plus de cinq secondes.</p></section><h3>Conseil pour ce morceau</h3><p class="tutorTip">'+tip(a)+'</p><div class="metrics">'+q.rates.map((v,i)=>'<div><strong>'+(v===null?'—':v+' %')+'</strong>'+(i?'Droite':'Gauche')+'</div>').join('')+'<div><strong>'+(a.slow||0)+'</strong>Attentes</div></div><p class="footnote">Précision cumulée par main demandée. Les erreurs ambiguës sont exclues. Une attente dépasse 0,35 s après l’arrivée de la note en lecture guidée.</p><h3>Séance proposée</h3>'+title.map((v,i)=>'<button class="recent" data-drill="'+i+'"><span class="lessonNo '+(i===phase?'passed':'')+'">'+(i+1)+'</span><span class="cardtxt"><b>'+v+'</b><small>'+parts[i]+' min · '+(i===1?'Boucle de 8 étapes maximum':i===0?'Reprendre le début':'Jouer sans boucle')+'</small></span>'+icon('play',18)+'</button>').join('')+'<p class="footnote">Choisis chaque exercice ici. Reviens dans Progression pour passer au suivant. Les conseils sont calculés sur cet appareil.</p>',false,'history')
 for(const b of dialog.querySelectorAll('[data-duration]'))b.onclick=()=>{routine.minutes=+b.dataset.duration;persistTutor();tutor()}
 for(const b of dialog.querySelectorAll('[data-drill]'))b.onclick=()=>{
  const i=+b.dataset.drill
  dialog.close();s.guided=true;s.loop=false
  s.hands=i===0?[hand===0,hand===1]:s.available.slice()
  selectSong(s.song,0,true)
  if(i===1){
   const g=s.lesson.groups
   const target=g.reduce((j,v,k)=>Math.abs(v.t-q.at)<Math.abs(g[j].t-q.at)?k:j,0)
   const start=Math.max(0,target-3),end=Math.min(start+7,g.length-1)
   s.snippet={a:start,b:end,start:g[start].t,last:g[end].t,end:(g[end+1]?.t??s.song.duration)-.0001}
   s.loop=true;seek(s.snippet.start);controls()
  }
  unlock();toast(title[i]+' · '+parts[i]+' min',1800)
 }
}
function trackStats(ok){
 const a=stats[s.song.id]=summary(s.song.id)
 if(!ok&&s.lesson.group){
  const key=s.lesson.group.t.toFixed(3)
  a.spots??={}
  a.spots[key]=(a.spots[key]||0)+1
 }
 a[ok?'ok':'miss']++;session[ok?'ok':'miss']++
 a.step=s.lesson.t;a.date=Date.now()
 clearTimeout(statTimer);statTimer=setTimeout(persistTutor,320)
}
function controls(){
 $('play').innerHTML=icon(s.playing?'pause':'play')
 $('play').title=s.playing?'Pause':'Lecture'
 $('play').setAttribute('aria-label',$('play').title)
 $('mode').innerHTML=icon(s.guided?'guided':'listen')+'<span>'+(s.guided?'<span>Mode </span>guidé':'Écoute')+'</span>'+icon('down')
 $('speed').innerHTML=icon('speed')+'<span>'+fmt(tempoNow()).replace('.',',')+'×</span>'+icon('down')
 $('metro').setAttribute('aria-pressed',s.metro);$('loop').setAttribute('aria-pressed',s.loop)
 $('loop').classList.toggle('ab',!!s.snippet)
 $('loop').title=s.snippet?'Passage A – B en boucle':s.loop?'Morceau en boucle':'Répéter un passage ou le morceau'
 $('loop').setAttribute('aria-label',$('loop').title)
 $('position').classList.toggle('ab',!!s.snippet)
 if(s.snippet){
  $('position').style.setProperty('--a',s.snippet.start/s.song.duration*100+'%')
  $('position').style.setProperty('--b',s.snippet.end/s.song.duration*100+'%')
 }
 $('sound').innerHTML=icon(s.pref.volume>0?'volume':'mute')
 $('input').classList.toggle('on',source!=='touch')
 $('input').innerHTML=icon(source==='midi'?'piano':'mic')
 ;['left','right'].forEach((id,i)=>{
  $(id).setAttribute('aria-pressed',s.hands[i]);$(id).disabled=!s.available[i]
 })
}
function timeline(){
 readProgress()
 $('elapsed').textContent=time(s.lesson.t)
 $('position').value=s.lesson.t
 pct($('position'))
}
function readProgress(){
 const bars=s.bars
 if(!bars)return
 let a=0,b=bars.length
 while(a+1<b){const m=(a+b)>>1;if(bars[m]<=s.lesson.t+.001)a=m;else b=m}
 if(a!==s.bar){
  s.bar=a;$('measure').textContent='Mes. '+(a+1)+' / '+bars.length
  $('prevMeasure').disabled=a===0;$('nextMeasure').disabled=a===bars.length-1
 }
}
for(const [id,d] of [['prevMeasure',-1],['nextMeasure',1]])on(id,()=>{pause();seek(s.bars[clamp(s.bar+d,0,s.bars.length-1)])})
on('hint',()=>{
 pause();unlock();ignoreUntil=performance.now()+1120
 for(const n of s.lesson.due)piano.sound(n.p,'help'+n.p,.62,n.v)
 if(mic)toast('Écoute, puis joue à ton tour.',1000)
})
on('readZoom',()=>{
 if(s.pref.layout==='roll')s.pref.layout='both'
 else s.pref.spacing=s.pref.spacing<1.3?1.5:s.pref.spacing<1.9?2:1
 storePref();displayMode()
})
function status(){
 const L=s.lesson,notes=s.snippet&&L.idx>s.snippet.b?L.groups[s.snippet.a].notes:L.due
 if(s.guided||!s.playing)drawHands(notes)
 const chips=notes.slice(0,4).map(n=>'<b class="notechip '+(n.h?'orange':'blue')+'">'+note(n.p,!!n.flat)+(s.pref.fingers&&L.fingers.get(n)?'<sup class="digit">'+L.fingers.get(n)+'</sup>':'')+'</b>').join('')+(notes.length>4?'<b>+'+(notes.length-4)+'</b>':'')
 let msg=''
 if(!s.guided)msg=icon('listen')+'<span>Écoute</span> '+chips
 else if(!notes.length)msg=icon('check')+'<span class="goodtext">Fin du morceau</span>'
 else if(L.wrong!=null)msg='<b class="badtext">'+note(L.wrong)+'</b><span>Joue</span>'+chips
 else msg='<span>'+(L.found.size?'Il reste':L.waiting?'À jouer':'À suivre')+'</span>'+chips
 $('status').innerHTML=msg
 $('streak').textContent=s.guided?(session.ok+session.miss?Math.round(session.ok*100/(session.ok+session.miss))+' %':Math.round(s.song.bpm*tempoNow())+' BPM'):'Écoute'
 $('hint').disabled=!s.guided||!notes.length
 const error=s.guided&&L.wrong!=null
 $('feedback').hidden=!error
 if(error){
  $('feedback').innerHTML='<span class="errorx">'+icon('close',17)+'</span><span>Note incorrecte <b>'+note(L.wrong)+'</b></span><i></i><span>Joue <strong>'+notes.map(n=>note(n.p,!!n.flat)).join(' + ')+'</strong></span>'
 }
 $('app').classList.toggle('has-error',error)
 $('chordtext').textContent=s.song.changes?.findLast?.(e=>e.t<=L.t+.001)?.name||''
 $('chordtext').hidden=!$('chordtext').textContent
}
function paint(){
 view?.layout();view?.draw();staff?.draw();status();timeline()
}
function pause(block=false){
 waitingSince=lastTouch=null
 if(block||!mic)micReady=false
 s.playing=false;piano.silence();view?.stop()
 if(s.song){controls();paint()}
}
function unlock(){
 try{piano.init();piano.prepare(s.lesson.notes)}catch{toast('Le son est indisponible sur ce navigateur.')}
}
function start(){
 if(s.lesson.finished){seek(0);session={ok:0,miss:0}}
 if(s.playing)return
 unlock()
 s.playing=true;micReady=true;lastFrame=performance.now();lastBeat=-1;controls();paint()
 if(s.guided&&s.lesson.waiting&&firstHint){
  const n=s.lesson.due[0];if(n)toast('Joue '+note(n.p,!!n.flat)+' pour continuer.',2200)
  firstHint=false
 }
}
function toggle(){closePop();if(s.playing)pause(true);else start()}
function seek(sec){
 waitingSince=lastTouch=null
 clearTimeout(pendingWrong);lastInput.clear();lastNotes=[]
 if(s.snippet)sec=clamp(sec,s.snippet.start,s.snippet.last)
 micReady=!!mic; piano.silence();view?.stop();s.lesson.seek(sec)
 lastFrame=performance.now();lastBeat=-1;paint()
}
function selectSong(song,sec=0,keep=false){
 clearTimeout(pendingWrong);lastInput.clear();lastNotes=[]
 if(s.song)pause()
 if(s.snippet){s.snippet=null;s.loop=false}
 exercise=null;steps.clear()
 coach=new Coach()
 s.bar=-1
 s.bars=song.bars?.map(b=>b.t)||Array.from({length:clamp(Math.ceil(song.duration*song.bpm/60/song.beats-.00001),1,100000)},(_,i)=>i*60*song.beats/song.bpm)
 s.song=song;s.flats=song.notes.some(n=>n.flat);s.available=[0,1].map(h=>song.notes.some(n=>n.h===h))
 if(!keep)s.hands=s.available.slice()
 if(mic)micReady=true
 session={ok:0,miss:0}
 try{
  const [id,pos]=JSON.parse(sessionStorage.getItem('nova-switch')||'[]')
  if(id===song.id){sec=pos;sessionStorage.removeItem('nova-switch')}
 }catch{}
 const L=s.lesson=new Lesson(song,s.hands);L.seek(sec)
 s.low=L.notes.reduce((m,n)=>Math.min(m,n.p),108);s.high=L.notes.reduce((m,n)=>Math.max(m,n.p),21)
 $('title').textContent=song.name;$('artist').textContent=song.artist
 $('ambience').style.cssText=art(song.art)
 $('sourceLink').hidden=!song.source
 if(song.source)$('sourceLink').href=song.source
 $('art').style.cssText=art(song.art);$('art').innerHTML=song.art==null?icon('music',26):''
 $('position').max=song.duration;$('total').textContent=time(song.duration)
 document.title=song.name+' • Piano Nova'
 controls();view?.layout(true);if(view)displayMode();paint()
 piano.prepare(L.notes)
 if(keep===false&&song.id)save('last',song.id)
}
function playGroup(notes){
 if(!s.guided)drawHands(notes)
 if(!s.guided)for(const n of notes){
  const id='listen'+n.p,ms=Math.max(.08,n.d/s.pref.speed)
  piano.sound(n.p,id,ms,n.v);view.light(n.p,id,false,Math.max(80,ms*870),n.h)
 }
}
function finish(){
 const complete=exercise&&s.guided&&steps.size===s.lesson.groups.length
 if(complete){passed[exercise.key]=true;save('lessons7',passed)}
 if(s.guided&&session.ok){
  const a=stats[s.song.id]=summary(s.song.id)
  if(session.ok>=s.lesson.notes.length){a.done++;a.step=0}
  save('practice',stats)
 }
 if(s.loop){seek(0);session={ok:0,miss:0};return}
 pause()
 const n=session.ok,rate=n?Math.round(n*100/(n+session.miss)):0
 panel(s.guided&&n?'Bien joué !':'Fin du morceau','<div class="recap">'+cover(s.song)+'<h3>'+escape(s.song.name)+'</h3><p>'+(s.guided&&n?n+(n===1?' note juste · ':' notes justes · ')+rate+' % de précision':escape(s.song.artist))+'</p></div><div class="buttons"><button id="other" class="pill">Bibliothèque</button><button id="again" class="pill primary">'+icon('restart')+'Rejouer</button></div>')
 if(s.guided&&n){
  $('again').parentNode.insertAdjacentHTML('beforebegin','<div class="route"><strong>Conseil du professeur</strong><p>'+tip(summary(s.song.id))+'</p><button id="reviewCoach" class="pill">Ma séance</button></div>')
  on('reviewCoach',tutor)
 }
 if(exercise){
  $('again').parentNode.insertAdjacentHTML('beforebegin','<div class="route"><strong>'+(complete?'Étape validée ✓':steps.size+' / '+s.lesson.groups.length+' groupes joués')+'</strong><p>'+exercise.goal+'</p><button id="backPath" class="pill">Mon parcours</button></div>')
  on('backPath',lessons)
 }
 on('again',()=>{dialog.close();start()});on('other',()=>library())
}
function frame(now){
 const L=s.lesson
 if(s.playing){
  const dt=clamp((now-lastFrame)/1000,0,.2)
  lastFrame=now
  const idx=L.idx,wait=L.waiting,old=L.t
  const span=s.snippet
  if(span&&L.t>=span.end-.00001&&L.idx>span.b){
   seek(span.start);session={ok:0,miss:0};requestAnimationFrame(frame);return
  }
  const elapsed=dt*tempoNow()
  L.advance(span?Math.min(elapsed,Math.max(0,span.end-L.t)):elapsed,s.guided,playGroup)
  if(s.guided&&!wait&&L.waiting)waitingSince=now
  const seg=s.song.timing?.findLast?.(seg=>seg.t<=L.t);const beat=Math.floor(seg?seg.at+(L.t-seg.t)*seg.bpm/60:L.t*s.song.bpm/60)
  if(beat!==lastBeat){
   if(s.metro&&source!=='mic'&&now-metroTime>75){piano.click(beat%s.song.beats===0);metroTime=now}
   lastBeat=beat
  }
  if(idx!==L.idx||L.waiting!==wait){view.layout();status()}
  if(L.t!==old||view.fx.length){view.draw();staff?.draw();timeline()}
  if(L.finished)finish()
 }else if(view.fx.length)view.draw()
 requestAnimationFrame(frame)
}
function press(p,id,velocity=.83,physical=false){
 if(dialog.open||p<21||p>108||!s.song)return
 if(s.lesson.finished){seek(0);session={ok:0,miss:0}}
 const L=s.lesson
 if(s.snippet&&L.idx>s.snippet.b&&s.guided)seek(s.snippet.start)
 if(!physical||id!=='mic'){if(mic)ignoreUntil=performance.now()+240;try{piano.sound(p,id,0,velocity)}catch{}}
 let result='free'
 if(s.guided){
  const step=L.idx,oldSpeed=tempoNow()
  const dueBefore=L.due,at=L.group?.t
  result=L.hit(p)
  if(exercise&&result==="right")steps.add(step)
  coach.hit(result,step,performance.now(),s.pref.autoTempo,s.pref.speed)
  if(tempoNow()!==oldSpeed)controls()
  if(['part','right','wrong'].includes(result)){trackStats(result!=='wrong');logPlay(dueBefore,p,at,result!=='wrong')}
  if(result==='right'||result==='part'){
   firstHint=false
   $('toast').classList.remove('show')
   if(!s.playing)start()
   $('streak').classList.add('success')
   clearTimeout(s.confirm);s.confirm=setTimeout(()=>$('streak').classList.remove('success'),620)
   lastFrame=performance.now()
  }
 }
 if(result==='wrong'){$('streak').classList.remove('success');$('toast').classList.remove('show');firstHint=false}
 if(!physical||result!=='again')view.light(p,id,result==='wrong',physical?240:0)
 paint()
}
function release(p,id){
 piano.stop(id);view.clear(p,id);view.draw()
}
const held=new Map()
function inputStart(id,p){
 if(held.has(id))inputEnd(id)
 held.set(id,p);press(p,id)
}
function inputEnd(id){
 const p=held.get(id);if(p==null)return
 release(p,id);held.delete(id)
}
$('keys').onpointerdown=e=>{
 const key=e.target.closest('.key');if(!key)return
 e.preventDefault();$('keys').setPointerCapture(e.pointerId)
 inputStart('point'+e.pointerId,+key.dataset.p)
}
$('keys').onpointermove=e=>{
 const id='point'+e.pointerId
 if(!held.has(id))return
 const k=document.elementFromPoint(e.clientX,e.clientY)?.closest('.key')
 if(k&&+k.dataset.p!==held.get(id))inputStart(id,+k.dataset.p)
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('keys').addEventListener(ev,e=>inputEnd('point'+e.pointerId))
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closePop();if(!dialog.open&&document.body.classList.contains('focus'))full();return}
 if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle();return}
 if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return
 if(e.repeat)return
 if(['ArrowRight','ArrowLeft'].includes(e.code)){e.preventDefault();step(e.code==='ArrowRight'?1:-1)}
 if(['ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();s.base=clamp(s.base+(e.code==='ArrowUp'?12:-12),36,84);toast('Octave du clavier · '+note(s.base));view.layout(true);view.draw()}
 if(codePitches[e.code]!==undefined){e.preventDefault();inputStart(e.code,s.base+codePitches[e.code])}
})
window.addEventListener('keyup',e=>inputEnd(e.code))
window.addEventListener('blur',()=>{for(const key of held.keys())inputEnd(key)})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){pause();save('practice',stats);if(source==='mic')disconnect()}
})
let resumeSeek=false
$('position').onpointerdown=()=>{resumeSeek=s.playing;pause()}
$('position').oninput=e=>seek(+e.target.value)
$('position').onchange=()=>{if(resumeSeek)start();resumeSeek=false}
$('position').onpointercancel=()=>{resumeSeek=false}
let drag=null
$('roll').onpointerdown=e=>{e.preventDefault();$('roll').setPointerCapture(e.pointerId);drag={id:e.pointerId,y:rollY(e),t:s.lesson.t,resume:s.playing}}
$('roll').onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const diff=rollY(e)-drag.y
 if(!drag.moved&&Math.abs(diff)<7)return
 if(!drag.moved){pause();drag.moved=true}
 seek(drag.t+diff/view.scale)
}
$('roll').onpointerup=e=>{if(drag?.moved&&drag.resume)start();drag=null}
$('roll').onpointercancel=()=>drag=null
function step(d){
 pause()
 const L=s.lesson
 const index=d<0&&L.group&&L.t<L.group.t-.02?L.idx-1:L.idx+d
 seek(L.groups[clamp(index,0,L.groups.length-1)].t)
}
on('back',()=>step(-1));on('next',()=>step(1));on('play',toggle)
on('reset',()=>{pause();session={ok:0,miss:0};seek(0);toast(s.snippet?'Début du passage':'Début du morceau',1300)})
on('loop',()=>{
 const groups=s.lesson.groups,last=groups.length-1
 const current=clamp(s.lesson.idx,0,last)
 const marker=(id,text)=>'<div class="between"><b>'+text+'</b><button class="now" id="'+id+'now">Ici</button><span id="'+id+'value"></span></div><input id="'+id+'" type="range" min="0" max="'+Math.max(1,last)+'" step="1" aria-label="'+text+'">'
 if(!showPop('loop','<div class="popbody loopsetting"><div class="between"><b>Répétition</b><button class="now" id="noLoop">Désactiver</button></div><button id="whole" class="pill">Tout le morceau</button>'+marker('from','Début A')+marker('to','Fin B')+'<button id="partLoop" class="pill primary">'+icon('loop',17)+'Répéter ce passage</button></div>'))return
 const hard=coach.hardest()
 if(hard>=0&&hard<=last){
  $('whole').insertAdjacentHTML('afterend','<button class="pill" id="retryHard">Travailler la difficulté nº '+(hard+1)+'</button>')
  on('retryHard',()=>{a=Math.max(0,hard-3);b=Math.min(last,hard+4);$('partLoop').click()})
 }
 let a=s.snippet?.a??current,b=s.snippet?.b??Math.min(last,a+7)
 const fmt=i=>'Nº '+(i+1)+' · '+time(groups[i].t)+','+Math.floor(groups[i].t*10%10)
 function sync(){
  for(const [id,index] of [['from',a],['to',b]]){
   $(id).value=index;$(id).disabled=last===0;pct($(id))
   $(id+'value').textContent=fmt(index)
  }
 }
 const set=(id,x)=>{
  const v=clamp(x,0,last)
  if(id==='from'){a=v;b=Math.max(b,a)}else{b=v;a=Math.min(a,b)}
  sync()
 }
 for(const id of ['from','to']){
  $(id).oninput=()=>set(id,+$(id).value)
  on(id+'now',()=>set(id,s.lesson.idx))
 }
 $('noLoop').disabled=!s.loop
 const choose=(on,range,msg)=>{
  s.loop=on;s.snippet=range
  closePop();controls()
  if(range)seek(range.start)
  toast(msg,1600)
 }
 on('noLoop',()=>choose(false,null,'Répétition désactivée'))
 on('whole',()=>choose(true,null,'Tout le morceau en boucle'))
 on('partLoop',()=>choose(true,{a,b,start:groups[a].t,last:groups[b].t,end:(groups[b+1]?.t??s.song.duration)-.0001},'Boucle de la note '+(a+1)+' à la note '+(b+1)))
 sync()
})
on('metro',()=>{
 if(source==='mic'){toast('Le métronome est coupé quand le micro écoute.');return}
 s.metro=!s.metro
 if(s.metro){unlock();piano.click(true)}
 controls();toast(s.metro?'Métronome · '+Math.round(s.song.bpm*tempoNow())+' BPM':'Métronome désactivé')
})
;['left','right'].forEach((id,h)=>on(id,()=>{
 if(!s.hands[1-h]&&s.hands[h]){
  if(!s.available[1-h]){toast('Ce morceau se joue avec une seule main.');return}
  s.hands[1-h]=true
 }
 s.hands[h]=!s.hands[h];selectSong(s.song,s.lesson.t,true)
 toast(s.hands[0]&&s.hands[1]?'Les deux mains':s.hands[0]?'Main gauche seule':'Main droite seule',1450)
}))
function full(){
 const focus=document.body.classList.toggle('focus')
 $('exitScene').hidden=!focus
 requestAnimationFrame(()=>{displayMode();paint()})
 $('full').innerHTML=icon(focus?'shrink':'expand')
 $('full').title=focus?'Quitter le plein écran':'Plein écran';$('full').setAttribute('aria-label',$('full').title)
 if(focus){try{document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}}
 else if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
}
on('full',full);on('exitScene',full)
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('focus'))full()})
on('mode',()=>{
 if(!showPop('mode',row('guided','guided','Mode guidé','Le défilement attend chaque bonne note.',s.guided)+row('listen','listen','Écoute','Le piano joue le morceau pour toi.',!s.guided)))return
 for(const v of ['guided','listen'])on(v,()=>{
  const guided=v==='guided'
  if(guided!==s.guided){
   pause();s.guided=guided;seek(s.lesson.finished?0:s.lesson.t);controls()
   if(!guided){if(source==='mic')disconnect();start()}
   else toast('Joue les notes indiquées pour avancer.')
  }
  closePop()
 })
})
function displayMode(){
 $('guide16').hidden=!s.pref.showHands
 const type=s.pref.layout
 $('readZoom').innerHTML=icon('zoom',17)+(type==='roll'?'Portées':Math.round(s.pref.spacing*100)+' %')
 $('sheetstaff').hidden=type==='roll'
 $('app').dataset.display=type
 $('layout').innerHTML=icon(type==='roll'?'score':type==='both'?'layers':'music')+'<span>'+(type==='roll'?'Partition':type==='both'?'Mixte':'Portées')+'</span>'+icon('down',15)
 $('layout').classList.toggle('set',type!=='roll')
 $('keysize').setAttribute('aria-pressed',$("keys").clientWidth<530?(s.pref.phoneKeys??true):!!s.pref.big)
 if(view){view.resize();staff.resize()}
}
on('layout',()=>{
 let extra=''
 if(s.song.source)extra='<a class="source" target="_blank" rel="noopener noreferrer" href="'+s.song.source+'">'+icon('paper')+'Voir la partition source</a>'+(s.song.ref?'<a class="source" href="'+s.song.ref+'" target="_blank" rel="noopener noreferrer">'+icon('music')+'Voir la grille de référence</a>':'')+'<small class="tip">Accompagnement pédagogique. L’édition complète peut être payante.</small>'
 if(s.song.pages)extra=row('pageView','paper','Voir le document original')
 if(!showPop('layout',row('showRoll','fall','Notes défilantes','Suivre les couleurs sur le clavier.',s.pref.layout==='roll')+row('showSheet','score','Partition','Deux portées synchronisées.',s.pref.layout==='score')+row('showBoth','layers','Mixte','Voir les portées et les notes défiler.',s.pref.layout==='both')+extra))return
 pop.insertAdjacentHTML('beforeend','<div class="readPrefs"><label class="between">Espacement <b id="percent"></b></label><input id="spacing" aria-label="Espacement des notes" type="range" min="75" max="220" step="5"><label class="setting">Noms sous les portées<input type="checkbox" id="solfege"></label><small>Glisse le doigt sur la portée pour te déplacer. Touche une note pour écouter le passage à cet endroit.</small></div>')
 const readSettings=()=>{
  s.pref.spacing=+$('spacing').value/100
  s.pref.solfege=$('solfege').checked
  $('percent').textContent=$('spacing').value+' %';pct($('spacing'));storePref();staff.draw()
 }
 $('spacing').value=s.pref.spacing*100;$('solfege').checked=s.pref.solfege
 $('spacing').oninput=$('solfege').onchange=()=>{if(s.pref.layout==='roll'){s.pref.layout='both';displayMode()}readSettings()}
 readSettings();pop.style.top=Math.max(8,Math.min(parseFloat(pop.style.top),innerHeight-pop.offsetHeight-9))+'px'
 if($('pageView'))on('pageView',()=>pagesPanel(s.song))
 for(const [id,value] of [['showRoll','roll'],['showSheet','score'],['showBoth','both']])on(id,()=>{s.pref.layout=value;storePref();displayMode();closePop()})
})
on('keysize',()=>{const k=$("keys").clientWidth<530?"phoneKeys":"big";s.pref[k]=!(s.pref[k]??(k==="phoneKeys"));storePref();displayMode();toast(s.pref[k]?'Touches agrandies · Le clavier suit la musique.':'Clavier étendu',1400)})
on('speed',()=>{
 if(!showPop('speed','<div class="popbody"><div class="between"><b>Vitesse</b><strong id="rate"></strong></div><input id="tempo" type="range" min="25" max="200" step="5" aria-label="Vitesse en pourcentage"><div class="speedrow">'+[.5,.75,1,1.25,1.5].map(x=>'<button data-rate="'+x+'">'+fmt(x).replace('.',',')+'×</button>').join('')+'</div><small id="bpm"></small><label class="setting">Tempo adaptatif<input type="checkbox" id="adaptive"></label><small>Mode guidé · Une erreur retire 10 points de vitesse. Six étapes réussies en rendent 5, jusqu’à ta cible.</small><b id="actual"></b></div>'))return
 const actual=()=>$('actual').textContent='Vitesse actuelle · '+Math.round(100*tempoNow())+' %'
 $('adaptive').checked=!!s.pref.autoTempo
 $('adaptive').onchange=e=>{s.pref.autoTempo=e.target.checked;coach.reset();controls();actual();storePref()}
 const set=x=>{
  if(x!==s.pref.speed)coach.reset()
  s.pref.speed=x;actual();$('tempo').value=x*100;pct($('tempo'))
  for(const b of pop.querySelectorAll('[data-rate]'))b.classList.toggle('active',+b.dataset.rate===x)
  $('rate').textContent=Math.round(x*100)+' %';$('bpm').textContent=Math.round(x*s.song.bpm)+' BPM · Tempo initial de '+s.song.bpm+' BPM'
  controls();status();storePref()
 }
 $('tempo').oninput=e=>set(e.target.value/100)
 for(const b of pop.querySelectorAll('[data-rate]'))b.onclick=()=>set(+b.dataset.rate)
 set(s.pref.speed)
})
on('sound',()=>{
 if(!showPop('sound','<div class="popbody"><div class="between"><b>Volume du piano</b><strong id="voltext"></strong></div><input type="range" min="0" max="100" step="1" id="vol" aria-label="Volume du piano"></div>'))return
 $('vol').value=s.pref.volume*100
 $('vol').oninput=()=>{s.pref.volume=$('vol').value/100;piano.setVolume(s.pref.volume);pct($('vol'));$('voltext').textContent=$('vol').value+' %';controls();status();storePref()}
 $('vol').onchange=()=>{unlock();piano.sound(60,'sample',.3)}
 $('vol').oninput()
})

function editions(){
 const ext=(url,content,cl='source')=>'<a class="'+cl+'" target="_blank" rel="noopener noreferrer" href="'+escape(url)+'">'+content+'<span aria-hidden="true">↗</span></a>'
 const banks=[
  ['OKTAV · R&B','https://www.oktav.com/fr/lm/s/r-b/184'],
  ['OKTAV · Pop','https://www.oktav.com/fr/lm/s/pop/164'],
  ['Noviscore · Variété internationale','https://www.noviscore.fr/partition-piano/variete-internationale/']
 ]
 const songs=hits.map(t=>'<div class="edition"><button data-study="'+t.id+'">'+cover(t)+'<span class="cardtxt"><b class="ellipsis">'+escape(t.name)+'</b><small class="ellipsis">'+escape(t.artist)+'</small></span>'+icon('play',18)+'</button><div>'+ext(t.source,'Partition')+(t.ref?ext(t.ref,'Grille'):'')+'</div></div>').join('')
 panel('Banques de partitions','<div class="banks">'+banks.map(([label,link])=>ext(link,icon('score',19)+label)).join('')+'</div><p class="footnote">Ces catalogues s’ouvrent chez les éditeurs. Certaines partitions sont payantes. Si tu as déjà le fichier, importe-le pour jouer ta version.</p><div class="buttons"><button class="pill" id="toLibrary">Bibliothèque</button><button class="pill primary" id="toImport">'+icon('upload')+'Importer</button></div><h3>Les titres du studio</h3><p class="footnote">Touche le titre pour travailler l’accompagnement simplifié. Les liens donnent accès à la partition de référence et au détail des accords lorsqu’il est disponible.</p><div class="editions">'+songs+'</div>',true,'songs')
 on('toImport',()=>importUI())
 on('toLibrary',()=>library('Titres connus'))
 for(const b of dialog.querySelectorAll('[data-study]'))b.onclick=()=>{
  const t=hits.find(x=>x.id===b.dataset.study)
  dialog.close();s.guided=true;s.pref.layout='both';storePref();selectSong(t);unlock()
 }
}


function library(filter='Tous'){
 let genre=filter,query='',level=0
 const gs=['Tous','Titres connus','Favoris','Mes imports','Pop','R&B','Gospel','Latino',...styles.filter(v=>!['Pop','R&B','Gospel','Latino'].includes(v))]
 panel('Bibliothèque <small id="catalogCount" class="count">'+all().length+' morceaux</small>',
 '<div class="searchbar"><label class="search">'+icon('search')+'<input type="search" id="query" placeholder="Rechercher" aria-label="Titre, artiste ou style" autocomplete="off"></label><select aria-label="Niveau" id="level"><option value="0">Tous niveaux</option>'+levels.slice(1).map((l,i)=>'<option value="'+(i+1)+'">'+l+'</option>').join('')+'</select></div><div class="catalogTools"><button id="onlyNew" aria-pressed="false">Nouveautés · '+all().filter(t=>t.fresh).length+'</button><select id="sortSongs" aria-label="Trier les morceaux"><option value="">Tri suggéré</option><option value="bpm">Tempo croissant</option><option value="duration">Plus courts</option><option value="level">Plus faciles</option><option value="name">Titre A–Z</option></select></div><div class="genres">'+gs.map(g=>'<button data-genre="'+g+'">'+g+'</button>').join('')+'<button id="banks">'+icon('score',16)+'Partitions</button></div><div class="cards" id="cards"></div>',true,'songs')
 on('banks',editions)
 let fresh=false
 on('onlyNew',()=>{fresh=!fresh;update()})
 $('sortSongs').onchange=update
 function update(){
  const list=chooseSongs(all(),{genre,level,query,fresh,order:$('sortSongs').value,favs})
  $('catalogCount').textContent=list.length+(list.length===1?' morceau':' morceaux')
  $('onlyNew').setAttribute('aria-pressed',fresh)
  for(const b of dialog.querySelectorAll('[data-genre]'))b.classList.toggle('active',b.dataset.genre===genre)
  $('cards').innerHTML=list.map(t=>'<div class="card '+(t.id===s.song.id?'current':'')+'"><button class="choose" data-pick="'+t.id+'">'+cover(t)+'<span class="cardtxt"><b class="ellipsis">'+escape(t.name)+'</b><small class="ellipsis">'+escape(t.artist)+(t.fresh?' · '+escape(t.genre):'')+'</small><small>'+(t.study?'Accompagnement':t.custom?t.format==='scan'?'Scan':t.format||'Import':levels[t.level])+' · '+t.bpm+' BPM · '+time(t.duration)+'</small></span></button>'+(t.custom?'<button class="square" title="Modifier la partition" aria-label="Modifier la partition" data-edit="'+t.id+'">'+icon('edit')+'</button>':'')+'<button class="square fav '+(favs.has(t.id)?'liked':'')+'" data-fav="'+t.id+'" aria-label="Favori" aria-pressed="'+favs.has(t.id)+'">'+icon('heart')+'</button></div>').join('')||'<div class="empty"><p>'+(genre==='Favoris'?'Touche le cœur d’un morceau pour le retrouver ici.':genre==='Mes imports'?'Ajoute une partition, un PDF, une photo ou un fichier audio.':'Aucun morceau pour cette recherche.')+'</p>'+(genre==='Mes imports'?'<button class="pill primary" id="addfile">Importer un fichier</button>':'')+'</div>'
  if($('addfile'))on('addfile',()=>importUI())
  for(const b of $('cards').querySelectorAll('[data-pick]'))b.onclick=()=>{
   const t=list.find(t=>t.id===b.dataset.pick);dialog.close();selectSong(t);unlock()
   if(!s.guided)start();else if(mic)micReady=true
  }
  for(const b of $('cards').querySelectorAll('[data-fav]'))b.onclick=()=>{
   const id=b.dataset.fav
   favs.has(id)?favs.delete(id):favs.add(id);save('favs',[...favs])
   if(genre==='Favoris')update()
   else {b.classList.toggle('liked',favs.has(id));b.setAttribute('aria-pressed',favs.has(id))}
  }
  for(const b of $('cards').querySelectorAll('[data-edit]'))b.onclick=()=>editor(structuredClone(list.find(t=>t.id===b.dataset.edit)))
 }
 $('query').oninput=e=>{query=e.target.value;update()}
 $('level').onchange=e=>{level=+e.target.value;update()}
 for(const b of dialog.querySelectorAll('[data-genre]'))b.onclick=()=>{genre=b.dataset.genre;if(['Tous','Mes imports','Favoris'].includes(genre))fresh=false;update()}
 update()
}
on('track',()=>library());on('songs',()=>library());on('studio',()=>{toast('Joue sur le clavier ou active le micro pour utiliser ton piano.')})
on('history',()=>{
 const list=all().filter(t=>stats[t.id]).sort((a,b)=>stats[b.id].date-stats[a.id].date)
 const total=k=>list.reduce((v,t)=>v+stats[t.id][k],0),n=total('ok'),m=total('miss')
 const trouble=hotspots(stats,list)
 const intro='<button id="tutor" class="coachCard">'+icon('guided',25)+'<span><b>Mon professeur</b><small>Conseils et séance du jour · '+escape(s.song.name)+'</small></span>'+icon('play',16)+'</button><div class="route"><strong>Mon parcours · '+route.filter(r=>passed[r.key]).length+' / '+route.length+'</strong><p>Des premières mélodies aux accords R&amp;B, à ton rythme.</p><button class="pill primary" id="journey">Voir les étapes</button></div>'
 const review=trouble.length?'<h3>Passages à retravailler</h3>'+trouble.map(({song,time:t,count},i)=>'<button class="recent" data-review="'+i+'">'+cover(song)+'<span class="cardtxt"><b class="ellipsis">'+escape(song.name)+'</b><small>'+time(t)+' · '+count+' erreur'+(count>1?'s':'')+' · Rejouer en boucle</small></span>'+icon('loop',18)+'</button>').join(''):''
 panel('Progression',intro+'<div class="metrics"><div><strong>'+n+'</strong>Notes justes</div><div><strong>'+(n+m?Math.round(100*n/(n+m))+' %':'–')+'</strong>Précision</div><div><strong>'+total('done')+'</strong>Finis</div></div>'+review+'<h3>Derniers morceaux joués</h3>'+(list.map(t=>{
  const a=stats[t.id]
  return '<button class="recent" data-resume="'+t.id+'">'+cover(t)+'<span class="cardtxt"><b class="ellipsis">'+escape(t.name)+'</b><small>'+a.ok+(a.ok===1?' note juste · ':' notes justes · ')+Math.round(100*a.ok/(a.ok+a.miss))+' %</small></span><i>'+icon('play',18)+'</i></button>'
 }).join('')||'<p class="muted">Joue un morceau en mode guidé pour suivre tes progrès ici.</p>')+'<p class="footnote">Ces résultats restent dans ce navigateur sur cet appareil.</p>',false,'history')
 on('tutor',tutor)
 on('journey',lessons)
 for(const b of dialog.querySelectorAll('[data-review]'))b.onclick=()=>{
  const item=trouble[+b.dataset.review]
  dialog.close();s.guided=true;selectSong(item.song)
  const groups=s.lesson.groups
  const idx=groups.reduce((best,g,i)=>Math.abs(g.t-item.time)<Math.abs(groups[best].t-item.time)?i:best,0)
  const a=Math.max(0,idx-3),bEnd=Math.min(groups.length-1,idx+4)
  s.snippet={a,b:bEnd,start:groups[a].t,last:groups[bEnd].t,end:(groups[bEnd+1]?.t??s.song.duration)-.0001}
  s.loop=true;seek(s.snippet.start);controls();unlock();toast('Passage en boucle · Touche ↻ pour désactiver',2600)
 }
 for(const b of dialog.querySelectorAll('[data-resume]'))b.onclick=()=>{
  const t=list.find(t=>t.id===b.dataset.resume);dialog.close();s.guided=true;selectSong(t,summary(t.id).step);unlock()
 }
})
function applyScene(){
 document.body.dataset.scene=s.pref.scene
 if(view){view.makeGrid();view.draw()}
}
function mobileSettings(){
 panel('Mon appareil',`<section class="route"><strong>Installer sur iPhone</strong><p>Ouvre Piano Nova dans Safari. Touche Partager, puis Sur l’écran d’accueil et Ajouter. Lance ensuite l’application avec cette icône avant de préparer le mode hors connexion.</p><p>Si tu as déjà joué dans Safari, exporte ta progression ici avant de changer d’application.</p></section>
 <section class="route"><strong>Hors connexion</strong><p>Sur ton appareil personnel, télécharge le studio, les 213 morceaux et les sons du piano (environ 6 Mo). Les liens externes nécessitent Internet. La copie locale reste sur cet appareil.</p>
 <button class="pill primary" id="downloadStudio">Préparer hors connexion</button><p role="status" id="offlineInfo">Vérification…</p></section>
 <section class="route"><strong>Ma progression</strong><p>Statistiques, favoris, parcours et objectif quotidien. Les partitions personnelles et leurs fichiers audio restent sur cet appareil.</p>
 <div class="scanModes"><button id="backupExport">Exporter</button><button id="backupOpen">Restaurer</button></div><input type="file" id="backupFile" accept=".json,application/json" hidden>
 <p id="backupInfo" role="status"></p><button id="mergeProgress" class="pill primary" hidden>Confirmer la fusion</button></section>`)
 const status=$('offlineInfo'),btn=$('downloadStudio')
 async function check(worker){
  if(!worker)return false
  return new Promise(resolve=>{
   const channel=new MessageChannel()
   const stop=setTimeout(()=>resolve(false),4000)
   channel.port1.onmessage=e=>{clearTimeout(stop);resolve(e.data===true)}
   worker.postMessage('check',[channel.port2])
  })
 }
 async function refresh(start){
  btn.disabled=true
  try{
   if(!navigator.serviceWorker||!window.caches)throw Error()
   let reg=await navigator.serviceWorker.getRegistration('./')
   if(start){
    status.textContent='Téléchargement en cours… Garde cette fenêtre ouverte.'
    reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
    if(reg.active&&!reg.installing)await reg.update()
    const worker=reg.installing||reg.waiting
    if(worker)await new Promise((resolve,reject)=>{
     const timer=setTimeout(reject,90000)
     const changed=()=>{
      if(['activated','redundant'].includes(worker.state)){
       clearTimeout(timer);worker.state==='activated'?resolve():reject()
      }
     }
     worker.onstatechange=changed;changed()
    })
   }
   const ready=await check(reg?.active)
   status.textContent=ready?'Copie locale vérifiée. Tu peux tester le mode avion.':start?'Copie incomplète. Reconnecte-toi puis réessaie.':'Aucune copie vérifiée sur cet appareil.'
   if(ready)btn.textContent='Actualiser la copie'
  }catch{status.textContent='Mode hors connexion indisponible. Vérifie la connexion et le stockage dans Safari.'}
  finally{btn.disabled=false}
 }
 btn.onclick=()=>refresh(true);refresh(false)
 const snapshot=()=>({format:'PianoNova/1',stats,favs:[...favs],passed,routine})
 const msg=$('backupInfo'),file=$('backupFile'),merge=$('mergeProgress')
 on('backupExport',()=>{
  try{
   const json=JSON.stringify(validate(snapshot()))
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
   a.download='Piano-Nova-'+today()+'.json';document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   msg.textContent='Conserve le fichier JSON dans Fichiers.'
  }catch(e){msg.textContent=e.message}
 })
 on('backupOpen',()=>{file.value='';file.click()})
 file.onchange=async()=>{
  merge.hidden=true
  try{
   const f=file.files[0];if(!f)return
   if(f.size>10000000)throw Error('Fichier trop volumineux.')
   const input=validate(JSON.parse(await f.text()))
   msg.textContent=Object.keys(input.stats).length+' morceaux suivis et '+input.favs.length+' favoris. La fusion garde le bilan le plus récent de chaque morceau et réunit les favoris et étapes validées.'
   merge.hidden=false
   merge.onclick=()=>{
    try{
     const result=combine(snapshot(),input)
     storeBackup(localStorage,result)
     Object.assign(stats,result.stats);Object.assign(passed,result.passed)
     for(const id of result.favs)favs.add(id)
     routine=daily(result.routine,today())
     merge.hidden=true;msg.textContent='Progression restaurée sur cet appareil.'
    }catch(e){msg.textContent=e.message}
   }
  }catch{msg.textContent='Impossible de lire ce fichier. Choisis une sauvegarde JSON de Piano Nova.'}
 }
}

let tuneFrame=null
$('guide16').innerHTML=[0,1].map(h=>'<div class="hand16 h'+h+'">'+palm(!h)+'<div><small>'+(h?'Droite':'Gauche')+'</small><b></b></div></div>').join('')+'<button id="hide16" aria-label="Masquer les mains">×</button>'
on('hide16',()=>setHands(false))
function setHands(value){
 s.pref.showHands=value;storePref();displayMode();paint()
}
function drawHands(notes){
 if(!s.pref.showHands)return
 for(const h of [0,1]){
  const el=document.querySelector('.hand16.h'+h)
  const ns=notes.filter(n=>n.h===h)
  const active=ns.map(n=>s.lesson.fingers.get(n))
  for(const finger of el.querySelectorAll('[data-num]'))finger.classList.toggle('down',active.includes(+finger.dataset.num))
  el.querySelector('b').textContent=ns.map(n=>note(n.p,n.flat)).join(' · ')||'—'
  el.classList.toggle('rest',!ns.length)
 }
}
function home16(){
 const minute=Math.floor(daily(routine,today()).seconds/60)
 const picks=['R&B','Latino','Gospel'].map(g=>all().find(t=>t.genre===g&&t.fresh&&t.id!==s.song.id&&!stats[t.id])||all().find(t=>t.genre===g))
 panel('Accueil',`<section class="hero16"><div><small>TA SÉANCE · ${minute} / ${routine.minutes} MIN</small><h2>${escape(s.song.name)}</h2><p>${escape(s.song.artist)} · ${time(s.lesson.t)} / ${time(s.song.duration)}</p><button id="resume16" class="pill primary">${icon('play',16)} Reprendre</button></div>${cover(s.song)}</section>
 <div class="shortcuts home16">${row('teacher16','guided','Ma séance','Coach personnel')}${row('show16','hand','Mains animées',s.pref.showHands?'Masquer le guide':'Afficher le guide')}${row('file16','upload','Importer','Audio ou partition')}${row('sound16','mic','Mon piano','Micro et calibrage')}</div>
 <h3>À découvrir</h3>${picks.map((t,i)=>'<button class="recent" id="pick16'+i+'">'+cover(t)+'<span class="cardtxt"><b class="ellipsis">'+escape(t.name)+'</b><small>'+escape(t.artist)+' · '+t.genre+'</small></span>'+icon('play',18)+'</button>').join('')}`,false,'home16')
 on('resume16',()=>{dialog.close();start()})
 on('teacher16',tutor);on('file16',()=>importUI());on('sound16',()=>inputUI())
 on('show16',()=>{dialog.close();setHands(!s.pref.showHands)})
 picks.forEach((t,i)=>on('pick16'+i,()=>{dialog.close();s.guided=true;selectSong(t);unlock()}))
}
on('home16',home16);on('learn16',lessons)
function calibrateKeys(){
 if(!mic)return
 if(mic.room||quiet){$('tune16').textContent='Attends la fin du calibrage puis réessaie';return}
 const device=mic,values=[]
 panel('Accorder la détection','<div class="route"><strong id="ask16"></strong><progress max="5" value="0" id="steps16"></progress><p>Joue une touche à la fois, sans pédale, en commençant par le do central. Relâche chaque touche avant la suivante.</p><p role="status" id="heard16"></p><button class="pill" id="return16">Retour au micro</button></div>')
 on('return16',()=>inputUI())
 const prompt=()=>$('ask16').textContent='Joue '+note(targets[values.length])+' · '+(values.length+1)+' / 5'
 prompt()
 let last=-Infinity
 tuneFrame=data=>{
  if(!data.hit||device!==mic||performance.now()-last<300)return
  const p=targets[values.length]
  if(data.p!==p||data.confidence<.82){$('heard16').textContent='Entendu '+note(data.p)+' · Rejoue '+note(p);return}
  last=performance.now()
  values.push(data.cents+(s.pref.tuning||0));$('steps16').value=values.length
  $('heard16').textContent=note(p)+' ✓'
  if(values.length<5){prompt();return}
  tuneFrame=null
  const offset=tuning(values)
  $('ask16').textContent=offset===null?'Mesures trop dispersées':'Calibration terminée'
  $('heard16').textContent=offset===null?'Réglage précédent conservé. Réessaie dans une pièce calme.':'Correction du diapason · '+offset+' cents. Réglage enregistré sur cet appareil.'
  if(offset!==null){s.pref.tuning=offset;device.tune(offset);storePref()}
 }
 modalCleanup=()=>{tuneFrame=null}
}

function options(){
 const toggle=(key,txt)=>'<label class="setting">'+txt+'<input type="checkbox" data-pref="'+key+'" '+(s.pref[key]?'checked':'')+'></label>'
 panel('Réglages et aide <small class="count">Nova 17.0</small>','<label class="setting">Langue<select id="locale17"><option value="fr">Français</option><option value="en">English</option></select></label><button id="deviceSettings" class="coachCard"><span><b>Mon appareil</b><small>Installation · Hors connexion · Sauvegarde</small></span></button><section class="scenes"><strong>Ambiance du piano</strong><div><button data-theme="nova">Aurore</button><button data-theme="neon">Néon</button><button data-theme="classic">Acajou</button></div><button class="pill" id="immersive">'+icon('expand',18)+'Mode immersif</button></section><div class="settings">'+toggle('showHands','Mains animées')+toggle('sparkles','Étincelles sur les notes justes')+toggle('letters','Notation anglaise (C, D, E)')+toggle('names','Noms sur les touches')+toggle('guide','Éclairer les touches à jouer')+toggle('fingers','Doigté suggéré sur le clavier')+toggle('kb','Raccourcis du clavier AZERTY')+'<label class="setting">Notes à l’écran<select id="zoom"><option value="0.72">Moins</option><option value="1">Standard</option><option value="1.45">Plus</option></select></label></div><details open><summary>Comment jouer ?</summary><p>Les numéros indiquent un doigté possible pour chaque main. 1 = pouce, 2 = index, 3 = majeur, 4 = annulaire, 5 = auriculaire. Adapte le geste à ta main sans forcer.</p><p>En mode guidé, joue la note qui rejoint la ligne lumineuse. Le bleu correspond à la main gauche, l’orange à la droite. Touche le nom d’une main pour l’isoler. En cas d’erreur, la touche passe au rouge et le studio indique la note attendue. Si le micro hésite sur un accord, joue les notes une par une. Le clavier tactile et le MIDI acceptent aussi les notes simultanées.</p><p>Pour écouter le morceau, choisis « Écoute » dans le menu du mode. Fais glisser la grille verticalement pour revenir sur un passage. Avec la répétition, place A sur la première note et B sur la dernière du passage à travailler.</p><p>Sur ordinateur, utilise A Z E R T Y U I pour les touches blanches et les chiffres pour les touches noires. La rangée du bas joue l’octave inférieure. Les flèches haut et bas changent d’octave. Espace lance ou met en pause.</p></details><details><summary>À propos des morceaux</summary><p>Les thèmes classiques et traditionnels sont des extraits arrangés pour l’étude. Les titres connus sont des accompagnements pédagogiques réarrangés pour travailler les grilles d’accords. Pour accéder aux éditions de référence, ouvre la Bibliothèque puis touche « Partitions ». Certaines éditions sont payantes. Les autres morceaux sont composés pour Piano Nova. Le Canon est transposé en do majeur.</p><p>Son de piano issu de TimGM6mb, Tim Brechbill et David Bolton. <a href="media/TimGM6mb.txt" target="_blank">Crédits</a> · <a href="media/GPL-2.txt" target="_blank">Licence</a></p></details>')
 $('locale17').value=lang;$('locale17').onchange=e=>changeLanguage(e.target.value)
 on('deviceSettings',mobileSettings)
 const themes=dialog.querySelectorAll('[data-theme]')
 const mark=()=>themes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===s.pref.scene))
 mark()
 for(const b of themes)b.onclick=()=>{s.pref.scene=b.dataset.theme;mark();storePref();applyScene()}
 on('immersive',()=>{dialog.close();full()})
 $('zoom').value=s.pref.zoom
 $('zoom').onchange=e=>{s.pref.zoom=+e.target.value;storePref();paint()}
 for(const el of dialog.querySelectorAll('[data-pref]'))el.onchange=()=>{s.pref[el.dataset.pref]=el.checked;storePref();displayMode();view.layout(true);paint()}
}
on('options',options)

function disconnect(){
 clearTimeout(pendingWrong);lastInput.clear();lastNotes=[]
 requestNumber++
 if(mic){mic.stop();mic.stream.getTracks().forEach(t=>t.stop());mic=null}
 if(midi){midi.onstatechange=null;for(const dev of midi.inputs.values())dev.onmidimessage=null;midi=null}
 source='touch';latestMic=null;controls();$('micstate').hidden=true
}
function sensitivity(){return .018*Math.pow(.035,s.pref.sensitivity/100)}
let diagnosticAt=0,delays=[]
let pendingWrong,quiet=null,lastInput=new Map(),lastNotes=[]
function calibrate(){
 if(!mic||quiet)return
 quiet=[]
 const m=mic,b=$('calibrate')
 b.disabled=true;b.textContent='Garde le silence pendant 2 s…'
 setTimeout(()=>{
  const levels=quiet;quiet=null
  if(!b.isConnected||m!==mic)return
  b.disabled=false
  if(levels.length<5){b.textContent='Signal absent · Relancer le test';return}
  levels.sort((a,b)=>a-b)
  const noise=levels[Math.floor(levels.length*.85)]
  const floor=clamp(noise*3,.00095,.017)
  $('sens').value=Math.round(100*Math.log(floor/.018)/Math.log(.035))
  $('sens').oninput()
  b.textContent=noise>.005?'Pièce bruyante · Réessayer':'Micro réglé · Refaire le test'
 },2000)
}
function micFrame(data){
 if(tuneFrame){tuneFrame(data);return}
 if(!mic)return
 if(mic.room){mic.room.push(data.rms);return}
 if(quiet)quiet.push(data.rms)
 if(!micReady&&!dialog.open){if($('micname').textContent!=='Pause')$('micname').textContent='Pause';return}
 const {rms,p,hit}=data,arrivals=s.pref.multi&&data.arrivals||[],now=performance.now()
 if(hit&&Number.isFinite(data.attackMs)){
  delays.push(data.attackMs)
  if(delays.length>15)delays.shift()
 }
 if(dialog.open&&$('signalInfo')&&(hit||now-diagnosticAt>120)){
  diagnosticAt=now
  const sorted=delays.slice().sort((a,b)=>a-b)
  $('reaction').textContent=sorted.length?Math.round(sorted[Math.floor(sorted.length/2)])+' ms':'—'
  $('signalInfo').textContent=rms>.65?'Signal très fort · Éloigne le téléphone':rms<(mic.floor??sensitivity())?'Sous le seuil':'Signal audible'
  $('volumeDb').textContent=Math.round(20*Math.log10(Math.max(.00001,rms)))+' dBFS'
 }
 const level=clamp(Math.sqrt(rms)*3,0,1)
 $('micstate').style.setProperty('--in',level)
 if($('meters'))$('meters').value=level
 const armed=micReady&&s.guided&&!dialog.open&&now>ignoreUntil
 const L=s.lesson,group=L.group
 const show=items=>{
  latestMic={at:now}
  const msg=items.map(k=>note(k)).join(' · ')
  $('micname').textContent=msg
  if($('heard'))$('heard').textContent=msg
 }
 if(hit||arrivals.length){
  const found=hit?[p]:arrivals.filter(k=>![12,19,24].some(d=>now-(lastInput.get(k-d)?.at??-999)<390))
  if(found.length)show(found)
 }else if(!latestMic||now-latestMic.at>490){
  const txt=micReady?'Écoute':'Pause';if($('micname').textContent!==txt)$('micname').textContent=txt
  if($('heard'))$('heard').textContent=rms<.0005?'Silence':'…'
 }
 if(!armed||!group)return
 const play=(key,kind)=>{
  clearTimeout(pendingWrong)
  lastInput.set(key,{at:now,kind})
  lastNotes=lastNotes.filter(x=>now-x.time<145&&x.p!==key)
  lastNotes.push({p:key,time:now})
  press(key,'mic',.8,true)
  show(lastNotes.slice(-3).map(x=>x.p))
 }
 const due=L.due.map(n=>n.p)
 const matched=[]
 for(const k of arrivals){
  if(!s.pref.multi||!due.includes(k))continue
  if(!acceptArrival(k,lastInput.get(k),now,data))continue
  if([12,19,24].some(d=>now-(lastInput.get(k-d)?.at??-999)<390))continue
  matched.push(k)
 }
 if(hit&&due.includes(p)){
  const prev=lastInput.get(p)
  if(!prev||data.restrike||now-prev.at>(prev.kind==='pitch'?48:320))play(p,'pitch')
 }
 for(const k of matched)if(L.group===group&&L.due.some(n=>n.p===k))play(k,'spectrum')
 if(hit&&!due.includes(p)&&!L.found.has(p)&&!matched.length&&L.group===group){
  if(now-(lastInput.get(p)?.at??-999)<350&&!data.restrike)return
  clearTimeout(pendingWrong)
  pendingWrong=setTimeout(()=>{
   if(s.lesson===L&&L.group===group&&micReady&&mic&&s.guided&&!dialog.open&&!L.found.has(p)&&performance.now()>ignoreUntil)press(p,'mic',.8,true)
  },s.pref.multi&&group.notes.length>1?135:s.pref.multi?(data.confidence>.94?48:78):0)
 }
}
let ignoreUntil=0
async function connectMic(){
 disconnect()
 const req=requestNumber
 if(!navigator.mediaDevices?.getUserMedia){inputUI('Ouvre le lien dans Safari ou Chrome et autorise le microphone pour ce site.');return}
 let stream
 try{
  unlock()
  const ctx=piano.ctx
  stream=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false,channelCount:1,latency:{ideal:.01}},video:false})
  if(ctx.state!=='running')await ctx.resume()
  const audio=await listen(ctx,stream,sensitivity(),micFrame)
  if(req!==requestNumber||!dialog.open||document.hidden){audio.stop();stream.getTracks().forEach(t=>t.stop());return}
  delays=[];mic={stream,...audio};mic.tune(s.pref.tuning||0)
  const track=stream.getAudioTracks()[0]
  track.onmute=()=>{if(req===requestNumber)toast('Micro interrompu. Vérifie que le piano est audible.')}
  track.onunmute=()=>{if(req===requestNumber)ctx.resume().catch(()=>{})}
  stream.getAudioTracks()[0].onended=()=>{if(req===requestNumber){disconnect();toast('Micro déconnecté.')}}
  $('micstate').hidden=false
  source='mic';micReady=true;s.guided=true;s.metro=false;controls();paint();dialog.close()
  if(s.pref.autoRoom!==false){
   const device=mic
   device.room=[]
   toast('Réglage du micro · Une seconde de silence',1100)
   setTimeout(()=>{
    if(mic!==device||!device.room)return
    const floor=roomFloor(device.room)
    device.room=null
    if(!floor){toast('Bruit variable · Sensibilité conservée',1800);return}
    device.set(floor)
    device.floor=floor
    toast('Micro prêt · Bruit ambiant mesuré',1500)
   },1200)
  }else toast('Micro actif',1400)
 }catch(err){
  stream?.getTracks().forEach(t=>t.stop())
  if(req===requestNumber&&dialog.open){disconnect();inputUI(err.name==='NotAllowedError'?'Accès refusé. Autorise le micro dans les réglages du site et ouvre ce lien directement dans Safari ou Chrome.':'Micro indisponible. Ferme les autres applications audio et réessaie.')}
 }
}
async function connectMidi(){
 disconnect();const req=requestNumber
 if(!navigator.requestMIDIAccess){inputUI('Ce navigateur ne propose pas Web MIDI. Utilise le micro ou le clavier à l’écran.');return}
 try{
  const access=await navigator.requestMIDIAccess({sysex:false})
  if(req!==requestNumber||!dialog.open)return
  midi=access
  const bind=()=>{
   let qty=0
   for(const dev of midi.inputs.values())if(dev.state==='connected'){
    qty++
    dev.onmidimessage=({data})=>{
     const status=data[0]&240,p=data[1],v=data[2],id='m'+dev.id+'-'+p
     if(status===144&&v>0){press(p,id,v/127,true)}
     else if(status===128||status===144)release(p,id)
    }
   }
   return qty
  }
  if(!bind()){disconnect();inputUI('Aucun piano MIDI détecté. Branche ton instrument puis touche à nouveau « Clavier MIDI ».');return}
  midi.onstatechange=()=>{if(!bind()){disconnect();toast('Clavier MIDI déconnecté.')}}
  source='midi';s.guided=true;controls();seek(s.lesson.t);dialog.close();toast('Clavier MIDI connecté.')
 }catch{if(req===requestNumber&&dialog.open)inputUI('Accès MIDI indisponible ou refusé. Le clavier tactile reste actif.')}
}
function inputUI(error=''){
 panel('Comment joues-tu ?',row('touch','piano','Clavier à l’écran','Au toucher, à la souris ou avec le clavier de ton ordinateur.',source==='touch')+
 row('mic','mic','Microphone','Place ton téléphone près du piano. Joue sans pédale. Si un accord est incomplet, rejoue les notes manquantes séparément.',source==='mic')+
 (mic?'<button id="tune16" class="pill primary">Calibrer sur 5 notes</button><button id="resetTune" class="pill">Réinitialiser ('+(s.pref.tuning||0)+' cents)</button><div class="soundcheck"><strong id="signalInfo">Joue quelques notes</strong><div><span>Niveau <b id="volumeDb">—</b></span><span>Détection <b id="reaction">—</b></span></div><small>Délai médian entre une attaque nette et sa reconnaissance sur 15 notes au maximum. Hors capture et affichage.</small></div><div class="meters"><meter id="meters" min="0" max="1"></meter><b id="heard">…</b></div><button id="calibrate" class="pill">Calibrer le micro au silence</button>':'')+
 '<label class="setting">Calibrage à la connexion<input type="checkbox" id="autoRoom"></label>'+
 '<label class="setting">Détection des accords <input id="multi" type="checkbox"></label>'+
 '<div class="sens"><label class="between" for="sens">Sensibilité du micro <b id="sense"></b></label><input id="sens" type="range" min="0" max="100" step="1"><small>Monte la sensibilité pour les notes douces. Baisse-la si le bruit ambiant déclenche des notes.</small></div>'+
 row('midi','keyboard','Clavier MIDI','Branche ton piano pour détecter les notes et les accords.',source==='midi')+
 (error?'<p class="error">'+error+'</p>':'')+'<p class="footnote">Le micro est analysé sur ton appareil. Rien n’est enregistré. Choisis « Clavier à l’écran » pour le couper.</p>')
 modalCleanup=()=>{if(source==='touch')requestNumber++}
 $('multi').checked=s.pref.multi
 $('multi').onchange=()=>{s.pref.multi=$('multi').checked;storePref()}
 if($('tune16')){
  on('tune16',calibrateKeys)
  on('resetTune',()=>{s.pref.tuning=0;mic?.tune(0);storePref();inputUI()})
 }
 if($('calibrate'))on('calibrate',calibrate)
 $('autoRoom').checked=s.pref.autoRoom!==false
 $('autoRoom').onchange=e=>{s.pref.autoRoom=e.target.checked;storePref();if(mic&&!e.target.checked){mic.room=null;mic.floor=null;mic.set(sensitivity());$('sens').value=s.pref.sensitivity;pct($('sens'));$('sense').textContent=s.pref.sensitivity+' %'}}
 $('sens').value=mic?.floor?Math.round(100*Math.log(mic.floor/.018)/Math.log(.035)):s.pref.sensitivity
 $('sens').oninput=()=>{if(mic){mic.floor=null;mic.room=null} s.pref.sensitivity=+$('sens').value;pct($('sens'));$('sense').textContent=s.pref.sensitivity+' %';mic?.set(sensitivity());storePref()}
 pct($('sens'));$('sense').textContent=$('sens').value+' %'
 on('touch',()=>{disconnect();dialog.close();toast('Clavier à l’écran activé.')})
 on('mic',()=>{if(mic){micReady=true;dialog.close();return}$('mic').disabled=true;connectMic()})
 on('midi',()=>{if(midi){dialog.close();return}$('midi').disabled=true;connectMidi()})
}
on('input',()=>inputUI())
$('micstate').onclick=()=>inputUI()


// Store only the editable scores in IndexedDB. Decoded audio never leaves the tab.
import {readMidi,writeMidi} from './midi.js'
function dbAction(mode,action){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('piano-nova-local',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('scores',{keyPath:'id'})
  req.onerror=()=>reject(req.error);req.onblocked=reject
  req.onsuccess=()=>{
   const db=req.result
   const tx=db.transaction('scores',mode)
   const query=action(tx.objectStore('scores'))
   tx.oncomplete=()=>{resolve(query.result);db.close()}
   tx.onabort=tx.onerror=()=>{reject(tx.error);db.close()}
  }
 })
}
function importUI(msg=''){
 if(typeof msg!=='string')msg=''
 panel('Importer',`<div class="importgrid">
 <button class="pick" id="sheetpick">${icon('score',26)}<span><b>Partition numérique</b><small>MusicXML, XML, MXL ou MIDI</small></span>${icon('upload',18)}</button>
 <button class="pick" id="docpick">${icon('paper',26)}<span><b>PDF ou image</b><small>Détection assistée sur une partition imprimée</small></span>${icon('upload',18)}</button>
 <button class="pick" id="camerapick">${icon('camera',26)}<span><b>Photographier une partition</b><small>Cadre les portées bien à plat et sans ombre.</small></span>${icon('plus',18)}</button>
 <button class="pick" id="audiopick">${icon('music',26)}<span><b>Fichier audio</b><small>MP3, WAV, M4A… Transcription approximative</small></span>${icon('upload',18)}</button>
 </div><label class="setting">Analyse audio<select id="poly"><option value="0">Mélodie</option><option value="1">Piano et accords</option></select></label>
 <button id="drop" class="drop">${icon('upload',20)}Choisir un fichier ou le déposer ici</button>
 ${msg?'<p role="alert" class="error">'+escape(msg)+'</p>':''}
 <p class="footnote">Le traitement se fait sur ton appareil. Les partitions enregistrées restent dans « Mes imports ». Pour un résultat fidèle, privilégie MusicXML ou MIDI.</p>`)
 for(const n of document.querySelectorAll('nav button'))n.classList.toggle('selected',n.id==='mobileImport')
 const input=$('file'),accepts={sheetpick:'.musicxml,.xml,.mxl,.midi,.mid,application/xml,text/xml,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml,audio/midi',docpick:'.pdf,application/pdf,image/*',camerapick:'image/*',audiopick:'.mp3,.wav,.m4a,.flac,.ogg,.aac,.aif,.aiff,.opus,audio/*'}
 accepts.drop=accepts.sheetpick+','+accepts.docpick+','+accepts.audiopick
 for(const [id,accept] of Object.entries(accepts))on(id,()=>{
  input.value='';input.accept=accept
  if(id==='camerapick')input.setAttribute('capture','environment')
  else input.removeAttribute('capture')
  input.click()
 })
 $('panel').ondragover=e=>{if(!$('drop'))return;e.preventDefault();$('drop').classList.add('drag')}
 $('panel').ondragleave=()=>$('drop')?.classList.remove('drag')
 $('panel').ondrop=e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f&&$('drop'))processFile(f,!!+$('poly').value)}
}
function scoreUI(parsed,file){
 const {parts}=parsed
 const pianoPart=parts.findIndex(p=>/piano|klavier|pianoforte/i.test(p.name))
 const open=(i)=>{
  const data=arrangeScore(parsed,i)
  const name=parsed.name||file.name.replace(/\.[^.]*$/,'')
  const t=normalize({...data,id:'user-'+Date.now(),custom:true,genre:'Mes imports',artist:parsed.composer||'Partition MusicXML',format:'MusicXML',art:null,name:name.slice(0,100)})
  editor(t)
 }
 if(parts.length===1){open(0);return}
 panel('Choisir une partie','<h3>'+escape(parsed.name||file.name)+'</h3><div class="parts">'+parts.map((p,i)=>row('part'+i,'piano',escape(p.name),p.count+' notes',i===pianoPart)).join('')+row('partall','score','Toutes les parties','Superposer les instruments sur le piano')+'</div>')
 for(const [i] of parts.entries())on('part'+i,()=>{try{open(i)}catch(e){importUI(e.message)}})
 on('partall',()=>{try{open(-1)}catch(e){importUI(e.message)}})
}
function scanPanel(pages,file,settings={}){
 let current=settings.current||0,zoom=settings.zoom||1,mark=null
 const history=[]
 const urls=pages.map(p=>URL.createObjectURL(p.image))
 const paired=pages[0].staves.length>=2&&pages[0].staves.length%2===0
 panel('Vérifier la partition',`<div class="scanTools">
 <label>Portées<select id="stype"><option value="piano">Piano · Sol et Fa</option><option value="treble">Clé de sol</option><option value="bass">Clé de fa</option></select></label>
 <label>Armure<select id="keySig">${Array.from({length:15},(_,j)=>j-7).map(k=>'<option value="'+k+'" '+(k===0?'selected':'')+'>'+(k===0?'Aucune':Math.abs(k)+(k<0?' ♭':' ♯'))+'</option>').join('')}</select></label>
 <label>Tempo<input class="field" id="sbpm" type="number" inputmode="numeric" min="30" max="240" value="90"></label>
 <button id="zoomscan" class="pill" aria-label="Agrandir la partition">${icon('search',16)}<span>1×</span></button>
 </div><p class="scanInfo" id="scaninfo"></p>
 <div class="scanModes"><button id="staffGuide">+ Portée</button><button id="audition">Écouter</button><span id="guideHelp" role="status"></span></div>
 <div id="scanwrap"><div id="scanpage"><img alt="Page de la partition" id="scanimg"><canvas id="marks" aria-label="Toucher une note pour l’ajouter ou la retirer"></canvas></div></div>
 <div class="between pagenav"><button id="pageprev" class="square" aria-label="Page précédente">${icon('back')}</button><span id="pagenum"></span><button class="square" id="pagenext" aria-label="Page suivante">${icon('next')}</button><button class="pill" id="undo">Annuler le geste</button></div>
 <p class="footnote">Vérifie les points sur la page. Touche une tête de note pour l’ajouter ou la retirer. La hauteur et la durée sont estimées. Vérifie les dièses, bémols et le rythme à l’étape suivante.</p>
 <div class="buttons"><button class="pill" id="scanback">Retour</button><button class="pill primary" id="convert">Vérifier les notes</button></div>`,true)
 modalCleanup=()=>urls.forEach(u=>URL.revokeObjectURL(u))
 $('stype').value=settings.kind||(paired?'piano':'treble')
 $('keySig').value=settings.key||'0';$('sbpm').value=settings.bpm||90
 $('zoomscan').querySelector('span').textContent=zoom+'×'
 let listenOnly=false
 function resetGuide(){
  mark=null;listenOnly=false;$('guideHelp').textContent=''
  $('staffGuide').setAttribute('aria-pressed',false);$('audition').setAttribute('aria-pressed',false)
 }
 on('staffGuide',()=>{
  const active=mark!==null;resetGuide()
  if(!active){mark=-1;$('staffGuide').setAttribute('aria-pressed',true);$('guideHelp').textContent='Touche la ligne du haut de la portée manquante.'}
  update()
 })
 on('audition',()=>{
  const active=listenOnly;resetGuide();listenOnly=!active
  $('audition').setAttribute('aria-pressed',listenOnly)
  if(listenOnly)$('guideHelp').textContent='Touche un point pour entendre sa note.'
  update()
 })
 const canvas=$('marks')
 function update(){
  const p=pages[current],g=canvas.getContext('2d')
  if($('scanimg').src!==urls[current]){
   $('scanimg').src=urls[current];$('scanwrap').scrollTop=0;$('scanwrap').scrollLeft=0
  }
  $('scanpage').style.aspectRatio=p.w+'/'+p.h
  $('scanpage').style.width=(zoom*100)+'%'
  canvas.width=p.w;canvas.height=p.h
  const mode=$('stype').value
  if(mark!==null&&mark>=0){g.fillStyle='#ff427a';g.fillRect(0,mark-2,p.w,4)}
  for(const st of p.staves)if(st.manual){
   g.fillStyle='#008fbc88';for(const l of st.ls)g.fillRect(0,l.y-1,p.w,2)
  }
  for(const n of p.dots){
   const d=p.staves[n.staff]?.d||14
   g.beginPath();g.arc(n.x,n.y,Math.max(4,d*.69),0,2*Math.PI)
   g.fillStyle=(mode==='bass'||mode==='piano'&&n.staff%2===1)?'#2a91ffb8':'#ff8339be'
   g.fill();g.strokeStyle='#26284d';g.lineWidth=Math.max(1,p.w/1200);g.stroke()
  }
  $('scaninfo').textContent=(p.angle?'Page redressée · ':'')+(p.staves.length?p.staves.length+(p.staves.length===1?' portée · ':' portées · ')+p.dots.length+(p.dots.length===1?' note proposée':' notes proposées'):'Aucune portée nette. Utilise « + Portée » pour indiquer les lignes.')
  $('pagenum').textContent='Page '+(current+1)+' / '+pages.length
  $('pageprev').disabled=!current;$('pagenext').disabled=current===pages.length-1
  $('undo').disabled=!history.length
  $('convert').disabled=!pages.some(page=>page.dots.length)
 }
 canvas.onclick=e=>{
  const p=pages[current],r=canvas.getBoundingClientRect(),x=(turned()?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width)*p.w,y=(turned()?(r.right-e.clientX)/r.width:(e.clientY-r.top)/r.height)*p.h
  function snapshot(){history.push([current,p.dots.slice(),p.staves.slice()]);if(history.length>40)history.shift()}
  if(mark!==null){
   if(mark<0){mark=y;$('guideHelp').textContent='Touche maintenant la ligne du bas (5ᵉ).';update();return}
   try{
    const st=guide(mark,y,p.w)
    if(p.staves.some(a=>Math.abs(a.top-st.top)<Math.min(a.d,st.d)*2))throw Error('Cette portée est déjà repérée.')
    const raw=document.createElement('canvas');raw.width=p.w;raw.height=p.h
    const ctx=raw.getContext('2d');ctx.drawImage($('scanimg'),0,0,p.w,p.h)
    const rgba=ctx.getImageData(0,0,p.w,p.h).data,gray=new Uint8Array(p.w*p.h)
    for(let i=0;i<gray.length;i++)gray[i]=rgba[4*i+1]
    const detected=identify(balance(gray,p.w,p.h),p.w,p.h,[st]).dots
    snapshot();st.manual=true
    p.staves.push(st);p.staves.sort((a,b)=>a.top-b.top)
    const idx=p.staves.indexOf(st)
    p.dots=p.dots.map(n=>n.staff>=idx?{...n,staff:n.staff+1}:n).concat(detected.map(n=>({...n,staff:idx})))
    resetGuide();$('guideHelp').textContent=detected.length+' notes proposées · Vérifie les points.'
   }catch(err){resetGuide();$('guideHelp').textContent=err.message}
   update();return
  }
  const dist=n=>Math.hypot(n.x-x,n.y-y)
  const nearest=p.dots.reduce((a,n)=>!a||dist(n)<dist(a)?n:a,null)
  const near=nearest&&dist(nearest)<Math.max((p.staves[nearest.staff]?.d||16)*.76,Math.min(p.w/(turned()?r.height:r.width)*6,20))
  if(listenOnly){
   if(near){
    const [n]=musical([nearest],p.staves,$('stype').value,90,+$('keySig').value)
    unlock();piano.sound(n.p,'scanPreview',.6,n.v)
    $('guideHelp').textContent=note(n.p,n.flat)+' · '+(n.h?'Main droite':'Main gauche')
   }
   return
  }
  snapshot()
  if(near){
   p.dots.splice(p.dots.indexOf(nearest),1)
  }else{
   const i=p.staves.map((n,j)=>[Math.abs(y-n.top-2*n.d),j]).sort((a,b)=>a[0]-b[0])[0]?.[1]||0
   const st=p.staves[i]
   const step=st?clamp(Math.round(2*(y-st.top)/st.d),-12,20):10
   p.dots.push({staff:i,step,x,y:st?st.top+st.d*step/2:y,beats:1})
  }
  update()
 }
 $('stype').onchange=update
 on('zoomscan',()=>{zoom=zoom===1?2:zoom===2?3:1;$('zoomscan').querySelector('span').textContent=zoom+'×';update()})
 on('pageprev',()=>{resetGuide();current--;update()});on('pagenext',()=>{resetGuide();current++;update()})
 on('undo',()=>{resetGuide();const [i,list,staves]=history.pop();current=i;pages[i].dots=list;pages[i].staves=staves;update()})
 on('scanback',()=>importUI())
 on('convert',()=>{
  const bpm=clamp(Math.round(+$('sbpm').value)||90,30,240)
  const notes=[]
  let t=0
  for(const p of pages){
   const ns=musical(p.dots,p.staves,$('stype').value,bpm,+$('keySig').value)
   for(const n of ns){n.t+=t;notes.push(n)}
   t=ns.reduce((x,n)=>Math.max(x,n.t+n.beats*60/bpm),t)
  }
  if(!notes.length)return
  const song=normalize({id:'user-'+Date.now(),custom:true,genre:'Mes imports',name:file.name.replace(/\.[^.]*$/,'').slice(0,100),artist:'Partition numérisée',format:'scan',bpm,beats:4,notes,pages:pages.map(p=>p.image),art:null})
  const saved={current,zoom,kind:$('stype').value,key:$('keySig').value,bpm}
  editor(song,null,false,()=>scanPanel(pages,file,saved))
 })
 update()
}
function pagesPanel(t){
 const urls=t.pages.map(page=>URL.createObjectURL(page))
 panel('Document original','<div class="paperpages">'+urls.map((url,i)=>'<img src="'+url+'" alt="Page '+(i+1)+'" loading="lazy">').join('')+'</div>',true)
 modalCleanup=()=>urls.forEach(u=>URL.revokeObjectURL(u))
}

on('import',()=>importUI());on('mobileImport',()=>importUI())
$('file').onchange=e=>{const f=e.target.files[0];if(f)processFile(f,!!+$('poly')?.value)}
function normalize(t){
 t.notes.sort((a,b)=>a.t-b.t||a.p-b.p)
 t.duration=t.notes.reduce((m,n)=>Math.max(m,n.t+n.d),t.end||0)
 const density=t.notes.length/t.duration
 t.level=density<1.6?1:density<3.2?2:3
 return t
}
async function processFile(file,poly){
 if(!file.size||file.size>140*1024*1024){importUI('Choisis un fichier non vide de moins de 140 Mo.');return}
 let canceled=false,worker
 panel('Analyse du morceau','<div class="file-info">'+icon('music',26)+'<b class="ellipsis">'+escape(file.name)+'</b></div><progress id="progress" max="1"></progress><p id="phase" class="muted">Ouverture du fichier…</p><div class="buttons"><button class="pill" id="cancel">Annuler</button></div>')
 on('cancel',()=>dialog.close())
 modalCleanup=()=>{canceled=true;worker?.terminate()}
 try{
  const sig=String.fromCharCode(...new Uint8Array(await file.slice(0,8).arrayBuffer()))
  const isPdf=/\.pdf$/i.test(file.name)||sig.startsWith('%PDF')
  if(canceled)return
  if(isPdf||file.type.startsWith('image/')||/\.(png|jpe?g|webp|heic|avif)$/i.test(file.name)){
   $('phase').textContent='Recherche des portées et des notes…'
   const pages=await scanFile(file,isPdf,(n,total)=>{if(!canceled){$('progress').value=(n-1)/total;$('phase').textContent='Lecture de la page '+n+' sur '+total}},()=>canceled)
   if(!canceled)scanPanel(pages,file)
   return
  }
  const bytes=await file.arrayBuffer()
  if(canceled)return
  if(/\.(musicxml|mxl|xml)$/i.test(file.name)||sig.startsWith('PK')||sig.includes('<?xml')){
   $('phase').textContent='Lecture des notes et du rythme…'
   const parsed=await readScore(bytes)
   if(!canceled)scoreUI(parsed,file)
   return
  }
  const isMidi=/\.midi?$/i.test(file.name)||String.fromCharCode(...new Uint8Array(bytes,0,Math.min(4,bytes.byteLength)))==='MThd'
  let score
  if(isMidi)score=readMidi(bytes)
  else{
   $('phase').textContent='Décodage de la piste audio…'
   const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
   const rate=16000
   let data
   try{
    const c=new Offline(1,1,rate)
    const b=await c.decodeAudioData(bytes)
    if(canceled)return
    data=b.getChannelData(0).slice()
    if(b.numberOfChannels>1){
     const y=b.getChannelData(1)
     downmix(data,y)
    }
   }catch{throw Error('Ce son n’a pas pu être décodé. Essaie un fichier WAV ou MP3 lisible par ton navigateur.')}
   if(canceled)return
   $('phase').textContent='Détection des notes…'
   score=await new Promise((resolve,reject)=>{
    worker=new Worker(new URL('./transcribe.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
     if(canceled)return
     if(data.result)resolve(data.result)
     else if(data.error)reject(Error(data.error))
     else{$('progress').value=data.value;$('phase').textContent='Détection des notes · '+Math.round(data.value*100)+' %'}
    }
    worker.onerror=()=>reject(Error('Analyse audio indisponible sur ce navigateur. Essaie une version récente de Safari ou de Chrome.'))
    worker.postMessage({audio:data,rate,poly},[data.buffer])
   })
  }
  if(canceled)return
  const song=normalize({...score,format:isMidi?'MIDI':'Audio',id:'user-'+Date.now(),custom:true,genre:'Mes imports',artist:isMidi?'Partition MIDI':poly?'Transcription piano':'Mélodie transcrite',art:null,name:file.name.replace(/\.[^.]*$/,'').slice(0,100)||'Mon morceau'})
  editor(song,file,poly)
 }catch(e){if(!canceled)importUI(e.message)}
}
function editor(t,file=null,poly=false,backScan=null){
 t={...t,notes:t.notes.map(n=>({...n}))}
 const exists=imports.some(song=>song.id===t.id)
 const audio=file&&t.format==='Audio'
 panel('Ma partition','<div class="editorbar"><input id="rename" maxlength="100" aria-label="Titre de la partition" class="field" placeholder="Titre"><button class="square" id="export" title="Télécharger en MIDI" aria-label="Télécharger en MIDI">'+icon('save')+'</button>'+(exists?'<button id="remove" class="square badtext" title="Supprimer" aria-label="Supprimer">'+icon('delete')+'</button>':'')+'</div><p id="meta" class="muted"></p><div class="editorbar"><button class="pill" id="hear">'+icon('play')+'Écouter</button>'+(audio?'<button class="pill" id="redo">'+(poly?'Mélodie seule':'Détecter les accords')+'</button>':'')+'</div><p class="footnote">Modifie chaque note ou sa main avant de jouer. Touche le temps pour entendre une note.</p><div class="editlist" id="editlist"></div><div class="buttons"><button class="pill" id="quitEdit">Annuler</button><button class="pill primary" id="keep">Enregistrer et jouer</button></div>')
 $('rename').value=t.name
 const meta=()=>{$('meta').textContent=t.notes.length+' notes · '+time(t.duration)+' · '+t.bpm+' BPM'+(t.estimated||t.format==='Audio'||t.format==='scan'?' estimés':'')}
 meta()
 if(t.format==='scan'){
  $('meta').insertAdjacentHTML('afterend','<small>Lecture assistée · Corrige les durées, les mains et les hauteurs avant de jouer.</small>')
  if(backScan){$('quitEdit').textContent='Revoir la page';$('quitEdit').onclick=backScan}
 }
 let limit=60,raf=0,playing=false
 function halt(){
  cancelAnimationFrame(raf);playing=false;piano.silence()
  if($('hear'))$('hear').innerHTML=icon('play')+'Écouter'
 }
 modalCleanup=halt
 on('hear',()=>{
  if(playing){halt();return}
  unlock();piano.prepare(t.notes);playing=true
  let i=0,begin=performance.now()
  $('hear').innerHTML=icon('pause')+'Arrêter'
  const tick=now=>{
   const sec=(now-begin)/1000
   while(i<t.notes.length&&t.notes[i].t<=sec){
    const n=t.notes[i++]
    piano.sound(n.p,'test'+n.p,n.d,n.v)
   }
   if(sec>t.duration+.2)halt();else raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
 })
 function rows(old=0){
  const list=$('editlist')
  const count=Math.min(t.notes.length,limit)
  if(!old)list.innerHTML=''
  $('more')?.remove()
  for(let i=old;i<count;i++){
   const n=t.notes[i],r=document.createElement('div')
   r.className='editrow'
   r.innerHTML='<button title="Écouter cette note"><time>'+time(n.t)+'.'+Math.floor(n.t*10%10)+'</time></button><select aria-label="Hauteur de note"><option value="'+n.p+'">'+note(n.p,!!n.flat)+'</option></select><select aria-label="Main"><option value="0">Gauche</option><option value="1">Droite</option></select><button class="square" aria-label="Retirer la note">'+icon('close',17)+'</button>'
   const [play,sel,hand,erase]=r.children
   if(t.format==='scan'){
    const len=document.createElement('select')
    len.setAttribute('aria-label','Durée en temps')
    len.innerHTML=[.25,.5,.75,1,1.5,2,3,4].map(q=>'<option value="'+q+'">'+String(q).replace('.',',')+' t</option>').join('')
    len.value=n.beats||1
    len.onchange=()=>{
     halt()
     const group=t.notes.filter(x=>Math.abs(x.t-n.t)<.002)
     const before=Math.max(...group.map(q=>q.beats))
     n.beats=+len.value;n.d=n.beats*54/t.bpm
     const delta=(Math.max(...group.map(q=>q.beats))-before)*60/t.bpm
     if(delta)for(const x of t.notes)if(x.t>n.t+.002)x.t+=delta
     const offset=list.scrollTop
     normalize(t);meta();rows();list.scrollTop=offset
    }
    r.insertBefore(len,erase);r.classList.add('scanned')
   }
   const hear=()=>{unlock();piano.sound(n.p,'one',Math.min(1,n.d),n.v)}
   play.onclick=hear;hand.value=n.h;hand.onchange=()=>n.h=+hand.value
   function fill(){
    if(sel.length===1){
     sel.innerHTML=Array.from({length:88},(_,x)=>'<option value="'+(21+x)+'">'+note(21+x,!!n.flat)+'</option>').join('')
     sel.value=n.p
    }
   }
   sel.onfocus=sel.onpointerdown=fill
   sel.onchange=()=>{n.p=+sel.value;hear()}
   erase.onclick=()=>{if(t.notes.length===1)return;halt();t.notes.splice(t.notes.indexOf(n),1);r.remove();normalize(t);meta();limit--}
   list.append(r)
  }
  if(count<t.notes.length){
   const b=document.createElement('button');b.className='pill';b.id='more';b.textContent='Afficher la suite'
   b.onclick=()=>{const old=limit;limit+=60;rows(old)};list.append(b)
  }
 }
 rows()
 if(t.format==='Audio'){
  let backup=null
  $('editlist').insertAdjacentHTML('beforebegin','<details class="refine"><summary>Adapter la transcription</summary><div class="audioOptions"><label>Transposer<select id="shift">'+Array.from({length:25},(_,i)=>'<option value="'+(i-12)+'" '+(i===12?'selected':'')+'>'+(i>12?'+':'')+(i-12)+' demi-tons</option>').join('')+'</select></label><label>Rythme<select id="grid"><option value="0">Libre</option><option value="4">Doubles croches</option><option value="2">Croches</option><option value="1">Noires</option></select></label><label>Tempo (BPM)<input class="field" id="rate11" type="number" min="30" max="240" inputmode="numeric"></label></div><label class="setting">Garder la note la plus aiguë de chaque accord<input type="checkbox" id="solo11"></label><p class="footnote">Le rythme aligne les départs et durées sur la grille. Le tempo sert de référence à la grille. Les modifications s’appliquent aux notes actuelles.</p><div class="scanModes"><button id="apply11">Appliquer</button><button id="undo11" disabled>Annuler la dernière modification</button></div><p role="status" id="feedback11"></p></details>')
  $('rate11').value=t.bpm
  const refresh=()=>{normalize(t);meta();limit=60;rows();$('undo11').disabled=!backup}
  on('apply11',()=>{
   const bpm=+$('rate11').value
   if(!Number.isInteger(bpm)||bpm<30||bpm>240){$('feedback11').textContent='Choisis un tempo entier entre 30 et 240.';return}
   halt()
   try{
    const notes=refine(t.notes,{bpm,shift:+$('shift').value,grid:+$('grid').value,solo:$('solo11').checked})
    backup={notes:t.notes,bpm:t.bpm}
    t.notes=notes;t.bpm=bpm;refresh()
    $('feedback11').textContent=notes.length+' notes · Touche « Écouter » pour vérifier.'
    $('shift').value='0';$('grid').value='0';$('solo11').checked=false
   }catch(e){$('feedback11').textContent=e.message}
  })
  on('undo11',()=>{if(!backup)return;halt();Object.assign(t,backup);backup=null;$('rate11').value=t.bpm;refresh();$('feedback11').textContent='Version précédente restaurée.'})
 }
 if(audio)on('redo',()=>processFile(file,!poly))
 on('export',()=>{
  const url=URL.createObjectURL(new Blob([writeMidi(t)],{type:'audio/midi'}))
  const a=document.createElement('a');a.href=url;a.download=($('rename').value||t.name)+'.mid';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 })
 if(exists)on('remove',()=>{
  panel('Supprimer cette partition ?','<p class="muted">'+escape(t.name)+' sera supprimé de tes imports sur cet appareil.</p><div class="buttons"><button class="pill" id="no">Annuler</button><button class="pill primary" id="yes">Supprimer</button></div>')
  on('no',()=>editor(t))
  on('yes',async()=>{
   try{await dbAction('readwrite',st=>st.delete(t.id))}catch{}
   imports=imports.filter(x=>x.id!==t.id);delete stats[t.id];save('practice',stats);favs.delete(t.id);save('favs',[...favs])
   if(s.song.id===t.id)selectSong(catalogue[0])
   library('Mes imports')
  })
 })
 on('quitEdit',backScan||(()=>exists?library('Mes imports'):dialog.close()))
 on('keep',async()=>{
  $('keep').disabled=true;halt();unlock()
  t.name=$('rename').value.trim()||t.name
  normalize(t);let saved=true
  try{await dbAction('readwrite',st=>st.put(t))}catch{saved=false}
  imports=[t,...imports.filter(e=>e.id!==t.id)]
  dialog.close();s.guided=true;if(['MusicXML','scan'].includes(t.format)){s.pref.layout='both';storePref()}selectSong(t);micReady=!!mic
  toast(saved?'Partition prête · Retrouve-la dans Mes imports.':'Stockage indisponible. Partition accessible pendant cette session.',3300)
 })
}

selectSong(catalogue[0],0,true)
document.body.dataset.scene=s.pref.scene;view=new Stage(s);staff=new Staff(s,(t,hear)=>{pause();seek(t);if(hear){unlock();ignoreUntil=performance.now()+800;for(const n of s.lesson.due)piano.sound(n.p,'peek'+n.p,.42,n.v)}});view.resize();displayMode();paint()
document.fonts.ready.then(()=>{view.draw();staff.draw()})
const warm=()=>{try{piano.init();const notes=s.lesson.notes;setTimeout(()=>piano.prepare(notes),10)}catch{}document.removeEventListener('pointerdown',warm,true)}
document.addEventListener('pointerdown',warm,true)
requestAnimationFrame(frame)
const last=read('last','')
const current=all().find(t=>t.id===last)
if(current)selectSong(current)
dbAction('readonly',store=>store.getAll()).then(data=>{
 imports=data.reverse()
 const custom=imports.find(t=>t.id===last)
 if(custom&&!s.playing&&!dialog.open&&s.song===catalogue[0]&&s.lesson.t===0)selectSong(custom)
}).catch(()=>{})


// Keep the audio graph and the current lesson alive across viewport changes.
function turned(){return document.body.classList.contains('rotated')}
function rollY(e){return turned()?-e.clientX:e.clientY}
function adaptPhone(){
 const b=document.body.classList
 if(innerWidth>=innerHeight)b.remove('rotated')
 const w=turned()?innerHeight:innerWidth,h=turned()?innerWidth:innerHeight
 b.toggle('widePhone',turned()||w>h&&h<=540)
 b.toggle('tight',w<740)
 $('orient').querySelector('span').textContent=turned()?'Portrait':'Paysage'
 $('orient').setAttribute('aria-label',turned()?'Revenir en portrait':'Passer en paysage')
 closePop()
 requestAnimationFrame(()=>{displayMode();paint()})
}
on('orient',()=>{document.body.classList.toggle('rotated');adaptPhone()})
window.addEventListener('resize',adaptPhone)
adaptPhone()
on('quickMic',()=>$('input').click())
on('quick',()=>{
 const tools=[['full','expand','Plein écran'],['lang17','layers',lang==='fr'?'English':'Français'],['home16','home16','Accueil'],['learn16','guided','Apprendre'],['songs','library','Bibliothèque'],['import','upload','Importer'],['history','chart','Progression'],['options','gear','Réglages et aide'],['hint','volume','Écouter un indice'],['keysize','zoom','Taille des touches'],['metro','metro','Métronome'],['sound','volume','Volume'],['prevMeasure','back','Mesure précédente'],['nextMeasure','next','Mesure suivante'],['loop','loop','Répétition'],['reset','restart','Recommencer']]
 panel('Studio','<div class="shortcuts">'+tools.map(([id,ic,name])=>row('go-'+id,ic,name)).join('')+'</div>')
 for(const [id] of tools)on('go-'+id,()=>{dialog.close();$(id).click()})
})
