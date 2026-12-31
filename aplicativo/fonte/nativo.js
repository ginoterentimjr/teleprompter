/* Camada do aplicativo do Mac. A tela é a mesma da web; aqui entram a voz da Apple, a barra do aplicativo e a conversa com o sistema. */
(()=>{const N=window.nativo,$=i=>document.getElementById(i);
/* ---- reconhecimento de voz: mesma interface do navegador, por dentro usa o da Apple ---- */
let g=null,atual=null,seq=0,tFim;const larga=()=>{if(!g)return;g.no.port.onmessage=null;try{g.src.disconnect();g.cx.close()}catch{}if(g.meu)g.st.getTracks().forEach(t=>t.stop());g=null};
async function som(tr){clearTimeout(tFim);if(g&&g.tr.readyState==='live'&&(tr?g.tr===tr:g.meu))return g;larga();const st=tr?new MediaStream([tr]):await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}}),cx=new AudioContext({sampleRate:16000});await cx.audioWorklet.addModule('worklet.js');const src=cx.createMediaStreamSource(st),no=new AudioWorkletNode(cx,'rec',{numberOfOutputs:0}),b=new Float32Array(1600);let n=0;
 no.port.onmessage=e=>{const c=e.data;for(let i=0;i<c.length;i++){b[n++]=c[i];if(n===b.length){n=0;if(atual?.vivo)N.manda('som',b.slice())}}};src.connect(no);return g={st,cx,src,no,meu:!tr,tr:tr||st.getAudioTracks()[0]}}
/* nomes e termos do roteiro, para a Apple errar menos */
const termos=()=>{const o=new Set;for(const e of window.__tp?.els||[]){const w=e.textContent.replace(/[^\p{L}-]/gu,'');if(w.length>9||w.length>3&&/^\p{Lu}/u.test(w))o.add(w)}return[...o].slice(0,100)};
let vozAviso=0;function semVoz(t){if(Date.now()-vozAviso<8000)return;vozAviso=Date.now();const nao=t==='nao';caixa(nao?'O Teleprompter não pode ouvir a sua fala':'O Ditado do Mac está desligado',nao?'Para o texto acompanhar a sua voz, permita o Teleprompter em Ajustes do Sistema, Privacidade e Segurança, Reconhecimento de Fala. A gravação funciona mesmo assim.':'O texto usa o reconhecimento de voz da Apple, que só funciona com o Ditado ligado. Ative em Ajustes do Sistema, Teclado, Ditado. A gravação funciona mesmo assim.',[['Abrir os Ajustes',()=>N.manda('abre',nao?'fala':'ditado'),1],['Agora não']])}
class Rec{constructor(){this.lang='pt-BR';this.r=[];this.id=++seq}
 async start(tr){this.vivo=true;atual=this;try{await som(tr)}catch(e){this.vivo=false;this.onerror?.({error:e.name==='NotAllowedError'?'not-allowed':'audio-capture'});return this.onend?.()}if(this.vivo)N.manda('voz',this.id,16000,termos())}
 /* a Apple às vezes recomeça a frase do zero depois de uma pausa: o que já tinha vindo é fechado antes */
 texto(x,fim){const u=this.r.at(-1),a=u&&!u.isFinal?u[0].transcript:'';let i=this.r.length-(a?1:0);if(a&&x.length<a.length*.5&&a.split(' ').length>2&&!a.toLowerCase().startsWith(x.toLowerCase().slice(0,12))){u.isFinal=true;i=this.r.length}
  if(!x&&!fim)return;const de=Math.max(0,Math.min(i,this.r.length-1));if(x)this.r[i]=Object.assign([{transcript:x,confidence:1}],{isFinal:fim});else if(this.r[i])this.r[i].isFinal=true;if(this.r.length)this.onresult?.({resultIndex:de,results:this.r})}
 fim(){if(!this.vivo)return;this.vivo=false;clearTimeout(tFim);tFim=setTimeout(()=>{if(!atual?.vivo)larga()},3000);this.onend?.()}
 stop(){this.abort()}abort(){if(atual===this)N.manda('vozPara');this.fim()}}
