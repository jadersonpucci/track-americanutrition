# TikTok — apresentadora virtual (IA), linha premium

Apresentadora recorrente da conta: loira brasileira, cenário de travertino (opção 3 escolhida em 17/12).
É apresentadora da marca, **não** cliente: nunca diz que toma, que usou ou que teve resultado. Sem alegação de saúde.
Ao postar: marcar **conteúdo gerado por IA** e **Sua marca**.

## Vídeo 1 — QR do lote (`tiktok_imunofosfo_qr_premium.mp4`, 29s)
- Fala (voz Francisca, ElevenLabs): rótulo novo → QR do lote **na lateral** do frasco → página do lote (batch, validade, situação) → fabricado nos EUA, fábrica GMP → "salva pra conferir o seu".
- Higgsfield: https://d2ol7oe51mr4n9.cloudfront.net/user_30Su4YgtusooKObryVKjG7oBgIk/84489f83-2606-427f-9d72-4310d3815bbe.mp4
- Cortes reais: zoom no QR do lote do rótulo oficial (`rotulos-v7/oficiais/imunofosfo_90caps_oficial.png`, "SCAN TO VERIFY YOUR BATCH") e página real do lote 10326US.
- Legenda do post (sugestão):
  O rótulo novo do ImunoFosfo tem um detalhe que faz toda a diferença: o QR code do lote, aqui do ladinho. Aponta a câmera e confere batch, validade e situação. ✨
  #americanutrition #imunofosfo #rotulonovo #qualidade #suplementos

## Fontes
`fontes/`: personagem (base e com o frasco), narração e tempos por palavra, `cutA2.py` (zoom no QR lateral), `cutB.py` (página do lote), `monta_host.py` (montagem, legendas, som).

## Sincronia labial
O Higgsfield Intone muda o ritmo da fala dentro do vídeo (sai ~2,5s mais longo). Por isso a montagem usa **o áudio do próprio vídeo gerado**, nunca a narração original por cima. Os tempos das legendas e dos cortes vêm de `words_raw.json` (narração alinhada ao áudio do vídeo por DTW de MFCC).

## Vídeo 2 — 3 erros com suplemento (`tiktok_3_erros.mp4`, 28s) — para hoje 17/12
Engajamento, sem falar do rótulo novo. Termina com "comenta 1, 2 ou 3".
- Higgsfield: https://d2ol7oe51mr4n9.cloudfront.net/user_30Su4YgtusooKObryVKjG7oBgIk/1907c5fc-b76c-47f4-92f0-24a1ee8824db.mp4
- Legenda: 3 erros que quase todo mundo comete com suplemento 👀 Qual desses você já cometeu? Comenta 1, 2 ou 3 👇
  #suplementos #bemestar #dicas #americanutrition #imunofosfo

## Vídeo 3 — Como tomar e guardar (`tiktok_como_tomar.mp4`, 29s) — 19/12
Tudo vem do rótulo (3 cápsulas/dia, armazenamento, 60 dias após aberto, aviso para gestante/lactante/medicamento), com close no rótulo oficial.
- Higgsfield: https://d2ol7oe51mr4n9.cloudfront.net/user_30Su4YgtusooKObryVKjG7oBgIk/6341a971-3f2a-4160-b1e6-2461a41298c0.mp4
- Legenda: Como tomar e guardar o ImunoFosfo: tá tudo no rótulo 💙 Salva pra não esquecer.
  #imunofosfo #americanutrition #suplementos #dicas

## Vídeo 4 — A linha nova (`tiktok_linha_nova.mp4`, 27s) — 20/12
Cortes com os 6 frascos reais (ImunoFosfo, Ômega 3, Green Propolis, Vitamins & Minerals, Life Hair, Kids) no momento em que ela fala cada nome.
- Higgsfield: https://d2ol7oe51mr4n9.cloudfront.net/user_30Su4YgtusooKObryVKjG7oBgIk/1470e8d9-998b-4c42-824c-7e09775d677b.mp4
- Legenda: A linha nova da America Nutrition 💙 Qual você quer ver primeiro? Me conta aqui 👇
  #americanutrition #suplementos #rotulonovo #linhanova

## Checagem obrigatória
O Intone às vezes embaralha a fala (repete trechos, pula outros). Antes de montar, **transcrever o áudio do vídeo gerado** (ElevenLabs Scribe) e conferir o texto. Os tempos de legenda vêm dessa transcrição (`words_raw` nos cfg). Não acelerar o áudio da narração: manter a fala em até ~27s.
