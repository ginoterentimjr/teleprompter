const{contextBridge:c,ipcRenderer:r}=require('electron');const i=JSON.parse(process.argv.find(a=>a.startsWith('--tp=')).slice(5));
c.exposeInMainWorld('nativo',{...i,manda:(n,...a)=>r.send('tp',n,...a),pede:(n,...a)=>r.invoke('tp',n,...a),ouve:f=>r.on('tp',(_,n,...a)=>f(n,...a))});
