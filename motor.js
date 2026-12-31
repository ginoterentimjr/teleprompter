/* Alinhamento da voz com o texto. Sem dependência da tela, para poder ser testado. */
const Motor=(()=>{
const NUM={'0':'zero','1':'um','2':'dois','3':'tres','4':'quatro','5':'cinco','6':'seis','7':'sete','8':'oito','9':'nove','10':'dez','12':'doze','22':'vinte e dois','24':'vinte e quatro','70':'setenta','120':'cento e vinte','60':'sessenta','30':'trinta','50':'cinquenta','40':'quarenta','200':'duzentos','r$':'reais','%':'por cento'};
const limpa=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function ouvidas(t){const o=[];for(let w of t.toLowerCase().replace(/r\$/g,' reais ').replace(/%/g,' por cento ').split(/[\s,.;:!?-]+/)){if(!w)continue;const n=NUM[w];(n?n.split(' '):[w]).forEach(x=>{x=limpa(x);if(x)o.push(x)})}return o}
function parecido(a,b){if(a===b)return 1;const m=Math.min(a.length,b.length),M=Math.max(a.length,b.length);if(m<4)return 0;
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
return{limpa,ouvidas,alinhar,parecido}})();
if(typeof module!=='undefined')module.exports=Motor;
