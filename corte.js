/* Áudio editado: tira o que foi marcado, põe os trechos regravados no lugar, emenda sem estalo e nivela o volume. Sem tela, para poder ser testado. */
const Corte=(()=>{
const cortes=m=>(m.notas||[]).filter(n=>n.tipo==='corte'&&n.desde!=null&&n.tempo>n.desde&&!n.inteiro).map(n=>({a:n.ca??n.desde,b:n.cb??n.tempo})).filter(c=>c.b>c.a);
/* onde a fala começa e termina em um trecho regravado */
function fala(m){const D=m.am/m.sr,o=m.ouviu||[];if(!o.length)return[0,D];const p=o[0],u=o.at(-1);return[Math.max(0,(p[2]?.[0]??p[0])-.9),Math.min(D,(u[2]?.at(-1)??u[0])+.7)]}
/* do original e dos trechos regravados à lista do que toca, em ordem */
function plano(m,rs=[]){const D=m.am/m.sr,ult=[];for(const r of rs.filter(r=>r.remendo?.de===m.id&&r.am).sort((x,y)=>y.id-x.id))if(!ult.some(u=>r.remendo.ini<u.remendo.fim-.05&&u.remendo.ini<r.remendo.fim-.05))ult.push(r);
 const T=[...cortes(m).map(c=>({...c,ins:[]})),...ult.map(r=>({a:r.remendo.ini,b:r.remendo.fim,ins:[r]}))].sort((x,y)=>x.a-y.a||x.b-y.b),J=[];for(const t of T){const u=J.at(-1);if(u&&t.a<u.b-.02){u.b=Math.max(u.b,t.b);u.ins.push(...t.ins)}else J.push({...t,ins:t.ins.slice()})}
 const L=[];let p=0;const poe=(m,a,b)=>{if(b-a>.05)L.push({m,a,b})};for(const j of J){poe(m,p,j.a);for(const r of j.ins.sort((x,y)=>x.remendo.ini-y.remendo.ini)){const[a,b]=fala(r);let q=a;for(const c of cortes(r).sort((x,y)=>x.a-y.a)){if(c.b<=q)continue;poe(r,q,Math.min(b,c.a));q=c.b}poe(r,q,b)}p=Math.max(p,j.b)}poe(m,p,D);
 return{L,cortes:cortes(m).length,trechos:ult.length,original:D}}
const f32=(u,n)=>{const o=new Float32Array(n);for(let i=0,j=0;i<n;i++,j+=3)o[i]=((u[j]|u[j+1]<<8|u[j+2]<<16)<<8>>8)/8388608;return o};
const Q=960,nivel=(x,i)=>{let s=0;const f=Math.min(x.length,i+Q);for(let j=i;j<f;j++)s+=x[j]*x[j];return 10*Math.log10(s/Math.max(1,f-i)+1e-12)};
/* piso do ruído e nível da voz, em blocos de 20 ms */
function mede(x){const r=[];for(let i=0;i+Q<=x.length;i+=Q)r.push(nivel(x,i));if(!r.length)return{piso:-90,voz:-30};const s=r.slice().sort((a,b)=>a-b),piso=s[Math.floor(s.length*.08)],v=s.filter(d=>d>Math.max(piso+10,-55));return{piso,voz:v.length?10*Math.log10(v.reduce((a,d)=>a+10**(d/10),0)/v.length):-90}}
/* nas emendas, sobra no máximo .3 s de silêncio de cada lado; as pausas do roteiro, longe delas, ficam como estão */
function apara(x,lim,ini,fim){let a=0,b=x.length;const S=.3*48000;if(ini){let i=0;while(i+Q<b&&nivel(x,i)<lim)i+=Q;a=Math.max(0,i-S)}if(fim){let i=b-Q;while(i>a&&nivel(x,i)<lim)i-=Q;b=Math.min(b,i+Q+S)}return b-a>Q?[a,b]:[0,x.length]}
/* pega(m, amostra inicial, amostra final) devolve Float32Array */
async function gera(P,sr,pega,alvo=-17){const X=[],N=Math.round(.02*sr);for(const s of P.L)X.push(await pega(s.m,Math.round(s.a*sr),Math.round(s.b*sr)));const M=X.map(mede),R=[],mapa=[];
 let tot=0;X.forEach((x,i)=>{const lim=Math.max(-58,Math.min(M[i].piso+9,M[i].voz-14)),[a,b]=apara(x,lim,i>0,i<X.length-1);R.push([a,b]);tot+=b-a});const out=new Float32Array(tot);let o=0;
 /* cada pedaço entra com a sua própria correção de volume, para o trecho regravado não destoar */
 X.forEach((x,i)=>{const[a,b]=R[i],n=b-a,f=Math.min(N,n>>2),g=10**(Math.max(-12,Math.min(18,alvo-(b-a>sr*4||M[i].voz>-60?M[i].voz:alvo)))/20),ov=i?Math.min(f,o):0;o-=ov;mapa.push({t:o/sr,m:P.L[i].m,a:P.L[i].a+a/sr});for(let k=0;k<n;k++){let v=x[a+k]*g;if(i&&k<f)v*=Math.sin(k/f*Math.PI/2);if(i<X.length-1&&n-k<=f)v*=Math.sin((n-k)/f*Math.PI/2);out[o+k]+=v}o+=n});
 const y=out.subarray(0,o);/* corta o grave que não é voz (70 Hz) e segura os picos em -1 dB */
 const w=2*Math.PI*70/sr,c=Math.cos(w),al=Math.sin(w)/1.414,a0=1+al,b0=(1+c)/2/a0,b1=-(1+c)/a0,a1=-2*c/a0,a2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<y.length;i++){const v=y[i],z=b0*v+b1*x1+b0*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=z;const q=Math.abs(z);y[i]=q<.6?z:Math.sign(z)*(.6+.291*Math.tanh((q-.6)/.291))}
 return{pcm:y,mapa,dur:y.length/sr}}
/* cada corte começa e termina em silêncio, nunca dentro de uma palavra. Se a frase não foi repetida depois da marcação, nada sai.
   F e M: módulos de fala e de comparação; pega(m, amostra inicial, amostra final) devolve Float32Array */
async function afina(m,pega,F,M){const notas=[],D=m.am/m.sr,sr=m.sr,B=Math.round(sr*.02);let H=[],J=[];try{H=(m.ouviu||[]).flatMap(([fim,tx,tw])=>{const w=tx.trim().split(/\s+/).filter(Boolean),n=w.length;return w.map((x,i)=>({w:M.limpa(x),t:tw?.length?tw[Math.min(tw.length-1,Math.round(i*(tw.length-1)/Math.max(1,n-1)))]-.35:fim-(n-1-i)*.38}))});J=F.junta(m)}catch{}const L=(m.palavras||[]).map(M.limpa);
 const igual=(h,p)=>{let c=0,q=p;for(const x of h){for(let k=q;k<Math.min(L.length,q+4);k++)if(M.parecido(x,L[k])){c+=x.length>3?1:.4;q=k+1;break}}return c};
 for(const n of m.notas||[]){if(n.tipo!=='corte'||n.desde==null){notas.push(n);continue}
  const h=H.filter(x=>x.t>n.tempo-.4&&x.t<n.tempo+14).slice(0,7).map(x=>x.w);
  if(n.volta!=null&&h.length>3){const re=igual(h,n.volta),se=Math.max(...[-1,0,1,2,3,4].map(d=>igual(h,Math.max(0,n.palavra+d))));if(n.palavra-n.volta>3&&se>re+.5){notas.push({...n,inteiro:true});continue}}
  const w0=Math.max(0,n.desde-6),w1=Math.min(D,n.tempo+9),x=await pega(m,Math.round(w0*sr),Math.round(w1*sr)),e=[];for(let i=0;i+B<=x.length;i+=B){let s=0;for(let j=i;j<i+B;j++)s+=x[j]*x[j];e.push(10*Math.log10(s/B+1e-12))}
  const o=e.slice().sort((a,b)=>a-b),piso=o[o.length*.08|0],voz=o[o.length*.9|0],lim=Math.max(piso+8,voz-30),G=[];for(let i=0;i<e.length;i++)if(e[i]<lim){let j=i;while(j<e.length&&(e[j]<lim||e[j+1]<lim&&e[j]<lim+12))j++;if(j-i>=8)G.push([w0+i*.02,w0+j*.02]);i=j}
  /* recomeço: a primeira fala depois da marcação */
  const r=G.find(g=>g[1]>n.tempo-.1&&g[1]<w1-.1);const cb=r?Math.max(r[0]+(r[1]-r[0])/2,r[1]-.35):null;
  /* começo: a pausa antes da frase que saiu errada */
  const t0=J.filter(y=>y.p===n.volta&&y.t<n.tempo-.3&&y.t>n.desde-6).at(-1)?.t??n.desde,c=G.filter(g=>g[1]<(cb??n.tempo)-.4).sort((a,b)=>Math.abs(a[1]-t0)-Math.abs(b[1]-t0))[0];
  if(!c||cb==null||Math.abs(c[1]-t0)>2.6){notas.push({...n,inteiro:true});continue}
  notas.push({...n,ca:+Math.min(c[0]+.35,(c[0]+c[1])/2).toFixed(3),cb:+cb.toFixed(3)})}
 return{...m,notas}}
return{plano,gera,f32,mede,afina}})();
if(typeof module!=='undefined')module.exports=Corte;
