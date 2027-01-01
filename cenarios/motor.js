/* Cenário: troca o que está atrás do professor, quadro a quadro, antes da gravação.
   Roda num Worker: continua no mesmo ritmo com a janela encoberta ou minimizada.
   Com fundo verde, o recorte é pela cor. Sem fundo verde, um modelo de segmentação (MediaPipe Selfie, Apache 2.0) encontra a pessoa. */
importScripts('tflite-simd.js');
const LW=256,LH=144,N=LW*LH;
let gl,cv,P={},T={},F={},vao,W=0,H=0,cfg={verde:false,forca:0,borda:0,tipo:'imagem'},fundo=null,mini=null,novoFundo=false,seg=null,segErro=false;
let bruto=new Uint8Array(N*4),masc=new Float32Array(N),mascB=new Uint8Array(N*4),chave=null,cob=null,semVerde=0,usaSeg=false,parc=false,nq=0,ms=0,fim=false;
const VS=`#version 300 es
in vec2 p;out vec2 v;uniform float fy;void main(){v=p*.5+.5;if(fy>.5)v.y=1.-v.y;gl_Position=vec4(p,0,1);}`;
const CAB=`#version 300 es
precision highp float;in vec2 v;out vec4 o;`;
const FS={
 /* cópia reduzida, com média de 16 pontos para não serrilhar */
 peq:CAB+`uniform sampler2D f;uniform vec2 px;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)for(int j=0;j<4;j++)c+=texture(f,v+(vec2(i,j)-1.5)*px*.25).rgb;o=vec4(c/16.,1);}`,
 /* máscara em tamanho cheio */
 masc:CAB+`uniform sampler2D f,s;uniform vec3 k;uniform vec2 sp,px;uniform float verde,kv,forca,parc;
 float gr(vec3 c){return (c.g-max(c.r,c.b))/(c.g+.10);}
 void main(){vec3 c=texture(f,v).rgb;vec4 q=texture(s,v);
  if(verde>.5){vec3 m=c*.5;m+=.125*(texture(f,v+vec2(px.x,0)).rgb+texture(f,v-vec2(px.x,0)).rgb+texture(f,v+vec2(0,px.y)).rgb+texture(f,v-vec2(0,px.y)).rgb);
   float g=gr(m)/kv,nuc=smoothstep(.9,1.,q.b);float lo=mix(.16,.62,nuc)-forca*.10,hi=mix(.58,.97,nuc)-forca*.18;
   float a=1.-smoothstep(lo,hi,g);if(parc>.5)a=mix(smoothstep(.45,.75,q.r),a*smoothstep(.25,.7,q.g),smoothstep(.2,.8,q.a));o=vec4(a,a,a,1);}
  else{/* a borda da pessoa segue a borda da imagem: média da máscara pesada pela semelhança de cor */
   float n=0.,t=0.;for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){vec2 d=vec2(i,j);vec2 u=v+d*sp*.75;vec3 e=texture(f,u).rgb-c;float w=exp(-dot(d,d)*.10-dot(e,e)*34.);n+=w*texture(s,u).r;t+=w;}
   float a=n/t;a=smoothstep(.34+forca*.14,.70+forca*.14,a);o=vec4(a,a,a,1);}}`,
 /* fundo desfocado: só a parte que não é a pessoa entra na conta */
 pre:CAB+`uniform sampler2D f,m;void main(){float a=1.-smoothstep(.0,.35,texture(m,v).r);o=vec4(texture(f,v).rgb*a,a);}`,
 bor:CAB+`uniform sampler2D f;uniform vec2 d;void main(){vec4 c=vec4(0);float t=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/22.);c+=w*texture(f,v+float(i)*d);t+=w;}o=c/t;}`,
 comp:CAB+`uniform sampler2D f,m,b,n;uniform vec2 px;uniform vec3 k;uniform float verde,borda,nor;
 void main(){float a=0.,t=0.;float r=1.+max(borda,0.)*1.2;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);a+=w*texture(m,v+vec2(i,j)*px*r).r;t+=w;}a/=t;float a0=a;
  a=smoothstep((verde>.5?.36:.14)+borda*.12,.96,a);
  vec3 c=texture(f,v).rgb;vec4 q=texture(b,v);vec3 B=nor>.5?q.rgb/max(q.a,.02):q.rgb;
  if(verde>.5){/* tira do contorno o verde que se misturou nele */vec3 u=clamp((c-(1.-a0)*k)/max(a0,.35),0.,1.);c=mix(u,c,smoothstep(.9,1.,a0));float l=mix(max(c.r,c.b),(c.r+c.b)*.5,mix(.98,.7,smoothstep(.75,1.,a)));float e=max(c.g-l,0.);c.g-=e;c+=e*.22;}
  /* um pouco da luz do cenário na borda, para a pessoa pertencer ao lugar */
  float e=a*(1.-a)*4.;vec3 L=texture(n,v).rgb;c=mix(c,1.-(1.-c)*(1.-L*.35),e*.6);
  o=vec4(mix(B,c,a),1);}`};
