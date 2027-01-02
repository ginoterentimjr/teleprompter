/* Base do teleprompter: utilidades, armazenamento, pasta no computador e pacote de áudio */
const $=i=>document.getElementById(i);
const LS={g(k,d){try{return JSON.parse(localStorage.getItem('tpcv.'+k))??d}catch{return d}},s(k,v){try{localStorage.setItem('tpcv.'+k,JSON.stringify(v))}catch{}},x(k){try{localStorage.removeItem('tpcv.'+k)}catch{}}};
const mmss=s=>{s=Math.max(0,Math.round(s));return String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const svg=n=>{const N='http://www.w3.org/2000/svg',s=document.createElementNS(N,'svg'),u=document.createElementNS(N,'use');u.setAttribute('href','#i-'+n);s.append(u);return s};
const icone=(b,n)=>b.querySelector('use').setAttribute('href','#i-'+n);
const bot=(n,t,f,c)=>{const b=el('button',c);b.type='button';if(n)b.append(svg(n));b.append(t);b.onclick=f;return b};
let tA;function aviso(t,ms=6000){const a=$('aviso');a.textContent=t;try{a.hidePopover()}catch{}try{a.showPopover()}catch{}clearTimeout(tA);tA=setTimeout(()=>{try{a.hidePopover()}catch{}},ms)}
function confirma(t,p,sim,nao='Cancelar'){return new Promise(ok=>{const d=$('dC');$('cT').textContent=t;$('cP').textContent=p;$('cS').textContent=sim;$('cN').textContent=nao;let r=false;$('cS').onclick=()=>{r=true;d.close()};$('cN').onclick=()=>d.close();d.onclose=()=>ok(r);d.showModal();$('cN').focus()})}
/* ---- banco do navegador: p partes de áudio, t gravações, a aulas criadas aqui, c configurações ---- */
let bd=null;const memoria={};
function abreBD(){return bd??=new Promise(ok=>{try{const r=indexedDB.open('tpcv',2);r.onupgradeneeded=()=>{for(const s of 'ptac')if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s)};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>ok(null);r.onblocked=()=>aviso('Feche as outras abas do teleprompter para continuar.')}catch{ok(null)}})}
async function op(st,md,f){const b=await abreBD();if(!b)return null;return new Promise((ok,no)=>{const t=b.transaction(st,md),q=f(t.objectStore(st));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})}
const chP=(id,i)=>id+':'+String(i).padStart(5,'0');
/* ---- wav e zip ---- */
const TC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c}return t})();
const crc=(c,u)=>{for(let i=0;i<u.length;i++)c=TC[(c^u[i])&255]^c>>>8;return c};
function cabWav(n,sr){const d=new DataView(new ArrayBuffer(44)),w=(o,s)=>[...s].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,sr,true);d.setUint32(28,sr*3,true);d.setUint16(32,3,true);d.setUint16(34,24,true);w(36,'data');d.setUint32(40,n,true);return new Uint8Array(d.buffer)}
async function wav(m){if(m.arq){const f=await(await m.arq.getFileHandle(m.nome+'.wav')).getFile();return[new Uint8Array(await f.arrayBuffer())]}
 const o=[];for(let i=0;i<m.partes;i++){const k=chP(m.id,i);o.push(memoria[k]||await op('p','readonly',s=>s.get(k)))}const p=o.filter(Boolean);return[cabWav(p.reduce((s,b)=>s+b.length,0),m.sr),...p]}
function zip(arqs){const te=new TextEncoder(),out=[],cen=[];let off=0;for(const[a,ps]of arqs){const nm=te.encode(a);let c=-1,n=0;for(const p of ps){c=crc(c,p);n+=p.length}c=(c^-1)>>>0;const h=(ass,x)=>{const d=new DataView(new ArrayBuffer(x?46:30));let o=0;const s=v=>{d.setUint16(o,v,true);o+=2},l=v=>{d.setUint32(o,v,true);o+=4};l(ass);if(x)s(20);s(20);s(0x800);s(0);s(0);s(0x5C21);l(c);l(n);l(n);s(nm.length);s(0);if(x){s(0);s(0);s(0);l(0);l(off)}return new Uint8Array(d.buffer)};cen.push(h(0x02014b50,1),nm);out.push(h(0x04034b50),nm,...ps);off+=30+nm.length+n}
 const tc=cen.reduce((s,b)=>s+b.length,0),d=new DataView(new ArrayBuffer(22));d.setUint32(0,0x06054b50,true);d.setUint16(8,arqs.length,true);d.setUint16(10,arqs.length,true);d.setUint32(12,tc,true);d.setUint32(16,off,true);return new Blob([...out,...cen,new Uint8Array(d.buffer)],{type:'application/zip'})}
