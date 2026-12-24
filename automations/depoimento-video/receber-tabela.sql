-- 24/12/2026: envios pela pagina avaliacoes.americanutrition.com/video na mesma tabela dos videos do WhatsApp.
alter table depoimento_video_premio
  add column if not exists origem text not null default 'whatsapp',   -- whatsapp | pagina
  add column if not exists video_id text,                             -- id do envio na Hostinger
  add column if not exists video_url text,                            -- link assinado, so para a equipe
  add column if not exists autorizacao jsonb;                         -- termo aceito: versao, data, IP, navegador, credito
create unique index if not exists depoimento_video_premio_video_id on depoimento_video_premio (video_id);
