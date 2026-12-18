(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const CFG = window.BARRETO_CONFIG;
  const DEST = window.DESTINOS;

  /* ---------- links fixos (Instagram / WhatsApp) ---------- */
  const waBase = 'https://wa.me/' + CFG.WHATSAPP_NUMBER;
  ['#igHero', '#igFoot'].forEach(s => { $(s).href = CFG.INSTAGRAM_URL; });
  ['#waFoot', '#waFloat'].forEach(s => { $(s).href = waBase; });
  $('#ano').textContent = new Date().getFullYear();

  /* menu mobile */
  $('#menuBtn').addEventListener('click', () => {
    const open = $('#menu').classList.toggle('open');
    $('#menuBtn').setAttribute('aria-expanded', open);
  });
  $('#menu').addEventListener('click', e => { if (e.target.tagName === 'A') $('#menu').classList.remove('open'); });

  /* animações suaves ao entrar na tela */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: .12 });
  document.querySelectorAll('.section, .destinations, .destination-card, .quote-inner, .card, .tcard').forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });

  /* ---------- fundo por destino ---------- */
  const layers = [$('#bgA'), $('#bgB')];
  let front = 0, bgToken = 0;
  function hash(str) { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 1000; }
  function photoUrl(keys) {
    if (keys.startsWith('img:')) return keys.slice(4);
    const k = keys.split(',').map(encodeURIComponent).join(',');
    return `https://loremflickr.com/1600/900/${k}?lock=${hash(keys)}`;
  }
  function setBackground(keys, label) {
    const tag = $('#placeTag');
    if (!keys) { tag.hidden = true; return; }
    $('#placeName').textContent = label;
    tag.hidden = false;
    const token = ++bgToken, url = photoUrl(keys), img = new Image();
    img.onload = () => {
      if (token !== bgToken) return;           // seleção mais nova já substituiu esta
      const next = 1 - front;
      layers[next].style.backgroundImage = `url("${url}")`;
      layers[next].classList.add('show');
      layers[front].classList.remove('show');
      front = next;
    };
    img.onerror = () => { /* sem foto: mantém o degradê azul */ };
    img.src = url;
  }

  /* ---------- seletores País > Estado > Cidade ---------- */
  const selPais = $('#selPais'), selEstado = $('#selEstado'), selCidade = $('#selCidade');
  const manual = { box: $('#destManual'), sels: $('#destSelects'), on: false };

  function fill(sel, placeholder, items) {
    sel.innerHTML = '';
    const o = document.createElement('option'); o.value = ''; o.textContent = placeholder; sel.appendChild(o);
    items.forEach(v => { const op = document.createElement('option'); op.value = v; op.textContent = v; sel.appendChild(op); });
  }
  fill(selPais, 'Selecione…', Object.keys(DEST));
  fill(selEstado, 'Selecione o país', []); fill(selCidade, 'Selecione o estado', []);

  selPais.addEventListener('change', () => {
    const p = selPais.value;
    fill(selCidade, 'Selecione o estado', []); selCidade.disabled = true;
    if (!p) { fill(selEstado, 'Selecione o país', []); selEstado.disabled = true; setBackground(null); return; }
    fill(selEstado, 'Selecione…', Object.keys(DEST[p])); selEstado.disabled = false;
    setBackground(p.toLowerCase() + ',travel', p);
    if (Object.keys(DEST[p]).length === 1) { selEstado.value = Object.keys(DEST[p])[0]; selEstado.dispatchEvent(new Event('change')); }
  });
  selEstado.addEventListener('change', () => {
    const p = selPais.value, e = selEstado.value;
    if (!e) { fill(selCidade, 'Selecione o estado', []); selCidade.disabled = true; return; }
    fill(selCidade, 'Selecione…', Object.keys(DEST[p][e])); selCidade.disabled = false;
    const cities = Object.keys(DEST[p][e]);
    if (cities.length === 1) { selCidade.value = cities[0]; selCidade.dispatchEvent(new Event('change')); }
  });
  selCidade.addEventListener('change', () => {
    const p = selPais.value, e = selEstado.value, c = selCidade.value;
    if (c) setBackground(DEST[p][e][c], `${c}, ${e} — ${p}`);
  });

  // destino digitado manualmente
  $('#toggleManual').addEventListener('click', () => {
    manual.on = !manual.on;
    manual.box.hidden = !manual.on; manual.sels.hidden = manual.on;
    $('#toggleManual').textContent = manual.on ? 'Voltar para a lista de destinos' : 'Não achou? Digitar outro destino';
  });
  let manualTimer;
  ['#manPais', '#manEstado', '#manCidade'].forEach(s => $(s).addEventListener('input', () => {
    clearTimeout(manualTimer);
    manualTimer = setTimeout(() => {
      const c = $('#manCidade').value.trim(), e = $('#manEstado').value.trim(), p = $('#manPais').value.trim();
      if (c.length < 3 && p.length < 3) return;
      const keys = [c, p].filter(Boolean).join(',').toLowerCase().replace(/\s+/g, '-');
      setBackground(keys, [c, e, p].filter(Boolean).join(', '));
    }, 700);
  }));

  /* ---------- datas e volta ---------- */
  const hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $('#dataIda').min = hoje; $('#dataVolta').min = hoje;
  $('#dataIda').addEventListener('change', () => { $('#dataVolta').min = $('#dataIda').value || hoje; });
  $('#somenteIda').addEventListener('change', e => {
    $('#voltaFields').style.opacity = e.target.checked ? .4 : 1;
    $('#destinoVolta').disabled = $('#dataVolta').disabled = e.target.checked;
  });

  /* máscara de WhatsApp (BR) */
  $('#whatsapp').addEventListener('input', e => {
    let d = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (d.length > 6) d = d.replace(/^(\d{2})(\d{4,5})(\d{0,4}).*/, '($1) $2-$3');
    else if (d.length > 2) d = d.replace(/^(\d{2})(\d*)/, '($1) $2');
    e.target.value = d;
  });

  /* ---------- envio da cotação ---------- */
  const br = iso => iso ? iso.split('-').reverse().join('/') : '';
  function setMsg(el, text, type) { el.textContent = text; el.className = 'form-msg ' + (type || ''); }

  $('#quoteForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#quoteMsg'); setMsg(msg, '');
    document.querySelectorAll('.err').forEach(x => x.classList.remove('err'));

    const pais = manual.on ? $('#manPais').value.trim() : selPais.value;
    const estado = manual.on ? $('#manEstado').value.trim() : selEstado.value;
    const cidade = manual.on ? $('#manCidade').value.trim() : selCidade.value;
    const somenteIda = $('#somenteIda').checked;
    const zap = $('#whatsapp').value.replace(/\D/g, '');

    const checks = [
      [$('#nome').value.trim().length >= 2, $('#nome'), 'Informe seu nome.'],
      [zap.length >= 10, $('#whatsapp'), 'Informe um WhatsApp válido com DDD.'],
      [$('#origem').value.trim(), $('#origem'), 'Informe a cidade de saída.'],
      [manual.on ? cidade : selCidade.value, manual.on ? $('#manCidade') : selCidade, 'Escolha o destino.'],
      [manual.on ? pais : selPais.value, manual.on ? $('#manPais') : selPais, 'Informe o país do destino.'],
      [$('#dataIda').value, $('#dataIda'), 'Escolha a data da ida.'],
      [somenteIda || !$('#dataVolta').value || $('#dataVolta').value >= $('#dataIda').value, $('#dataVolta'), 'A volta não pode ser antes da ida.'],
    ];
    for (const [ok, el, text] of checks) if (!ok) { el.classList.add('err'); el.focus(); return setMsg(msg, text, 'error'); }

    const dados = {
      nome: $('#nome').value.trim(), whatsapp: zap,
      passageiros: +$('#passageiros').value || 1,
      observacoes: $('#observacoes').value.trim(),
      ida: { origem: $('#origem').value.trim(), pais, estado, cidade, data: $('#dataIda').value },
      volta: { somenteIda, destino: $('#destinoVolta').value.trim() || $('#origem').value.trim(), data: $('#dataVolta').value },
      site: $('#quoteForm [name=site]').value,
    };

    const linhas = [
      `*Nova cotação — ${CFG.AGENCIA}*`, '',
      `*Nome:* ${dados.nome}`, `*WhatsApp:* ${$('#whatsapp').value}`, `*Passageiros:* ${dados.passageiros}`, '',
      '✈️ *IDA*', `Saindo de: ${dados.ida.origem}`,
      `Destino: ${[cidade, estado, pais].filter(Boolean).join(', ')}`, `Data: ${br(dados.ida.data)}`, '',
      '🔙 *VOLTA*',
      somenteIda ? 'Somente ida' : `Voltando para: ${dados.volta.destino}\nData: ${dados.volta.data ? br(dados.volta.data) : 'a definir'}`,
    ];
    if (dados.observacoes) linhas.push('', `*Observações:* ${dados.observacoes}`);
    const url = `${waBase}?text=${encodeURIComponent(linhas.join('\n'))}`;

    const btn = $('#quoteBtn'); btn.disabled = true; btn.textContent = 'Enviando…';
    // abre a janela já no clique para o navegador não bloquear o pop-up
    const win = window.open('', '_blank');
    let salvo = false;
    try {
      const r = await fetch('/api/cotacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
      if (r.status === 400 || r.status === 429) { const j = await r.json(); throw new Error(j.error); }
      salvo = r.ok;
    } catch (err) {
      if (err.message && !/fetch|network|load/i.test(err.message)) {
        if (win) win.close(); btn.disabled = false; btn.textContent = 'Enviar cotação pelo WhatsApp';
        return setMsg(msg, err.message, 'error');
      }
    }
    // mesmo que o registro falhe, o cliente ainda consegue falar com a agência
    if (win) win.location.href = url; else window.location.href = url;
    setMsg(msg, salvo ? '✅ Cotação registrada! Finalize o envio no WhatsApp que acabou de abrir.' : 'Abrimos o WhatsApp. Finalize o envio por lá.', salvo ? 'ok' : '');
    btn.disabled = false; btn.textContent = 'Enviar cotação pelo WhatsApp';
  });

  /* ---------- depoimentos ---------- */
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  async function loadTestimonials() {
    try {
      const r = await fetch('/api/depoimentos'); if (!r.ok) return;
      const list = await r.json(); if (!list.length) return;
      const box = $('#testimonials'); box.innerHTML = '';
      list.forEach(d => {
        const c = el('article', 'tcard');
        if (d.foto) { const im = el('img'); im.src = d.foto; im.alt = 'Foto da viagem de ' + d.nome; im.loading = 'lazy'; c.appendChild(im); }
        const b = el('div', 'tbody');
        b.appendChild(el('div', 'tstars', '★'.repeat(d.nota) + '☆'.repeat(5 - d.nota)));
        b.appendChild(el('p', '', '“' + d.texto + '”'));
        const a = el('div', 'tauthor');
        a.appendChild(el('div', 'avatar', d.nome.trim()[0].toUpperCase()));
        const w = el('div'); w.appendChild(el('strong', '', d.nome));
        if (d.destino) w.appendChild(el('small', '', d.destino));
        a.appendChild(w); b.appendChild(a); c.appendChild(b); box.appendChild(c);
      });
    } catch { /* site aberto sem servidor: mantém a mensagem padrão */ }
  }
  loadTestimonials();

  // reduz a foto antes de enviar (máx. 1000px, JPEG)
  function resizeImage(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = reject;
      fr.onload = () => {
        const im = new Image();
        im.onerror = reject;
        im.onload = () => {
          const s = Math.min(1, 1000 / Math.max(im.width, im.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.78));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  $('#fbForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = $('#fbMsg'), btn = $('#fbBtn');
    const nome = $('#fbNome').value.trim(), texto = $('#fbTexto').value.trim();
    if (nome.length < 2) return setMsg(msg, 'Informe seu nome.', 'error');
    if (texto.length < 5) return setMsg(msg, 'Escreva sua mensagem.', 'error');
    btn.disabled = true; setMsg(msg, 'Enviando…');
    try {
      let foto = '';
      const f = $('#fbFoto').files[0];
      if (f) foto = await resizeImage(f);
      const r = await fetch('/api/depoimentos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, texto, destino: $('#fbDestino').value.trim(), nota: document.querySelector('input[name=nota]:checked').value, foto, site: $('#fbForm [name=site]').value }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Não foi possível enviar.');
      $('#fbForm').reset();
      setMsg(msg, '✅ Obrigado! Seu depoimento aparecerá aqui após a aprovação da equipe.', 'ok');
    } catch (err) { setMsg(msg, err.message || 'Erro ao enviar. Tente novamente.', 'error'); }
    btn.disabled = false;
  });
})();