function salvaArq(nome,dado){const a=document.createElement('a');a.href=URL.createObjectURL(dado);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const tempos=m=>({versao:2,id:m.id,aula:m.aula||'cadeia-de-valor',video:m.v,taxa:m.sr,duracao:m.am/m.sr,cenas:m.cenas,palavras:m.palavras,marcas:m.marcas,marcacoes:(m.notas||[]).map(n=>n.tipo==='importante'?{...n,trecho:faixa(m,n)}:n),ouviu:m.ouviu||[],paragrafos:m.paragrafos||[],fora:foraDe(m),remendo:m.remendo,qualidade:m.q,camera:m.vd,trechos_camera:m.segs});
/* trechos fora do roteiro; sem o reconhecimento de voz não há como saber */
function foraDe(m){try{return m.ouviu?.length?Fala.foras(m):[]}catch{return[]}}
const nomeG=m=>{const d=new Date(m.id),z=n=>String(n).padStart(2,'0');return m.nome||`Video-${z(m.v)}_${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}_${z(d.getHours())}h${z(d.getMinutes())}m${z(d.getSeconds())}`};
/* transcrição e legenda prontas, a partir do que foi ouvido durante a gravação */
/* vídeo da câmera: pedaços guardados à parte, nunca todos juntos na memória */
const parteV=async(m,i)=>{const k=chP(m.id+'v',i);return memoria[k]||await op('p','readonly',s=>s.get(k))};
async function videoDe(m){const n=nomeG(m)+'_camera.'+m.vd.ext;if(m.arq)return(await m.arq.getFileHandle(n)).getFile();const o=[];for(let i=0;i<m.vd.n;i++){const b=await parteV(m,i);if(b)o.push(b)}return new Blob(o,{type:m.vd.tipo})}
/* highlights: só existe se algo foi marcado como Importante */
function highlights(m,a){const L=(m.notas||[]).filter(n=>n.tipo==='importante');if(!L.length)return null;const v=(a.videos||[]).find(x=>x.n===m.v);return Pacote.docx('Highlights do Vídeo '+m.v,`${a.titulo}${v?' · '+v.titulo:''} · ${L.length} ${L.length===1?'ponto importante':'pontos importantes'}${m.editado?' · tempos do material editado':' · tempos da gravação bruta'}`,L.map(n=>{const c=faixa(m,n);return{cena:(m.cenas||[]).findLast(z=>z.palavra<=n.palavra)?.nome||'Vídeo '+m.v,tempo:c.de!=null?mmss(c.de)+' a '+mmss(c.ate):mmss(n.tempo),texto:c.texto||'Sem fala reconhecida neste ponto.',nota:n.comentario}}))}
function falas(m,a){const v=(a.videos||[]).find(x=>x.n===m.v),n=nomeG(m),te=new TextEncoder();try{return[[n+'_transcricao.txt',te.encode('\ufeff'+Fala.texto(m,`${a.titulo} · Vídeo ${m.v}${v?': '+v.titulo:''}`))],[n+'_legenda.srt',te.encode(Fala.srt(m))]]}catch(e){console.warn(e);return[]}}
/* ---- pasta do computador (Dropbox, por exemplo): cópia de cada gravação e das aulas criadas aqui ---- */
const n0=x=>'câmera.'+x;
const Pasta={h:null,ok:false,pode:!!window.showDirectoryPicker,
 async inicia(){if(!this.pode)return;try{this.h=await op('c','readonly',s=>s.get('pasta'))||null;if(this.h)this.ok=await this.h.queryPermission({mode:'readwrite'})==='granted'}catch{this.h=null}},
 async escolhe(){if(this.h&&!this.ok)this.ok=await this.h.requestPermission({mode:'readwrite'})==='granted';else{this.h=await showDirectoryPicker({id:'teleprompter',mode:'readwrite',startIn:'documents'});await op('c','readwrite',s=>s.put(this.h,'pasta'));this.ok=true}return this.ok},
 limpo:t=>t.replace(/[^\p{L}\p{N} ._-]/gu,' ').replace(/\s+/g,' ').trim()||'Aula',
 dir(a,criar=true){return this.h.getDirectoryHandle(this.limpo(a.titulo),{create:criar})},
 /* grava em pedaços, conta quanto já foi e, no fim, confere o tamanho no disco */
 env:null,conta(nome,f,t,fim){if(!this.env)return;Object.assign(this.env,{nome,f,t,fim,em:Date.now()});if(fim)this.env.ok.push([nome,t]);dispatchEvent(new Event('pasta-envio'))},
 async escreve(d,nome,ps){const h=await d.getFileHandle(nome,{create:true}),f=await h.createWritable(),B=ps.map(p=>p instanceof Blob?p:new Blob([p])),t=B.reduce((s,b)=>s+b.size,0);let n=0;for(const b of B)for(let i=0;i<b.size;i+=4194304){const q=b.slice(i,i+4194304);await f.write(q);n+=q.size;this.conta(nome,n,t)}await f.close();if((await h.getFile()).size!==t)throw Error('O arquivo '+nome+' ficou incompleto na pasta');this.conta(nome,t,t,true)},
 /* Gravações / Vídeo 01 - título / Bruto e Editado */
 async grav(a,criar=true){return(await this.dir(a,criar)).getDirectoryHandle('Gravações',{create:criar})},
 nomeV(m,a){const v=(a.videos||[]).find(x=>x.n===m.v);return this.limpo(`Vídeo ${String(m.v).padStart(2,'0')}${v?' - '+v.titulo:''}`)},
 async sub(m,a,q,criar=true){const g=await this.grav(a,criar),k=`Vídeo ${String(m.v).padStart(2,'0')}`;let d=null;for await(const[n,h]of g.entries())if(h.kind==='directory'&&(n===k||n.startsWith(k+' '))){d=h;break}d??=await g.getDirectoryHandle(this.nomeV(m,a),{create:criar});return d.getDirectoryHandle(q,{create:criar})},
 async guarda(m,a){const d=await this.sub(m,a,'Bruto'),n=nomeG(m);await this.escreve(d,n+'.wav',await wav(m));await this.escreve(d,n+'_tempos.json',[JSON.stringify(tempos(m))]);for(const[x,u]of falas(m,a))await this.escreve(d,x,[u]);{const h=highlights(m,a);if(h)await this.escreve(d,n+'_highlights.docx',[h])}if(m.vd?.n){const f=await(await d.getFileHandle(n+'_camera.'+m.vd.ext,{create:true})).createWritable();let n=0;for(let i=0;i<m.vd.n;i++){const b=await parteV(m,i);if(b){await f.write(b);n+=b.size;this.conta(n0(m.vd.ext),i+1,m.vd.n)}}await f.close();this.conta(n0(m.vd.ext),n,n,true)}},
 async tempos(m,a){const d=m.arq||await this.sub(m,a,'Bruto'),h=highlights(m,a);if(h)await this.escreve(d,nomeG(m)+'_highlights.docx',[h]);else await d.removeEntry(nomeG(m)+'_highlights.docx').catch(()=>{});await this.escreve(d,nomeG(m)+'_tempos.json',[JSON.stringify(tempos(m))]);for(const[x,u]of falas(m,a))await this.escreve(d,x,[u])},
 async apaga(m,a){const L=['.wav','_tempos.json','_transcricao.txt','_legenda.srt','_camera.mp4','_camera.webm','_editado.wav','_editado.mp4','_highlights.docx','_editado_transcricao.txt','_editado_legenda.srt','_editado_highlights.docx'];for(const f of[()=>this.grav(a,false),()=>this.sub(m,a,'Bruto',false),()=>this.sub(m,a,'Editado',false)])try{const d=await f();for(const x of L)await d.removeEntry(nomeG(m)+x).catch(()=>{})}catch{}},
 async lista(a){const o=[],le=async d=>{for await(const[n,h]of d.entries())if(h.kind==='file'&&n.endsWith('_tempos.json'))try{const j=JSON.parse(await(await h.getFile()).text());if(j.aula===a.id&&j.id&&!o.some(x=>x.id===j.id))o.push({id:j.id,aula:j.aula,v:j.video,sr:j.taxa,am:j.duracao*j.taxa,marcas:j.marcas,palavras:j.palavras,cenas:j.cenas,notas:(j.marcacoes||[]).map(({trecho,...n})=>n),ouviu:j.ouviu||[],paragrafos:j.paragrafos||[],remendo:j.remendo,q:j.qualidade,vd:j.camera,segs:j.trechos_camera,arq:d,nome:n.slice(0,-12),pasta:true})}catch{}};try{const g=await this.grav(a,false);await le(g);for await(const[,h]of g.entries())if(h.kind==='directory')try{await le(await h.getDirectoryHandle('Bruto'))}catch{}}catch{}return o},
 async paraAprovar(a){return(await this.dir(a)).getDirectoryHandle('Para aprovar',{create:true})},
 async guardaAula(a){await this.escreve(await this.dir(a),'aula.json',[JSON.stringify(a)])},
 async aulas(){const o=[];try{for await(const[,h]of this.h.entries())if(h.kind==='directory')try{o.push(JSON.parse(await(await(await h.getFileHandle('aula.json')).getFile()).text()))}catch{}}catch{}return o}};
/* ---- conteúdo cifrado do repositório ---- */
const Cofre={k:null,b64:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),
 async abre(arq){const u=new Uint8Array(await(await fetch(arq,{cache:'no-cache'})).arrayBuffer());return crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},this.k,u.slice(12))},
 async chave(c){this.k=await crypto.subtle.importKey('raw',this.b64(c),'AES-GCM',false,['decrypt']);return JSON.parse(new TextDecoder().decode(await this.abre('conteudo.bin')))}};
/* ---- PDF em imagens ---- */
async function pdfImagens(buf,passo){const P=await import('./pdfjs/pdf.js');P.GlobalWorkerOptions.workerSrc='pdfjs/worker.js';const d=await P.getDocument({data:buf,isEvalSupported:false}).promise,o=[];
 for(let i=1;i<=d.numPages;i++){passo?.(i,d.numPages);const p=await d.getPage(i),v0=p.getViewport({scale:1}),v=p.getViewport({scale:1920/v0.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;o.push(c.toDataURL('image/jpeg',.85))}return o}
