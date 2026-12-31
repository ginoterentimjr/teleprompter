# Monta a pasta do plugin: manifesto, ícones e o programa em um arquivo só. Uso: python3 monta.py <saida> <versao>
import json,re,sys,os,io,subprocess
O,V=sys.argv[1],sys.argv[2]; D=os.path.dirname(os.path.abspath(__file__)); P=O+'/br.com.ginoterentim.teleprompter.sdPlugin'; ID='br.com.ginoterentim.teleprompter'
os.makedirs(P+'/imgs/a',exist_ok=True); os.makedirs(P+'/bin',exist_ok=True); A=json.load(open(D+'/acoes.json')); I=json.load(open(D+'/icones.json'))
s=lambda n,c,w:f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{w}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{I[n]}</svg>'
for a in A:
    open(f"{P}/imgs/a/{a['id']}.svg",'w').write(s(a['icone'],'#fff',20)); open(f"{P}/imgs/a/{a['id']}-tecla.svg",'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><rect width="72" height="72" fill="#2A201A"/><g transform="translate(18 18) scale(1.5)" fill="none" stroke="#F3E9DF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{I[a["icone"]]}</g></svg>')
open(P+'/imgs/categoria.svg','w').write(s('mic','#fff',28))
for n,f in (('plugin.png','icone256.png'),('plugin@2x.png','icone512.png')): open(P+'/imgs/'+n,'wb').write(open(D+'/../fonte/'+f,'rb').read())
json.dump({"$schema":"https://schemas.elgato.com/streamdeck/plugins/manifest.json","UUID":ID,"Name":"Teleprompter","Version":V+".0","Author":"Gino Terentim","Description":"Grave, marque e conduza o Teleprompter pelo Stream Deck e pelo Stream Deck Pedal, com o tempo ao vivo nas teclas.","Category":"Teleprompter","CategoryIcon":"imgs/categoria","Icon":"imgs/plugin","CodePath":"bin/plugin.mjs","SDKVersion":2,"Software":{"MinimumVersion":"6.5"},"OS":[{"Platform":"mac","MinimumVersion":"12"},{"Platform":"windows","MinimumVersion":"10"}],"Nodejs":{"Version":"20"},
 "Actions":[{"UUID":f"{ID}.{a['id']}","Name":a['nome'],"Tooltip":a['dica'],"Icon":f"imgs/a/{a['id']}","Controllers":["Keypad"],"UserTitleEnabled":False,"DisableAutomaticStates":True,"States":[{"Image":f"imgs/a/{a['id']}-tecla"}]} for a in A]},open(P+'/manifest.json','w'),ensure_ascii=False,indent=1)
