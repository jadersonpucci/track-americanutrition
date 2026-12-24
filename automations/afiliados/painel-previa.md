# Painel do Parceiro: prévia do link (08/12/2026)

`https://representantes.americanutrition.com` (Hostinger) entrega o painel servido pelo n8n
(`Afiliados - Painel + Deploy`, `tfb360N5SfkpwyuY`, GET `/webhook/afiliados`).

O HTML do painel não tinha tags Open Graph; o WhatsApp mostrava a logo cortada. O nó "Servir" agora injeta as
tags de prévia logo depois do `<title>` (código em `nodes/painel-servir.js`), sem mexer no HTML gravado pelo deploy:
título "Painel do Parceiro · America Nutrition", descrição e imagem 1200x630
(`assets/painel-parceiro-og.jpg` do tema publicado). Se o painel for republicado com `og:image` próprio, a injeção é pulada.

O WhatsApp guarda a prévia de um link por um tempo; mensagens novas com o mesmo endereço podem
mostrar a prévia antiga até o cache expirar.

Serena: adendo "Painel do Parceiro" em `serena-whatsapp/nodes/serena-config-adendos-prompt.md`.

## Cadastro de representantes (23/12/2026)

O painel ganhou o link "Cadastre-se" no login e as telas `#cadastro` e `#termo`. Ver `cadastro/README.md`.
Backup do HTML anterior ao cadastro: guardado só fora do repositório (tem chaves do painel).
