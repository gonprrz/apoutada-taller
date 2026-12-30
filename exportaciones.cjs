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
const r=open(),submit=" $('frm').onsubmit({preventDefault(){}})"
async function test(){
 r("identify(0);view(2);J(0).boat='Prueba Ñ; \"A\"';J(4).boat='=1+1';save();window={};URL={createObjectURL:()=> 'blob:test',revokeObjectURL(){}};let clicks=0;$('fileLink').click=()=>clicks++")
 const original=db.get('poutada1')
 r("daily()");check(r("dlg.innerHTML.includes('Falta la fecha')"))
 r("$('report').value=day();daily()");check(r("clicks===1 && exportData.name.endsWith('.xlsx')"))
 const write=async name=>{const b=await r('exportData.blob.arrayBuffer()');if(process.argv[2])fs.writeFileSync(process.argv[2]+'/'+name,Buffer.from(b))}
 await write('dia.xlsx')
 for(let i=0;i<6;i++)check(r("$('tabCopy').value="+i+";fillRows();$('copyRows').value.length>0"))
 r("$('report').value='2001-01-01';$('tabCopy').value=0;daily()");await write('vacio.xlsx')
 check(r("$('copyRows').value.includes('Sin horas')"))
 r("view(4);csv()");await write('demo.csv')
 check(r("clicks===3 && $('copyRows').value.includes('Prueba Ñ')"))
 r("$('fileLink').click=()=>{throw Error()};csv()");check(r("$('delivery').textContent.includes('bloqueada')"))
 r("URL.createObjectURL=()=>{throw Error()};csv()");check(r("dlg.innerHTML.includes('copiar los datos')"))
 await r("window.showSaveFilePicker=async()=>{throw {name:'AbortError'}};saveAsFile()")
 check(r("$('delivery').textContent.includes('cancelado')"))
 await r("window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async b=>{if(!b.size)throw Error()},close:async()=>{}})});saveAsFile()")
 check(r("$('delivery').textContent.includes('guardado')"))
 check(original===db.get('poutada1'))
 r("resetDemo();dlg.close()");check(original===db.get('poutada1'))
 r("resetDemo();$('agreeReset').checked=false;"+submit);check(original===db.get('poutada1'))
 blocked=true;r("resetDemo();$('agreeReset').checked=true;"+submit);blocked=false
 check(original===db.get('poutada1'));check(r("dlg.innerHTML.includes('cancelada')"))
 r("resetDemo();"+submit)
 check(db.get('poutada1')!==original);check(db.get('poutada1.beforeReset')===original)
 check(r("$('app').innerHTML.includes('Recuperar copia')"))
 r("resetDemo(true);"+submit);check(original===db.get('poutada1'))
 check(r("who===0 && J(0).start>0"))
 r("view(0);startJob(4);dlg.close()");check(r("J(0).start && !J(4).start"))
 r("startJob(4);"+submit);check(r("!J(0).start && J(4).start"))
 r('internal();dlg.close()');check(r('S.jobs.length===8'))
 r('internal();'+submit);check(r('S.jobs.length===9 && !J(4).start && J(8).start'))
 console.log(checks,'comprobaciones de exportación, confirmación y recuperación OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})