function prog(fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
function tex(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);return t}
function alvo(w,h){const t=tex(w,h),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
function desenha(p,a,ts,us,fy){gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,a?a.f:null);gl.viewport(0,0,a?a.w:W,a?a.h:H);let i=0;for(const[n,t]of Object.entries(ts)){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u[n],i++)}for(const[n,x]of Object.entries(us||{}))if(p.u[n]!=null)Array.isArray(x)?gl['uniform'+x.length+'f'](p.u[n],...x):gl.uniform1f(p.u[n],x);gl.uniform1f(p.u.fy,fy?1:0);gl.drawArrays(gl.TRIANGLES,0,3)}
function prepara(w,h){W=w;H=h;if(!cv){cv=new OffscreenCanvas(w,h);gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,desynchronized:true,powerPreference:'high-performance'});if(!gl)throw Error('sem WebGL');vao=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vao);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(const k in FS)P[k]=prog(FS[k]);T.f=tex();T.s=tex(LW,LH);T.b=tex();T.n=tex();F.p=alvo(LW,LH)}
 cv.width=w;cv.height=h;for(const k of['m','d1','d2'])if(F[k]){gl.deleteTexture(F[k].t);gl.deleteFramebuffer(F[k].f)}F.m=alvo(w,h);F.d1=alvo(w>>2,h>>2);F.d2=alvo(w>>2,h>>2);novoFundo=true}
/* ---- encontrar a pessoa ---- */
async function carregaSeg(){if(seg||segErro)return;segErro=true;try{const m=await createTFLiteSIMDModule({locateFile:f=>f}),r=await fetch('selfie_segmentation_landscape.tflite');if(!r.ok)throw Error('modelo');const b=new Uint8Array(await r.arrayBuffer());m.HEAPU8.set(b,m._getModelBufferMemoryOffset());if(m._loadModel(b.byteLength)!==0)throw Error('modelo');seg=m;segErro=false}catch(e){postMessage({t:'aviso',q:'seg',e:String(e)})}}
function pessoa(){const I=seg._getInputMemoryOffset()/4,O=seg._getOutputMemoryOffset()/4,X=seg.HEAPF32;for(let i=0;i<N;i++){X[I+i*3]=bruto[i*4]/255;X[I+i*3+1]=bruto[i*4+1]/255;X[I+i*3+2]=bruto[i*4+2]/255}seg._runInference();for(let i=0;i<N;i++){const n=X[O+i],a=masc[i],d=Math.abs(n-a);masc[i]=d>.3?n:a+(n-a)*.55}}
/* três versões da máscara: a própria (r), bem aumentada para limpar as laterais (g) e diminuída, só o miolo do corpo (b) */
const t1=new Float32Array(N),t2=new Float32Array(N);
function corre(s,d,r,max){for(let pas=0;pas<2;pas++){const a=pas?t2:s,b=pas?d:t2,n=pas?LH:LW,m=pas?LW:LH,ps=pas?LW:1,pl=pas?1:LW;for(let l=0;l<m;l++)for(let i=0;i<n;i++){let v=max?0:1;for(let k=Math.max(0,i-r),e=Math.min(n-1,i+r);k<=e;k+=Math.max(1,r>>2)){const x=a[l*pl+k*ps];if(max?x>v:x<v)v=x}b[l*pl+i*ps]=v}}}
const gordo=new Float32Array(N),magro=new Float32Array(N),perto=new Float32Array(N).fill(1),vd=new Float32Array(N);
function mandaSeg(tudo){if(tudo){corre(masc,gordo,3,true);corre(masc,magro,5,false);if(parc){/* onde o tecido não chega, vale a silhueta */for(let i=0;i<N;i++){const R=bruto[i*4],G=bruto[i*4+1],B=bruto[i*4+2];vd[i]=G>38&&G>R*1.22&&G>B*1.18?1:0}corre(vd,perto,5,true)}}for(let i=0;i<N;i++){const j=i*4;mascB[j]=masc[i]*255;mascB[j+1]=gordo[i]*255;mascB[j+2]=magro[i]*255;mascB[j+3]=perto[i]*255}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T.s);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,LW,LH,0,gl.RGBA,gl.UNSIGNED_BYTE,mascB)}
/* ---- medir o verde: a cor do tecido vem da própria imagem e acompanha a luz ---- */
function medeVerde(){let r=0,g=0,b=0,n=0,t=0,l2=0;const xs=LW*.14|0,ys=LH*.14|0,ym=LH*.72|0;for(let y=0;y<ym;y+=2)for(let x=0;x<LW;x+=2){if(!(x<xs||x>=LW-xs||y<ys))continue;t++;const i=(y*LW+x)*4,R=bruto[i],G=bruto[i+1],B=bruto[i+2];if(G>38&&G>R*1.22&&G>B*1.18){r+=R;g+=G;b+=B;l2+=G*G;n++}}
 cob=n/t;if(n>t*.06){const c=[r/n/255,g/n/255,b/n/255],q=chave?.12:1;chave=chave?chave.map((v,i)=>v+(c[i]-v)*q):c;chave.irr=Math.sqrt(Math.max(0,l2/n-(g/n)**2))/(g/n);semVerde=0}else semVerde++;
 parc=cob<(parc?.985:.965);if(semVerde>6)usaSeg=true;else if(n>t*.10)usaSeg=false}
