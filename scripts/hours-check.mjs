import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const pageMarkup = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const baseConfig = {
  timezone: 'America/Bahia',
  schedule: [
    { day: 1, start: '21:30', end: '23:40' },
    { day: 2, start: '21:30', end: '23:40' },
    { day: 4, start: '21:30', end: '23:40' }
  ], exceptions: [], matches: [], titles: [], players: [], vacancies: [], events: [], results: []
};
function mount(iso, overrides = {}) {
  const fixed = new Date(iso), nodes = new Map();
  const get = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      textContent: '', innerHTML: '', dataset: {}, hidden: false, handlers: {}, open: false, style: {},
      addEventListener(name, handler) { this.handlers[name] = handler; },
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return nodes.get(selector);
  };
  const pages = ['matchday','titles','roster','recruitment','calendar','instagram','results'].map(page => ({ dataset:{ page }, addEventListener(name, handler) { this.handler = handler; } }));
  const FakeDate = class extends Date { constructor(...args) { super(...(args.length ? args : [fixed])); } static now() { return fixed.getTime(); } };
  const document = { querySelector: get, querySelectorAll: () => pages };
  const opened = [];
  const window = { GALATASARRAFO_CONFIG: structuredClone({ ...baseConfig, ...overrides }), setInterval() {}, addEventListener() {}, open(...args) { opened.push(args); } };
  vm.runInNewContext(source, { window, document, Date: FakeDate, Intl, navigator: {}, encodeURIComponent, console });
  return { nodes, pages, get, opened };
}

const mondayBefore = mount('2026-12-08T00:00:00.000Z');
assert.equal(mondayBefore.get('#activityLabel').textContent, 'OFFLINE', 'segunda antes da sessão deve estar offline');
assert.match(mondayBefore.get('#nextSession').textContent, /hoje às 21h30/, 'deve indicar a sessão de segunda');

const mondayDuring = mount('2026-12-08T01:00:00.000Z');
assert.equal(mondayDuring.get('#activityLabel').textContent, 'ONLINE', 'segunda 22h no fuso Bahia deve estar online');

const tuesdayDuring = mount('2026-12-09T02:00:00.000Z');
assert.equal(tuesdayDuring.get('#activityLabel').textContent, 'ONLINE', 'terça 23h no fuso Bahia deve estar online');

const wednesday = mount('2026-12-09T03:00:00.000Z');
assert.equal(wednesday.get('#activityLabel').textContent, 'OFFLINE', 'quarta-feira deve permanecer offline');
assert.match(wednesday.get('#nextSession').textContent, /amanhã às 21h30/, 'quarta-feira deve apontar a sessão de quinta');

const holiday = mount('2026-12-08T01:00:00.000Z', { exceptions:[{ date:'2026-12-07', closed:true }] });
assert.equal(holiday.get('#activityLabel').textContent, 'OFFLINE', 'exceção de fechamento deve substituir o horário semanal');

