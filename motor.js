/* Alinhamento da voz com o texto. Sem dependência da tela, para poder ser testado. */
const Motor=(()=>{
const NUM={'0':'zero','1':'um','2':'dois','3':'tres','4':'quatro','5':'cinco','6':'seis','7':'sete','8':'oito','9':'nove','10':'dez','12':'doze','22':'vinte e dois','24':'vinte e quatro','70':'setenta','120':'cento e vinte','60':'sessenta','30':'trinta','50':'cinquenta','40':'quarenta','200':'duzentos','r$':'reais','%':'por cento'};
const limpa=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
/* o reconhecimento escreve números em algarismos; o roteiro, por extenso */
const U='zero um dois tres quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' '),D='_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(' '),C='_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split(' ');
function extenso(n){if(n<20)return U[n];if(n<100)return D[n/10|0]+(n%10?' e '+U[n%10]:'');if(n===100)return'cem';if(n<1000)return C[n/100|0]+(n%100?' e '+extenso(n%100):'');const m=n/1000|0,r=n%1000;return(m>1?U[m]+' ':'')+'mil'+(r?(r<100||r%100===0?' e ':' ')+extenso(r):'')}
function ouvidas(t){const o=[];for(let w of t.toLowerCase().replace(/r\$/g,' reais ').replace(/%/g,' por cento ').split(/[\s,.;:!?-]+/)){if(!w)continue;const n=NUM[w]||(/^\d{1,4}$/.test(w)?extenso(+w):null);(n?n.split(' '):[w]).forEach(x=>{x=limpa(x);if(x)o.push(x)})}return o}
const cacheP=new Map();function parecido(a,b){if(a===b)return 1;if(Math.abs(a.length-b.length)>2||a.length<4||b.length<4)return 0;const k=a+' '+b;let r=cacheP.get(k);if(r===undefined){if(cacheP.size>2e5)cacheP.clear();r=calcula(a,b);cacheP.set(k,r)}return r}
function calcula(a,b){const m=Math.min(a.length,b.length),M=Math.max(a.length,b.length);if(m<4)return 0;
 if(a.slice(0,m-1)===b.slice(0,m-1)&&M-m<=2)return .8;
 if(M-m>2)return 0;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}const d=p[b.length]/M;return d<=.25?.7:0}
const peso=w=>w.length<=2?.35:w.length===3?.6:1;
/* devolve o novo índice da próxima palavra, ou o mesmo pos quando não há certeza */
function alinhar(ws,pos,texto){
 const h=ouvidas(texto).slice(-9);if(!h.length)return pos;
 const tot=h.reduce((s,w)=>s+peso(w),0),ini=Math.max(0,pos-60),fim=Math.min(ws.length,pos+70);let best=pos,bs=-9;
 for(let e=ini;e<fim;e++){
  if(!parecido(h[h.length-1],ws[e])&&!(h.length>1&&parecido(h[h.length-2],ws[e])))continue;
  let i=h.length-1,j=e,s=0,n=0,forte=0,falhas=0;
  while(i>=0&&j>=0&&falhas<5){const p=parecido(h[i],ws[j]);
   if(p){s+=p*peso(h[i]);n++;if(h[i].length>3)forte++;i--;j--}
   else if(j>0&&parecido(h[i],ws[j-1])){s-=.25;j--;falhas++}
   else if(i>0&&parecido(h[i-1],ws[j])){s-=.25;i--;falhas++}
   else{s-=.4;i--;j--;falhas++}}
  const dist=e+1-pos,frente=dist>=0;
  let ok;
  if(frente&&dist<=8)ok=n>=2&&forte>=1&&s>=1.1||(n>=1&&dist<=2&&s>=.9);
  else if(frente)ok=n>=4&&forte>=2&&s/tot>=.55+(dist>30?.12:0);
  else ok=n>=5&&forte>=3&&s/tot>=.7&&dist<-4;
  if(!ok)continue;
  const sc=s-Math.abs(dist)*(frente?.03:.045);
  if(sc>bs){bs=sc;best=e+1}}
 return best}
/* ---- seguidor: perto do ponto anda na hora; longe, só com prova forte, única e repetida ----
   Assim ele se reencontra em qualquer lugar do texto, mesmo depois de um trecho pulado, de improviso ou de uma falha do reconhecimento. */
const cacheR=new WeakMap();
function raras(ws){let m=cacheR.get(ws);if(!m){const f=new Map();for(const w of ws)f.set(w,(f.get(w)||0)+1);m=ws.map(w=>w.length<3?.15:Math.min(1,.18+1/f.get(w)**.6));m.f=f;cacheR.set(ws,m)}return m}
function casa(ws,ra,h,ph,e){let i=h.length-1,j=e,s=0,n=0,falhas=0,seg=0,ult=0;while(i>=0&&j>=0&&falhas<6){const p=parecido(h[i],ws[j]);
  if(p){seg++;s+=p*ra[j]*(seg>1?1.15:1);n++;ult=i;i--;j--}else{seg=0;falhas++;if(j>0&&parecido(h[i],ws[j-1])){s-=.12;j--}else if(i>0&&parecido(h[i-1],ws[j])){s-=.12;i--}else{s-=.2;i--;j--}}}
 return{s,n}}
function novo(){return{e:-1,k:0}}
function longe(ws,h){const ra=raras(ws),tot=h.reduce((a,w)=>a+Math.min(1,.18+1/(ra.f.get(w)||1)**.6)*(w.length<3?.15:1),0);let b={s:-9,n:0,e:-1},seg=-9;const L=[];
 for(let e=0;e<ws.length;e++){if(!parecido(h[h.length-1],ws[e])&&!(h.length>1&&parecido(h[h.length-2],ws[e])))continue;const r=casa(ws,ra,h,null,e);r.e=e;L.push(r);if(r.s>b.s)b=r}
 for(const r of L)if(Math.abs(r.e-b.e)>4&&r.s>seg)seg=r.s;return{...b,seg,tot}}
function segue(ws,pos,texto,st){const h=ouvidas(texto).slice(-14);if(!h.length)return pos;
 /* últimas palavras do roteiro */
 if(ws.length-pos<=22&&ws.length>12){const f=ws.slice(-5),u=h.slice(-6);let k=0,m=0;for(const w of f)if(u.some(x=>parecido(x,w)))w.length<3?k+=.5:(k++,m++);if(m>=2&&k>=2.5&&u.slice(-3).some(x=>parecido(x,f[4])||parecido(x,f[3])))return ws.length}
 const a=alinhar(ws,pos,texto),d=a-pos;if(d>0&&d<=8){const l=h.length>=6?longe(ws,h.slice(-12)):null;if(!l||l.e<0||Math.abs(l.e+1-a)<=8||l.s<2.6||l.s-l.seg<1.2){st.e=-1;st.k=0;return a}}
 const l=longe(ws,h);if(l.e<0||Math.abs(l.e+1-pos)<=1){return d>0&&d<=8?a:pos}
 const n=l.e+1,dist=n-pos,forte=l.n>=4&&l.s>=1.9&&l.s>=l.tot*.42&&l.s-l.seg>=.55,perto=dist>0&&dist<=8;
 if(perto&&l.n>=2&&l.s>=.9&&l.s-l.seg>.1){st.e=-1;return n}
 if(!forte){return d>0&&d<=8?a:pos}
 const conf=st.e>=0&&n>=st.e-1&&n<=st.e+9;st.k=conf&&n>st.e?st.k+1:conf?st.k:1;st.e=n;
 const pede=l.n>=8&&l.s>=4&&l.s-l.seg>=1.5?1:dist<0?3:2;if(st.k>=pede){st.e=-1;st.k=0;return n}return d>0&&d<=8?a:pos}
/* ---- dentro ou fora do roteiro ----
   Olha as últimas palavras ouvidas: se a fala segue e o texto quase não anda, a pessoa está contando algo dela. O começo e a volta são datados para trás, no instante em que aconteceram. Pausas contam no trecho em que acontecem. */
const JF=12,JV=6;
function escuta(p0=0,t=0){return{h:[[t,0,p0]],ini:null,lista:[]}}
function ouve(e,t,W,pos){const u=e.h.at(-1);if(pos<u[2]){e.h=[[t,W,pos]];return e.ini!=null}if(W<=u[1]){if(pos>u[2])u[2]=pos;return e.ini!=null}e.h.push([t,W,pos]);if(e.h.length>60)e.h.shift();
 const de=n=>{for(let i=e.h.length-1;i>=0;i--)if(W-e.h[i][1]>=n)return e.h[i];return null};
 if(e.ini==null){const a=de(JF);if(a&&pos-a[2]<=(W-a[1])*.25&&t-a[0]>=2){e.ini=a[0];e.h=e.h.filter(x=>x[0]>=a[0])}}
 else{const a=de(JV);if(a&&pos-a[2]>=(W-a[1])*.6){e.lista.push([e.ini,Math.max(e.ini,a[0])]);e.ini=null;e.h=[a,e.h.at(-1)]}}
 return e.ini!=null}
const foraAte=(e,t)=>e.ini==null?e.lista:[...e.lista,[e.ini,t]];
return{escuta,ouve,foraAte,limpa,ouvidas,alinhar,parecido,novo,segue}})();
if(typeof module!=='undefined')module.exports=Motor;
