#!/usr/bin/env python3
"""Numeros do site de avaliacoes (so agregados, sem dado de cliente).  uso: python3 dados.py PEDIDOS.json SAIDA.json
PEDIDOS.json = pedidos da Shopify (createdAt, processedAt, cancelledAt, displayFinancialStatus, displayFulfillmentStatus,
shippingAddress{provinceCode countryCodeV2}, fulfillments{createdAt deliveredAt}). Janela: 12 meses fechados."""
import json, math, sys
from collections import Counter
from datetime import datetime
INI, FIM = '2025-12-01', '2026-12-01'
UF = dict(AC='Acre', AL='Alagoas', AP='Amapá', AM='Amazonas', BA='Bahia', CE='Ceará', DF='Distrito Federal', ES='Espírito Santo', GO='Goiás', MA='Maranhão', MT='Mato Grosso', MS='Mato Grosso do Sul', MG='Minas Gerais', PA='Pará', PB='Paraíba', PR='Paraná', PE='Pernambuco', PI='Piauí', RJ='Rio de Janeiro', RN='Rio Grande do Norte', RS='Rio Grande do Sul', RO='Rondônia', RR='Roraima', SC='Santa Catarina', SP='São Paulo', SE='Sergipe', TO='Tocantins')
p = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00'))
R = [o for o in json.load(open(sys.argv[1])) if INI <= o['createdAt'][:10] < FIM]
pagos = [o for o in R if o['displayFinancialStatus'] in ('PAID', 'PARTIALLY_REFUNDED', 'REFUNDED')]
ativos = [o for o in pagos if not o['cancelledAt'] and o['displayFinancialStatus'] != 'REFUNDED']
env = [o for o in ativos if o['displayFulfillmentStatus'] == 'FULFILLED']
dias = {}
for o in env:
    a = o['shippingAddress'] or {}; u = a.get('provinceCode'); f = [x for x in o['fulfillments'] if x['deliveredAt']]
    if a.get('countryCodeV2') == 'BR' and u in UF and f:
        d = (p(f[0]['deliveredAt']) - p(o['processedAt'] or o['createdAt'])).total_seconds() / 86400
        if 0 <= d <= 120: dias.setdefault(u, []).append(max(1, math.ceil(d)))
def res(v):
    v = sorted(v); n = len(v); q = lambda a: v[min(n - 1, math.ceil(a * n) - 1)]
    c = Counter(min(x, 21) for x in v)
    return dict(n=n, metade=q(.5), nove=q(.9), ate10=round(100 * sum(x <= 10 for x in v) / n), h=[c.get(i, 0) for i in range(1, 22)])
tot = [x for v in dias.values() for x in v]
out = dict(ini=INI, fim=FIM, pagos=len(ativos), enviados=len(env), reembolsos=sum(o['displayFinancialStatus'] in ('REFUNDED', 'PARTIALLY_REFUNDED') for o in pagos), pagos_total=len(pagos), br=dict(nome='Brasil', **res(tot)), uf={u: dict(nome=UF[u], **res(v)) for u, v in sorted(dias.items(), key=lambda k: UF[k[0]])})
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print({k: v for k, v in out.items() if k != 'uf'}); print({u: (v['n'], v['metade'], v['nove']) for u, v in out['uf'].items()})
