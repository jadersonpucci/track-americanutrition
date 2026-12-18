import re,sys
R=[
# mecanismo
('<h3>Identifica</h3>','<h3>Natural</h3>'), ('"It identifies": "Identifica"','"It identifies": "Natural"'),
('Atua no metabolismo celular, ajudando o corpo a sinalizar células que pararam de funcionar como deveriam.','A mesma molécula que o seu corpo já produz, na estrutura exata que as suas células usam.'),
('<h3>Elimina</h3>','<h3>Pura</h3>'), ('"It clears": "Elimina"','"It clears": "Pura"'),
('Apoia a apoptose — a eliminação natural e programada de células disfuncionais pelo corpo.','Sem excipientes e sem misturas: só a fosfoetanolamina, com laudo de pureza em cada lote.'),
('<h3>Reequilibra</h3>','<h3>Diária</h3>'), ('"It rebalances": "Reequilibra"','"It rebalances": "Diária"'),
('Restaura o equilíbrio celular e apoia o equilíbrio da imunidade — não um pico, um equilíbrio.','Um hábito simples, que entra na rotina e acompanha você todos os dias.'),
# topo
('Produzido nos EUA para apoiar a saúde celular e o equilíbrio da sua imunidade.','Produzido nos EUA, com laudo de pureza em cada lote, para fazer parte da sua rotina.'),
('Produzida nos EUA para apoiar a saúde celular e o equilíbrio da sua imunidade.','Produzida nos EUA, com laudo de pureza em cada lote, para fazer parte da sua rotina.'),
('Apoia o metabolismo celular e o equilíbrio da imunidade infantil.','Gotinhas fáceis de dar, para o cuidado de todo dia.'),
# selos
('laboratório credenciado ao FDA','laboratório com certificação GMP'),
('Laboratório credenciado FDA','Certificação GMP'),
('Sem efeitos colaterais conhecidos','Sem excipientes'),
('Sem efeitos colaterais','Sem excipientes'),
('<span>Efeitos colaterais conhecidos</span>','<span>Excipientes na fórmula</span>'),
('"Efeitos colaterais conhecidos"','"Excipientes na fórmula"'),
('A única marca que emite laudo toxicológico e de pureza para cada lote produzido.','Laudo toxicológico e de pureza para cada lote produzido.'),
('Somos a única marca do mercado com um canal direto no WhatsApp,','Temos um canal direto no WhatsApp,'),
('Somos a única marca que emite laudo de pureza para cada lote.','Emitimos laudo de pureza para cada lote.'),
# historia
('As pessoas que a receberam começaram a relatar uma mudança em como se sentiam. A imprensa deu a ela um nome que varreu o país: <i>"a pílula do câncer."</i>','Décadas depois, ela segue sendo a referência de quem procura a fórmula original.'),
('\\"a pílula do câncer.\\"','a fórmula original.'),
('A imprensa deu a ela um nome que varreu o país:','Décadas depois, ela segue sendo a referência de quem procura a fórmula original.'),
('As pessoas que a receberam começaram a relatar uma mudança em como se sentiam.',''),
('pela qual o Brasil <span class="hl">lutou.</span>','que nasceu na <span class="hl">USP.</span>'),
('"Brazil": "pela qual o Brasil"','"Brazil": "que nasceu na"'), ('"fought for.": "lutou."','"fought for.": "USP."'),
('e começam a estudar seu efeito no metabolismo celular.','e começam a estudar a molécula.'),
('Compartilhada discretamente com pessoas que relatavam melhoras no bem-estar. Sem marketing, a notícia se espalhou pelo Brasil','Sem marketing, o nome da fosfoetanolamina se espalhou pelo Brasil'),
# protocolo
('Um início intensivo para definir o ritmo do suporte celular.','Uma primeira semana para criar o hábito.'),
('Suporte celular diário e constante, e equilíbrio da imunidade.','A dose do dia a dia, constante e simples.'),
('<h3>Preventivo</h3>','<h3>Leve</h3>'), ('"Preventive": "Preventivo"','"Preventive": "Leve"'),
('Prevenir é mais simples<br>','Cuidar de si é mais simples<br>'),
('Se você não tem nenhuma comorbidade, seu protocolo é o mais leve dos três. A fase preventiva existe justamente para manter em ordem o que já funciona.','Para quem quer incluir o ImunoFosfo na rotina, esta é a dose mais leve das três: duas cápsulas por dia, fáceis de manter por anos.'),
('<h3>Não interrompa</h3>','<h3>Mantenha a constância</h3>'),
('Sem contraindicações conhecidas e sem efeitos colaterais. Um frasco de 90 cápsulas cobre 45 dias de uso contínuo.','Constância é o segredo da rotina. Um frasco de 90 cápsulas rende 45 dias nesta dose.'),
# como funciona
('<h2>Equilíbrio celular em <span class="em">3 passos</span></h2>','<h2>Simples em <span class="em">3 passos</span></h2>'),
('A fosfoetanolamina sintética bioidêntica age onde tudo começa: dentro das suas células.','Da molécula ao seu dia a dia, sem complicação.'),
('<h3>Identifica o desequilíbrio</h3><p>Atua no <strong>metabolismo celular</strong>, ajudando o corpo a reconhecer células que não estão funcionando como deveriam.</p>','<h3>Pureza em cada dose</h3><p>Ultra-micronizada e <strong>sem excipientes</strong>, com laudo de pureza em cada lote.</p>'),
('<h3>Apoia o equilíbrio</h3><p>Favorece a <strong>apoptose natural</strong> dessas células e sustenta o equilíbrio da imunidade, dia após dia.</p>','<h3>Faz parte da rotina</h3><p>Poucas doses por dia, com <strong>três horas de intervalo</strong>, todos os dias.</p>'),
# compra
('Óleo de peixe ultra puro com vitamina E, para potencializar a saúde celular.','Óleo de peixe ultra puro com vitamina E, para completar a sua suplementação.'),
# FAQ
('uma substância amplamente estudada por suas propriedades imunomoduladoras.','uma molécula presente nas membranas de todas as células do corpo.'),
('que buscam apoiar o equilíbrio da imunidade e promover o bem-estar geral.','que buscam incluir a suplementação na rotina de bem-estar.'),
('Como o ImunoFosfo age no organismo?','O que é a fosfoetanolamina?'),
('O ImunoFosfo age no organismo auxiliando na modulação do sistema imunológico e no equilíbrio celular. A fosfoetanolamina é um componente natural encontrado nas membranas celulares e tem sido pesquisada por seu potencial em diversos processos biológicos, como suporte ao sistema imunológico e saúde celular.','A fosfoetanolamina é um componente natural das membranas celulares, que o próprio corpo produz. O ImunoFosfo entrega essa molécula na forma bioidêntica e pura, como suplemento alimentar para a sua rotina.'),
('O ImunoFosfo tem efeitos colaterais?','O ImunoFosfo é seguro?'),
('Não. O ImunoFosfo é um suplemento alimentar seguro e bem tolerado, produzido com a fórmula original da fosfoetanolamina.','O ImunoFosfo é um suplemento alimentar produzido nos EUA com certificação GMP e laudo de pureza em cada lote. Se você está grávida, amamentando, faz algum tratamento ou usa medicamentos, converse com um profissional de saúde antes de começar.'),
('Porém ele contribui para uma melhor qualidade de vida.','Ele complementa a sua rotina de cuidados.'),
('Embora seja seguro para a maioria das pessoas, recomenda-se que gestantes','Recomenda-se que gestantes'),
('O Ômega 3 potencializa o ImunoFosfo?','Posso tomar o ImunoFosfo com Ômega 3?'),
('Sim! O Ômega 3 contribui para a absorção e o melhor aproveitamento do ImunoFosfo no organismo, tornando a combinação dos dois produtos altamente benéfica para quem busca um suporte extra à saúde.','Sim. Muitos clientes tomam os dois juntos, e o Ômega 3 ainda é a gordura saudável que recomendamos junto das cápsulas.'),
('Sim! Como não contém substâncias proibidas e auxilia na imunidade e na recuperação celular, o ImunoFosfo pode ser um excelente suplemento para atletas e praticantes de atividades físicas intensas.','Sim! O ImunoFosfo não contém substâncias proibidas e pode fazer parte da rotina de suplementação de atletas e praticantes de atividades físicas intensas.'),
('Os efeitos variam de pessoa para pessoa, dependendo de fatores como alimentação, estilo de vida e metabolismo. Algumas pessoas relatam melhora no bem-estar e na disposição em poucos dias.','Cada organismo responde de um jeito, conforme alimentação, estilo de vida e metabolismo. O mais importante é a constância: o ImunoFosfo foi pensado para uso diário e contínuo.'),
('que podem potencializar seus benefícios para a saúde imunológica e celular.','que também fazem parte da linha America Nutrition.'),
# kids
('A infância é pura descoberta, e cada novidade desafia a imunidade dos pequenos. O ImunoFosfo Kids acompanha essa rotina por dentro,','A infância é pura descoberta, e cada fase pede cuidado. O ImunoFosfo Kids entra nessa rotina'),
('Mais contato com outras crianças, mais desafios pro sisteminha de defesa.','Rotina nova, amiguinhos novos, e o cuidado de todo dia continua.'),
('Energia que não acaba também pede suporte celular de verdade.','Energia que não acaba pede uma rotina de cuidado.'),
('Frio, calor e mudanças que pedem equilíbrio da imunidade.','Frio, calor e mudanças de estação: o cuidado segue o mesmo.'),
('Suporte diário ao crescimento e à imunidade infantil.','Um cuidado diário que acompanha cada fase da infância.'),
('O ImunoFosfo original, em cápsulas e líquido, para toda a família manter o equilíbrio da imunidade.','O ImunoFosfo original, em cápsulas e em gotas, para toda a família.'),
]
ROW2016=re.compile(r'<div class="row reveal d1"><span class="dot"></span><span class="yr">2016</span>.*?</p></div>\n?',re.S)
for f in sys.argv[1:]:
    s=open(f).read(); n0=len(s); hits=0
    s,k=ROW2016.subn('',s); hits+=k
    for a,b in R:
        c=s.count(a)
        if c: s=s.replace(a,b); hits+=c
    if 'kids' in f:
        s=s.replace('O ImunoFosfo pode ser consumido por adultos e crianças a partir de 7 anos de idade','O ImunoFosfo Kids é indicado para crianças a partir de 3 anos; as cápsulas, para adultos e crianças a partir de 7 anos')
    open(f,'w').write(s); print(f,'trocas',hits, n0,'->',len(s))
