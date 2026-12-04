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
      const cards = visiblePlayers.length ? `<div class="player-card-grid${visiblePlayers.length === 1 ? ' is-single' : ''}">${visiblePlayers.map(p => `<article class="player-card"><span class="player-card-portrait"><img src="${esc(p.photo || 'public/crest.png')}" alt="Arte de ${esc(p.name || 'Jogador')} — ${esc(p.position || 'posição a definir')}" loading="lazy"></span><strong class="player-card-name">${esc(p.nickname || p.name || 'Jogador')}</strong><span class="player-card-position">${esc(p.position || 'Posição a definir').toUpperCase()}</span><button class="player-card-open" type="button" data-player-name="${esc(p.name || '')}" aria-label="Ver perfil de ${esc(p.name || 'Jogador')}">Ver perfil <b aria-hidden="true">›</b></button></article>`).join('')}</div>` : empty('Nenhum jogador nessa posição.', 'Selecione outra posição para ver os atletas cadastrados.');
      return `<section class="roster-page"><div class="roster-heading"><div class="dialog-kicker">GALATASARRAFO FC · PRO CLUBS</div><h2><svg aria-hidden="true" viewBox="0 0 64 48"><circle cx="32" cy="11" r="8"/><circle cx="13" cy="17" r="6"/><circle cx="51" cy="17" r="6"/><path d="M17 43c0-11 5-18 15-18s15 7 15 18v3H17zM1 42c0-9 4-15 12-15 3 0 5 1 7 3-3 4-5 9-5 16H1zM49 46c0-7-2-12-5-16 2-2 4-3 7-3 8 0 12 6 12 15v4z"/></svg> ELENCO</h2><p>Conheça nossos atletas.</p></div><nav class="roster-filters" aria-label="Filtrar elenco">${filterButtons}</nav>${cards}</section>`;
    }
    if (key === 'recruitment') {
      const vacancies = [['goleiro','GOLEIRO'],['zagueiro','ZAGUEIRO'],['meio-campo','MEIO-CAMPO']];
      const vacancyButtons = vacancies.map(([value, label]) => `<button class="recruitment-position-hotspot" type="button" data-recruitment-position="${value}" aria-label="Selecionar vaga de ${label.toLowerCase()}" aria-pressed="false"></button>`).join('');
      return `<figure class="section-poster recruitment-poster" data-recruitment-selection><p class="recruitment-instruction">CLIQUE NA SUA POSIÇÃO</p><span class="recruitment-poster-frame"><img class="zoomable-image" data-zoom-src="public/recruitment-poster.png" data-zoom-alt="Recrutamento Galatassarrafo FC — vagas abertas" src="public/recruitment-poster.png" alt="Recrutamento Galatassarrafo FC — toque em Goleiro, Zagueiro ou Meio-Campo para selecionar uma vaga" role="button" tabindex="0" aria-label="Ampliar imagem do Recrutamento">${vacancyButtons}<button class="recruitment-contact-hotspot" type="button" data-recruitment-contact aria-label="Interessado? Falar pelo WhatsApp sobre a vaga selecionada"></button></span><p class="recruitment-selection-status" aria-live="polite">Toque em Goleiro, Zagueiro ou Meio-Campo para selecionar.</p><button class="poster-zoom-trigger" type="button" data-zoom-src="public/recruitment-poster.png" data-zoom-alt="Recrutamento Galatassarrafo FC — vagas abertas">AMPLIAR IMAGEM <span aria-hidden="true">⛶</span></button></figure>`;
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
  const bottomNavMarkup = `<nav class="site-bottom-nav" aria-label="Navegação principal"><button type="button" data-nav-home aria-label="Ir para o início"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7M5.5 9v11h13V9M9 20v-6h6v6"/></svg><span>Início</span></button><button type="button" data-nav-page="matchday" aria-label="Abrir jogos da noite"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2"/></svg><span>Jogos</span></button><button type="button" data-nav-page="roster" aria-label="Abrir elenco"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2"/></svg><span>Elenco</span></button><button type="button" data-nav-page="titles" aria-label="Abrir títulos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v4a4 4 0 0 1-8 0V4ZM8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M9 17h6"/></svg><span>Títulos</span></button><button type="button" data-nav-more aria-expanded="false" aria-label="Mais seções"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg><span>Mais</span></button><div class="bottom-more-menu" hidden><button type="button" data-nav-page="recruitment"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="9" r="5"/><path d="m14 13 7 7M8 9h4M10 7v4"/></svg>Recrutamento</button><button type="button" data-nav-page="lineup"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M12 4v16M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM3 8h3v8H3m18-8h-3v8h3"/></svg>Escalação</button><button type="button" data-nav-page="results"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V12h4v8M10 20V8h4v12M16 20V4h4v16M3 20h18"/></svg>Resultados</button><button type="button" data-nav-page="instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="18" cy="6" r=".7"/></svg>Instagram</button></div></nav>`;
  document.querySelector('.poster-shell').insertAdjacentHTML('beforeend', bottomNavMarkup);
  document.querySelector('#pageDialog .dialog-shell').insertAdjacentHTML('beforeend', bottomNavMarkup);
  document.querySelector('#infoDialog .info-box').insertAdjacentHTML('beforeend', bottomNavMarkup);
  document.querySelector('#imageZoomDialog .image-zoom-shell').insertAdjacentHTML('beforeend', bottomNavMarkup);
  setBottomNavPage('home');
  function setBottomNavPage(key = 'home') {
    document.querySelectorAll('.site-bottom-nav [data-nav-page]').forEach(button => {
      if (button.dataset.navPage === key) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }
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
    if (key === 'instagram') { $('#infoDialog h2').textContent = 'Instagram em configuração'; $('#infoDialog p').textContent = 'O perfil oficial será conectado quando o endereço correto for fornecido.'; if (!infoDialog.open) infoDialog.showModal(); return; }
    if (imageZoomDialog.open) imageZoomDialog.close();
    if (infoDialog.open) infoDialog.close();
    $('#dialogContent').innerHTML = contentFor(key);
    setBottomNavPage(key);
    if (!pageDialog.open) pageDialog.showModal();
  }
  function returnHome() {
    if (pageDialog.open) pageDialog.close();
    if (infoDialog.open) infoDialog.close();
    if (imageZoomDialog.open) imageZoomDialog.close();
    setBottomNavPage('home');
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.addEventListener('click', event => {
    const nav = event.target.closest('.site-bottom-nav');
    if (!nav) return;
    const more = event.target.closest('[data-nav-more]');
    if (more) {
      const menu = nav.querySelector('.bottom-more-menu');
      menu.hidden = !menu.hidden;
      more.setAttribute('aria-expanded', String(!menu.hidden));
      return;
    }
    const home = event.target.closest('[data-nav-home]');
    if (home) { returnHome(); return; }
    const item = event.target.closest('[data-nav-page]');
    if (item) {
      document.querySelectorAll('.bottom-more-menu').forEach(menu => { menu.hidden = true; });
      document.querySelectorAll('[data-nav-more]').forEach(button => button.setAttribute('aria-expanded', 'false'));
      showPage(item.dataset.navPage);
    }
  });
  document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => showPage(button.dataset.page)));
  $('#dialogContent').addEventListener('click', event => {
    const vacancyButton = event.target.closest('[data-recruitment-position]');
    if (vacancyButton) {
      const figure = vacancyButton.closest('[data-recruitment-selection]');
      figure.dataset.selectedPosition = vacancyButton.dataset.recruitmentPosition;
      figure.querySelectorAll('[data-recruitment-position]').forEach(button => {
        const selected = button === vacancyButton;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('is-selected', selected);
      });
      figure.querySelector('.recruitment-selection-status').textContent = `Posição selecionada: ${vacancyButton.dataset.recruitmentPosition.toUpperCase()}. Toque em “Interessado?” para falar pelo WhatsApp.`;
      return;
    }
    const recruitmentContact = event.target.closest('[data-recruitment-contact]');
    if (recruitmentContact) {
      const figure = recruitmentContact.closest('[data-recruitment-selection]');
      const selectedPosition = figure.dataset.selectedPosition;
      if (!selectedPosition) {
        figure.querySelector('.recruitment-selection-status').textContent = 'Selecione primeiro uma vaga: Goleiro, Zagueiro ou Meio-Campo.';
        figure.querySelector('[data-recruitment-position]')?.focus();
        return;
      }
      const digits = (config.whatsapp || '').replace(/\D/g, '');
      if (digits) {
        const message = encodeURIComponent(`Oi, eu jogo de ${selectedPosition}, tenho interesse em fazer um teste.`);
        window.open(`https://wa.me/${digits}?text=${message}`, '_blank', 'noopener,noreferrer');
      } else {
        $('#infoDialog h2').textContent = 'Contato em configuração';
        $('#infoDialog p').textContent = 'O canal oficial será disponibilizado quando os dados do clube forem cadastrados.';
        infoDialog.showModal();
      }
      return;
    }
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
        $('#dialogContent').innerHTML = `<section class="roster-page player-profile-page"><div class="roster-heading"><div class="dialog-kicker">GALATASARRAFO FC · PRO CLUBS</div><h2><svg aria-hidden="true" viewBox="0 0 64 48"><circle cx="32" cy="11" r="8"/><circle cx="13" cy="17" r="6"/><circle cx="51" cy="17" r="6"/><path d="M17 43c0-11 5-18 15-18s15 7 15 18v3H17zM1 42c0-9 4-15 12-15 3 0 5 1 7 3-3 4-5 9-5 16H1zM49 46c0-7-2-12-5-16 2-2 4-3 7-3 8 0 12 6 12 15v4z"/></svg> ELENCO</h2><p>Conheça nossos atletas.</p></div><nav class="roster-filters" aria-label="Filtrar elenco">${filterButtons}</nav><section class="player-detail"><button type="button" class="player-detail-back" data-roster-back>‹ Voltar ao elenco</button><figure class="player-detail-photo"><img class="zoomable-image" data-zoom-src="${esc(player.photo || 'public/crest.png')}" data-zoom-alt="${esc(player.name || 'Jogador')} — ${esc(player.position || 'Atleta')}" src="${esc(player.photo || 'public/crest.png')}" alt="${esc(player.name || 'Jogador')} — ${esc(player.position || 'Atleta')} do Galatassarrafo FC" role="button" tabindex="0" aria-label="Ampliar foto de ${esc(player.name || 'Jogador')}"></figure><div class="player-detail-copy"><h3>${esc(player.name || 'Jogador')}</h3><span>${esc(player.position || 'Posição a definir').toUpperCase()}</span></div><button class="player-zoom-trigger" type="button" data-zoom-src="${esc(player.photo || 'public/crest.png')}" data-zoom-alt="${esc(player.name || 'Jogador')} — ${esc(player.position || 'Atleta')}">Ampliar imagem <span aria-hidden="true">⛶</span></button></section></section>`;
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
  $('#dialogClose').addEventListener('click', returnHome);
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
  $('#infoClose').addEventListener('click', returnHome);
  $('#dialogHome').addEventListener('click', returnHome);
  $('#infoHome').addEventListener('click', returnHome);
  $('#infoConfirm').addEventListener('click', returnHome);
  for (const dialog of [pageDialog, infoDialog]) {
    dialog.addEventListener('click', event => { if (event.target === dialog) returnHome(); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); returnHome(); });
  }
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
