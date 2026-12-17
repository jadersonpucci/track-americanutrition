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
