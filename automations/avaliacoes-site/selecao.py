#!/usr/bin/env python3
"""Escolhe os comentarios do site.  uso: python3 selecao.py REVIEWS.json SAIDA_PRIV.json
A saida tem nome de cliente (primeiro nome + inicial): fica FORA do repositorio. Aqui ficam so os ids.
Regra: so avaliacao com origem comprovada (IP de quem enviou pelo site, ou WhatsApp). As 42 mil importadas em massa
(425 textos repetidos com nomes diferentes) nao entram em nada. So comentario de compra, entrega e atendimento: nada de saude."""
import json, sys
from collections import Counter
IDS = '0b3f6e57 dbc0b5f0 841b47a3 208e3430 34b391f1 28bd58db 96a6bd53 a32f42f5 521c163f 05b8e05d dd854ba0 bfe744f7 cda60e60 1e091227 2f389699 620f2d88 6fcd4054 cd951f80 ef2fbb77 d197022f fa49d467 dc9ac75f 39275b54 b0d1f31a 8345d3ae 63de9547 6bdc808c 8453a67b a34b5a10 b29f918f 4259b6bc 08377ef7 5ffe5805'.split()
CRITICAS = ['4bb0efa5', '4fd16235']
R = json.load(open(sys.argv[1])); A = [x for x in R if x['ip'] or x['origem'] == 'whatsapp']
def item(i):
    x = next(x for x in A if x['id'].startswith(i)); n = [p for p in x['cliente_nome'].split() if p.lower() not in ('de', 'da', 'do', 'dos', 'das', 'e')]
    return dict(nome=n[0].capitalize() + (' ' + n[-1][0].upper() + '.' if len(n) > 1 else ''), nota=x['rating'], data=x['criado_em'][:7], verificada=bool(x['verified']), texto=' '.join(x['texto'].split()))
baixa = next(x['id'][:8] for x in A if x['rating'] == 1)
c = Counter(x['rating'] for x in A)
json.dump(dict(total=len(A), notas={str(k): c.get(k, 0) for k in (5, 4, 3, 2, 1)}, media=round(sum(k * v for k, v in c.items()) / len(A), 2), itens=[item(i) for i in IDS], criticas=[item(i) for i in [baixa] + CRITICAS]), open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print(len(A), dict(c), round(sum(k * v for k, v in c.items()) / len(A), 2))
