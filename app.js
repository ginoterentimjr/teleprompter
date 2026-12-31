/* Teleprompter que acompanha a voz · Gino Terentim */
{
const $=i=>document.getElementById(i),LS={g(k,d){try{return JSON.parse(localStorage.getItem('tpcv.'+k))??d}catch{return d}},s(k,v){try{localStorage.setItem('tpcv.'+k,JSON.stringify(v))}catch{}}};
let R=null,V=LS.g('video',1),pos=0,ws=[],els=[],cenas=[],modo='voz',ouvindo=false,rec=null,gravando=null,alvo=0,mexeu=0,baixar=null,ultSlide=-1;
const TOM=['#B04A1C','#2F6B6F','#B5781E','#8E3B50','#7A4E6D','#35608F','#5E7D52','#1F7A7A','#4D4E8A','#9A5B33'],ICO=['sprout','link','route','scale','star','compass','layers','network','globe','target'];
const mmss=s=>{s=Math.max(0,Math.round(s));return String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
let tA;function aviso(t,ms=6000){$('aviso').textContent=t;$('aviso').hidden=false;clearTimeout(tA);tA=setTimeout(()=>$('aviso').hidden=true,ms)}
/* ---- texto ---- */
const orig=v=>R.videos.find(x=>x.n===v);
const paraTexto=v=>v.cenas.map(c=>'# '+c.nome+'\n\n'+c.texto).join('\n\n');
function deTexto(t,v){const o=orig(v)?.cenas||[],out=[];for(const b of t.split(/^#\s*/m)){if(!b.trim())continue;const i=b.indexOf('\n'),nome=(i<0?b:b.slice(0,i)).trim(),tx=i<0?'':b.slice(i).trim();out.push({nome,texto:tx,slide:o.find(c=>c.nome===nome)?.slide??o[out.length]?.slide})}return out}
function monta(){
 const ed=LS.g('ed'+V,null),cs=ed?deTexto(ed,V):orig(V).cenas,tx=$('texto');tx.textContent='';ws=[];els=[];cenas=[];
 cs.forEach((c,k)=>{const h=document.createElement('div'),hi=document.createElement('i');h.className='troca';hi.textContent=c.slide?'Slide '+(k+1):'Cena '+(k+1);h.append(hi,c.nome);tx.append(h);cenas.push({nome:c.nome,slide:c.slide,ini:ws.length,el:h});
  for(const par of c.texto.split(/\n\s*\n/)){const p=document.createElement('p');if(!par.trim())continue;
   for(const parte of par.split(/(\[[^\]]*\])/)){if(/^\[/.test(parte)){const s=document.createElement('span');s.className='deixa';s.textContent=parte;p.append(s);continue}
    for(const w of parte.split(/\s+/)){if(!w)continue;const l=Motor.limpa(w),s=document.createElement('span');s.textContent=w;if(l){s.dataset.i=ws.length;ws.push(l);els.push(s)}p.append(s,' ')}}
   tx.append(p)}});
 cenas.forEach((c,k)=>c.fim=cenas[k+1]?.ini??ws.length);
 const ol=$('cenas');ol.textContent='';cenas.forEach((c,k)=>{const li=document.createElement('li'),b=document.createElement('button'),i=document.createElement('i'),s=document.createElement('span');i.textContent=k+1;s.textContent=c.nome;b.title=c.nome+' · '+mmss((c.fim-c.ini)/2.1);b.append(i,s);b.onclick=()=>{vai(c.ini);reinicia();b.blur()};li.append(b);ol.append(li)});
 const st=document.documentElement.style,tom=TOM[V-1]||TOM[0];st.setProperty('--tom',tom);st.setProperty('--tomc',`color-mix(in srgb,${tom} 48%,#FBEEE5)`);
 $('sobv').textContent=`${R.disciplina} · Vídeo ${V} de ${R.videos.length}`;$('titv').textContent=orig(V).titulo;pos=Math.min(LS.g('pos'+V,0),ws.length);if(pos>=ws.length)pos=0;ultSlide=-1;pinta(0,ws.length);vai(pos,true)}
function pinta(a,b){for(let i=a;i<b&&i<els.length;i++)els[i].className=i<pos?'lida':i===pos?'agora':''}
function vai(n,ja,marca=true){n=Math.max(0,Math.min(ws.length,n));const a=Math.min(pos,n),b=Math.max(pos,n)+1;pos=n;pinta(a,b);
 const e=els[Math.min(pos,els.length-1)];if(e){alvo=pos===cenas.find(c=>c.ini===pos)?.ini?cenas.find(c=>c.ini===pos).el.offsetTop-$('rolo').clientHeight*.27:e.offsetTop-$('rolo').clientHeight*.36;if(ja)$('rolo').scrollTop=alvo}
 mexeu=0;const k=cenas.findLastIndex(c=>c.ini<=pos),c=cenas[k];[...$('cenas').children].forEach((l,i)=>{l.className=i<k?'feita':'';l.firstChild.setAttribute('aria-current',i===k)});
 if(k!==ultSlide){ultSlide=k;slide(k);$('cenas').children[k]?.scrollIntoView({block:'nearest'})}if(c)$('barra').firstChild.style.width=100*(pos-c.ini)/Math.max(1,c.fim-c.ini)+'%';
 $('tf').textContent=mmss((ws.length-pos)/((ritmo()||126)/60));LS.s('pos'+V,pos);if(gravando&&marca)gravando.marcas.push([+gravando.t().toFixed(3),pos])}
function slide(k){const c=cenas[k],p=cenas[k+1],a=R.slides?.[c?.slide],b=R.slides?.[p?.slide],m=$('mini');m.classList.remove('troc');void m.offsetWidth;m.classList.add('troc');m.hidden=!a;if(a)m.src=a;$('nsl').textContent=`${k+1} de ${cenas.length}`;
 $('mini2').parentNode.hidden=!b;if(b)$('mini2').src=b;$('prox1').textContent=p?'Em seguida: '+p.nome:'Última cena deste vídeo'}
const hist=[];function ritmo(){const n=performance.now();while(hist.length&&n-hist[0][0]>40000)hist.shift();if(hist.length<4)return 0;const d=(n-hist[0][0])/6e4;return d>.12?Math.round((pos-hist[0][1])/d):0}
/* ---- rolagem ---- */
let ant=0,acc=0;function quadro(t){const dt=Math.min(.1,(t-ant)/1000);ant=t;
 if(modo==='vel'&&ouvindo){acc+=dt*(+$('ppm').value||125)/60;if(acc>=1){const n=acc|0;acc-=n;vai(pos+n)}}
 if(!mexeu){const r=$('rolo'),d=alvo-r.scrollTop;if(Math.abs(d)>.6){fr+=d*(1-Math.exp(-dt*4.2));if(Math.abs(fr)>=1){r.scrollTop+=fr|0;fr-=fr|0}}else fr=0}
 requestAnimationFrame(quadro)}let fr=0;requestAnimationFrame(quadro);
let tM;function mao(){mexeu=1;fr=0;clearTimeout(tM);tM=setTimeout(()=>{const y=$('rolo').scrollTop+$('rolo').clientHeight*.36;let lo=0,hi=els.length-1;while(lo<hi){const m=(lo+hi)>>1;els[m].offsetTop+els[m].offsetHeight/2<y?lo=m+1:hi=m}vai(lo);reinicia()},450)}
$('rolo').addEventListener('wheel',mao,{passive:true});$('rolo').addEventListener('touchmove',mao,{passive:true});
const reinicia=()=>{if(rec&&modo==='voz'){const r=rec;rec=null;try{r.abort()}catch{}liga()}};
$('texto').onclick=e=>{const i=e.target.dataset.i;if(i){vai(+i);reinicia()}};
const linha=d=>{const y=els[Math.min(pos,els.length-1)].offsetTop;let i=pos;while(i>=0&&i<els.length&&els[i].offsetTop===y)i+=d;if(d<0&&i>=0){const z=els[i].offsetTop;while(i>0&&els[i-1].offsetTop===z)i--}vai(i)};
const frase=d=>{const f=[0];els.forEach((e,i)=>{if(/[.!?:]["”]?$/.test(e.textContent))f.push(i+1)});if(d<0){const a=f.filter(x=>x<pos-1);vai(a.pop()??0)}else vai(f.find(x=>x>pos)??ws.length)};
const cena=d=>{const k=cenas.findLastIndex(c=>c.ini<=pos);vai(d<0&&pos-cenas[k].ini>4?cenas[k].ini:cenas[Math.max(0,Math.min(cenas.length-1,k+d))].ini)};
/* ---- voz ---- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let falhas=0;
function liga(){if(modo!=='voz')return;if(!SR){aviso('Este navegador não reconhece a voz. Abra esta página no Google Chrome. Enquanto isso, use Velocidade ou Manual.',12000);return troca('mao')}
 rec=new SR();rec.lang='pt-BR';rec.continuous=true;rec.interimResults=true;const eu=rec;let base='';
 rec.onresult=e=>{if(eu!==rec)return;falhas=0;let t='';for(let i=Math.max(0,e.results.length-6);i<e.results.length;i++)t+=' '+e.results[i][0].transcript;base=t.trim();const n=Motor.alinhar(ws,pos,base);if(n!==pos){vai(n);hist.push([performance.now(),n]);const r=ritmo();if(r>20&&r<300)$('rit').textContent=r}};
 rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){ouvindo=false;botao();aviso('O microfone está bloqueado. Clique no ícone à esquerda do endereço, no Google Chrome, e permita o microfone.',14000)}else if(e.error==='audio-capture'){ouvindo=false;botao();aviso('Nenhum microfone encontrado.')}else if(e.error==='network')falhas++};
 rec.onend=()=>{if(eu!==rec)return;if(ouvindo&&modo==='voz'){if(falhas>5){aviso('O reconhecimento de voz perdeu a conexão. A gravação continua: use as setas ou o modo Velocidade.',12000);falhas=0}setTimeout(()=>{if(eu===rec&&ouvindo)liga()},falhas?900:60)}};
 try{rec.start()}catch{}}
function para(){const r=rec;rec=null;try{r&&r.abort()}catch{}}
function botao(){$('ouvir').classList.toggle('on',ouvindo);$('ouvir').lastChild.textContent=ouvindo?(modo==='voz'?'Ouvindo você':modo==='vel'?'Rolando':'Ativo'):(modo==='voz'?'Ouvir e acompanhar':'Iniciar')}
function alterna(q=!ouvindo){ouvindo=q;hist.length=0;q?liga():para();botao()}
function troca(m){modo=m;document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));$('lvel').hidden=m!=='vel';para();if(ouvindo)liga();botao()}
/* ---- gravação ---- */
let bd=null;const memoria={};function abreBD(){return bd??=new Promise(ok=>{try{const r=indexedDB.open('tpcv',1);r.onupgradeneeded=()=>{r.result.createObjectStore('p');r.result.createObjectStore('t')};r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch{ok(null)}})}
async function op(st,md,f){const b=await abreBD();if(!b)return null;return new Promise((ok,no)=>{const t=b.transaction(st,md),q=f(t.objectStore(st));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})}
let ctx,fonte;
async function gravar(){if(gravando)return fimGrav();let st;$('gravar').disabled=true;
 try{st=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch(e){$('gravar').disabled=false;return aviso(e.name==='NotFoundError'?'Nenhum microfone encontrado.':'O microfone está bloqueado. Clique no ícone à esquerda do endereço, no Google Chrome, e permita o microfone.',14000)}
 ctx=new AudioContext({sampleRate:48000});await ctx.resume();fonte=ctx.createMediaStreamSource(st);const an=ctx.createAnalyser();an.fftSize=1024;fonte.connect(an);let no;
 const g={id:Date.now(),v:V,sr:ctx.sampleRate,am:0,marcas:[],ped:[],npd:0,parte:0,st,palavras:els.map(e=>e.textContent),cenas:cenas.map(c=>({nome:c.nome,slide:c.slide,palavra:c.ini})),pico:0,salvando:Promise.resolve(),pronto:false,t(){return this.am/this.sr}};
 const rx=c=>{if(!g.pronto)return;const b=new Uint8Array(c.length*3);for(let i=0,j=0;i<c.length;i++){let x=c[i];const a=Math.abs(x);if(a>g.pico)g.pico=a;x=Math.max(-1,Math.min(1,x))*8388607|0;b[j++]=x;b[j++]=x>>8;b[j++]=x>>16}g.ped.push(b);g.npd+=c.length;g.am+=c.length;if(g.npd>=g.sr*4)despeja(g)};
 try{await ctx.audioWorklet.addModule('worklet.js');no=new AudioWorkletNode(ctx,'rec',{numberOfOutputs:1});no.port.onmessage=e=>rx(e.data)}catch{no=ctx.createScriptProcessor(4096,1,1);no.onaudioprocess=e=>rx(e.inputBuffer.getChannelData(0).slice(0))}
 const mudo=ctx.createGain();mudo.gain.value=0;fonte.connect(no).connect(mudo).connect(ctx.destination);g.an=an;
 if(!ouvindo)alterna(true);const vc=$('conta');vc.hidden=false;for(const n of[3,2,1]){vc.textContent=n;await new Promise(r=>setTimeout(r,800))}vc.hidden=true;
 g.pronto=true;gravando=g;g.marcas.push([0,pos]);$('gravar').disabled=false;$('gravar').classList.add('on');$('gravar').lastChild.textContent='Parar';mede()}
function despeja(g){const n=g.ped.reduce((s,b)=>s+b.length,0),u=new Uint8Array(n);let o=0;for(const b of g.ped){u.set(b,o);o+=b.length}g.ped=[];g.npd=0;const k=g.id+':'+String(g.parte++).padStart(5,'0');(memoria[g.id]??=[]).push(k);
 const meta=resumo(g);g.salvando=g.salvando.then(()=>op('p','readwrite',s=>s.put(u,k))).then(r=>{if(r===null)memoria[k]=u}).then(()=>op('t','readwrite',s=>s.put(meta,g.id))).catch(()=>{memoria[k]=u;aviso('Pouco espaço no navegador. Pare e baixe a gravação.',9000)});
 if(!bd)memoria[k]=u}
const resumo=g=>({id:g.id,v:g.v,sr:g.sr,am:g.am,partes:g.parte,marcas:g.marcas.slice(),palavras:g.palavras,cenas:g.cenas});
async function fimGrav(){const g=gravando;gravando=null;g.pronto=false;$('gravar').classList.remove('on');$('gravar').lastChild.textContent='Gravar';g.st.getTracks().forEach(t=>t.stop());ctx.close();if(g.ped.length)despeja(g);const m=resumo(g);memoria['t'+g.id]=m;alterna(false);await g.salvando;await op('t','readwrite',s=>s.put(m,g.id)).catch(()=>{});onda(null);$('avn').textContent='';lista()}
const cv=$('onda'),cx=cv.getContext('2d'),hs=[];function onda(db){if(db===null)hs.length=0;else{hs.push(db);if(hs.length>70)hs.shift()}cx.clearRect(0,0,560,88);for(let i=0;i<70;i++){const v=hs[hs.length-70+i],h=v===undefined?3:Math.max(3,Math.min(84,(v+52)/52*84));cx.fillStyle=v>-2?'#ff5a4c':v>-8?'#E5A32C':v===undefined?'#43352c':'#E5662C';cx.beginPath();cx.roundRect(i*8,44-h/2,5,h,3);cx.fill()}}onda(null);
let bA=null;function mede(){const g=gravando;if(!g)return;bA??=new Float32Array(1024);g.an.getFloatTimeDomainData(bA);let p=0;for(const x of bA)p=Math.max(p,Math.abs(x));const db=20*Math.log10(p+1e-6);onda(db);
 if(db>-1){$('avn').textContent='Alto demais, afaste-se um pouco';g.ta=performance.now()}else if(g.t()>12&&g.pico<.06)$('avn').textContent='Volume baixo, aproxime-se';else if(performance.now()-(g.ta||0)>2500)$('avn').textContent='';$('tg').textContent=mmss(g.t());requestAnimationFrame(mede)}
/* pacote zip sem compressão: wav e tempos */
const TC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c}return t})();
const crc=(c,u)=>{for(let i=0;i<u.length;i++)c=TC[(c^u[i])&255]^c>>>8;return c};
function cabWav(n,sr){const d=new DataView(new ArrayBuffer(44)),w=(o,s)=>[...s].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,sr,true);d.setUint32(28,sr*3,true);d.setUint16(32,3,true);d.setUint16(34,24,true);w(36,'data');d.setUint32(40,n,true);return new Uint8Array(d.buffer)}
async function partes(m){const o=[];for(let i=0;i<m.partes;i++){const k=m.id+':'+String(i).padStart(5,'0');o.push(memoria[k]||await op('p','readonly',s=>s.get(k)))}return o.filter(Boolean)}
async function wav(m){const p=await partes(m);return[cabWav(p.reduce((s,b)=>s+b.length,0),m.sr),...p]}
function zip(arqs){const te=new TextEncoder(),out=[],cen=[];let off=0;for(const[a,ps]of arqs){const nm=te.encode(a);let c=-1,n=0;for(const p of ps){c=crc(c,p);n+=p.length}c=(c^-1)>>>0;const h=(ass,x)=>{const d=new DataView(new ArrayBuffer(x?46:30));let o=0;const s=v=>{d.setUint16(o,v,true);o+=2},l=v=>{d.setUint32(o,v,true);o+=4};l(ass);if(x)s(20);s(20);s(0x800);s(0);s(0);s(0x5C21);l(c);l(n);l(n);s(nm.length);s(0);if(x){s(0);s(0);s(0);l(0);l(off)}return new Uint8Array(d.buffer)};cen.push(h(0x02014b50,1),nm);out.push(h(0x04034b50),nm,...ps);off+=30+nm.length+n}
 const tc=cen.reduce((s,b)=>s+b.length,0),d=new DataView(new ArrayBuffer(22));d.setUint32(0,0x06054b50,true);d.setUint16(8,arqs.length,true);d.setUint16(10,arqs.length,true);d.setUint32(12,tc,true);d.setUint32(16,off,true);return new Blob([...out,...cen,new Uint8Array(d.buffer)],{type:'application/zip'})}
async function lista(){const l=$('lt');l.textContent='';let ts=(await op('t','readonly',s=>s.getAll()).catch(()=>null))||[];for(const k in memoria)if(k[0]==='t'&&!ts.find(t=>t.id===memoria[k].id))ts.push(memoria[k]);ts.sort((a,b)=>b.id-a.id);
 if(!ts.length)l.textContent='Nenhuma gravação ainda.';
 for(const m of ts){const r=document.createElement('div');r.className='lin';r.style.setProperty('--tom',TOM[m.v-1]);const b=document.createElement('b'),dt=new Date(m.id);b.textContent=`Vídeo ${m.v} · ${mmss(m.am/m.sr)} · ${dt.toLocaleDateString('pt-BR')} ${dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`;
  const o=document.createElement('button');o.textContent='Escutar';o.onclick=async()=>{const a=document.createElement('audio');a.controls=true;a.src=URL.createObjectURL(new Blob(await wav(m),{type:'audio/wav'}));o.replaceWith(a);a.play().catch(()=>{})};
  const s=document.createElement('button');s.textContent='Baixar pacote';s.className='pri';s.onclick=async()=>{const n=`Cadeia-de-Valor_Video-${String(m.v).padStart(2,'0')}_${dt.getHours()}h${String(dt.getMinutes()).padStart(2,'0')}`;s.disabled=true;s.textContent='Preparando';try{const j={versao:1,video:m.v,taxa:m.sr,duracao:m.am/m.sr,cenas:m.cenas,palavras:m.palavras,marcas:m.marcas};await baixar.save({filename:n+'.zip',data:zip([[n+'.wav',await wav(m)],[n+'_tempos.json',[new TextEncoder().encode(JSON.stringify(j))]]])});s.textContent='Baixado'}catch(e){s.textContent='Baixar pacote';if(e.code!=='declined')aviso('Não foi possível baixar agora. A gravação continua guardada aqui.')}s.disabled=false};
  const x=document.createElement('button');x.textContent='Apagar';x.onclick=async()=>{if(x.dataset.c){for(let i=0;i<m.partes;i++){const k=m.id+':'+String(i).padStart(5,'0');delete memoria[k];await op('p','readwrite',s=>s.delete(k))}delete memoria['t'+m.id];await op('t','readwrite',s=>s.delete(m.id));lista()}else{x.dataset.c=1;x.textContent='Confirmar: apagar'}};
  r.append(b,o,s,x);l.append(r)}if(!$('dT').open)$('dT').showModal()}
/* ---- controles ---- */
const tam=d=>{const t=Math.max(24,Math.min(96,LS.g('tam',innerWidth<1300?38:46)+d));LS.s('tam',t);document.documentElement.style.setProperty('--tam',t+'px');if(els.length)vai(pos,true,false)};
const abreV=n=>{if(gravando)return aviso('Pare a gravação antes de mudar de vídeo.');const v=orig(n);if(!v)return;if(!v.cenas.length&&!LS.g('ed'+n,null))return aviso(`O roteiro do Vídeo ${n} entra aqui depois que você aprovar os slides.`);V=n;LS.s('video',V);if(ouvindo)alterna(false);mostra(true);monta();botao();document.fonts?.ready.then(()=>vai(pos,true,false))};
const mostra=e=>{$('inicio').hidden=e;$('estudio').hidden=!e;document.body.dataset.tela=e?'estudio':'inicio';if(!e){document.body.classList.remove('foco');cartoes()}};
const tela=()=>{document.body.classList.toggle('foco');document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});setTimeout(()=>vai(pos,true,false),250)};
const T=[[' ','Ouvir ou pausar',()=>alterna(),'Espaço'],['r','Gravar ou parar',()=>$('gravar').disabled||gravar(),'R'],['ArrowDown','Descer uma linha',()=>linha(1),'↓'],['ArrowUp','Subir uma linha',()=>linha(-1),'↑'],['ArrowRight','Próxima frase',()=>frase(1),'→'],['ArrowLeft','Frase anterior',()=>frase(-1),'←'],['b','Errei: voltar ao começo da frase',()=>frase(-1),'B'],['PageDown','Próxima cena',()=>cena(1),'Page Down ou ]'],[']','',()=>cena(1)],['PageUp','Cena anterior',()=>cena(-1),'Page Up ou ['],['[','',()=>cena(-1)],['Home','Começo do vídeo',()=>vai(0),'Home'],['End','Fim do vídeo',()=>vai(ws.length),'End'],['1','Abrir o vídeo de 1 a 10 (0 é o 10)',null,'1 … 0'],['+','Aumentar a letra',()=>tam(4),'+'],['=','',()=>tam(4)],['-','Diminuir a letra',()=>tam(-4),'−'],['v','Alternar voz, velocidade e manual',()=>troca({voz:'vel',vel:'mao',mao:'voz'}[modo]),'V'],['f','Tela cheia, só o texto',tela,'F'],['s','Mostrar ou esconder o slide',()=>{document.body.classList.toggle('semslide');setTimeout(()=>vai(pos,true,false),60)},'S'],['Escape','Voltar para todos os vídeos',()=>{if(gravando)return aviso('Pare a gravação antes de sair.');if(ouvindo)alterna(false);mostra(false)},'Esc'],['g','Ver gravações',()=>lista(),'G'],['e','Editar o texto',()=>$('editar').click(),'E'],['?','Mostrar os atalhos',()=>$('dA').showModal(),'?']];
for(const[k,n,,r]of T)if(n){const d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('kbd');s.textContent=n;b.textContent=r;d.append(s,b);$('lat').append(d)}
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(/^\d$/.test(e.key)){e.preventDefault();return abreV(+e.key||10)}if($('estudio').hidden&&!/^[g?]$/i.test(e.key))return;const a=T.find(x=>x[0].toLowerCase()===e.key.toLowerCase());if(!a||!a[2])return;e.preventDefault();if(e.repeat&&/^[ rfgevs?]$/i.test(e.key))return;
 if(/Arrow|Page|Home|End|b|\[|\]/i.test(e.key)&&rec&&modo==='voz'){a[2]();reinicia();return}a[2]()});
document.querySelectorAll('header button').forEach(b=>b.addEventListener('click',()=>b.blur()));
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>troca(b.dataset.m));document.querySelectorAll('.fx').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('ouvir').onclick=()=>alterna();$('gravar').onclick=gravar;$('mais').onclick=()=>tam(4);$('menos').onclick=()=>tam(-4);$('ajuda').onclick=()=>$('dA').showModal();$('takes').onclick=$('tks0').onclick=()=>lista();$('tela').onclick=tela;$('voltar').onclick=()=>T.find(x=>x[0]==='Escape')[2]();
$('editar').onclick=()=>{if(gravando)return aviso('Pare a gravação antes de editar.');$('cx').value=LS.g('ed'+V,null)??paraTexto(orig(V));$('dE').showModal()};
$('salvaE').onclick=()=>{const t=$('cx').value.trim();if(!deTexto(t,V).length)return aviso('O texto precisa de pelo menos uma cena, com # no começo da linha.');LS.s('ed'+V,t);$('dE').close();monta()};
$('volta').onclick=()=>{try{localStorage.removeItem('tpcv.ed'+V)}catch{}$('dE').close();monta()};
addEventListener('resize',()=>els.length&&vai(pos,true,false));
addEventListener('beforeunload',e=>{if(gravando)e.preventDefault()});
const svg=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#i-'+n);s.append(u);return s};
async function cartoes(){const g=new Set();for(const t of(await op('t','readonly',s=>s.getAll()).catch(()=>null))||[])g.add(t.v);const el=$('cards');el.textContent='';
 for(const v of R.videos){const ok=v.cenas.length||LS.g('ed'+v.n,null),b=document.createElement('button'),im=new Image(),d=document.createElement('span'),n=document.createElement('b'),t=document.createElement('strong'),s=document.createElement('small');b.className='card'+(ok?' ok':'');b.style.setProperty('--tom',TOM[v.n-1]);im.src=`img/v${v.n}.jpg`;im.alt='';d.className='d';d.append(svg(ICO[v.n-1]));n.textContent=v.n;t.textContent=v.titulo;s.textContent=g.has(v.n)?'Com gravação':ok?'Pronto para gravar':'Roteiro em preparo';b.append(im,d,n,t,s);b.onclick=()=>abreV(v.n);el.append(b)}}
/* o roteiro fica cifrado no repositório: só abre com a chave do link */
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function abre(ch){const u=new Uint8Array(await(await fetch('conteudo.bin',{cache:'no-cache'})).arrayBuffer()),k=await crypto.subtle.importKey('raw',b64(ch),'AES-GCM',false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12))))}
async function entra(ch){try{R=await abre(ch)}catch{return false}LS.s('chave',ch);$('fchave').hidden=true;$('disc').textContent=R.disciplina+':';document.querySelector('.htx h1 em').textContent='gravação da narração';const c=$('continuar'),n=orig(V)?.cenas.length||LS.g('ed'+V,null)?V:1;c.hidden=$('tks0').hidden=false;c.lastChild.textContent=`${LS.g('pos'+n,0)>0?'Continuar':'Abrir'} o Vídeo ${n}`;c.onclick=()=>abreV(n);tam(0);cartoes();return true}
$('fchave').onsubmit=async e=>{e.preventDefault();if(!await entra($('chave').value.trim().replace(/^.*#/,'')))aviso('Esta chave não abriu o roteiro. Confira o link completo.')};
baixar={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
(async()=>{const h=location.hash.slice(1);if(h)history.replaceState(null,'',location.pathname);if(!((h&&await entra(h))||(LS.g('chave','')&&await entra(LS.g('chave','')))))$('fchave').hidden=false})();
window.__tp={get pos(){return pos},get els(){return els},get cenas(){return cenas}};
}
