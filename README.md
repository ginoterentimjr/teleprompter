# Teleprompter

Teleprompter para narração: ouve a voz em tempo real, acompanha o texto, troca o slide na última palavra de cada cena e grava o áudio em WAV (48 kHz, 24 bits) com o tempo de cada palavra.

- Endereço: https://ginoterentimjr.github.io/teleprompter/ (abrir com o link completo, que traz a chave do roteiro)
- `conteudo.bin`: roteiros e slides cifrados (AES-GCM). A chave não fica no repositório.
- `motor.js`: alinhamento da fala com o texto. `app.js`: estúdio. `worklet.js`: captura do áudio.
- Navegador recomendado: Google Chrome no computador.
