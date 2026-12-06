const icons = {
  logo: '<path fill="currentColor" stroke="none" d="M2 5h5.5l4.8 9L17 5h5l-8.5 15h-2.7L2 5Z"/><path d="M19 11h3M17.5 15h3" stroke-width="1.5"/>',
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  history: '<path d="M3 11a9 9 0 1 1 2.7 7M3 5v6h6m3-4v5l3 2"/>',
  bulb: '<path d="M9 18h6m-5 3h4m-2-19a6 6 0 0 0-3.8 10.65c.64.5 1 1.1 1 2.35h5.6c0-1.25.36-1.85 1-2.35A6 6 0 0 0 12 2Z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  crosshair: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  shield: '<path d="M12 22S4.5 18.5 4.5 12V5L12 2l7.5 3v7c0 6.5-7.5 10-7.5 10Z"/>',
  shuffle: '<path d="M3 6h3c4.5 0 7.5 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.6 0 3-1.5 4.2-3.5m3.6-5C15 7.5 16.4 6 18 6h3m-4-4 4 4-4 4"/>',
  flag: '<path d="M5 21V4m0 1c5-4 9 3 14-1v11c-5 4-9-3-14 1"/>',
  undo: '<path d="M8 5 3 10l5 5m-5-5h11a5 5 0 1 1 0 10h-2"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle fill="#252630" cx="8" cy="6" r="2"/><circle fill="#252630" cx="15" cy="12" r="2"/><circle fill="#252630" cx="10" cy="18" r="2"/>',
  edit: '<path d="m13 6 5 5M4 20l5.5-1 10-10a2.1 2.1 0 0 0 0-3l-1.5-1.5a2.1 2.1 0 0 0-3 0L5 14.5 4 20Z"/>',
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8Z"/>',
  cloud: '<path d="M7 18h11a4 4 0 0 0 0-8h-.5A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z"/>',
  swords: '<path d="m3 3 6 1 10 10-4 4L5 8 3 3Zm12 15 2 2m4-17-6 1-2 2m-5 6-3 3 4 4 3-3m-7 3-2 2m18-6-6 6"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

const get = id => document.getElementById(id);
const storageKey = 'roundcall-match-v1';
const initial = { config: { map: 'Ascent', side: 'defense', agents: [...starter] }, history: [], offset: 0 };
let state = initial;
let storageAvailable = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Object.hasOwn(maps, saved.config?.map) && Object.hasOwn(sideLabel, saved.config?.side)
      && Array.isArray(saved.config?.agents) && saved.config.agents.length === 5
      && saved.config.agents.every(agent => !agent || Object.hasOwn(agents, agent))
      && Array.isArray(saved.history) && saved.history.every(round => round && ['win', 'loss'].includes(round.result)
        && Object.hasOwn(sideLabel, round.side) && typeof round.title === 'string' && Number.isInteger(round.offset) && round.offset >= 0)
      && Number.isInteger(saved.offset) && saved.offset >= 0) state = saved;
} catch {
  // A fresh match can be used if the saved data is unreadable.
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageAvailable = false;
  }
}

function announce(message) {
  get('announcement').textContent = message;
}

