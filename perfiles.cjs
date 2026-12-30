const vm=require('node:vm'), fs=require('node:fs'),assert=require('node:assert/strict')
const script=fs.readFileSync(__dirname+'/dist/index.html','utf8').split('<script>')[1].split('</script>')[0]
const db=new Map(),key='poutada.worker.v1'
let blocked=false,msg='',checks=0
function check(value){assert(value);checks++}
function open(){
 const dlg={open:false,addEventListener(){},showModal(){this.open=true},close(){this.open=false}},nodes={dlg}
 const ctx=vm.createContext({dlg,document:{body:{classList:{toggle(){}}},getElementById(i){return nodes[i]??={value:'',files:[],selectedOptions:[{text:'Otra'}]}},querySelectorAll(){return []}},setInterval(){},scrollTo(){},confirm:()=>{throw Error('Confirmación nativa bloqueada')},alert:m=>msg=m,localStorage:{getItem:k=>db.get(k)??null,setItem(k,v){if(blocked)throw Error();db.set(k,v)}},TextEncoder,Blob})
 const run=s=>vm.runInContext(s,ctx)
 run(script);return run
}
let r=open()
check(r("who===-1 && $('app').innerHTML.includes('¿Quién eres?')"))
for(let i=1;i<5;i++){r('view('+i+');view(0)');check(r('who===-1'))}
r('identify(2)')
const saved=db.get('poutada1')
check(!!saved)
for(let i of [2,3,1,0,2]){
 r('switchProfile();identify('+i+');applyProfile('+i+');dlg.close()')
 check(r('who')===i)
 r=open()
 check(r('who')===i)
 check(db.get('poutada1')===saved)
 check(r('choices().every(i=>J(i).u===who)'))
 check(r("JSON.stringify(S.jobs.map(j=>j.start))")===JSON.stringify(JSON.parse(saved).jobs.map(j=>j.start)))
}
r('switchProfile();identify(1)');check(r('who===2'));check(db.get(key)==='eva')
r('dlg.close();pause(2);switchProfile();identify(3);applyProfile(3);startJob(3);view(1);view(0)')
check(r('who===3 && J(3).start && !J(2).start'))
r('switchProfile();identify(2);applyProfile(2)');check(r("$('app').innerHTML.includes('Reanudar')"))
r("startJob(2);issue(2);$('note').value='prueba';$('extra').value='0';$('frm').onsubmit({preventDefault(){}});switchProfile();identify(0);applyProfile(0)")
r=open();check(r('technical(J(2)) && !J(2).start && J(3).start && who===0'))
check(r('S.jobs.every(j=>S.jobs.filter(k=>k.u===j.u&&k.start).length<=1)'))
const old=db.get('poutada1')
for(let id of ['','999','undefined','Eva',null]){
 db.set(key,id);r=open();check(r('who===-1'));r('identify(1)');check(db.get('poutada1')===old)
}
blocked=true;r('switchProfile();identify(0);applyProfile(0)');check(msg.includes('recordar'));blocked=false
r('view(2)');check(r("sheets(day()).Eva.some(row=>row[1]==='Azur')"))
check(r("sheets(day()).José.every(row=>row[1]!=='Azur')"))
if(process.argv[2])fs.writeFileSync(process.argv[2],r('workbook(sheets(day()))'))
console.log(checks,'comprobaciones OK')

for(let from=0;from<4;from++)for(let to=0;to<4;to++){
 if(from===to)continue
 db.set(key,['jose','brais','eva','borja'][from])
 r=open()
 const before=r('JSON.stringify(S)')
 r('switchProfile();identify('+to+')')
 check(r("dlg.open && dlg.innerHTML.includes('Confirmar cambio') && dlg.innerHTML.includes(people[who]+' → '+people["+to+"])"))
 check(r('who')===from)
 r('dlg.close();applyProfile('+to+')')
 check(r('who')===from)
 r('switchProfile();identify('+to+');applyProfile('+to+')')
 check(r('who')===to)
 check(r('JSON.stringify(S)')===before)
 check(open()('who')===to)
}
console.log(checks,'comprobaciones totales OK')
