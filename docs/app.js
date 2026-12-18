import {artifact, encodeSelection, decodeSelection, matches, addApps} from './core.js';
import {uiIcon} from './ui-icons.js';
import {$, node, date, appRow, link} from './catalog.js';
import {setupControls, toast} from './setup.js';

const state = {
  apps: [], selection: new Map(), preferences: new Map(),
  search: '', category: 'All apps', onlySelected: false, showUnavailable: false
};
const symbols = {
  'All apps': 'all', 'Web browsers': 'globe', Messaging: 'messages', Media: 'play',
  'Design & images': 'palette', Documents: 'file', Compression: 'archive',
  'Passwords & storage': 'lock', 'Network & remote': 'network', Utilities: 'wrench',
  'Developer tools': 'code', Runtimes: 'braces'
};
const filtered = () => state.apps.filter(app => matches(app, state));
const count = n => n + (n === 1 ? ' app' : ' apps');
const indexOf = app => state.selection.get(app.id) ?? state.preferences.get(app.id) ?? 0;
const setup = setupControls(state, commit);

function commit({refresh = true, reviewChanged = true} = {}) {
  const encoded = encodeSelection(state.selection);
  try { localStorage.setItem('armite-selection', encoded); } catch {}
  try { history.replaceState(null, '', '#' + encoded); } catch {}
  if (refresh) render();
  else updateActions();
  setup.update(reviewChanged);
}

function chooseCategory(category) {
  state.category = category;
  render();
  const top = $('.workspace').getBoundingClientRect().top;
  if (top < 0) window.scrollBy(0, top - 12);
}

function categories() {
  for (const category of ['All apps', ...new Set(state.apps.map(app => app.category))]) {
    const button = node('button', 'category', category);
    button.dataset.category = category;
    button.prepend(uiIcon(symbols[category]));
    button.append(node('span', 'count'));
    button.addEventListener('click', () => chooseCategory(category));
    $('#category-nav').append(button);
    $('#category-select').add(new Option(category, category));
  }
}

function updateActions() {
  $('#filter-count').textContent = state.selection.size;
  const missing = filtered().filter(app => artifact(app) && !state.selection.has(app.id));
  const select = $('#select-visible');
  select.disabled = !missing.length;
  select.textContent = missing.length ? 'Select all (' + missing.length + ')' : filtered().some(a => artifact(a)) ? 'All selected' : 'Select all';
}

function reset() {
  state.category = 'All apps';
  state.onlySelected = state.showUnavailable = false;
  state.search = $('#search').value = '';
  $('#show-unavailable').checked = false;
  render();
  $('#search').focus();
}

function empty() {
  const box = node('div', 'empty');
  const noneSelected = state.onlySelected && !state.selection.size;
  const hidden = !state.showUnavailable && state.apps.some(a => matches(a, {...state, showUnavailable: true}));
  box.append(uiIcon('search'), node('h3', '', noneSelected ? 'No apps selected' : 'No matching apps'));
  box.append(node('p', '', noneSelected ? 'Tick an app or add a starter pack to build your setup.'
    : hidden ? 'Matches found without an indexed ARM64 download.' : 'Try a shorter search or reset your filters.'));
  const action = node('button', 'button', hidden ? 'Include unavailable apps' : 'Reset filters');
  action.onclick = hidden ? () => { $('#show-unavailable').click(); $('#search').focus(); } : reset;
  box.append(action);
  return box;
}