function luz(){let c=0,nc=0,b=0,nb=0,q=0;for(let y=0;y<LH;y+=3)for(let x=0;x<LW;x+=3){const i=(y*LW+x)*4,l=.2126*bruto[i]+.7152*bruto[i+1]+.0722*bruto[i+2],X=x/LW,Y=y/LH;if(X>.33&&X<.67&&Y>.15&&Y<.74){c+=l;nc++;if(l>250)q++}else if(X<.21||X>.78){b+=l;nb++}}return{rosto:c/nc,fundo:b/nb,queima:q/nc}}
function quadro(f){const w=f.displayWidth,h=f.displayHeight;if(w!==W||h!==H)prepara(w,h);
 if(novoFundo&&fundo){for(const[t,i]of[[T.b,fundo],[T.n,mini]]){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,i)}novoFundo=false}
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T.f);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,f);
 const medir=cfg.verde&&(nq<8||nq%12===0);if(!cfg.verde)usaSeg=true;
 const precisa=usaSeg||(nq%(parc?2:4)===0),ler=precisa||medir||nq%15===0;
 if(ler){desenha(P.peq,F.p,{f:T.f},{px:[1/LW,1/LH]});gl.readPixels(0,0,LW,LH,gl.RGBA,gl.UNSIGNED_BYTE,bruto)}
 if(medir)medeVerde();
 const v=cfg.verde&&!usaSeg&&!!chave;
 if(seg&&precisa){pessoa();mandaSeg(v)}
 const k=chave||[0,1,0],kv=Math.max(.12,(k[1]-Math.max(k[0],k[2]))/(k[1]+.10)),px=[1/W,1/H];
 desenha(P.masc,F.m,{f:T.f,s:T.s},{verde:v?1:0,k:[...k],kv,forca:cfg.forca,parc:parc&&seg?1:0,sp:[1/LW,1/LH],px});
 let B=T.b,nor=0;if(cfg.tipo==='desfoque'){desenha(P.pre,F.d1,{f:T.f,m:F.m.t});const q=[1/F.d1.w,1/F.d1.h],z=.8+cfg.nivel*1.4;for(let i=0;i<2;i++){desenha(P.bor,F.d2,{f:F.d1.t},{d:[q[0]*z,0]});desenha(P.bor,F.d1,{f:F.d2.t},{d:[0,q[1]*z]})}B=F.d1.t;nor=1}
 desenha(P.comp,null,{f:T.f,m:F.m.t,b:B,n:cfg.tipo==='desfoque'?T.f:T.n},{px,k:[...k],verde:v?1:0,borda:cfg.borda,nor},true);nq++;
 if(nq%15===0)postMessage({t:'luz',...luz(),cob,irr:chave?.irr??null,modo:v?'verde':'pessoa',verde:cfg.verde,parc,nq,ms:+ms.toFixed(1),w:W,h:H})}
const pronto=()=>(cfg.tipo==='desfoque'||fundo)&&(seg||segErro&&cfg.verde);
async function corrida(rd,wr){const L=rd.getReader(),E=wr.getWriter();let ja=false,erro=0;try{for(;;){const{done,value:f}=await L.read();if(done||fim){f?.close();break}
  if(!pronto()&&!erro){f.close();continue}
  let s=f;if(!erro)try{const t=performance.now();quadro(f);if(gl.isContextLost())throw Error('placa de vídeo');s=new VideoFrame(cv,{timestamp:f.timestamp,duration:f.duration??undefined,alpha:'discard'});f.close();ms+=(performance.now()-t-ms)*.1}catch(e){erro=1;s=f;postMessage({t:'erro',e:String(e?.message||e)})}
  try{await E.write(s)}catch{s.close();break}
  if(!ja){ja=true;postMessage({t:'pronto'})}}}catch(e){postMessage({t:'erro',e:String(e?.message||e)})}
 try{await E.close()}catch{}L.cancel().catch(()=>{});postMessage({t:'fim'})}
onmessage=e=>{const d=e.data;if(d.t==='cfg'){Object.assign(cfg,d.cfg);if(d.fundo){fundo?.close();mini?.close();fundo=d.fundo;mini=d.mini;novoFundo=true}if(!cfg.verde){chave=null;cob=null}else if(d.novo){usaSeg=false;semVerde=0}}else if(d.t==='liga'){carregaSeg();corrida(d.entra,d.sai)}else if(d.t==='desliga'){fim=true}};
