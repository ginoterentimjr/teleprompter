# Teleprompter Gino Terentim

Portal de aulas com teleprompter que acompanha a voz, troca o slide na hora certa e grava o áudio.

- `index.html`, `app.js`, `base.js`, `motor.js`: portal, estúdio e alinhamento da voz com o texto.
- `fone.html`: tela do iPhone (slide, texto ou os dois), em conexão direta com o Mac.
- `conteudo.bin` e `material/`: roteiros, slides e materiais cifrados. Abrem só com a chave do link completo.
- As gravações nunca vêm para cá: ficam no navegador e na pasta escolhida no computador.

- `cenario.js` e `cenarios/`: fundo atrás do professor, com ou sem fundo verde. O recorte acontece no computador; a imagem da câmera não sai dele.

Bibliotecas: PDF.js (Apache 2.0), PeerJS (MIT), qrcode-generator (MIT), TensorFlow Lite na compilação do Jitsi (Apache 2.0) e MediaPipe Selfie Segmentation (Apache 2.0).

## Teleprompter Studio, para o Mac

Baixe em [Releases](https://github.com/ginoterentimjr/teleprompter/releases/latest). Como funciona: [aplicativo/LEIA-ME.md](aplicativo/LEIA-ME.md).
