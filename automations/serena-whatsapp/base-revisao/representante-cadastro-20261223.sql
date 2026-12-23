-- 23/12/2026 · Serena manda o link do cadastro de representantes (aprovado pelo Jaderson: "Serena manda o link").
-- Adendo de 10/11 "Revenda e parceria": o afiliado deixa de ser coletado pela conversa + escalar_humano e passa a
-- se cadastrar sozinho em https://representantes.americanutrition.com/#cadastro (automations/afiliados/cadastro).
-- Item 1 sem cupom (cadastros novos nao tem cupom). Backup: serena_config.system_prompt_bak_20261223b.
DO $$
DECLARE v text; a_old text; a_new text; b_old text; b_new text;
BEGIN
  SELECT valor INTO v FROM serena_config WHERE chave = 'system_prompt';
  a_old := '1) *Parceiro de indicação (afiliado):* link e cupom só dele para divulgar na página, rede social, para clientes e pacientes. O cliente compra no site, a America Nutrition cobra e envia, e o parceiro ganha *20% de comissão* sobre os produtos vendidos pelo link ou cupom, pago por PIX. Não precisa comprar estoque nem cuidar de entrega.';
  a_new := '1) *Representante (parceiro de indicação):* link só dele para divulgar na página, rede social, para clientes e pacientes. O cliente compra no site, a America Nutrition cobra e envia, e o representante ganha *20% de comissão* sobre os produtos vendidos pelo link, paga por PIX uma vez por mês. Não precisa comprar estoque nem cuidar de entrega.';
  b_old := '- Afiliado: colete, uma pergunta por vez, nome completo, e-mail, telefone com DDD, chave PIX e o @ ou link da página. Com tudo em mãos, chame escalar_humano com motivo "parceria/afiliado: nome | e-mail | telefone | PIX | página" e diga que a equipe ativa o link e o cupom dele e manda por aqui. Não invente o código do cupom nem o percentual de desconto do cupom.';
  b_new := '- Representante: mande o link do cadastro https://representantes.americanutrition.com/#cadastro (sempre esse, completo, sem encurtar). Explique em uma frase: ele preenche os dados, cria a senha e aceita o termo ali mesmo; a equipe analisa e, quando aprovar, ele recebe aqui no WhatsApp a confirmação com o link dele. Não peça pela conversa CPF, chave PIX nem senha, e não chame escalar_humano só para isso. Se ele quiser ler as regras antes, mande https://representantes.americanutrition.com/#termo e resuma: 20% sobre os produtos (sem frete), pagamento mensal por PIX na chave do próprio CPF, sem estoque, sem promessa de resultado de saúde na divulgação, e compras para uso próprio pelo link não geram comissão e podem suspender o cadastro. Se ele disser que já se cadastrou e quer saber da aprovação, ou que o link deu erro, chame escalar_humano com motivo "cadastro de representante: nome | situação". Não invente código, cupom nem prazo de aprovação.';
  IF position(a_old in v) = 0 THEN RAISE EXCEPTION 'trecho A nao encontrado'; END IF;
  IF position(b_old in v) = 0 THEN RAISE EXCEPTION 'trecho B nao encontrado'; END IF;
  INSERT INTO serena_config (chave, valor) SELECT 'system_prompt_bak_20261223b', v
    WHERE NOT EXISTS (SELECT 1 FROM serena_config WHERE chave = 'system_prompt_bak_20261223b');
  v := replace(replace(v, a_old, a_new), b_old, b_new);
  UPDATE serena_config SET valor = v WHERE chave = 'system_prompt';
END $$;
SELECT position('#cadastro' in valor) > 0 AS tem_link, position('Afiliado: colete' in valor) = 0 AS saiu_coleta,
       (SELECT count(*) FROM serena_config WHERE chave = 'system_prompt_bak_20261223b') AS backup, length(valor) AS tam
FROM serena_config WHERE chave = 'system_prompt';
