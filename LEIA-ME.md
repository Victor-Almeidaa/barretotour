# Barretotour — como usar

## Rodar no computador
1. Instale o Node.js 18 ou superior (nodejs.org).
2. Na pasta do projeto: `ADMIN_PASSWORD="sua-senha-forte" node server.js`
   (no Windows PowerShell: `$env:ADMIN_PASSWORD="sua-senha-forte"; node server.js`)
3. Site: http://localhost:3000 — Painel da equipe: http://localhost:3000/admin

## O que EDITAR antes de publicar
- `public/js/config.js` → número do WhatsApp que recebe as cotações (formato 5581999999999).
- `public/index.html` → texto da seção "Nossa história".
- `public/js/destinos.js` → lista de países, estados, cidades e fotos de fundo.
- Senha do painel → variável de ambiente `ADMIN_PASSWORD` (a padrão é só para teste).

## Onde ficam os dados
`data/db.json` (cotações e depoimentos). Faça backup desse arquivo.

## Publicação
Precisa de hospedagem que rode Node.js (Render, Railway, VPS etc.) com HTTPS.
Em hospedagens gratuitas o disco pode ser apagado; use disco persistente.
