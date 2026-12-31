# Teleprompter: aplicativo do Mac

- **A web é o laboratório.** Toda função nova nasce e é testada lá. A versão fica no topo de `novidades.json`, com as notas.
- **O aplicativo recebe só o que o Gino homologar.** `./aplicativo/homologar.sh` congela a versão atual da web; o `git push` compila, prova e publica.
- **O número é o mesmo nos dois.** Web 1.2.0 e aplicativo 1.0.0 significa que há duas versões em teste ainda não homologadas.
- Roteiros e slides são conteúdo, não função: o aplicativo avisa quando há novos e troca com um clique.
- `fonte/`: o aplicativo. `streamdeck/`: plugin do Stream Deck e do pedal. `fone/<versão>/`: a tela do iPhone de cada versão. `instalador/`: o que o `.pkg` faz.
- A chave das aulas nunca entra no repositório nem no aplicativo.
