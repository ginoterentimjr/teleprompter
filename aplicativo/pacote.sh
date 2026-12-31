#!/bin/bash
# Gera o instalador, o disco e o pacote da atualização.
set -euo pipefail; cd "$(dirname "$0")"; V=$(node -p "require('./homologado.json').versao"); ID=br.com.ginoterentim.teleprompter; A=build/Teleprompter.app
rm -f "$A/Contents/Resources/app/teste.js"; codesign --force --sign - --identifier "$ID" --requirements "=designated => identifier \"$ID\"" "$A"; codesign --verify --deep --strict "$A"
ditto -c -k --keepParent "$A" dist/Teleprompter.zip
R=build/raiz; mkdir -p $R/Applications build/dmg; ditto "$A" $R/Applications/Teleprompter.app; pkgbuild --analyze --root $R build/c.plist >/dev/null; plutil -replace 0.BundleIsRelocatable -bool NO build/c.plist
pkgbuild --root $R --component-plist build/c.plist --scripts instalador --identifier $ID.pkg --version "$V" --install-location / build/base.pkg >/dev/null
cat > build/d.xml <<X
<?xml version="1.0" encoding="utf-8"?><installer-gui-script minSpecVersion="1"><title>Teleprompter Studio $V</title><options customize="never" hostArchitectures="arm64,x86_64"/><domains enable_localSystem="true"/><choices-outline><line choice="a"/></choices-outline><choice id="a"><pkg-ref id="$ID.pkg"/></choice><pkg-ref id="$ID.pkg">base.pkg</pkg-ref></installer-gui-script>
X
productbuild --distribution build/d.xml --package-path build dist/Teleprompter.pkg >/dev/null
ditto "$A" build/dmg/Teleprompter.app; ln -sf /Applications build/dmg/Aplicativos; hdiutil create -volname "Teleprompter" -srcfolder build/dmg -ov -format UDZO dist/Teleprompter.dmg >/dev/null
node -e "
const fs=require('fs'),c=require('crypto'),z=fs.readFileSync('dist/Teleprompter.zip'),n=JSON.parse(fs.readFileSync('build/app/site/novidades.json')).versoes.find(x=>x.v==='$V');
fs.writeFileSync('dist/versao.json',JSON.stringify({versao:'$V',titulo:n.titulo,itens:n.itens,data:n.data,tamanho:z.length,sha256:c.createHash('sha256').update(z).digest('hex'),zip:'https://github.com/ginoterentimjr/teleprompter/releases/download/v$V/Teleprompter.zip'}));
fs.writeFileSync('dist/notas.md',n.titulo+'\n\n'+n.itens.map(i=>'- '+i).join('\n')+'\n\n**Para instalar:** baixe o **Teleprompter.pkg** e abra. Se o macOS disser que não pode verificar o desenvolvedor: Ajustes do Sistema, Privacidade e Segurança, role até o fim e escolha **Abrir Mesmo Assim**.\n\nO plugin do Stream Deck e do pedal também se instala pelo aplicativo, no menu Stream Deck.\n')"; ls -lh dist