if(N.mac)window.webkitSpeechRecognition=window.SpeechRecognition=Rec;
function voz(t,id,x){const r=atual;if(!r||r.id!==id||!r.vivo)return;if(t==='parcial'||t==='final')return r.texto(x,t==='final');if(t==='negado'){semVoz(x);r.vivo=false;r.onerror?.({error:'aplicativo'});return}
 if(t==='erro'){console.log('voz:',x);if(/ 201 |LSRErrorDomain 1700|Dictation|Ditado/i.test(x)){semVoz('ditado');r.vivo=false;r.onerror?.({error:'aplicativo'})}else if(!/ (1110|216|301) /.test(x))r.onerror?.({error:'network'})}else if(t==='fim')r.fim()}
/* no aplicativo os botões abrem em janela comum, que fica por cima das outras */
try{Object.defineProperty(window,'documentPictureInPicture',{value:undefined})}catch{}
/* a permissão da pasta volta sozinha quando o aplicativo abre */
if(window.FileSystemHandle){const q=FileSystemHandle.prototype.queryPermission;FileSystemHandle.prototype.queryPermission=async function(o){const p=await q.call(this,o);return p==='prompt'?this.requestPermission(o).catch(()=>p):p}}

/* ---- avisos do aplicativo ---- */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function caixa(t,p,bs,extra){let d=$('dNat');d?.remove();d=el('dialog','med');d.id='dNat';d.append(el('h3','',t));if(p)d.append(el('p','obs',p));if(extra)d.append(extra);const b=el('div','bts');for(const[x,f,pr]of bs){const k=el('button',pr?'pri':'',x);k.onclick=()=>{if(f?.()!==false)d.close()};b.append(k)}d.append(b);d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d}
const lista=v=>{const u=el('ul','nvl');for(const i of v||[])u.append(el('li','',i));return u};let dB=null;
function versao(m){if(m.fase==='nova'){dB=null;caixa(`Versão ${m.versao} disponível`,`Você está na ${N.versao}. O aplicativo baixa, troca e abre de novo sozinho; as suas gravações e ajustes continuam aqui.`,[['Baixar e instalar',()=>{N.manda('instala');return false},1],['Depois'],['Pular esta versão',()=>N.manda('pula')]],lista(m.itens))}
 else if(m.fase==='baixando'){if(!dB){const p=el('div','brr');p.append(el('i'));dB=caixa(`Baixando a versão ${m.versao}`,'Pode continuar usando.',[['Esconder']],p)}const i=dB.querySelector('.brr i');if(i)i.style.width=Math.round(m.parte*100)+'%'}
 else if(m.fase==='instalando')caixa(`Instalando a versão ${m.versao}`,'O Teleprompter vai fechar e abrir de novo em alguns segundos.',[]);else if(m.fase==='emdia')caixa('Você está com a versão mais nova',`Teleprompter ${N.versao}.`,[['Certo',null,1]]);else{dB=null;caixa('Atualização',m.texto,[['Certo',null,1]])}}

/* ---- comandos que chegam dos menus, do Stream Deck e do passador ---- */
const espera=ms=>new Promise(k=>setTimeout(k,ms)),clica=q=>{const b=typeof q==='string'?document.querySelector(q):q;if(b&&!b.disabled)b.click();return!!b};
async function nav(q){if(document.body.dataset.est==='grava'||document.body.dataset.est==='pausa')return aviso('Conclua ou descarte a gravação antes de sair.');const t=()=>document.body.dataset.tela;if(q==='estudio')return t()==='estudio'||ultimo();if(t()==='estudio'){clica('#voltar');await espera(60)}if(q==='portal')return clica('#vPortal');if(t()==='portal'){(ultA&&[...document.querySelectorAll('.acard strong')].find(x=>x.textContent===ultA)?.closest('button')||document.querySelector('.acard:not(.nova)'))?.click();await espera(120)}clica(`[data-aba=${q}]`)}
let ultA='';const ultimo=async()=>{if(document.body.dataset.tela!=='portal'){clica('#vPortal');await espera(200)}clica('#continuar')};
async function faz(o){if(o.nav){await nav(o.nav);await espera(80)}if(o.video){await nav('videos');await espera(80);[...document.querySelectorAll('#cards [data-v]')].find(b=>+b.dataset.v===o.video)?.click()}
 if(o.clica)clica('#'+o.clica);if(o.s)clica(`[data-s=${o.s}]`);if(o.j)clica(`[data-j=${o.j}]`);if(o.tecla)document.body.dispatchEvent(new KeyboardEvent('keydown',{key:o.tecla,bubbles:true,cancelable:true}))}

