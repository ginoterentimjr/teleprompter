/* Transcrição e legenda da gravação. Junta o que o reconhecimento ouviu com o roteiro:
   onde a pessoa leu, vale o texto do roteiro, com pontuação; onde improvisou, vale a fala ouvida. Sem tela, para poder ser testado. */
const Fala=(()=>{
const M=typeof Motor!=='undefined'?Motor:require('./motor.js');
const pos=(m,t)=>{let p=0;for(const[x,y]of m.marcas){if(x>t)break;p=y}return p};
/* palavras ouvidas, cada uma com o seu instante */
function ouvidas(m){const o=[];let ant=0;for(const[fim,texto,tw]of m.ouviu||[]){const ws=texto.trim().split(/\s+/).filter(Boolean),n=ws.length;if(!n)continue;const ini=Math.max(ant,fim-n*.75);ws.forEach((w,i)=>{let t=tw?.length?tw[Math.min(tw.length-1,Math.round(i*(tw.length-1)/Math.max(1,n-1)))]:ini+(fim-ini)*(i+.5)/n;o.push({w,t:Math.max(0,t-.35),fim:i===n-1,n:M.ouvidas(w)})});ant=fim}
 for(let i=1;i<o.length;i++)if(o[i].t<=o[i-1].t)o[i].t=o[i-1].t+.04;return o}
/* trechos em que o texto só anda para a frente: um novo começa a cada volta ou erro marcado */
function trechos(m){const D=m.am/m.sr,c=new Set([0]);for(let i=1;i<m.marcas.length;i++)if(m.marcas[i][1]<m.marcas[i-1][1]-3)c.add(m.marcas[i][0]);for(const n of m.notas||[])if(n.tipo==='corte')c.add(n.tempo);const a=[...c].sort((x,y)=>x-y).filter((x,i,l)=>!i||x-l[i-1]>.3);return a.map((t,i)=>[t,a[i+1]??D+9])}
/* alinha a fala com a janela do roteiro; devolve, para cada palavra ouvida, a do roteiro ou -1 */
function alinha(H,S){const n=H.length,k=S.length,W=k+1,B=new Uint8Array((n+1)*W);let a=new Float32Array(W),b=new Float32Array(W);const pz=S.map(w=>w.length<3?.5:w.length===3?.9:1.6);
 for(let i=1;i<=n;i++){b[0]=0;for(let j=1;j<=k;j++){const p=M.parecido(H[i-1],S[j-1]);let v=p?a[j-1]+p*pz[j-1]:-9,d=1;const c=a[j]-.12,r=b[j-1]-.16;if(c>v){v=c;d=2}if(r>v){v=r;d=3}if(v<0&&!p){v=0;d=c>=r?2:3}b[j]=v;B[i*W+j]=d}[a,b]=[b,a]}
 const o=new Int32Array(n).fill(-1);let j=0;for(let x=1;x<=k;x++)if(a[x]>a[j])j=x;let i=n;while(i>0&&j>0){const d=B[i*W+j];if(d===1){o[i-1]=j-1;i--;j--}else if(d===2)i--;else j--}
 /* casamentos soltos no meio de um improviso ("de", "que") não contam */
 let g=[];const fecha=()=>{if(g.length&&(g.length<3||g.filter(x=>H[x].length>3).length<2)&&!(n<6&&g.length>=n*.6))for(const x of g)o[x]=-1;g=[]};for(let x=0;x<n;x++){if(o[x]<0)continue;if(g.length){const u=g.at(-1);if(x-u>4||o[x]-o[u]>6)fecha()}g.push(x)}fecha();return o}
/* sequência final: {w, t, p: posição no roteiro ou -1, s: trecho} */
function junta(m){const H=ouvidas(m),P=m.palavras,L=P.map(M.limpa),out=[];
 trechos(m).forEach(([a,b],s)=>{const hs=H.filter(h=>h.t>=a-.02&&h.t<b-.02),pa=pos(m,a),pb=pos(m,b-.01);
  if(!hs.length){for(let p=pa;p<pb;p++)out.push({w:P[p],t:tempo(m,p,a,b),p,s});return}
  const u=[];hs.forEach((h,i)=>h.n.forEach(x=>u.push([x,i])));const j0=Math.max(0,pa-12),j1=Math.min(P.length,pb+25),al=alinha(u.map(x=>x[0]),L.slice(j0,j1)),A=[];
  al.forEach((j,x)=>{if(j>=0)A.push([u[x][1],j+j0])});
  const fala=(i,k)=>{for(let x=i;x<k;x++)out.push({w:hs[x].w,t:hs[x].t,p:-1,s,f:hs[x].fim})},rot=(p,q,t0,t1)=>{for(let x=p;x<q;x++)out.push({w:P[x],t:t0+(t1-t0)*(x-p+1)/(q-p+1),p:x,s})};
  if(!A.length)return fala(0,hs.length);
  let[hi,pi]=A[0];/* começo: palavras curtas que o reconhecimento perdeu */
  const f0=pi-pa;if(f0>0&&f0<=4&&hi<=f0+1)rot(pa,pi,a,hs[hi].t);else fala(0,hi);out.push({w:P[pi],t:hs[hi].t,p:pi,s});
  for(let x=1;x<A.length;x++){const[h,p]=A[x],dh=Math.max(0,h-hi-1),dp=p-pi-1,t0=hs[hi].t,t1=hs[h].t;
   if(dp<0)continue;if(dp&&(dh===0?(dp<=3||t1-t0>=dp*.24):(dh<=3&&dp<=4)||(dh<=dp*1.3&&dh<=6&&dp<=8)))rot(pi+1,p,t0,t1);else fala(hi+1,h);
   out.push({w:P[p],t:Math.max(t1,out.at(-1).t+.03),p,s});hi=h;pi=p}
  const df=pb-pi-1,dh=hs.length-hi-1;if(df>0&&df<=4&&dh<=df+1)rot(pi+1,pb,hs[hi].t,Math.min(b,hs[hi].t+df*.4+.2));else fala(hi+1,hs.length)});
 return arruma(out)}
function tempo(m,p,a,b){let u=[a,0];for(const x of m.marcas){if(x[0]<a)continue;if(x[0]>b)break;if(x[1]>p){const d=x[1]-u[1];return u[0]+(x[0]-u[0])*(d>0?Math.max(0,p-u[1])/d:1)}u=x}return u[0]}
/* o improviso chega sem pontuação: maiúscula no começo e ponto no fim de cada fala */
function arruma(o){let novo=true;for(let i=0;i<o.length;i++){const x=o[i],q=o[i+1];if(x.p<0){if(novo)x.w=x.w[0].toUpperCase()+x.w.slice(1);if((!q||q.p>=0&&/^[A-ZÁÉÍÓÚÂÊÔÃÕÀ]/.test(q.w)||x.f&&q.p<0&&q.t-x.t>.7)&&!/[.!?,:;]$/.test(x.w))x.w+='.'}novo=/[.!?…]["”')]?$/.test(x.w)}return o}
/* versão de leitura: tira a tentativa que terminou em um erro marcado */
function semErros(m,o){const fora=new Set;for(const n of m.notas||[]){if(n.tipo!=='corte'||n.volta==null||n.inteiro)continue;/* sem repetição depois da marcação, a frase fica */const dep=new Set(o.filter(x=>x.t>n.tempo&&x.p>=n.volta&&x.p<n.palavra).map(x=>x.p));if(n.palavra-n.volta>3&&dep.size<(n.palavra-n.volta)*.6)continue;const ini=trechos(m).map(x=>x[0]).filter(x=>x<n.tempo-.3).at(-1)??0,g=o.filter(x=>x.t>=ini-.05&&x.t<=n.tempo+.05);let i=g.length-1,k=-1;while(i>=0&&!(g[i].p>=0&&g[i].p<n.volta)){if(g[i].p>=n.volta)k=i;i--}if(k>=0)for(;k<g.length;k++)fora.add(g[k])}return o.filter(x=>!fora.has(x))}
const hms=(t,v=',')=>{t=Math.max(0,Math.round(t*1000));const z=(n,k=2)=>String(n).padStart(k,'0');return`${z(t/36e5|0)}:${z((t/6e4|0)%60)}:${z((t/1e3|0)%60)}${v}${z(t%1000,3)}`},mm=t=>`${String(t/60|0).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function texto(m,titulo=''){const o=semErros(m,junta(m)),pr=new Set(m.paragrafos||[]),ce=new Map((m.cenas||[]).map(c=>[c.palavra,c.nome])),ls=[titulo,`Duração da gravação: ${mm(m.am/m.sr)}`,''];let at=[],imp=false;const fecha=()=>{if(at.length)ls.push(at.join(' '),'');at=[]},vistas=new Set;
 for(const x of o){if(x.p>=0&&ce.has(x.p)&&!vistas.has(x.p)){fecha();vistas.add(x.p);ls.push(`[${mm(x.t)}] ${ce.get(x.p)}`,'')}else if(x.p>=0&&pr.has(x.p))fecha();at.push(x.w)}fecha();return ls.join('\r\n').trim()+'\r\n'}
/* legenda: até duas linhas de 42 caracteres, no tempo do áudio gravado */
function srt(m){const o=junta(m),D=m.am/m.sr,cs=[];let c=[];const n=()=>c.reduce((s,x)=>s+x.w.length+1,-1),fecha=()=>{if(c.length)cs.push(c);c=[]};
 for(const x of o){if(c.length&&(n()+1+x.w.length>80||x.t-c.at(-1).t>1.3||x.t-c[0].t>5.6))fecha();c.push(x);if(/[.!?…]["”')]?$/.test(x.w)&&n()>=18||/[,;:]$/.test(x.w)&&n()>=52)fecha()}fecha();
 return cs.map((c,i)=>{const a=c[0].t,pr=cs[i+1]?.[0].t??D,b=Math.min(pr-.04,Math.max(c.at(-1).t+.7,a+1)),t=c.map(x=>x.w).join(' ');return`${i+1}\r\n${hms(a)} --> ${hms(Math.max(a+.2,Math.min(b,D)))}\r\n${duas(t)}\r\n`}).join('\r\n')}
function duas(t){if(t.length<=42)return t;let b=-1,m=1e9;for(let i=0;i<t.length;i++)if(t[i]===' '){const d=Math.max(i,t.length-i-1)+(/[,.;:?!]/.test(t[i-1])?-5:0);if(d<m){m=d;b=i}}return b<0?t:t.slice(0,b)+'\r\n'+t.slice(b+1)}
/* trechos fora do roteiro, com o que foi dito */
function foras(m){const o=junta(m),r=[];let a=null,d=0;const fim=()=>{if(a){const q=a.x.slice(0,a.x.length-d);if(q.filter(x=>x.p<0).length>=8&&q.at(-1).t-q[0].t>=3)r.push({ini:+Math.max(0,q[0].t-.3).toFixed(2),fim:+(q.at(-1).t+.4).toFixed(2),palavra:a.p,texto:q.map(x=>x.w).join(' ')});a=null}d=0};let u=0;
 for(const x of o){if(x.p<0){a??={x:[],p:u};a.x.push(x);d=0}else{u=x.p;if(a){a.x.push(x);if(++d>4)fim()}}}fim();return r}
return{junta,semErros,texto,srt,foras}})();
if(typeof module!=='undefined')module.exports=Fala;
