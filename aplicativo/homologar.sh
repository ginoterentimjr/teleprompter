#!/bin/bash
# Passa para o aplicativo a versão que está na web agora. A web precisa estar publicada (commit feito).
set -euo pipefail; cd "$(git rev-parse --show-toplevel)"; [ -z "$(git status --porcelain)" ] || { echo "Há mudanças não publicadas na web."; exit 1; }
V=$(node -p "require('./novidades.json').versoes[0].v"); A=$(node -p "require('./aplicativo/homologado.json').versao" 2>/dev/null || echo 0); [ "$V" != "$A" ] || { echo "A versão $V já está no aplicativo."; exit 1; }
echo "{\"versao\":\"$V\",\"commit\":\"$(git rev-parse HEAD)\",\"data\":\"$(TZ=America/Sao_Paulo date +%F)\"}" > aplicativo/homologado.json
# a tela do iPhone fica congelada junto com a versão do aplicativo
F=aplicativo/fone/$V; mkdir -p "$F/fontes" "$F/img"; cp fone.html estilo.css peerjs.js elo.js acordado.mp4 "$F/"; cp fontes/* "$F/fontes/"; cp img/galgo.png img/icone.png "$F/img/"
git add -A; git commit -qm "Homologa a versão $V para o aplicativo do Mac"; echo "Homologada a $V. Publique com git push."
