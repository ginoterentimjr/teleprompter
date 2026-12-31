#!/bin/bash
# Monta o aplicativo do Mac a partir da versão homologada da web. Roda no GitHub Actions (macOS).
set -euo pipefail; cd "$(dirname "$0")"; RAIZ="$(git rev-parse --show-toplevel)"
V=$(node -p "require('./homologado.json').versao"); C=$(node -p "require('./homologado.json').commit"); ID=br.com.ginoterentim.teleprompter
rm -rf build dist; mkdir -p build/app/site dist
git -C "$RAIZ" archive "$C" | tar -x -C build/app/site --exclude aplicativo --exclude .github --exclude README.md
node -e "const v=require('./build/app/site/novidades.json').versoes[0].v;if(v!=='$V'){console.error('A web homologada é '+v+', e não $V');process.exit(1)}"
cp fonte/* build/app/; rm build/app/voz.mm build/app/icone*.png; cp homologado.json build/app/
[ -n "${SEM_TESTE:-}" ] && rm build/app/teste.js
echo "{\"name\":\"teleprompter\",\"productName\":\"Teleprompter\",\"version\":\"$V\",\"main\":\"main.js\"}" > build/app/package.json
# voz da Apple
INC="$(dirname "$(dirname "$(readlink -f "$(command -v node)" 2>/dev/null || command -v node)")")/include/node"
[ -f "$INC/node_api.h" ] || { curl -fsSL "https://nodejs.org/dist/$(node -v)/node-$(node -v)-headers.tar.gz" | tar -xz -C build; INC="build/node-$(node -v)/include/node"; }
clang++ -std=c++17 -ObjC++ -fobjc-arc -O2 -arch arm64 -arch x86_64 -mmacosx-version-min=12.0 -bundle -undefined dynamic_lookup -I "$INC" fonte/voz.mm -framework Foundation -framework AVFoundation -framework Speech -o build/app/voz.node
# plugin do Stream Deck e do pedal
python3 streamdeck/monta.py build/sd "$V"; SD="build/sd/$ID.sdPlugin"
NODE_PATH="$PWD/node_modules" npx esbuild streamdeck/plugin.js --bundle --platform=node --format=esm --minify "--banner:js=import{createRequire as __r}from'module';const require=__r(import.meta.url);" --outfile="$SD/bin/plugin.mjs" --log-level=error
npx streamdeck validate "$SD" --no-update-check; npx streamdeck pack "$SD" --output dist --force --no-update-check; mv "dist/$ID.streamDeckPlugin" dist/Teleprompter.streamDeckPlugin; cp dist/Teleprompter.streamDeckPlugin build/app/
# ícone
mkdir -p build/i.iconset; for z in 16 32 128 256 512; do sips -z $z $z fonte/icone1024.png --out build/i.iconset/icon_${z}x${z}.png >/dev/null; sips -z $((z*2)) $((z*2)) fonte/icone1024.png --out build/i.iconset/icon_${z}x${z}@2x.png >/dev/null; done; iconutil -c icns build/i.iconset -o build/icone.icns
cat > build/empacota.mjs <<J
import{packager}from'@electron/packager';
console.log(await packager({dir:'build/app',out:'build/pronto',name:'Teleprompter',platform:'darwin',arch:'universal',appBundleId:'$ID',appVersion:'$V',buildVersion:'$V',icon:'build/icone.icns',asar:false,prune:false,overwrite:true,appCategoryType:'public.app-category.video',appCopyright:'Gino Terentim',protocols:[{name:'Teleprompter',schemes:['teleprompter-gt']}],osxUniversal:{x64ArchFiles:'**/voz.node',mergeASARs:false},
extendInfo:{NSCameraUseContinuityCameraDeviceType:true,NSMicrophoneUsageDescription:'O microfone grava a sua aula e faz o texto acompanhar a sua voz.',NSCameraUsageDescription:'A câmera grava o vídeo da aula junto com a voz.',NSSpeechRecognitionUsageDescription:'O reconhecimento de fala move o texto conforme você lê.',NSLocalNetworkUsageDescription:'A rede local conecta o seu iPhone como tela ou controle.',NSDownloadsFolderUsageDescription:'Os arquivos que você baixa ficam em Downloads.',NSDocumentsFolderUsageDescription:'As gravações ficam na pasta que você escolher.',CFBundleDevelopmentRegion:'pt-BR',CFBundleLocalizations:['pt-BR'],LSApplicationCategoryType:'public.app-category.video'}}));
J
cp build/empacota.mjs ./.empacota.mjs; node .empacota.mjs; rm .empacota.mjs; APP="build/pronto/Teleprompter-darwin-universal/Teleprompter.app"; [ -d "$APP" ]
lipo -info "$APP/Contents/Resources/app/voz.node"
/usr/libexec/PlistBuddy -c "Delete :CFBundleDisplayName" "$APP/Contents/Info.plist" 2>/dev/null || true; /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string Teleprompter Studio" "$APP/Contents/Info.plist"
# assinatura: sem certificado da Apple, a identidade fica presa ao nome do aplicativo, e as permissões continuam valendo a cada versão
codesign --force --deep --sign - "$APP" 2>/dev/null; codesign --force --sign - --identifier "$ID" --requirements "=designated => identifier \"$ID\"" "$APP"; codesign --verify --deep --strict "$APP"; codesign -dr - "$APP" 2>&1 | tail -1
rm -rf build/Teleprompter.app; ditto "$APP" build/Teleprompter.app
