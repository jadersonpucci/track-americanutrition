-- [Serena] Video premiado · no "Marcar Video": grava se o arquivo foi para o Telegram (nao tenta de novo).
update depoimento_video_premio set video_tg = $2 where id = $1::bigint returning id, video_tg
