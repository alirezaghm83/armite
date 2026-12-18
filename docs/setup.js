import {artifact, addApps, encodeSelection, selectedApps, aria2Input, downloadLinks} from './core.js';
import {$, node, icon, formatControl} from './catalog.js';
import {uiIcon} from './ui-icons.js';

const packs = {
  everyday: ['Everyday essentials', 'chrome', 'vlc', '7zip', 'bitwarden'],
  developer: ['The developer desk', 'vscode', 'git', 'python', 'nodejs', 'docker', 'powershell'],
  homelab: ['The home lab', 'tailscale', 'putty', 'wireshark', 'rclone', 'syncthing']
};

export function toast(message) {
  const target = $('#toast');
  // A modal makes the rest of the page inert, including its live regions.
  ($('dialog[open]#export-dialog') || $('dialog[open]') || document.body).append(target);
  target.textContent = message;
  target.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => target.classList.remove('visible'), 3400);
}

export function setupControls(state, commit) {
  const review = $('#setup-dialog');
  const output = $('#export-dialog');
  const starter = $('#pack-dialog');
  let mode = 'links';

  function renderPacks() {
    const list = $('#pack-list');
    list.replaceChildren();
    for (const [key, [title, ...ids]] of Object.entries(packs)) {
      const apps = ids.map(id => state.apps.find(app => app.id === id)).filter(app => artifact(app));
      const missing = apps.filter(app => !state.selection.has(app.id));
      const group = node('section', 'pack');
      const stack = node('div', 'stack');
      for (const app of apps) stack.append(icon(app));
      const add = node('button', 'button', missing.length ? 'Add ' + missing.length : 'Added');
      add.dataset.pack = key;
      add.disabled = !missing.length;
      add.setAttribute('aria-label', (missing.length ? 'Add ' : 'Already added ') + title);
      add.onclick = () => {
        const n = addApps(apps, state.selection, state.preferences);
        starter.close();
        commit();
        toast(n + (n === 1 ? ' app added.' : ' apps added.'));
      };
      group.append(node('h3', '', title), add, stack, node('p', '', apps.map(app => app.name).join(', ')));
      list.append(group);
    }
  }

  function renderList(chosen) {
    const list = $('#selected-list');
    list.replaceChildren();
    $('#total').textContent = $('#selected-count').textContent;
    chosen.forEach((app, position) => {
      const row = node('div', 'selected-item');
      const name = node('div', 'name', app.name);
      const control = formatControl(app, state.selection.get(app.id), index => {
        state.preferences.set(app.id, index);
        state.selection.set(app.id, index);
        // Keep the native menu, focus and scroll position intact during format changes.
        commit({reviewChanged: false});
      });
      name.append(control);
      const remove = node('button', 'square remove-app');
      remove.append(uiIcon('close'));
      remove.setAttribute('aria-label', 'Remove ' + app.name);
      remove.onclick = () => {
        state.selection.delete(app.id);
        commit();
        const next = list.children[Math.min(position, list.children.length - 1)];
        next?.querySelector('button').focus();
      };
      row.append(icon(app), name, remove);
      list.append(row);
    });
  }

  function update(reviewChanged = true) {
    const chosen = selectedApps(state.apps, state.selection);
    $('#tray').hidden = !chosen.length;
    $('#selected-count').textContent = chosen.length + (chosen.length === 1 ? ' app selected' : ' apps selected');
    $('#stack').replaceChildren(...chosen.slice(0, 4).map(app => icon(app)));
    if (!chosen.length && review.open) {
      output.close();
      review.close();
      $('#search').focus({preventScroll: true});
    }
    if (review.open && reviewChanged) renderList(chosen);
    if (output.open) renderExport();
    if (starter.open) renderPacks();
  }

  function value() {
    if (mode === 'aria2') return aria2Input(state.apps, state.selection);
    if (mode === 'share') {
      const url = new URL(location.href);
      url.hash = encodeSelection(state.selection);
      return url.href;
    }
    return downloadLinks(state.apps, state.selection);
  }

  function renderExport() {
    $('#export-output').value = value();
    $('#export-help').textContent = {
      aria2: 'Save the file, then run aria2c -c -x 8 -s 8 -i armite-downloads.txt. Published SHA-256 checksums are included when available.',
      share: 'Anyone with this link can reopen your selection and download formats in Armite.',
      links: 'One publisher URL per line. Paste these links into your download manager.'
    }[mode];
    for (const b of document.querySelectorAll('[data-export]')) {
      b.setAttribute('aria-pressed', String(b.dataset.export === mode));
    }
  }

  function openExport(next) {
    mode = next;
    renderExport();
    if (!output.open) output.showModal();
  }

  async function copy(next) {
    mode = next;
    try {
      await navigator.clipboard.writeText(value());
      toast(next === 'share' ? 'Share link copied.' : 'Copied to clipboard.');
    } catch {
      openExport(next);
      $('#export-output').focus();
      $('#export-output').select();
      $('#export-help').textContent = 'Clipboard access is blocked. Copy the selected text manually.';
    }
  }

  $('#packs').onclick = () => { renderPacks(); starter.showModal(); };
  $('#mobile-review').onclick = () => {
    renderList(selectedApps(state.apps, state.selection));
    $('#selected-list').scrollTop = 0;
    review.showModal();
  };
  $('#clear-selection').onclick = () => {
    if (state.selection.size > 1 && !confirm('Remove all apps from your setup?')) return;
    state.selection.clear();
    commit();
    toast('Selection cleared.');
  };
  $('#quick-copy').onclick = $('#copy-links').onclick = () => copy('links');
  $('#share-selection').onclick = () => copy('share');
  $('#export-list').onclick = () => openExport('links');
  for (const button of document.querySelectorAll('[data-export]')) {
    button.onclick = () => openExport(button.dataset.export);
  }
  $('#copy-export').onclick = () => copy(mode);
  $('#download-export').onclick = () => {
    const blob = new Blob([value() + '\n'], {type: 'text/plain;charset=utf-8'});
    const a = node('a');
    a.href = URL.createObjectURL(blob);
    a.download = {aria2: 'armite-downloads.txt', share: 'armite-selection.txt', links: 'armite-links.txt'}[mode];
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return {update};
}
