(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const KEY = 'barreto_admin_token';
  let token = sessionStorage.getItem(KEY) || '';
  let cotacoes = [], depoimentos = [];

  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  const br = iso => iso ? iso.split('-').reverse().join('/') : '—';
  const dt = iso => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const zapFull = n => (n.length <= 11 ? '55' + n : n);
  const zapFmt = n => n.length === 11 ? n.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3') : n.length === 10 ? n.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3') : '+' + n;
  const dest = i => [i.cidade, i.estado, i.pais].filter(Boolean).join(', ');

  async function api(path, opts = {}) {
    const r = await fetch('/api/admin' + path, {
      ...opts,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...(opts.headers || {}) },
    });
    if (r.status === 401 && path !== '/login') { logout(true); throw new Error('Sessão expirada'); }
    return r;
  }

  /* ---------- login / logout ---------- */
  function showApp(on) { $('#loginView').hidden = on; $('#appView').hidden = !on; }
  function logout(expired) {
    if (token && !expired) fetch('/api/admin/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }).catch(() => {});
    token = ''; sessionStorage.removeItem(KEY); showApp(false);
    if (expired) { $('#loginMsg').textContent = 'Sessão expirada. Entre novamente.'; $('#loginMsg').className = 'form-msg error'; }
  }
  $('#logoutBtn').addEventListener('click', () => logout(false));

  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#loginMsg'); msg.textContent = ''; msg.className = 'form-msg';
    try {
      const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha: $('#senha').value }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Erro ao entrar');
      token = j.token; sessionStorage.setItem(KEY, token); $('#senha').value = '';
      showApp(true); loadAll();
    } catch (err) { msg.textContent = err.message === 'Failed to fetch' ? 'Servidor indisponível.' : err.message; msg.className = 'form-msg error'; }
  });

  /* ---------- dados ---------- */
  async function loadAll() {
    try {
      const [a, b] = await Promise.all([api('/cotacoes'), api('/depoimentos')]);
      cotacoes = await a.json(); depoimentos = await b.json();
      renderStats(); renderCot(); renderDep();
    } catch { /* api() já trata sessão expirada */ }
  }
  $('#reloadBtn').addEventListener('click', loadAll);

  function renderStats() {
    const c = s => cotacoes.filter(x => x.status === s).length;
    const items = [['Total de cotações', cotacoes.length, ''], ['Novas', c('Novo'), 'o'], ['Em contato', c('Em contato'), ''], ['Fechadas', c('Fechado'), '']];
    const box = $('#stats'); box.innerHTML = '';
    items.forEach(([l, n, cls]) => { const d = el('div', 'stat ' + cls); d.appendChild(el('b', '', n)); d.appendChild(el('span', '', l)); box.appendChild(d); });
    const pend = depoimentos.filter(d => !d.aprovado).length;
    $('#pendCount').hidden = !pend; $('#pendCount').textContent = pend;
  }

  /* ---------- cotações ---------- */
  function renderCot() {
    const q = $('#busca').value.trim().toLowerCase(), st = $('#filtroStatus').value;
    const list = cotacoes.filter(c =>
      (!st || c.status === st) &&
      (!q || [c.nome, c.whatsapp, dest(c.ida), c.ida.origem].join(' ').toLowerCase().includes(q)));
    const body = $('#cotBody'); body.innerHTML = '';
    $('#cotEmpty').hidden = list.length > 0;

    list.forEach(c => {
      const tr = el('tr');
      tr.appendChild(el('td', '', dt(c.criadoEm)));

      const t1 = el('td'); t1.appendChild(el('strong', '', c.nome));
      const a = el('a', '', zapFmt(c.whatsapp)); a.href = 'https://wa.me/' + zapFull(c.whatsapp); a.target = '_blank'; a.rel = 'noopener';
      const s = el('small'); s.appendChild(a); t1.appendChild(s);
      if (c.observacoes) t1.appendChild(el('small', '', '💬 ' + c.observacoes));
      tr.appendChild(t1);

      const t2 = el('td'); t2.appendChild(el('strong', '', dest(c.ida)));
      t2.appendChild(el('small', '', 'de ' + c.ida.origem)); t2.appendChild(el('small', '', br(c.ida.data))); tr.appendChild(t2);

      const t3 = el('td');
      if (c.volta.somenteIda) t3.appendChild(el('small', '', 'Somente ida'));
      else { t3.appendChild(el('strong', '', br(c.volta.data) === '—' ? 'A definir' : br(c.volta.data))); t3.appendChild(el('small', '', 'para ' + (c.volta.destino || c.ida.origem))); }
      tr.appendChild(t3);

      tr.appendChild(el('td', '', c.passageiros));

      const t5 = el('td'); const sel = el('select', 'st-' + c.status);
      ['Novo', 'Em contato', 'Fechado', 'Cancelado'].forEach(v => { const o = el('option', '', v); if (v === c.status) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', async () => {
        const r = await api('/cotacoes/' + c.id, { method: 'PATCH', body: JSON.stringify({ status: sel.value }) });
        if (r.ok) { c.status = sel.value; renderStats(); renderCot(); }
      });
      t5.appendChild(sel); tr.appendChild(t5);

      const t6 = el('td'); const act = el('div', 'row-actions');
      const wa = el('a', 'mini wa', 'Responder');
      wa.href = `https://wa.me/${zapFull(c.whatsapp)}?text=${encodeURIComponent(`Olá, ${c.nome.split(' ')[0]}! Aqui é da Barretotour, recebemos sua cotação para ${c.ida.cidade}. `)}`;
      wa.target = '_blank'; wa.rel = 'noopener';
      const del = el('button', 'mini del', 'Excluir');
      del.addEventListener('click', async () => {
        if (!confirm(`Excluir a cotação de ${c.nome}? Isso não pode ser desfeito.`)) return;
        const r = await api('/cotacoes/' + c.id, { method: 'DELETE' });
        if (r.ok) { cotacoes = cotacoes.filter(x => x.id !== c.id); renderStats(); renderCot(); }
      });
      act.append(wa, del); t6.appendChild(act); tr.appendChild(t6);
      body.appendChild(tr);
    });
  }
  $('#busca').addEventListener('input', renderCot);
  $('#filtroStatus').addEventListener('change', renderCot);

  // CSV (protege contra fórmulas maliciosas no Excel)
  $('#csvBtn').addEventListener('click', () => {
    const esc = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['Recebida', 'Status', 'Nome', 'WhatsApp', 'Passageiros', 'Origem', 'Destino', 'Data ida', 'Volta para', 'Data volta', 'Observações']];
    cotacoes.forEach(c => rows.push([dt(c.criadoEm), c.status, c.nome, c.whatsapp, c.passageiros, c.ida.origem, dest(c.ida), br(c.ida.data), c.volta.somenteIda ? 'Somente ida' : (c.volta.destino || c.ida.origem), c.volta.somenteIda ? '' : br(c.volta.data), c.observacoes]));
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(esc).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'cotacoes-barretotour.csv'; a.click(); URL.revokeObjectURL(a.href);
  });

  /* ---------- depoimentos ---------- */
  function renderDep() {
    const box = $('#depList'); box.innerHTML = '';
    $('#depEmpty').hidden = depoimentos.length > 0;
    depoimentos.forEach(d => {
      const card = el('article', 'dep');
      if (d.foto) { const im = el('img'); im.src = d.foto; im.alt = ''; card.appendChild(im); }
      const b = el('div', 'tbody');
      b.appendChild(el('span', 'tag ' + (d.aprovado ? 'pub' : 'pend'), d.aprovado ? 'Publicado' : 'Aguardando aprovação'));
      b.appendChild(el('div', 'tstars', '★'.repeat(d.nota) + '☆'.repeat(5 - d.nota)));
      b.appendChild(el('p', '', '“' + d.texto + '”'));
      b.appendChild(el('strong', '', d.nome));
      b.appendChild(el('small', '', [d.destino, dt(d.criadoEm)].filter(Boolean).join(' • ')));
      const act = el('div', 'row-actions'); act.style.marginTop = '.8rem';
      const tog = el('button', 'mini ' + (d.aprovado ? 'hide' : 'ok'), d.aprovado ? 'Despublicar' : 'Aprovar e publicar');
      tog.addEventListener('click', async () => {
        const r = await api('/depoimentos/' + d.id, { method: 'PATCH', body: JSON.stringify({ aprovado: !d.aprovado }) });
        if (r.ok) { d.aprovado = !d.aprovado; renderStats(); renderDep(); }
      });
      const del = el('button', 'mini del', 'Excluir');
      del.addEventListener('click', async () => {
        if (!confirm('Excluir este depoimento?')) return;
        const r = await api('/depoimentos/' + d.id, { method: 'DELETE' });
        if (r.ok) { depoimentos = depoimentos.filter(x => x.id !== d.id); renderStats(); renderDep(); }
      });
      act.append(tog, del); b.appendChild(act); card.appendChild(b); box.appendChild(card);
    });
  }

  /* ---------- abas ---------- */
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === t));
    $('#tabCot').hidden = t.dataset.tab !== 'cot'; $('#tabDep').hidden = t.dataset.tab !== 'dep';
  }));

  if (token) { showApp(true); loadAll(); }
})();
