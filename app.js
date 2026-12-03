(() => {
  'use strict';
  const config = window.GALATASARRAFO_CONFIG || {};
  const $ = selector => document.querySelector(selector);
  const dayNames = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const dateParts = date => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: config.timezone || 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date).map(part => [part.type, part.value]));
  const weekdayNumber = short => ({ Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 })[short];
  const ordinal = (year, month, day) => Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  const dateString = n => new Date(n * 86400000).toISOString().slice(0, 10);
  const mins = value => { const m = /^(\d{2}):(\d{2})$/.exec(value || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const niceDate = value => { if (!value) return ''; const d = new Date(`${value}T12:00:00Z`); return new Intl.DateTimeFormat('pt-BR', { timeZone: config.timezone || 'America/Bahia', day: '2-digit', month: 'long', year: 'numeric' }).format(d); };
  function sessionFor(dateOrdinal, weekday, dateKey) {
    const exception = (config.exceptions || []).find(item => item.date === dateKey);
    if (exception) return exception.closed ? [] : [{ day: weekday, start: exception.start, end: exception.end }];
    return (config.schedule || []).filter(item => item.day === weekday);
  }
  function scheduleState(now = new Date()) {
    const local = dateParts(now), today = ordinal(+local.year, +local.month, +local.day), weekday = weekdayNumber(local.weekday), nowMinute = (+local.hour % 24) * 60 + +local.minute, localNow = today * 1440 + nowMinute;
    const current = sessionFor(today, weekday, `${local.year}-${local.month}-${local.day}`).map(s => ({ ...s, startMinute: mins(s.start), endMinute: mins(s.end) })).filter(s => Number.isFinite(s.startMinute) && Number.isFinite(s.endMinute));
    const active = current.find(s => nowMinute >= s.startMinute && nowMinute < s.endMinute);
    let next = null;
    for (let offset = 0; offset <= 8; offset++) {
      const dayDate = new Date((today + offset) * 86400000);
      const key = dateString(today + offset), day = dayDate.getUTCDay();
      for (const item of sessionFor(today + offset, day, key)) {
        const start = mins(item.start), end = mins(item.end);
        if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
        const startLocal = (today + offset) * 1440 + start;
        if (startLocal > localNow) { next = { offset, day, date: key, start: item.start, end: item.end }; break; }
      }
      if (next) break;
    }
    return { active: !!active, next, weekday, nowMinute };
  }
  function refreshSchedule() {
    const status = scheduleState(), host = $('#activity');
    host.dataset.state = status.active ? 'online' : 'offline';
    $('#activityLabel').textContent = status.active ? 'ONLINE' : 'OFFLINE';
    $('#activityCopy').textContent = status.active ? 'Em horário de jogos' : 'Fora do horário de jogos';
    if (status.active && status.next && status.next.offset === 0 && mins(status.next.start) <= status.nowMinute) status.next = nextSessionFromNow();
    $('#nextSession').textContent = status.next ? `PRÓXIMA ATIVIDADE · ${status.next.offset === 0 ? 'hoje' : status.next.offset === 1 ? 'amanhã' : dayNames[status.next.day]} às ${status.next.start.replace(':', 'h')}` : 'Próximo horário de atividade não disponível';
  }
  function nextSessionFromNow() {
    const local = dateParts(new Date()), today = ordinal(+local.year, +local.month, +local.day);
    for (let offset = 1; offset <= 8; offset++) {
      const d = new Date((today + offset) * 86400000), date = dateString(today + offset), day = d.getUTCDay();
      const found = sessionFor(today + offset, day, date).map(s => ({ ...s, offset, day })).find(s => Number.isFinite(mins(s.start)));
      if (found) return found;
    }
    return null;
  }
  function empty(title, detail) { return `<div class="empty-state"><span class="empty-icon">GSFC</span><strong>${esc(title)}</strong><p>${esc(detail)}</p></div>`; }
  function eventRows(items, formatter) { return items.length ? `<div class="data-list">${items.map(formatter).join('')}</div>` : empty('Ainda não há informações cadastradas.', 'Quando o clube adicionar conteúdo, ele aparecerá aqui.'); }
  const pageInfo = {
    matchday: ['MATCHDAY', 'Jogos da noite'], titles: ['TÍTULOS', 'Histórico de conquistas'], roster: ['ELENCO', 'Jogadores e comissão técnica'], recruitment: ['RECRUTAMENTO', 'Vagas e seletivas'], lineup: ['ESCALAÇÃO', 'Jogadores e posições da equipe'], instagram: ['INSTAGRAM', 'Canal oficial'], results: ['RESULTADOS', 'Histórico e números do clube']
  };
  function contentFor(key, rosterFilter = 'todos') {
    if (key === 'matchday') {
      return `<figure class="section-poster matchday-poster"><img class="zoomable-image" data-zoom-src="public/matchday-poster.png" data-zoom-alt="Match Day Galatassarrafo FC — jogos da noite" src="public/matchday-poster.png" alt="Match Day Galatassarrafo FC — jogos da noite em 03/12, às 21h30, 22h10, 22h40 e 23h10" role="button" tabindex="0" aria-label="Ampliar imagem do Match Day"><button class="matchday-result-button" type="button" data-matchday-page="results" aria-label="Abrir resultados"></button><button class="poster-zoom-trigger" type="button" data-zoom-src="public/matchday-poster.png" data-zoom-alt="Match Day Galatassarrafo FC — jogos da noite">AMPLIAR IMAGEM <span aria-hidden="true">⛶</span></button></figure>`;
    }
    if (key === 'titles') return `<figure class="section-poster"><img class="zoomable-image" data-zoom-src="public/titles-poster.png" data-zoom-alt="Hall da Fama do Galatassarrafo FC — galeria de troféus" src="public/titles-poster.png" alt="Hall da Fama do Galatassarrafo FC — galeria de troféus" role="button" tabindex="0" aria-label="Ampliar Hall da Fama e os troféus"><button class="poster-zoom-trigger" type="button" data-zoom-src="public/titles-poster.png" data-zoom-alt="Hall da Fama do Galatassarrafo FC — galeria de troféus">AMPLIAR IMAGEM <span aria-hidden="true">⛶</span></button></figure>`;
    if (key === 'roster') {
      const players = config.players || [];
      if (!players.length) return `<div class="dialog-kicker">GALATASARRAFO FC</div><h2>${pageInfo[key][0]}</h2><p class="dialog-lead">${pageInfo[key][1]}</p>${empty('Elenco em atualização.', 'Os atletas e a comissão técnica serão apresentados quando os dados oficiais estiverem disponíveis.')}`;
      const filters = [['Todos','todos'],['Goleiros','goleiro'],['Zagueiros','zagueiro'],['Meio-Campo','meio-campista'],['Atacantes','atacante']];
      const visiblePlayers = rosterFilter === 'todos' ? players : players.filter(p => p.sector === rosterFilter || p.positionGroup === rosterFilter);
      const filterButtons = filters.map(([label,value]) => `<button type="button" class="roster-filter${rosterFilter === value ? ' is-active' : ''}" data-roster-filter="${value}" aria-pressed="${rosterFilter === value}">${label}</button>`).join('');
      const cards = visiblePlayers.length ? `<div class="player-card-grid${visiblePlayers.length === 1 ? ' is-single' : ''}">${visiblePlayers.map(p => `<button class="player-card" type="button" data-player-name="${esc(p.name || '')}" aria-label="Ver perfil de ${esc(p.name || 'Jogador')}, ${esc(p.position || 'posição a definir')}"><span class="player-card-portrait"><img src="${esc(p.photo || 'public/crest.png')}" alt=""></span><span class="player-card-name"><strong>${esc(p.nickname || p.name || 'Jogador')}</strong></span><span class="player-card-position"><span aria-hidden="true">⌖</span>${esc(p.position || 'Posição a definir').toUpperCase()}</span>${p.number ? `<small class="player-card-number">CAMISA ${esc(p.number)}</small>` : ''}<span class="player-card-open">VER PERFIL <b aria-hidden="true">›</b></span></button>`).join('')}</div>` : empty('Nenhum jogador nessa posição.', 'Selecione outra posição para ver os atletas cadastrados.');
      return `<section class="roster-page"><div class="roster-heading"><div class="dialog-kicker">GALATASARRAFO FC · PRO CLUBS</div><h2><svg aria-hidden="true" viewBox="0 0 64 48"><circle cx="32" cy="11" r="8"/><circle cx="13" cy="17" r="6"/><circle cx="51" cy="17" r="6"/><path d="M17 43c0-11 5-18 15-18s15 7 15 18v3H17zM1 42c0-9 4-15 12-15 3 0 5 1 7 3-3 4-5 9-5 16H1zM49 46c0-7-2-12-5-16 2-2 4-3 7-3 8 0 12 6 12 15v4z"/></svg> ELENCO</h2><p>Conheça o nosso elenco oficial</p></div><nav class="roster-filters" aria-label="Filtrar elenco">${filterButtons}</nav>${cards}</section>`;
    }
    if (key === 'recruitment') {
      return `<figure class="section-poster"><img class="zoomable-image" data-zoom-src="public/recruitment-poster.png" data-zoom-alt="Recrutamento Galatassarrafo FC — vagas abertas" src="public/recruitment-poster.png" alt="Recrutamento Galatassarrafo FC — vagas abertas para goleiro, zagueiro e meio-campo" role="button" tabindex="0" aria-label="Ampliar imagem do Recrutamento"><button class="poster-zoom-trigger" type="button" data-zoom-src="public/recruitment-poster.png" data-zoom-alt="Recrutamento Galatassarrafo FC — vagas abertas">AMPLIAR IMAGEM <span aria-hidden="true">⛶</span></button></figure>`;
    }
    if (key === 'lineup') {
      return `<figure class="section-poster"><img class="zoomable-image" data-zoom-src="public/lineup-poster.png" data-zoom-alt="Escalação do Galatassarrafo FC, formação 3–5–2" src="public/lineup-poster.png" alt="Escalação do Galatassarrafo FC — formação 3–5–2 com jogadores titulares e reservas" role="button" tabindex="0" aria-label="Ampliar imagem da Escalação"><button class="poster-zoom-trigger" type="button" data-zoom-src="public/lineup-poster.png" data-zoom-alt="Escalação do Galatassarrafo FC — formação 3–5–2">AMPLIAR IMAGEM <span aria-hidden="true">⛶</span></button></figure>`;
    }
    if (key === 'results') {
      const results = config.results || [], wins = results.filter(r => r.outcome === 'win').length, draws = results.filter(r => r.outcome === 'draw').length, losses = results.filter(r => r.outcome === 'loss').length;
      const scored = results.reduce((n,r) => n + (Number(r.goalsFor) || 0),0), conceded = results.reduce((n,r) => n + (Number(r.goalsAgainst) || 0),0), pct = results.length ? Math.round((wins * 3 + draws) / (results.length * 3) * 100) : 0;
      return `<div class="dialog-kicker">GALATASARRAFO FC</div><h2>${pageInfo[key][0]}</h2><p class="dialog-lead">${pageInfo[key][1]}</p><div class="stat-grid"><div class="stat"><b>${results.length}</b><span>PARTIDAS</span></div><div class="stat"><b>${pct}%</b><span>APROVEITAMENTO</span></div><div class="stat"><b>${scored}</b><span>GOLS MARCADOS</span></div><div class="stat"><b>${conceded}</b><span>GOLS SOFRIDOS</span></div></div>${eventRows(results,r => `<article class="data-item"><strong>${esc(r.opponent || 'Adversário')}${r.score ? ` · ${esc(r.score)}` : ''}</strong><small>${r.date ? `${esc(niceDate(r.date))} · ` : ''}${esc(r.competition || '')}${r.outcome ? ` · ${({win:'Vitória',draw:'Empate',loss:'Derrota'})[r.outcome] || esc(r.outcome)}` : ''}</small></article>`)}`;
    }
    return '';
  }
  const pageDialog = $('#pageDialog'), infoDialog = $('#infoDialog');
  const imageZoomDialog = $('#imageZoomDialog');
  function showImageZoom(src, alt, focusX = 50, focusY = 50) {
    if (!src || !imageZoomDialog) return;
    $('#imageZoomImage').src = src;
    $('#imageZoomImage').alt = alt || 'Imagem ampliada';
    $('#imageZoomImage').style.setProperty('--zoom-focus-x', `${focusX}%`);
    $('#imageZoomImage').style.setProperty('--zoom-focus-y', `${focusY}%`);
    $('#imageZoomCaption').textContent = alt || 'Imagem ampliada';
    imageZoomDialog.classList.add('is-zoomed');
    $('#imageZoomToggle').textContent = 'VER IMAGEM COMPLETA';
    imageZoomDialog.showModal();
  }
  function showPage(key) {
    if (key === 'instagram' && config.instagram) { window.open(config.instagram, '_blank', 'noopener,noreferrer'); return; }
    if (key === 'instagram') { $('#infoDialog h2').textContent = 'Instagram em configuração'; $('#infoDialog p').textContent = 'O perfil oficial será conectado quando o endereço correto for fornecido.'; infoDialog.showModal(); return; }
    $('#dialogContent').innerHTML = contentFor(key);
    pageDialog.showModal();
  }
  function returnHome() {
    pageDialog.close();
    infoDialog.close();
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => showPage(button.dataset.page)));
  $('#dialogContent').addEventListener('click', event => {
    const zoomTrigger = event.target.closest('[data-zoom-src]');
    if (zoomTrigger) {
      const image = zoomTrigger.matches('img') ? zoomTrigger : zoomTrigger.closest('figure')?.querySelector('img');
      const rect = image?.getBoundingClientRect();
      const focusX = rect && event.clientX ? Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)) : 50;
      const focusY = rect && event.clientY ? Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100)) : 50;
      showImageZoom(zoomTrigger.dataset.zoomSrc, zoomTrigger.dataset.zoomAlt || zoomTrigger.alt, focusX, focusY);
      return;
    }
    const playerCard = event.target.closest('[data-player-name]');
    if (playerCard) {
      const player = (config.players || []).find(candidate => candidate.name === playerCard.dataset.playerName);
      if (player) {
        const filters = [['Todos','todos'],['Goleiros','goleiro'],['Zagueiros','zagueiro'],['Meio-Campo','meio-campista'],['Atacantes','atacante']];
        const filterButtons = filters.map(([label,value]) => `<button type="button" class="roster-filter${player.sector === value ? ' is-active' : ''}" data-roster-filter="${value}" aria-pressed="${player.sector === value}">${label}</button>`).join('');
        $('#dialogContent').innerHTML = `<section class="roster-page player-profile-page"><div class="roster-heading"><div class="dialog-kicker">GALATASARRAFO FC · PRO CLUBS</div><h2><svg aria-hidden="true" viewBox="0 0 64 48"><circle cx="32" cy="11" r="8"/><circle cx="13" cy="17" r="6"/><circle cx="51" cy="17" r="6"/><path d="M17 43c0-11 5-18 15-18s15 7 15 18v3H17zM1 42c0-9 4-15 12-15 3 0 5 1 7 3-3 4-5 9-5 16H1zM49 46c0-7-2-12-5-16 2-2 4-3 7-3 8 0 12 6 12 15v4z"/></svg> ELENCO</h2><p>Conheça o nosso elenco oficial</p></div><nav class="roster-filters" aria-label="Filtrar elenco">${filterButtons}</nav><section class="player-detail"><button type="button" class="player-detail-back" data-roster-back>‹ VOLTAR AO ELENCO</button><div class="player-detail-kicker">PERFIL DO ATLETA</div><figure class="player-detail-photo"><img class="zoomable-image" data-zoom-src="${esc(player.photo || 'public/crest.png')}" data-zoom-alt="${esc(player.name || 'Jogador')} — ${esc(player.position || 'Atleta')}" src="${esc(player.photo || 'public/crest.png')}" alt="${esc(player.name || 'Jogador')} — ${esc(player.position || 'Atleta')} do Galatassarrafo FC" role="button" tabindex="0" aria-label="Ampliar foto de ${esc(player.name || 'Jogador')}"></figure><button class="player-zoom-trigger" type="button" data-zoom-src="${esc(player.photo || 'public/crest.png')}" data-zoom-alt="${esc(player.name || 'Jogador')} — ${esc(player.position || 'Atleta')}">AMPLIAR FOTO <span aria-hidden="true">⛶</span></button><div class="player-detail-copy"><h3>${esc(player.name || 'Jogador')}</h3><span><b aria-hidden="true">⌖</b>${esc(player.position || 'Posição a definir').toUpperCase()}</span></div><div class="player-detail-caption">GALATASARRAFO FC <i>·</i> PRO CLUBS</div></section></section>`;
      }
      return;
    }
    if (event.target.closest('[data-roster-back]')) {
      $('#dialogContent').innerHTML = contentFor('roster');
      return;
    }
    const rosterFilter = event.target.closest('[data-roster-filter]');
    if (rosterFilter) {
      $('#dialogContent').innerHTML = contentFor('roster', rosterFilter.dataset.rosterFilter);
      return;
    }
    const shortcut = event.target.closest('[data-matchday-page]');
    if (shortcut) $('#dialogContent').innerHTML = contentFor(shortcut.dataset.matchdayPage);
  });
  $('#contactButton').addEventListener('click', () => {
    const digits = (config.whatsapp || '').replace(/\D/g, '');
    if (digits) { const message = encodeURIComponent('Olá, Galatassarrafo FC! Gostaria de falar sobre amistosos, parcerias ou oportunidades.'); window.open(`https://wa.me/${digits}?text=${message}`, '_blank', 'noopener,noreferrer'); }
    else { $('#infoDialog h2').textContent = 'Contato em configuração'; $('#infoDialog p').textContent = 'O canal oficial será disponibilizado quando os dados do clube forem cadastrados.'; infoDialog.showModal(); }
  });
  $('#dialogClose').addEventListener('click', () => pageDialog.close());
  $('#imageZoomClose').addEventListener('click', () => imageZoomDialog.close());
  imageZoomDialog.addEventListener('click', event => { if (event.target === imageZoomDialog) imageZoomDialog.close(); });
  $('#imageZoomToggle').addEventListener('click', () => {
    imageZoomDialog.classList.toggle('is-zoomed');
    $('#imageZoomToggle').textContent = imageZoomDialog.classList.contains('is-zoomed') ? 'VER IMAGEM COMPLETA' : 'AMPLIAR DETALHE';
  });
  $('#imageZoomImage').addEventListener('click', () => {
    imageZoomDialog.classList.toggle('is-zoomed');
    $('#imageZoomToggle').textContent = imageZoomDialog.classList.contains('is-zoomed') ? 'VER IMAGEM COMPLETA' : 'AMPLIAR DETALHE';
  });
  $('#dialogContent').addEventListener('keydown', event => {
    const zoomTrigger = event.target.closest('[data-zoom-src]');
    if (zoomTrigger && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); showImageZoom(zoomTrigger.dataset.zoomSrc, zoomTrigger.dataset.zoomAlt || zoomTrigger.alt); }
  });
  $('#infoClose').addEventListener('click', () => infoDialog.close());
  $('#dialogHome').addEventListener('click', returnHome);
  $('#infoHome').addEventListener('click', returnHome);
  $('#infoConfirm').addEventListener('click', () => infoDialog.close());
  for (const dialog of [pageDialog, infoDialog]) dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  const crest = $('#crest');
  if (crest) {
    const crestFallback = $('#crestFallback'), crestNote = $('#crestNote');
    const showCrest = () => { crest.hidden = false; if (crestFallback) { crestFallback.hidden = true; crestFallback.style.display = 'none'; } if (crestNote) crestNote.hidden = true; };
    const showCrestFallback = () => { crest.hidden = true; if (crestFallback) { crestFallback.hidden = false; crestFallback.style.display = 'flex'; } if (crestNote) crestNote.hidden = false; };
    if (config.crest) {
      crest.addEventListener('load', showCrest, { once: true });
      crest.addEventListener('error', showCrestFallback, { once: true });
      crest.src = config.crest;
      if (crest.complete) crest.naturalWidth ? showCrest() : showCrestFallback();
    } else showCrestFallback();
  }
  refreshSchedule();
  window.setInterval(refreshSchedule, 30000);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
})();