function render() {
  const pool = state.apps.filter(app => matches(app, {...state, category: 'All apps'}));
  const groups = new Map();
  for (const app of pool) {
    if (!groups.has(app.category)) groups.set(app.category, []);
    groups.get(app.category).push(app);
  }
  for (const button of document.querySelectorAll('.category')) {
    const category = button.dataset.category;
    button.setAttribute('aria-pressed', String(category === state.category));
    button.lastChild.textContent = category === 'All apps' ? pool.length : groups.get(category)?.length || 0;
  }
  $('#category-select').value = state.category;
  $('#selected-filter').setAttribute('aria-pressed', String(state.onlySelected));
  const results = document.createDocumentFragment();
  for (const [category, apps] of groups) {
    if (state.category !== 'All apps' && state.category !== category) continue;
    const section = node('section', 'group');
    const heading = node('h2', '', category);
    heading.append(node('span', 'count', apps.length));
    section.append(heading);
    for (const app of apps) {
      section.append(appRow(app, {
        checked: state.selection.has(app.id), index: indexOf(app),
        toggle(checked) {
          const removed = state.onlySelected && !checked;
          const position = removed ? [...document.querySelectorAll('.app-checkbox')].indexOf(document.activeElement) : -1;
          if (checked) state.selection.set(app.id, indexOf(app));
          else state.selection.delete(app.id);
          commit({refresh: removed});
          if (removed) {
            const boxes = document.querySelectorAll('.app-checkbox');
            (boxes[position] || boxes[boxes.length - 1] || $('#selected-filter')).focus();
          }
        },
        choose(index) {
          state.preferences.set(app.id, index);
          if (!state.selection.has(app.id)) return;
          state.selection.set(app.id, index);
          commit({refresh: false});
        }
      }));
    }
    results.append(section);
  }
  if (!results.childElementCount) results.append(empty());
  $('#catalog').replaceChildren(results);
  $('#catalog').setAttribute('aria-busy', 'false');
  $('#results-message').textContent = count(filtered().length) + ' shown';
  updateActions();
}

function bind() {
  $('#category-select').onchange = e => chooseCategory(e.target.value);
  $('#search').oninput = e => { state.search = e.target.value; chooseCategory(state.category); };
  $('#show-unavailable').onchange = e => { state.showUnavailable = e.target.checked; render(); };
  $('#selected-filter').onclick = () => {
    state.onlySelected = !state.onlySelected;
    chooseCategory(state.category);
  };
  $('#select-visible').onclick = () => {
    const added = addApps(filtered(), state.selection, state.preferences);
    commit();
    toast(count(added) + ' added to your setup.');
  };
  window.addEventListener('hashchange', () => {
    if (!new URLSearchParams(location.hash.slice(1)).has('apps')) return;
    state.selection = decodeSelection(location.hash, state.apps);
    state.preferences = new Map(state.selection);
    commit();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.target.matches('input,textarea,select')) return;
    e.preventDefault();
    $('#search').focus();
  });
}

function initChrome() {
  for (const el of document.querySelectorAll('[data-icon]')) el.replaceChildren(uiIcon(el.dataset.icon));
  $('#how').onclick = $('#sources').onclick = () => $('#help-dialog').showModal();
  const root = document.documentElement;
  const theme = $('#theme');
  const system = matchMedia('(prefers-color-scheme: dark)');
  function paint() {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
    theme.replaceChildren(uiIcon(dark ? 'sun' : 'moon'));
    theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label', theme.title);
    $('meta[name="theme-color"]').content = dark ? '#171916' : '#ffffff';
  }
  theme.onclick = () => {
    root.dataset.theme = getComputedStyle(root).colorScheme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('armite-theme', root.dataset.theme); } catch {}
    paint();
  };
  system.addEventListener('change', paint);
  paint();
}

async function init() {
  initChrome();
  try {
    const response = await fetch('./data/catalog.json');
    if (!response.ok) throw Error('Catalog request failed');
    const data = await response.json();
    if (data.schemaVersion !== 1 || !Array.isArray(data.apps)) throw Error('Unsupported catalog');
    state.apps = data.apps;
    const shared = new URLSearchParams(location.hash.slice(1)).has('apps');
    let hash = location.hash;
    if (!shared) {
      try { hash = localStorage.getItem('armite-selection') || ''; } catch {}
    }
    state.selection = decodeSelection(hash, state.apps);
    state.preferences = new Map(state.selection);
    $('#updated-at').textContent = $('#snapshot').textContent = 'Catalog updated ' + date(data.updatedAt);
    $('#category-select').replaceChildren();
    categories();
    render();
    setup.update();
    bind();
    for (const el of document.querySelectorAll('.toolbar :disabled, #packs, #show-unavailable')) el.disabled = false;
    if (shared && new URLSearchParams(hash.slice(1)).get('apps') && !state.selection.size) {
      toast('No available apps in this shared selection.');
    }
  } catch (error) {
    $('#catalog').setAttribute('aria-busy', 'false');
    const box = node('div', 'empty');
    const retry = node('button', 'button', 'Try again');
    retry.onclick = () => location.reload();
    box.append(node('h2', '', 'The catalog couldn’t load'), node('p', '', 'Check your connection and try again.'), retry,
      link('View on GitHub', 'https://github.com/alirezaghm83/armite/blob/main/docs/data/catalog.json'));
    $('#catalog').replaceChildren(box);
    console.error(error);
  }
}
init();
