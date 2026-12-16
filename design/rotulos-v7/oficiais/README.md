# Rótulos oficiais (finalizados pelo Jaderson no Illustrator)

Referência do que vai para impressão. Recebidos em 16/12/2026 (14 produtos). As prévias `.png` foram renderizadas daqui
(com a Condor Medium original enviada pelo Jaderson em 16/12; Myriad → Source Sans 3 e Arial → Liberation como substitutas).
Todos têm **EXP 12/2028**, QR do lote → `americanutrition.com/pages/batch?l=<lote>` (decodificado e conferido),
QR central → `qrco.de/befV62`, e o lote está cadastrado em `lotes` com ficha em `produtos_portal`.

| Produto | Arquivo | Formato | Lote | Código de barras | Slug portal |
|---|---|---|---|---|---|
| ImunoFosfo 90 cápsulas | `imunofosfo_90caps_oficial.pdf` (V7 original) | V7 150×70 | **10326US** | UPC 199284665736 | imunofosfo |
| ImunoFosfo 60 cápsulas | `imunofosfo_60caps_oficial.svg` | V7 150×70 | 10328US | UPC 199284665736 | imunofosfo60 |
| ImunoFosfo Phase One 42 cáps (7 dias) | `imunofosfo_phase1_oficial.svg` | V7 150×70 | 10254US | UPC 199284665736 | imunofosfo_phase1 |
| ImunoFosfo Vegan 90 cápsulas | `imunofosfo_vegan_oficial.svg` | V7 150×70 | 10223IMVUS | UPC 199284295551 | imunofosfo_vegan |
| ImunoFosfo Kids 30 mL | `imunofosfo_kids_2026_oficial.svg` | 11,5×4,5 cm | 10235KUS | UPC 199874024929 | imunofosfo_kids |
| ImunoFosfo Liquid 30 mL | `imunofosfo_liquid_oficial.svg` | 11,5×4,5 cm | 10573IFLUS | UPC 199874735573 | imunofosfo_liquid |
| ImunoPet 30 mL | `imunopet_oficial.svg` | 11,5×4,5 cm | 6224IPUS | UPC 199874444666 | imunopet |
| D3 Vitamin with K2 and A | `d3k2a_oficial.svg` | V7 150×70 | 2453DUS | UPC 199284991248 | d3k2a |
| Life Hair 60 cápsulas | `lifehair_oficial.svg` | V7 150×70 | 3547LFUS | UPC 199874825939 | lifehair |
| Omega 3 Fish Oil 60 softgels | `omega3_oficial.svg` | V7 150×70 | 5687US | UPC 199877010257 | omega3 |
| Green Propolis 60 cápsulas | `green_propolis_oficial.svg` | V7 150×70 | 8547US | UPC 199284381841 | propolis |
| Vitamins & Minerals Premium 90 cáps | `multivitamin_oficial.svg` | V7 150×70 | 65814VMUS | UPC 199284974982 | multivitamin |
| ImunoFosfo Plus 180 cápsulas | `imunofosfo_plus_oficial.svg` | **21×7,5 cm** | 10184IMFPUS | UPC 199284665736 | imunofosfo_plus |
| Propolis Extract 60 cápsulas | `propolis_extract_oficial.svg` | V7 150×70 | 5124PEUS | UPC 199284325487 | propolis_extract |

**ImunoFosfo 90:** o oficial é o PDF da V7 original (decisão do Jaderson, 16/12/2026), lote **10326US**. O QR dele usa o
caminho antigo `americanutrition.com/pages/lote?l=10326US`, que continua funcionando (mesma página de verificação de
`/pages/batch`). A versão gerada pelo kit com o lote 10327US ficou como `imunofosfo_90caps_10327US_nao_oficial.svg`
(o lote 10327US existe no portal, mas não está em rótulo oficial).

## Pendências vistas na conferência (16/12/2026)

- ~~Propolis Extract e Omega 3 com o mesmo EAN brasileiro 7898670102512~~ — resolvido em 16/12: códigos GS1 US trocados direto
  nos SVGs oficiais com `../troca_barras.js` (Omega 3 199877010257, Propolis Extract 199284325487). Os números passados
  (…251 e …485) não fechavam o dígito verificador; usado o dígito calculado, com OK do Jaderson — **conferir na GS1**.
- Kids: versão final em SVG enviada pelo Jaderson em 16/12 (substitui o .ai): "NET 1 FL OZ (30 ML)". QR do lote
  (10235KUS), UPC 199874024929, EXP e lote conferidos; o resto é idêntico ao .ai. Detalhes mantidos por decisão do Jaderson (16/12):
  "60 DAYs." com o "s" minúsculo e "Niacin(Vitamin B3)" sem espaço (no Liquid é "Niacin (vitamin B3)").

- Liquid e ImunoPet (16/12): nome "IMUNO FOSFO" / "IMUNO PET" reduzido para 80% em torno do próprio centro
  (`../reduz_nome.js`), a pedido do Jaderson. Os originais ficaram como `*_nome100_antes.svg`.
  **Replicar no arquivo do Illustrator antes de imprimir.**
