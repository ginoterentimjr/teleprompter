/* Contexto de uma marcação: a partir do instante do clique, acha onde a ideia começa e onde termina.
   Regras de leitura, sem enviar nada para fora: frase inteira, atraso natural do clique, frases que dependem da anterior e explicações que continuam. Sem tela, para poder ser testado. */
const Contexto=(()=>{
const lim=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(),FIM=/[.!?…]["”')]?$/;
/* começos que só fazem sentido com o que veio antes */
const ANTES=/^(e|mas|so que|porem|entao|por isso|por causa disso|porque|pois|ou seja|quer dizer|isso|isto|esse|essa|esses|essas|nesse|nessa|nisso|disso|desse|dessa|ele|ela|eles|elas|dele|dela|deles|delas|ai|dai|assim|portanto|logo|tambem|alem disso|no fundo|o resultado|a resposta|ja|e ai|nem|ou)\b/;
/* começos que continuam explicando o que acabou de ser dito */
const DEPOIS=/^(ou seja|quer dizer|porque|por isso|por causa disso|isso (e|quer|significa|mostra|vale)|em outras palavras|e por isso|entao|portanto)\b/;
/* frases a partir das palavras ditas: {w,t,p}. corte: instantes que não podem ficar dentro de uma frase */
function frases(o,quebra=new Set){const L=[];let a=[];const fecha=()=>{if(a.length)L.push({a:a[0].t,b:a.at(-1).t+.45,p:a.find(x=>x.p>=0)?.p??-1,n:a.length,t:a.map(x=>x.w).join(' ')});a=[]};
 for(const x of o){if(a.length&&(quebra.has(x.p)||x.t-a.at(-1).t>2.2&&a.at(-1).p<0||a.length>70))fecha();a.push(x);if(FIM.test(x.w))fecha()}fecha();for(let i=0;i+1<L.length;i++)L[i].b=Math.min(Math.max(L[i].b,L[i].a+.2),L[i+1].a);return L}
/* devolve {i,j,por}: da frase i até a frase j */
function ideia(F,t,cenas=[]){if(!F.length)return{i:0,j:-1,por:''};let k=F.findLastIndex(f=>f.a<=t);if(k<0)k=0;const cena=f=>cenas.findLast(c=>c<=f.p)??-1,junto=(x,y)=>x>=0&&y<F.length&&(F[x].p<0||F[y].p<0||cena(F[x])===cena(F[y])),por=[];
 /* quem clica reage um pouco depois de falar */
 if(k>0&&t-F[k].a<1.3&&junto(k-1,k)&&F[k-1].n>2){k--;por.push('você clicou logo depois de terminar a frase')}
 let i=k,j=k,n=F[k].n;const cabe=x=>n+x<=75;
 for(let v=0;v<3&&i>0&&junto(i-1,i)&&cabe(F[i-1].n);v++){const l=lim(F[i].t),q=/\?["”')]?$/.test(F[i-1].t);if(ANTES.test(l))por.push(`“${F[i].t.split(' ').slice(0,2).join(' ').replace(/[,.]$/,'')}” depende da frase anterior`);else if(q)por.push('a pergunta vem junto com a resposta');else if(n<6)por.push('a frase sozinha era curta');else break;i--;n+=F[i].n}
 for(let v=0;v<2&&j+1<F.length&&junto(j,j+1)&&cabe(F[j+1].n);v++){const l=lim(F[j+1].t);if(/[?:]["”')]?$/.test(F[j].t)&&j===k)por.push(/\?/.test(F[j].t)?'a resposta vem junto com a pergunta':'a frase continua na seguinte');else if(DEPOIS.test(l))por.push('a frase seguinte explica esta');else break;j++;n+=F[j].n}
 return{i,j,por:[...new Set(por)].slice(0,2).join('; ')}}
/* tudo de uma vez para uma gravação: frases, trecho escolhido e motivo. O ajuste feito à mão (de, ate) vale mais */
function de(m,n,o){const q=new Set([...(m.cenas||[]).map(c=>c.palavra),...(m.paragrafos||[])]),F=frases(o,q);
 if(n.tipo==='corte'){const f=F.filter(x=>x.a<n.tempo-.05),d=n.desde??n.tempo-6;let i=f.findIndex(x=>x.b>d+.25);if(i<0)i=Math.max(0,f.length-1);return{F:f,i,j:f.length-1,por:''}}
 if(n.de!=null){let i=F.findIndex(x=>x.b>n.de+.16),j=F.findLastIndex(x=>x.a<n.ate-.05);if(i>=0&&j>=i)return{F,i,j,por:'',mao:true}}
 return{F,...ideia(F,n.tempo,(m.cenas||[]).map(c=>c.palavra))}}
return{frases,ideia,de,lim}})();
if(typeof module!=='undefined')module.exports=Contexto;
