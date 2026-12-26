# Banda do Oliver

Piano e bateria para crianças, com músicas guiadas, escalas e ritmos. Funciona offline no Android e no navegador.

| Bateria | Piano |
|:---:|:---:|
| ![Bateria com a capivara de fones e uma batida na grade de oito passos](docs/screenshots/bateria.jpg) | ![Teclado de duas oitavas com opções de sons, músicas e escalas](docs/screenshots/piano.jpg) |

## Rodar no computador

Use Node.js 20 ou posterior com npm. Não há dependências externas.

1. No terminal da pasta do projeto, execute `npm run dev`.
2. Abra [http://127.0.0.1:4173](http://127.0.0.1:4173) no navegador.
3. Depois de editar o código em `dist/`, execute `npm run build` e `npm test`.

Para tocar sem servidor, abra `dist/Banda-do-Oliver.html` diretamente. Ele contém as imagens, os sons e o código. O arquivo é gerado por `build-offline.mjs`.

## Como tocar

- Toque nas peças da bateria ou arraste o dedo pelos quadradinhos para montar uma batida. O botão verde inicia e para a reprodução.
- Troque de instrumento sem interromper a batida. O teclado permite acordes e o deslizamento dos dedos. Os pequenos círculos representam as voltas da gravação.
- O botão vermelho inicia uma gravação sobre o que já existe. Toque nele novamente para repetir o resultado. A gravação termina automaticamente depois de quatro voltas. A bateria se repete a cada oito ou dezesseis passos. O piano aceita notas mais curtas do que cada passo da bateria.
- Toque no nome do app para alternar a tela cheia. Abra a pasta com estrela para guardar músicas ou mudar a velocidade. Os dados ficam no armazenamento local do navegador, sem sincronização entre aparelhos. A disponibilidade do armazenamento depende do navegador, sobretudo ao abrir o HTML como arquivo local.
- No computador, use as teclas de 1 a 4 para a bateria. B e P alternam os instrumentos. No piano, A S D F G H J K são as teclas brancas e W E T Y U as pretas. R inicia ou encerra a gravação. Esc interrompe a reprodução.

## Ritmos de bateria

- **Ritmos** abre 12 batidas criadas na grade com as quatro amostras locais. Os nomes de estilos indicam inspirações rítmicas simplificadas. Toque em um cartão para ouvir só a bateria e novamente para parar. Feche com × para cancelar. **Usar batida** aplica o ritmo e a velocidade indicados, preservando as notas de piano.
- **Sortear** toca uma batida diferente. A seta de desfazer recupera a composição anterior.
- **+ B** copia os oito passos de A. Toque em A ou B para parar e editar essa parte. Ao tocar, a grade acompanha as duas partes. A pasta com estrela permite voltar a usar apenas A.
- **Virada** alterna quatro finais para os últimos quatro passos de B. Se necessário, cria B primeiro. Com a bateria parada, a reprodução começa pela parte B. Durante a reprodução, a virada entra sem reiniciar a batida.

## Som e privacidade

O app toca amostras locais através da Web Audio API. Bumbo, caixa e a primeira volta da batida foram extraídos da prévia original da Banda do Oliver gerada com Sound. O prato, o tom e a nota de piano são amostras individuais geradas com Sound. A afinação das teclas usa a velocidade de reprodução da amostra. O botão vermelho registra os toques. O app não acessa o microfone.

## Teste de som

Na pasta com estrela, **Testar som** toca uma nota isolada e permite selecionar a Web Audio API ou o reprodutor de mídia do navegador. No modo padrão o teste mede a amplitude na saída do compressor. No alternativo responde ao evento de reprodução do elemento de áudio. Nenhum dos dois consegue observar o volume físico do aparelho. A preferência é local. O modo alternativo pode ter uma latência maior ou restrições de reprodução simultânea dependendo do navegador.

## Android

[Baixe o APK da versão mais recente](https://github.com/halan/banda-do-oliver/releases/latest) e abra o arquivo em um aparelho com Android 8 ou posterior e WebView atualizado.

A versão 1.12.1 usa a assinatura de produção. O Android impede a instalação sobre as versões de teste anteriores. **Desinstalar apaga as músicas locais.** Se precisar mantê-las, preserve a instalação de teste.

Para compilar, configure `JAVA_HOME` para o JDK 17 e `ANDROID_HOME` para um SDK com Android Platform 35 e Build Tools 35.0.0. Também são necessários Bash, zip e unzip.

- `npm run android` gera o APK de teste.
- `npm run android:release` gera o APK de produção em `android/build/`. Forneça um keystore PKCS12 em `.android-signing/release.p12` com o alias `oliver` e a senha em `.android-signing/keystore.pass`. A chave e o keystore devem usar a mesma senha. Guarde uma cópia segura dos dois arquivos fora do repositório para assinar futuras atualizações.

## Sons do teclado

No piano, toque em **Sons** e experimente os cartões. Cada toque seleciona um timbre e toca uma nota de exemplo. Use **Tocar** para voltar. O botão assume o ícone e o nome do timbre escolhido. No guia, o mesmo ícone aparece à direita, embaixo da sequência de notas.

A escolha altera todas as notas do teclado da música atual, incluindo as já gravadas. A bateria continua tocando. Abrir o seletor durante uma gravação conclui a tomada. As músicas antigas usam o piano original. A seta de desfazer recupera o som anterior.

Baixo, Robô, Sinos, Arcade, Flauta, Marimba e Galáxia usam amostras sintéticas de uma nota cada. Para regenerar esses WAVs, execute `node scripts/timbres.mjs` antes de atualizar o HTML offline. O baixo soa duas oitavas abaixo do piano.

## Piano e repertório

São 25 teclas de Dó 4 até Dó 6. No computador, segure Shift para tocar a segunda oitava com os mesmos atalhos. Em **Músicas**, escolha uma melodia e siga a estrela ou use **Ouvir**. A tartaruga diminui a velocidade. Toque em um bloco para ouvir aquela nota e praticar a partir dela. O traço na base do bloco cresce com a duração da nota. **Tocar** reinicia o guia e **×** volta ao piano livre. O botão vermelho sai do guia e grava na composição atual.

Em **Escalas**, siga a estrela na subida e na descida ou improvise pelas teclas coloridas. As teclas cinza também tocam. Experimente começar pela pentatônica de Dó e comparar o Fá de Dó maior com o Fá sustenido de Sol maior.

As melodias em `dist/lessons.js` são reduções didáticas para uma voz, tocadas pela amostra local do piano. As fontes históricas de domínio público são as seguintes.

- [Brilha, Estrelinha](https://imslp.org/wiki/12_Variations_on_%27Ah%2C_vous_dirai-je_maman%27%2C_K.265/300e_%28Mozart%2C_Wolfgang_Amadeus%29) usa o tema francês das variações K. 265 de Mozart, Breitkopf & Härtel, 1878, prancha W.A.M. 265.
- [Frei João](https://imslp.org/wiki/Rondes_avec_jeux_et_petites_chansons_traditionnelles_%28Lebouc%2C_Charles%29) usa a cantiga Frère Jacques da coletânea de Charles Lebouc, Augener, cerca de 1885, transposta para Fá maior.
- [Ode à Alegria](https://imslp.org/wiki/Symphony_No.9_-_An_die_Freude_%28Beethoven%2C_Ludwig_van%29) traz os oito compassos iniciais do tema do quarto movimento da 9ª Sinfonia de Beethoven, Breitkopf & Härtel, 1864, transpostos para Dó maior.
- [Minueto em Sol](https://imslp.org/wiki/Bach-anh-114_%28Bach%2C_Johann_Sebastian%29) traz os primeiros oito compassos de Christian Petzold, BWV Anh. 114, caderno de Anna Magdalena Bach, manuscrito Mus.ms. Bach P 225, p. 44, cerca de 1725–1740.
