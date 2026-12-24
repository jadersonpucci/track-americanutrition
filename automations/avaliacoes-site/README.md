# avaliacoes.americanutrition.com (23/12/2026)

Site para quem pesquisa se a loja é confiável e se entrega. Pedido do Jaderson. Quatro páginas, HTML pronto no servidor
(o Google lê sem JavaScript):

| Página | Busca que ela responde |
|---|---|
| `/` | avaliações, "vai chegar?" |
| `/entrega/` | prazo de entrega por estado |
| `/america-nutrition-e-confiavel/` | é confiável, é golpe, site oficial, CNPJ |
| `/reclamacoes/` | reclamação, troca, reembolso |

## De onde vêm os números

- **Entregas** (`dados.py` -> `dados.json`): pedidos da Shopify de 01/12/2025 a 30/11/2026. 6.582 de 6.584 pagos e não
  cancelados enviados; 5.823 entregas no Brasil com data confirmada. Dias corridos, da compra à entrega, arredondados para cima.
- **Avaliações** (`selecao.py`): só as com origem comprovada (IP de quem enviou, ou WhatsApp): 392, média 4,94, incluindo a única
  nota 1. As 42.331 "importadas" ficam fora: são 425 textos repetidos com nomes diferentes (mesma decisão de 07/12 nos grupos).
- Comentários: só compra, entrega e atendimento. Nada de saúde (Anvisa).

## Regras

- Sem estrelas no Google (`aggregateRating`): o Google não aceita nota da empresa sobre ela mesma no próprio site.
- O HTML gerado e a saída do `selecao.py` têm nome de cliente: ficam fora do repositório.

## Publicar

```bash
python3 dados.py PEDIDOS.json dados.json
python3 selecao.py REVIEWS.json /tmp/aval_priv.json
python3 build.py /tmp/aval_priv.json /tmp/site            # prévia, com noindex
python3 build.py /tmp/aval_priv.json /tmp/site --indexar  # versão que o Google pode mostrar
```

Hospedagem: Hostinger (conta u175903242), deploy por arquivo (`hosting_websites_deploy-static-site-archive`).
DNS: Cloudflare, CNAME `avaliacoes` -> `avaliacoes.americanutrition.com.cdn.hstgr.net`, sem proxy, igual a `representantes`.

**23/12:** o Jaderson aprovou liberar para o Google; a versão `--indexar` está publicada na Hostinger.

**No ar em 23/12/2026:** DNS criado pelo Jaderson, certificado ativo (o primeiro falhou por ter sido pedido antes do DNS;
foi pedido de novo). Quatro páginas conferidas no computador e no iPhone.

**Pendente:** Search Console (enviar `sitemap.xml`).

**Rodapé da loja (23/12/2026):** link "Avaliações e entrega" abaixo de "Depoimentos", em `sections/footer-group.json`
(seção `custom_liquid_PbqcxJ`) do tema 155877212332. Para desfazer, basta apagar essa linha no editor do tema.
