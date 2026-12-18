import {artifact} from './core.js';
import {appIcons} from './icons.js';
import {uiIcon} from './ui-icons.js';

export const $ = selector => document.querySelector(selector);
export const date = value => new Date(value).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
});

export function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function link(text, url, className) {
  try {
    if (new URL(url).protocol !== 'https:') return node('span', '', text);
  } catch {
    return node('span', '', text);
  }
  const anchor = node('a', className, text);
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
}

export function icon(app) {
  const wrapper = node('span', 'app-icon');
  wrapper.setAttribute('aria-hidden', 'true');
  if (appIcons[app.id]) {
    const image = node('img');
    image.src = './assets/apps/' + appIcons[app.id];
    image.alt = '';
    image.width = image.height = 40;
    image.loading = 'lazy';
    image.addEventListener('error', () => image.replaceWith(uiIcon('box')), {once: true});
    wrapper.append(image);
  } else wrapper.append(uiIcon('box'));
  return wrapper;
}

function architecture(file) {
  if (file.buildType === 'arm64ec') return 'ARM64EC';
  if (file.buildType === 'universal') return 'ARM64 · Universal';
  return 'ARM64';
}

function directLink(app, file) {
  const format = file.format.toUpperCase();
  const button = link('', file.url, 'button direct-link');
  button.append(uiIcon('download'), node('span', '', (format.length > 6 ? '' : 'Download ') + format));
  button.title = 'Download ' + app.name + ' (' + file.label + ')';
  button.setAttribute('aria-label', button.title);
  return button;
}

function details(app, file) {
  const body = $('#info-body');
  const title = node('h3', 'identity', app.name);
  title.prepend(icon(app));
  body.replaceChildren(title, node('p', '', app.description));
  const facts = node('dl');
  function fact(label, value) {
    if (value) facts.append(node('dt', '', label), node('dd', '', value));
  }
  if (file) {
    fact('Version', app.version);
    fact('Architecture', architecture(file));
    fact('Package', file.label);
    fact('Host', new URL(file.url).hostname);
    fact('SHA-256', file.sha256);
  } else {
    fact('Status', app.status === 'not-indexed' ? 'No ARM64 file in this manifest' : 'No verified ARM64 link');
  }
  if (app.checkedAt) fact('Checked', date(app.checkedAt));
  body.append(facts);
  if (app.note) body.append(node('p', '', app.note));
  const links = node('div', 'source-links');
  links.append(link('Download page', app.page));
  if (app.source) links.append(link(app.sourceType === 'publisher' ? 'Publisher source' : 'WinGet manifest', app.source));
  for (const anchor of links.querySelectorAll('a')) anchor.append(uiIcon('external'));
  body.append(links);
  if (file) body.append(directLink(app, file));
  $('#info-dialog').showModal();
}

export function formatControl(app, index, onChange) {
  if (app.downloads.length === 1) return node('span', 'format', artifact(app).label);
  const select = node('select', 'variant-select');
  select.setAttribute('aria-label', app.name + ' download format');
  app.downloads.forEach((file, i) => {
    if (!artifact(app, i)) return;
    const duplicate = app.downloads.some((other, j) => j !== i && other.label === file.label);
    select.add(new Option(file.label + (duplicate ? ' (' + (i + 1) + ')' : ''), i, false, i === index));
  });
  select.addEventListener('change', () => onChange(Number(select.value)));
  return select;
}

export function appRow(app, {checked, index, toggle, choose}) {
  const row = node('article', 'app-row');
  row.dataset.app = app.id;
  let file = artifact(app, index);
  const box = node('input', 'app-checkbox');
  box.type = 'checkbox';
  box.id = 'app-' + app.id;
  box.checked = checked;
  box.disabled = !file;
  box.setAttribute('aria-label', 'Select ' + app.name);
  box.addEventListener('change', () => toggle(box.checked));

  const label = node('label', 'identity');
  label.htmlFor = box.id;
  const text = node('span', 'name', app.name);
  text.append(node('span', 'description', app.description));
  label.append(box, icon(app), text);
  const info = node('button', 'square details');
  info.title = 'Source & details for ' + app.name;
  info.setAttribute('aria-label', info.title);
  info.append(uiIcon('info'));
  info.addEventListener('click', () => details(app, file));
  row.append(label);
  if (file) {
    const build = node('span', 'build', architecture(file));
    const special = node('span', 'special-build', architecture(file) === 'ARM64' ? '' : architecture(file));
    text.append(special);
    const version = node('span', 'version', 'v' + app.version);
    version.append(build);
    const format = formatControl(app, index, next => {
      file = artifact(app, next);
      build.textContent = architecture(file);
      special.textContent = build.textContent === 'ARM64' ? '' : build.textContent;
      row.querySelector('.direct-link').replaceWith(directLink(app, file));
      choose(next);
    });
    row.append(version, format, directLink(app, file));
  } else {
    row.classList.add('unavailable');
    const publisher = link('Publisher', app.page, 'button publisher');
    publisher.append(uiIcon('external'));
    row.append(node('span', 'missing', 'No indexed ARM64 download'), publisher);
  }
  row.append(info);
  return row;
}