function el(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function drawBoard(config, strategy, side) {
  const canvas = get('board');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = 300;
  const h = 255;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#23252e';
  ctx.lineWidth = .55;
  ctx.beginPath();
  for (let x = 6; x < w; x += 16) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 6; y < h; y += 16) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  const map = maps[config.map];
  const variation = Object.keys(maps).indexOf(config.map) % 4;
  const left = [62, 70 + variation * 9];
  const middle = [150, 126];
  const right = [238, 70 + (3 - variation) * 9];
  const origin = [150, side === 'defense' ? 29 : 212];
  const outline = [[32, 54], [88, 54], [88, 82], [128, 82], [128, 48], [177, 48], [177, 86], [211, 86], [211, 52], [268, 52], [268, 120], [245, 120], [245, 159], [212, 159], [212, 192], [181, 192], [181, 226], [117, 226], [117, 190], [85, 190], [85, 155], [51, 155], [51, 119], [32, 119]];
  ctx.beginPath();
  outline.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = '#20222c';
  ctx.fill();
  ctx.strokeStyle = '#3c3e4a';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  for (const [x, y, bw, bh] of [[37, 59, 49, 50], [213, 59, 49, 50], [130, 105, 40, 54], [66, 122, 42, 18], [191, 122, 42, 18], [129, 199, 43, 21]]) {
    ctx.fillStyle = '#262934';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = '#383b47';
    ctx.strokeRect(x, y, bw, bh);
  }
  const points = [left, middle, right];
  const lanes = map.lanes;
  ctx.lineJoin = 'round';
  for (const [index, [x, y]] of points.entries()) {
    const active = strategy.zones.includes(index);
    if (active) {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#ff894f9c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(...origin);
      ctx.lineTo(origin[0], y + (side === 'defense' ? -15 : 12));
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#70422f' : '#30333f';
    ctx.fill();
    ctx.strokeStyle = active ? '#ff8b57' : '#5e6272';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 3.1, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#ff955e' : '#858997';
    ctx.fill();

    ctx.font = '700 10px sans-serif';
    ctx.textAlign = 'center';
    const labelWidth = ctx.measureText(lanes[index]).width + 13;
    ctx.fillStyle = '#12131bec';
    ctx.fillRect(x - labelWidth / 2, y + 15, labelWidth, 16);
    ctx.fillStyle = active ? '#ffd4bf' : '#b0b4c3';
    ctx.fillText(lanes[index], x, y + 26);
  }
  ctx.fillStyle = '#ff9359';
  ctx.beginPath();
  ctx.arc(...origin, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#afb1be';
  ctx.fillText(side === 'defense' ? 'DÉFENSE' : 'ATTAQUE', 150, side === 'defense' ? 18 : 241);
}

function renderRoster(config) {
  const selected = config.agents.filter(Boolean);
  get('agent-count').textContent = `${selected.length} / 5`;
  get('roster').replaceChildren(...selected.map(agent => {
    const role = agents[agent];
    const row = el('li', '');
    const badge = el('span', '', `agent-icon ${role}`);
    badge.dataset.icon = roles[role].icon;
    badge.innerHTML = icon(roles[role].icon);
    row.append(badge, el('strong', agent), el('small', roles[role].label));
    return row;
  }));
  if (!selected.length) get('roster').append(el('li', 'Aucun agent sélectionné.', 'empty'));
}

function renderHistory(container, compact, limit) {
  const history = state.history;
  const items = history.map((round, index) => ({ ...round, number: index + 1 })).reverse();
  if (!items.length) {
    container.replaceChildren(el('p', 'Aucune manche enregistrée.', 'empty'));
    return;
  }
  container.replaceChildren(...items.slice(0, limit).map(round => {
    const row = el('div', '', 'history-row');
    const number = String(round.number).padStart(2, '0');
    row.append(
      el('span', compact ? number : `Manche ${number}`),
      el('strong', compact ? round.title : `${round.title} · ${sideLabel[round.side]}`),
      el('span', round.result === 'win' ? 'Gagnée' : 'Perdue', round.result === 'win' ? 'won' : 'lost')
    );
    return row;
  }));
}

function render() {
  const { config, history, offset } = state;
  const match = getMatch(config, history);
  const strategy = strategyFor(config, history, offset);
  const side = sideLabel[match.side];
  get('round-number').textContent = match.finished ? (match.wins > match.losses ? 'Victoire' : 'Défaite') : `Manche ${String(match.number).padStart(2, '0')}`;
  get('match-status').textContent = match.finished ? 'MATCH TERMINÉ' : match.overtime ? 'PROLONGATION' : match.number === 13 ? 'CHANGEMENT DE CÔTÉ' : 'MATCH EN COURS';
  get('hero-map').textContent = config.map;
  document.querySelector('.hero').toggleAttribute('data-generic', config.map !== 'Ascent');
  get('hero-side').replaceChildren();
  const badge = el('i', '');
  badge.dataset.icon = match.side === 'defense' ? 'shield' : 'swords';
  badge.innerHTML = icon(badge.dataset.icon);
  get('hero-side').append(badge, side);
  get('hero-side').hidden = match.finished;
  get('hero-side').classList.toggle('attack', match.side === 'attack');
  get('wins').textContent = match.wins;
  get('losses').textContent = match.losses;
  get('setup-map').textContent = config.map;
  get('setup-side').textContent = sideLabel[config.side];
  get('alternate').disabled = match.finished;
  get('win').disabled = match.finished;
  get('loss').disabled = match.finished;
  get('undo').disabled = !history.length;
  get('result-hint').textContent = match.finished ? 'Le score final est enregistré dans l’historique.' : 'Enregistre le résultat pour passer à la manche suivante.';
  get('strategy-tags').replaceChildren(...(match.finished ? [] : [
    el('span', strategy.type, 'tag'),
    ...(match.overtime ? [el('span', 'Prolongation', 'tag alt')] : strategy.pistol ? [el('span', 'Pistol round', 'tag alt')] : [])
  ]));
  get('strategy-title').textContent = match.finished ? 'Match terminé' : strategy.title;
  get('strategy-description').textContent = match.finished ? 'Retrouve les calls joués dans l’historique ou démarre un nouveau match.' : strategy.description;
  get('strategy-steps').replaceChildren(...(match.finished ? [] : strategy.steps.map(step => el('li', step))));
  get('board').parentElement.hidden = match.finished;
  if (!match.finished) drawBoard(config, strategy, match.side);
  renderRoster(config);
  renderHistory(get('mini-history'), true, 3);
  renderHistory(get('full-history'), false, history.length);
  get('history-title').textContent = `${config.map} · ${match.wins} – ${match.losses}`;
  const status = document.querySelector('.local-status');
  status.classList.toggle('unavailable', !storageAvailable);
  status.lastChild.textContent = storageAvailable ? 'Sauvegarde locale active' : 'Sauvegarde indisponible';
}

function record(result) {
  const { config, history, offset } = state;
  const match = getMatch(config, history);
  if (match.finished) return;
  const strategy = strategyFor(config, history, offset);
  state = { config, history: [...history, { result, title: strategy.title, side: match.side, offset }], offset: 0 };
  save();
  render();
  const score = getScore(state.history);
  announce(`Manche ${result === 'win' ? 'gagnée' : 'perdue'}. Score ${score.wins} à ${score.losses}.`);
}

get('win').addEventListener('click', () => record('win'));
get('loss').addEventListener('click', () => record('loss'));
get('undo').addEventListener('click', () => {
  const last = state.history.at(-1);
  if (!last) return;
  state = { ...state, history: state.history.slice(0, -1), offset: last.offset };
  save();
  render();
  announce('Dernier résultat annulé.');
});
get('alternate').addEventListener('click', () => {
  state = { ...state, offset: (state.offset + 1) % 5 };
  save();
  render();
});

const dialog = get('settings-dialog');
let creating = false;
const mapOptions = Object.keys(maps).sort((a, b) => a.localeCompare(b));
get('map-select').replaceChildren(...mapOptions.map(map => new Option(map, map)));
const agentOptions = Object.keys(agents).sort((a, b) => a.localeCompare(b));
const agentFields = Array.from({ length: 5 }, (_, index) => {
  const label = el('label', `Agent ${index + 1}`);
  const select = document.createElement('select');
  select.append(new Option('Non renseigné', ''), ...agentOptions.map(agent => new Option(agent, agent)));
  label.append(select);
  get('agent-fields').append(label);
  return select;
});

function configure(newMatch) {
  creating = newMatch;
  get('dialog-title').textContent = newMatch ? 'Nouveau match' : 'Configuration du match';
  get('save-match').textContent = newMatch ? 'Démarrer le match' : 'Enregistrer';
  get('form-error').textContent = '';
  get('replace-notice').hidden = !state.history.length;
  get('replace-notice').textContent = newMatch
    ? 'Le nouveau match remplacera le score et l’historique du match actuel.'
    : 'Les manches déjà jouées garderont leurs calls dans l’historique.';
  get('map-select').value = state.config.map;
  get('side-select').value = state.config.side;
  agentFields.forEach((select, index) => { select.value = state.config.agents[index]; });
  dialog.showModal();
  get('map-select').focus();
}

get('new-match').addEventListener('click', () => configure(true));
get('edit-match').addEventListener('click', () => configure(false));
get('cancel-dialog').addEventListener('click', () => dialog.close());
get('close-dialog').addEventListener('click', () => dialog.close());
get('match-form').addEventListener('submit', event => {
  event.preventDefault();
  const picks = agentFields.map(select => select.value);
  const filled = picks.filter(Boolean);
  if (new Set(filled).size !== filled.length) {
    get('form-error').textContent = 'Sélectionne un agent différent dans chaque emplacement.';
    return;
  }
  state = {
    config: { map: get('map-select').value, side: get('side-select').value, agents: picks },
    history: creating ? [] : state.history,
    offset: 0
  };
  save();
  dialog.close();
  if (creating) location.hash = 'match';
  render();
  announce(creating ? 'Nouveau match démarré.' : 'Configuration enregistrée.');
});

const pages = { match: 'Tableau de match', historique: 'Historique', conseils: 'Conseils pratiques' };
function navigate() {
  const hash = location.hash.slice(1);
  const active = Object.hasOwn(pages, hash) ? hash : 'match';
  for (const page of Object.keys(pages)) {
    const selected = active === page;
    get(page).hidden = !selected;
    const link = document.querySelector(`[data-nav="${page}"]`);
    link.classList.toggle('active', selected);
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  get('page-label').textContent = pages[active];
  window.scrollTo(0, 0);
}

document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
window.addEventListener('hashchange', navigate);
save();
render();
navigate();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('Le mode hors ligne de Roundcall est indisponible.', error);
  });
}