/* ---- barra do aplicativo ---- */
const ic=n=>`<svg><use href="#i-${n}"/></svg>`,AB=[['portal','grid-3x3','Aulas'],['videos','file-text','Roteiros'],['estudio','mic','Estúdio'],['grav','headphones','Gravações'],['apr','check','Aprovação'],['cor','scissors','Cortes'],['mat','presentation','Materiais']];
addEventListener('DOMContentLoaded',()=>{const b=el('div');b.id='barra';b.innerHTML=`<div class="bi"><img src="img/galgo.png" alt=""><b>Teleprompter</b></div><nav>${AB.map(([k,i,t])=>`<button data-n="${k}">${ic(i)}<span>${t}</span></button>`).join('')}</nav><div class="bd"><span id="bRec"><i></i><b></b></span><span id="bDis" title="Espaço livre no disco"></span><button id="bVer" title="Novidades e versões">${N.versao}</button></div>`;document.body.prepend(b);
 for(const x of b.querySelectorAll('[data-n]'))x.onclick=()=>{x.blur();nav(x.dataset.n)};$('bVer').onclick=()=>clica('#ver');
 const pinta=()=>{const t=document.body.dataset.tela,e=document.body.dataset.est||'livre',a=t==='aula'?document.querySelector('[data-aba][aria-selected=true]')?.dataset.aba:t;if(t==='aula')ultA=$('titA').textContent;for(const x of b.querySelectorAll('[data-n]')){x.setAttribute('aria-pressed',x.dataset.n===a);x.disabled=(e==='grava'||e==='pausa')&&x.dataset.n!=='estudio'}
  b.dataset.est=e;$('bRec').lastChild.textContent={grava:'GRAVANDO',pausa:'PAUSADO',pratica:'PRATICANDO'}[e]||'PRONTO';document.body.classList.toggle('temB',true);N.manda('estado',{tela:t,est:e,deck:document.body.dataset.deck||'',videos:[...document.querySelectorAll('#cards [data-v]')].map(x=>({n:+x.dataset.v,t:`Vídeo ${x.dataset.v}: ${x.dataset.t||''}`}))})};
 new MutationObserver(pinta).observe(document.body,{attributes:true,attributeFilter:['data-tela','data-est','data-deck']});new MutationObserver(pinta).observe($('aula'),{subtree:true,attributes:true,attributeFilter:['aria-selected'],childList:true});
 const disco=async()=>{const n=await N.pede('disco');if(n==null)return;const G=n/1e9;$('bDis').textContent=`${G.toFixed(0)} GB livres`;$('bDis').classList.toggle('pouco',G<10)};disco();setInterval(disco,60000);
 const chave=async()=>{const c=await N.pede('chave');if(c&&!$('fchave').hidden){$('chave').value=c;$('fchave').requestSubmit()}};setTimeout(chave,700);
 setTimeout(async()=>{const v=await N.pede('recem');if(v){const n=(await(await fetch('novidades.json')).json()).versoes.find(x=>x.v===v);caixa(`Teleprompter ${v} instalado`,n?.titulo||'',[['Certo',null,1]],lista(n?.itens))}},1200);
 N.ouve((n,...a)=>({voz,versao,faz,aviso:t=>aviso(t,5000),cheia:q=>document.documentElement.classList.toggle('mcheia',q),chave,conteudo(){if($('nova'))return;const k=el('button','','Há roteiros ou slides novos. Clique para usar');k.id='nova';k.onclick=()=>{if(/grava|pausa/.test(document.body.dataset.est))return aviso('Conclua a gravação antes.');N.manda('conteudo')};document.body.append(k)}})[n]?.(...a))})})();
