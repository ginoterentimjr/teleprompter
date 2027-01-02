import * as P from './perfis.js';import{createRequire}from'module';const N=createRequire(import.meta.url)('../../neo.js');const l=P.lista('xl'),q=process.argv[2];
if(q==='lista'){console.log(JSON.stringify(l,(k,v)=>k==='i'?v.length:v));process.exit()}
const p=l.lista.find(x=>x.nome===process.argv[3])||l.lista[0],pg=q==='nova'?'nova':p.paginas[+q].id;console.log(JSON.stringify(P.instala('xl',p.id,pg,N.PADRAO_XL.slice(0,15),{Name:'Teleprompter',UUID:'br.com.ginoterentim.teleprompter',Version:'1.17.0.0'})));
