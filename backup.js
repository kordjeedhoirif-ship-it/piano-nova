const number=n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER
function check(condition){if(!condition)throw Error('Sauvegarde Piano Nova invalide ou incompatible.')}
function counts(map,pattern){
 check(map&&typeof map==='object'&&!Array.isArray(map))
 for(const [k,v] of Object.entries(map))check(pattern.test(k)&&number(v))
}
export function validate(data){
 check(data?.format==='PianoNova/1')
 const {stats,favs,passed,routine}=data
 const id=/^(s\d+|repertoire-[a-zA-Z0-9-]+|user-\d+)$/
 check(Array.isArray(favs)&&favs.every(k=>typeof k==='string'&&id.test(k)))
 check(passed&&typeof passed==='object'&&!Array.isArray(passed))
 for(const [key,value] of Object.entries(passed))check(/^(s\d+|repertoire-[\w-]+)-[012]$/.test(key)&&value===true)
 check(typeof routine?.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(routine.day)&&[5,10,20].includes(routine.minutes)&&[routine.seconds,routine.correct,routine.errors].every(number))
 check(stats&&typeof stats==='object'&&!Array.isArray(stats))
 for(const [key,a] of Object.entries(stats)){
  check(id.test(key)&&a&&[a.ok,a.miss,a.done,a.step,a.date].every(number))
  for(const field of ['slow','observed'])if(field in a)check(number(a[field]))
  if('hands' in a)check(Array.isArray(a.hands)&&a.hands.length===2&&a.hands.every(h=>number(h?.ok)&&number(h?.miss)))
  for(const field of ['spots','hesitations'])if(field in a)counts(a[field],/^\d+(\.\d+)?$/)
  if('confusions' in a)counts(a.confusions,/^\d{1,3}-\d{1,3}$/)
 }
 return data
}
export function combine(current,incoming){
 validate(current);validate(incoming)
 const stats={...current.stats}
 for(const [id,value] of Object.entries(incoming.stats)){
  if(!stats[id]||stats[id].date<value.date)stats[id]=value
 }
 const a=current.routine,b=incoming.routine
 const routine=b.day>a.day||b.day===a.day&&b.seconds>a.seconds?b:a
 return {format:'PianoNova/1',stats,passed:{...current.passed,...incoming.passed},favs:[...new Set([...current.favs,...incoming.favs])],routine}
}
export function storeBackup(storage,b){
 const changes=Object.entries({'nova-practice':b.stats,'nova-favs':b.favs,'nova-lessons7':b.passed,'nova-daily10':b.routine})
 const previous=changes.map(([key])=>storage.getItem(key))
 let i=0
 try{for(const [key,val] of changes){storage.setItem(key,JSON.stringify(val));i++}}
 catch{
  while(i--){const key=changes[i][0];if(previous[i]===null)storage.removeItem(key);else storage.setItem(key,previous[i])}
  throw Error('Espace insuffisant ou stockage bloqué.')
 }
}
