# Teleprompter Studio

O Teleprompter existe em duas versões, e as duas são usadas: **Web**, no navegador, e **Studio**, o aplicativo do Mac.

- Toda função nova chega primeiro à Web. A versão fica no topo de `novidades.json`, com as notas.
- O Studio recebe só o que o Gino homologar: `./aplicativo/homologar.sh` congela a versão atual da Web; o `git push` compila, prova e publica.
- O número é o mesmo nas duas. Web 1.2.0 e Studio 1.0.1 significa que há novidades na Web ainda não homologadas.
- Roteiros e slides são conteúdo, não função: o Studio avisa quando há novos e troca com um clique.
- `fonte/`: o aplicativo. `streamdeck/`: plugin do Stream Deck e do pedal. `fone/<versão>/`: a tela do iPhone de cada versão. `instalador/`: o que o `.pkg` faz.
- A chave das aulas nunca entra no repositório nem no aplicativo.