const navigation = mount('2026-12-09T03:00:00.000Z');
for (const button of navigation.pages) {
  button.handler();
  if (button.dataset.page === 'instagram') assert.equal(navigation.get('#infoDialog').open, true, 'Instagram sem URL deve indicar configuração');
  else {
    assert.equal(navigation.get('#pageDialog').open, true, `${button.dataset.page} deve abrir seu painel`);
    assert.ok(navigation.get('#dialogContent').innerHTML.length > 0, `${button.dataset.page} deve renderizar conteúdo`);
    if (button.dataset.page === 'titles') assert.match(navigation.get('#dialogContent').innerHTML, /public\/titles-poster\.png/, 'Títulos deve abrir o cartaz do Hall da Fama');
    if (button.dataset.page === 'recruitment') assert.match(navigation.get('#dialogContent').innerHTML, /public\/recruitment-poster\.png/, 'Recrutamento deve abrir seu cartaz');
  }
  navigation.get('#pageDialog').close();
  navigation.get('#infoDialog').close();
}
navigation.get('#contactButton').handlers.click();
assert.equal(navigation.get('#infoDialog').open, true, 'contato sem telefone oficial deve mostrar estado configurável');
navigation.get('#infoHome').handlers.click();
assert.equal(navigation.get('#infoDialog').open, false, 'voltar ao início deve fechar o painel de informações');
assert.equal(navigation.get('#pageDialog').open, false, 'voltar ao início deve fechar o painel da seção');
assert.match(pageMarkup, /id="dialogHome"/, 'painéis das seções devem ter botão real para voltar ao início');
assert.match(pageMarkup, /id="infoHome"/, 'painéis de informação devem ter botão real para voltar ao início');
const instagramUrl = 'https://www.instagram.com/galatasarrafoclub?knvt=Znh1emdkOXNod3gw';
const instagram = mount('2026-12-09T03:00:00.000Z', { instagram: instagramUrl });
instagram.pages.find(button => button.dataset.page === 'instagram').handler();
assert.equal(instagram.opened[0]?.[0], instagramUrl, 'Instagram deve abrir o link oficial fornecido');
const matchday = mount('2026-12-03T12:00:00.000Z');
matchday.pages.find(button => button.dataset.page === 'matchday').handler();
const matchdayHtml = matchday.get('#dialogContent').innerHTML;
assert.match(matchdayHtml, /public\/matchday-poster\.png/, 'Match Day deve exibir a imagem fornecida');
assert.match(matchdayHtml, /alt="Match Day Galatassarrafo FC/, 'a imagem do Match Day deve ter texto alternativo acessível');
assert.match(matchdayHtml, /aria-label="Abrir resultados"/, 'a área de Resultados na imagem deve ser um botão acessível');
matchday.get('#dialogContent').handlers.click({ target:{ closest:selector => selector === '[data-matchday-page]' ? ({ dataset:{ matchdayPage:'results' } }) : null } });
assert.match(matchday.get('#dialogContent').innerHTML, /RESULTADOS/, 'o botão de Resultados da imagem deve abrir a seção de resultados');
const roster = mount('2026-12-03T12:00:00.000Z', { players:[{ name:'Lucas Neto', position:'Volante', sector:'meio-campista', photo:'public/lucas-neto.png' }] });
roster.pages.find(button => button.dataset.page === 'roster').handler();
const rosterHtml = roster.get('#dialogContent').innerHTML;
assert.match(rosterHtml, /Lucas Neto/, 'elenco deve apresentar Lucas Neto');
assert.match(rosterHtml, /public\/lucas-neto\.png/, 'cartão deve usar o retrato enviado');
assert.match(rosterHtml, /VOLANTE/, 'posição do jogador deve aparecer no cartão');
assert.match(rosterHtml, /data-roster-filter="meio-campista"/, 'filtro de meio-campo deve estar disponível');
roster.get('#dialogContent').handlers.click({ target:{ closest:selector => selector === '[data-player-name]' ? ({ dataset:{ playerName:'Lucas Neto' } }) : null } });
assert.match(roster.get('#dialogContent').innerHTML, /player-detail-photo/, 'clicar no cartão deve abrir o perfil com foto ampliada');
assert.match(roster.get('#dialogContent').innerHTML, /Lucas Neto/, 'perfil ampliado deve exibir o nome');
roster.get('#dialogContent').handlers.click({ target:{ closest:selector => selector === '[data-roster-back]' ? ({ dataset:{} }) : null } });
assert.match(roster.get('#dialogContent').innerHTML, /player-card-grid/, 'perfil deve oferecer retorno ao elenco');
roster.get('#dialogContent').handlers.click({ target:{ closest:selector => selector === '[data-roster-filter]' ? ({ dataset:{ rosterFilter:'goleiro' } }) : null } });
assert.match(roster.get('#dialogContent').innerHTML, /Nenhum jogador nessa posição/, 'filtros de elenco devem atualizar a lista');
console.log('OK: agenda Bahia, Match Day, cartazes de Títulos/Recrutamento, botão voltar, Instagram e contato.');
