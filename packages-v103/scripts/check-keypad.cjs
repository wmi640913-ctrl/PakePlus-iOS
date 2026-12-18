const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert');
const src=process.argv[2]||'build/ipa-desktop/packages-v103';
const nodes={};
function el(id){return nodes[id]??={style:{setProperty(){}},clientWidth:320,addEventListener(k,fn){this[k]=fn}}}
const window={location:{search:''},addEventListener(){}};
const c=vm.createContext({window,URLSearchParams,document:{getElementById:el,querySelector:el,querySelectorAll:q=>q==='[data-memory]'?['mc','mr','toggle'].map(memory=>({dataset:{memory},addEventListener(){}})):[],documentElement:el('root'),addEventListener(){}},requestAnimationFrame(){},cancelAnimationFrame(){}});
for(const file of ['calculator','redirects'])vm.runInContext(fs.readFileSync(src+'/'+file+'.js','utf8'),c);
const routes=vm.runInContext('redirectMap',c);
function run(seq){
 window.location.href='';
 for(const ch of 'C'+seq){const dataset=/\d/.test(ch)?{digit:ch}:'+−×÷'.includes(ch)?{op:ch}:{action:ch==='C'?'clear':ch==='.'?'decimal':'equals'};el('.keypad').click({target:{closest:()=>({dataset})}})}
 return window.location.href;
}
for(let x of ['8=','4+4=','1−1=','3×6=','0=','1+2='])console.log(x,run(x),el('result').textContent);
if(process.argv[3]){
for(let n=0;n<41;n++)for(let seq of [n+'=',n+'+0=',n+'+0=='])assert.equal(run(seq),routes[n]||'',seq);
for(let seq of ['=','4+=','1÷0=','0.5=','8C=','8−9='])assert.equal(run(seq),'',seq);
console.log('passed')
}

