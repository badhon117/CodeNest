import { openDB, getAll, clear, storageEstimate, requestPersistence } from './database.js';
import { ProjectManager } from './project-manager.js';
import { Editor } from './editor.js';
import { Preview } from './preview.js';
import { templates } from './templates.js';
import { createZip, readZip } from './zip.js';
import { toast, modal, confirmDialog, download, formatBytes } from './ui.js';

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const pm = new ProjectManager();
const editor = new Editor($('#editor'), $('#lineNumbers'));
const previewDesktop = new Preview($('#preview'));
const previewMobile = new Preview($('#previewMobile'));

// ==================== STATE ====================
const state = {
  activeFile: 'index.html',
  openTabs: [],
  dirty: false,
  saveTimer: null,
  mobile: () => window.matchMedia('(max-width: 1023px)').matches,
  collapsedFolders: new Set()
};

const fileIcon = p => {
  if (p.endsWith('.html')) return '◇';
  if (p.endsWith('.css')) return '◈';
  if (p.endsWith('.js')) return '⌘';
  if (p.endsWith('.json')) return '{}';
  if (p.endsWith('.md')) return '▤';
  if (p.endsWith('.svg')) return '◐';
  if (p.endsWith('.png') || p.endsWith('.jpg')) return '▣';
  return '•';
};

// ==================== FILE TREE (nested) ====================
function buildTree() {
  const files = pm.current?.files || [];
  const root = { children: new Map(), files: [] };

  for (const f of files) {
    const parts = f.path.replace(/\/$/, '').split('/');
    let node = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i];
      if (!node.children.has(seg)) node.children.set(seg, { children: new Map(), files: [] });
      node = node.children.get(seg);
    }
    if (f.folder) {
      if (!node.children.has(parts[parts.length - 1]))
        node.children.set(parts[parts.length - 1], { children: new Map(), files: [], isFolder: true, path: f.path });
    } else {
      node.files.push(f);
    }
  }
  return root;
}

function renderTree() {
  const tree = $('#fileTree');
  tree.replaceChildren();
  const root = buildTree();
  renderNode(root, tree, 0);
}

function renderNode(node, container, depth) {
  // Sort: folders first, then files
  const folderNames = [...node.children.keys()].sort();
  for (const name of folderNames) {
    const child = node.children.get(name);
    const folderPath = (findFolderPath(node, name)) || name + '/';
    const isOpen = !state.collapsedFolders.has(folderPath);
    const row = document.createElement('div');
    row.className = 'tree-item folder' + (isOpen ? ' open' : '');
    row.style.paddingLeft = (8 + depth * 14) + 'px';

    const arrow = document.createElement('span');
    arrow.className = 'tree-arrow' + (isOpen ? ' open' : '');
    arrow.textContent = '▶';

    const icon = document.createElement('span');
    icon.className = 'tree-icon';
    icon.textContent = '▱';

    const nm = document.createElement('span');
    nm.className = 'tree-name';
    nm.textContent = name;

    const actions = document.createElement('div');
    actions.className = 'tree-actions';
    const delBtn = document.createElement('button');
    delBtn.textContent = '🗑';
    delBtn.title = 'Delete folder';
    delBtn.onclick = (e) => {
      e.stopPropagation();
      deleteFolder(folderPath);
    };
    actions.append(delBtn);

    row.append(arrow, icon, nm, actions);
    row.onclick = () => {
      if (state.collapsedFolders.has(folderPath)) state.collapsedFolders.delete(folderPath);
      else state.collapsedFolders.add(folderPath);
      renderTree();
    };
    container.append(row);

    if (isOpen) {
      const sub = document.createElement('div');
      sub.style.display = 'contents';
      renderNode(child, container, depth + 1);
    }
  }

  const files = [...node.files].sort((a, b) => a.path.localeCompare(b.path));
  for (const f of files) {
    const row = document.createElement('div');
    row.className = 'tree-item' + (f.path === state.activeFile ? ' active' : '');
    row.style.paddingLeft = (8 + depth * 14) + 'px';

    const arrowSpacer = document.createElement('span');
    arrowSpacer.className = 'tree-arrow';
    arrowSpacer.style.opacity = '0';
    arrowSpacer.textContent = '▶';

    const icon = document.createElement('span');
    icon.className = 'tree-icon';
    icon.textContent = fileIcon(f.path);

    const nm = document.createElement('span');
    nm.className = 'tree-name';
    nm.textContent = f.path.split('/').pop();

    const actions = document.createElement('div');
    actions.className = 'tree-actions';
    const ren = document.createElement('button');
    ren.textContent = '✎';
    ren.title = 'Rename';
    ren.onclick = (e) => { e.stopPropagation(); renameFile(f); };
    const del = document.createElement('button');
    del.textContent = '🗑';
    del.title = 'Delete';
    del.onclick = (e) => { e.stopPropagation(); deleteFile(f); };
    actions.append(ren, del);

    row.append(arrowSpacer, icon, nm, actions);
    let tapTimer = null;
row.onclick = (e) => {
  if (e.target.closest('.tree-actions')) return;
  // If already showing actions, open file
  if (row.classList.contains('show-actions')) {
    openFile(f.path);
    return;
  }
  // First tap: show actions
  document.querySelectorAll('.tree-item.show-actions').forEach(r => r.classList.remove('show-actions'));
  row.classList.add('show-actions');
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => {
    row.classList.remove('show-actions');
  }, 3000);
};
    container.append(row);
  }
}

function findFolderPath(node, name) {
  // simple lookup — folder paths registered in files list
  const f = pm.current?.files.find(x => x.folder && x.path.replace(/\/$/, '').split('/').pop() === name);
  return f?.path;
}

async function deleteFolder(path) {
  const ok = await confirmDialog({
    title: 'Delete folder',
    message: `Delete folder "${path}" and all its files?`,
    confirm: 'Delete'
  });
  if (!ok) return;
  await pm.deleteFile(path);
  if (!pm.findFile(state.activeFile)) {
    state.activeFile = pm.current.files.find(f => !f.folder)?.path || 'index.html';
  }
  state.openTabs = state.openTabs.filter(p => pm.findFile(p));
  if (!state.openTabs.includes(state.activeFile) && pm.findFile(state.activeFile))
    state.openTabs.push(state.activeFile);
  loadEditor();
  renderAll();
}

async function renameFile(f) {
  const newPath = await modal({
    title: 'Rename file',
    label: 'New path',
    value: f.path,
    confirm: 'Rename'
  });
  if (!newPath || newPath === f.path) return;
  try {
    await pm.renameFile(f.path, newPath);
    if (state.activeFile === f.path) state.activeFile = newPath;
    state.openTabs = state.openTabs.map(p => p === f.path ? newPath : p);
    renderAll();
    loadEditor();
    toast('Renamed');
  } catch (e) { toast(e.message); }
}

async function deleteFile(f) {
  const ok = await confirmDialog({
    title: 'Delete file',
    message: `Delete "${f.path}"?`,
    confirm: 'Delete'
  });
  if (!ok) return;
  await pm.deleteFile(f.path);
  state.openTabs = state.openTabs.filter(p => p !== f.path);
  if (!pm.findFile(state.activeFile)) {
    state.activeFile = pm.current.files.find(x => !x.folder)?.path || 'index.html';
    if (!pm.findFile(state.activeFile)) await pm.addFile(state.activeFile, '');
  }
  if (!state.openTabs.includes(state.activeFile)) state.openTabs.push(state.activeFile);
  loadEditor();
  renderAll();
}

// ==================== TABS ====================
function renderTabs() {
  const strip = $('#openTabs');
  strip.replaceChildren();
  for (const path of state.openTabs) {
    const f = pm.findFile(path);
    if (!f) continue;
    const tab = document.createElement('button');
    tab.className = 'file-tab' + (path === state.activeFile ? ' active' : '');

    const icon = document.createElement('span');
    icon.className = 'tab-icon';
    icon.textContent = fileIcon(path);

    const name = document.createElement('span');
    name.className = 'tab-name';
    name.textContent = path.split('/').pop();

    tab.append(icon, name);

    if (path === state.activeFile && state.dirty) {
      const dot = document.createElement('span');
      dot.className = 'tab-dot';
      tab.append(dot);
    } else if (state.openTabs.length > 1) {
      const close = document.createElement('span');
      close.className = 'tab-close';
      close.textContent = '×';
      close.onclick = (e) => {
        e.stopPropagation();
        closeTab(path);
      };
      tab.append(close);
    }

    tab.onclick = () => {
      if (state.dirty) saveFile();
      state.activeFile = path;
      loadEditor();
      renderTabs();
      renderTree();
    };
    strip.append(tab);
  }
}

function closeTab(path) {
  state.openTabs = state.openTabs.filter(p => p !== path);
  if (state.activeFile === path) {
    state.activeFile = state.openTabs[0] || pm.current.files.find(f => !f.folder)?.path || 'index.html';
    if (!state.openTabs.includes(state.activeFile) && pm.findFile(state.activeFile))
      state.openTabs.unshift(state.activeFile);
    loadEditor();
  }
  renderTabs();
  renderTree();
}

// ==================== OPEN FILE ====================
async function openFile(path) {
  if (state.dirty) await saveFile();
  if (!state.openTabs.includes(path)) state.openTabs.push(path);
  state.activeFile = path;
  loadEditor();
  renderTabs();
  renderTree();
  closeDrawer();
}

function currentFile() { return pm.findFile(state.activeFile); }

function loadEditor() {
  const f = currentFile();
  editor.value = f?.content || '';
  state.dirty = false;
  updateSaveStatus('saved');
}

function markDirty() {
  state.dirty = true;
  updateSaveStatus('dirty');
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => saveFile(), 700);
  renderTabs();
}

async function saveFile() {
  const f = currentFile();
  if (!f) return;
  try {
    updateSaveStatus('saving');
    await pm.updateFile(state.activeFile, editor.value);
    editor.checkpoint();
    state.dirty = false;
    updateSaveStatus('saved');
    renderTabs();
    if (!$('#autoRun').checked) return;
    if (!state.mobile()) runPreview();
  } catch (e) {
    updateSaveStatus('error');
    toast('Save failed: ' + e.message);
  }
}

function updateSaveStatus(status) {
  const ind = $('#saveStatus');
  ind.classList.remove('dirty', 'saving', 'error');
  if (status === 'dirty') ind.classList.add('dirty');
  else if (status === 'saving') ind.classList.add('saving');
  else if (status === 'error') ind.classList.add('error');
}

// ==================== PROJECT LIST ====================
function renderProjects() {
  const list = $('#projectList');
  list.replaceChildren();
  for (const p of pm.projects) {
    const card = document.createElement('div');
    card.className = 'project-card';
    const b = document.createElement('b');
    b.textContent = p.name;
    const sm = document.createElement('small');
    sm.textContent = `${p.files.length} files · ${p.id === pm.current?.id ? 'Current' : 'Tap to open'}`;
    card.append(b, sm);
    card.onclick = async () => {
      await pm.open(p.id);
      state.activeFile = pm.current.files.find(f => !f.folder)?.path || 'index.html';
      state.openTabs = [state.activeFile];
      loadEditor();
      renderAll();
      closeDrawer();
      toast('Project opened');
    };
    card.oncontextmenu = async (e) => {
      e.preventDefault();
      const ok = await confirmDialog({
        title: 'Delete project',
        message: `Delete "${p.name}"? This cannot be undone.`,
        confirm: 'Delete'
      });
      if (ok) {
        await pm.delete(p.id);
        state.activeFile = pm.current.files.find(f => !f.folder)?.path || 'index.html';
        state.openTabs = [state.activeFile];
        loadEditor();
        renderAll();
      }
    };
    list.append(card);
  }
}

// ==================== TEMPLATES ====================
function renderTemplates() {
  const list = $('#templateList');
  list.replaceChildren();
  templates.forEach(t => {
    const card = document.createElement('div');
    card.className = 'template-card';
    const ic = document.createElement('div');
    ic.className = 'template-symbol';
    ic.textContent = t.icon;
    const b = document.createElement('b');
    b.textContent = t.name;
    const sm = document.createElement('small');
    sm.textContent = t.description;
    card.append(ic, b, sm);
    card.onclick = async () => {
      const name = await modal({
        title: 'Create from template',
        label: 'Project name',
        value: t.name,
        confirm: 'Create'
      });
      if (!name) return;
      await pm.create(name, t.files);
      state.activeFile = 'index.html';
      state.openTabs = ['index.html'];
      loadEditor();
      renderAll();
      closeDrawer();
      toast('Template created');
    };
    list.append(card);
  });
}

// ==================== RENDER ALL ====================
function renderAll() {
  renderTree();
  renderTabs();
  renderProjects();
  $('#projectName').value = pm.current?.name || '';
}

// ==================== DRAWER ====================
function openDrawer() {
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  $('#drawerBackdrop').hidden = false;
}
function closeDrawer() {
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#drawerBackdrop').hidden = true;
}
function switchDrawerPanel(name) {
  $$('.drawer-tab').forEach(b => b.classList.toggle('active', b.dataset.panel === name));
  $$('.drawer-panel').forEach(p => p.classList.toggle('active', p.id === 'dp-' + name));
}

// ==================== SHEET (mobile preview) ====================
function openSheet() {
  $('#sheet').classList.add('open');
  $('#sheet').setAttribute('aria-hidden', 'false');
  $('#sheetBackdrop').hidden = false;
}
function closeSheet() {
  $('#sheet').classList.remove('open');
  $('#sheet').classList.remove('fullscreen');
  $('#sheet').setAttribute('aria-hidden', 'true');
  $('#sheetBackdrop').hidden = true;
  document.body.classList.remove('fullscreen-preview');
}

function switchSheetTab(name) {
  $$('.sheet-tab').forEach(b => b.classList.toggle('active', b.dataset.sheet === name));
  $$('.sheet-view').forEach(v => v.classList.toggle('active', v.id === 'sv-' + name));
}

// ==================== MORE MENU ====================
function toggleMoreMenu() {
  const open = !$('#moreMenu').hidden;
  if (open) {
    $('#moreMenu').hidden = true;
    $('#moreBackdrop').hidden = true;
  } else {
    $('#moreMenu').hidden = false;
    $('#moreBackdrop').hidden = false;
  }
}
function closeMoreMenu() {
  $('#moreMenu').hidden = true;
  $('#moreBackdrop').hidden = true;
}

// ==================== RUN PREVIEW ====================
async function runPreview() {
  if (!pm.current) { toast('Create a project first'); return; }
  if (state.dirty) {
    await pm.updateFile(state.activeFile, editor.value);
    state.dirty = false;
    updateSaveStatus('saved');
    renderTabs();
  }
  previewDesktop.build(pm.current.files);
  previewMobile.build(pm.current.files);

  if (state.mobile()) {
    openSheet();
    switchSheetTab('preview');
  }
  toast('Preview updated');
}

// ==================== CONSOLE / LOGS ====================
const logEntries = [];
function log(type, args) {
  const entry = { type, args };
  logEntries.push(entry);
  renderLogs();
  const errorCount = logEntries.filter(l => l.type === 'error').length;
  $('#errorCount').textContent = errorCount;
  $('#errorCountMobile').textContent = errorCount;
}
function renderLogs() {
  const buildOutput = (el) => {
    el.replaceChildren();
    if (!logEntries.length) {
      const d = document.createElement('div');
      d.className = 'log-muted';
      d.textContent = 'Console output appears here after Run.';
      el.append(d);
      return;
    }
    for (const e of logEntries) {
      const row = document.createElement('div');
      row.className = 'log-row' + (e.type === 'error' ? ' error' : e.type === 'warn' ? ' warn' : '');
      row.textContent = `${e.type.toUpperCase()}: ${e.args.join(' ')}`;
      el.append(row);
    }
  };
  buildOutput($('#consoleOutput'));
  buildOutput($('#consoleOutputMobile'));

  const problems = logEntries.filter(l => l.type === 'error');
  const buildProblems = (el) => {
    el.replaceChildren();
    if (!problems.length) {
      const d = document.createElement('div');
      d.className = 'log-muted';
      d.textContent = 'No known problems.';
      el.append(d);
      return;
    }
    for (const p of problems) {
      const row = document.createElement('div');
      row.className = 'log-row error';
      row.textContent = p.args.join(' ');
      el.append(row);
    }
  };
  buildProblems($('#problemsOutput'));
  buildProblems($('#problemsOutputMobile'));
}

// ==================== PROJECT ACTIONS ====================
async function makeProject() {
  const name = await modal({
    title: 'New project',
    label: 'Project name',
    value: 'My Website',
    confirm: 'Create'
  });
  if (!name) return;
  await pm.create(name);
  state.activeFile = 'index.html';
  state.openTabs = ['index.html'];
  loadEditor();
  renderAll();
  closeDrawer();
  toast('Project created');
}

async function makeFile(folder = false) {
  const path = await modal({
    title: folder ? 'New folder' : 'New file',
    label: folder ? 'Folder name' : 'File path',
    value: folder ? 'assets' : 'script.js',
    confirm: 'Create'
  });
  if (!path) return;
  try {
    if (folder) {
      await pm.addFolder(path);
      toast('Folder created');
    } else {
      await pm.addFile(path, '');
      if (!state.openTabs.includes(path)) state.openTabs.push(path);
      state.activeFile = path;
      loadEditor();
      renderTabs();
      toast('File created');
    }
    renderAll();
  } catch (e) { toast(e.message); }
}

// ==================== EXPORT / IMPORT ====================
async function exportZip() {
  await saveFile();
  const entries = [];
  const safe = (pm.current.name || 'project').replace(/[\\/:*?"<>|]/g, '-').trim() || 'project';
  for (const f of pm.current.files) {
    if (!f.folder) entries.push([`${safe}/${f.path}`, f.content ?? '']);
  }
  entries.push([`${safe}/codenest-project.json`, await pm.exportJSON()]);
  const blob = await createZip(entries);
  download(blob, `${safe}.zip`);
  toast('ZIP exported');
}

async function importAny(file) {
  try {
    if (file.name.toLowerCase().endsWith('.zip')) {
      const entries = await readZip(file);
      const map = {};
      // detect common root folder
      const paths = entries.map(([p]) => p);
      const firstSeg = paths[0]?.split('/')[0];
      const hasCommonRoot = paths.every(p => p.startsWith(firstSeg + '/'));
      for (const [path, data] of entries) {
        let clean = path;
        if (hasCommonRoot) clean = path.split('/').slice(1).join('/');
        if (!clean || clean === 'codenest-project.json') continue;
        map[clean] = new TextDecoder().decode(data);
      }
      if (!Object.keys(map).length) throw Error('No project files found');
      await pm.create(file.name.replace(/\.zip$/i, ''), map);
    } else {
      const obj = JSON.parse(await file.text());
      await pm.importProject(obj);
    }
    state.activeFile = pm.current.files.find(f => !f.folder)?.path || 'index.html';
    state.openTabs = [state.activeFile];
    loadEditor();
    renderAll();
    closeMoreMenu();
    toast('Project imported');
  } catch (e) {
    toast('Import failed: ' + e.message);
  }
}

async function storageDetails() {
  const est = await storageEstimate();
  const persisted = await requestPersistence();
  await modal({
    title: 'Storage',
    label: `Used: ${formatBytes(est.usage || 0)} / Quota: ${formatBytes(est.quota || 0)} · Persistent: ${persisted ? 'Yes' : 'No'}`,
    value: '',
    confirm: 'OK'
  });
}

// ==================== SPLITTER (desktop) ====================
function setupSplitter() {
  const splitter = $('#splitter');
  const wrap = $('#editorWrap');
  const pv = $('#desktopPreview');
  let dragging = false;

  splitter.addEventListener('mousedown', () => {
    dragging = true;
    splitter.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });
  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    const area = $('.main-area').getBoundingClientRect();
    const pct = ((e.clientX - area.left) / area.width) * 100;
    if (pct < 25 || pct > 80) return;
    wrap.style.flex = `0 0 ${pct}%`;
    pv.style.width = `calc(${100 - pct}% - 6px)`;
  });
  document.addEventListener('mouseup', () => {
    dragging = false;
    splitter.classList.remove('active');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  });
}

// ==================== SHEET DRAG ====================
function setupSheetDrag() {
  const sheet = $('#sheet');
  const handle = $('#sheetHandle');
  let startY = 0, startH = 0, dragging = false;

  handle.addEventListener('touchstart', e => {
    if (sheet.classList.contains('fullscreen')) return;
    dragging = true;
    startY = e.touches[0].clientY;
    startH = sheet.offsetHeight;
    sheet.style.transition = 'none';
  }, { passive: true });

  handle.addEventListener('touchmove', e => {
    if (!dragging) return;
    const dy = startY - e.touches[0].clientY;
    const newH = Math.max(200, Math.min(window.innerHeight, startH + dy));
    sheet.style.height = newH + 'px';
  }, { passive: true });

  handle.addEventListener('touchend', () => {
    if (!dragging) return;
    dragging = false;
    sheet.style.transition = '';
    const h = sheet.offsetHeight;
    if (h < 250) closeSheet();
    else if (h > window.innerHeight * 0.85) sheet.classList.add('fullscreen');
    else sheet.classList.remove('fullscreen');
  });
}

// ==================== FIND ====================
// ==================== FIND BAR ====================
function openFindBar() {
  $('#findBar').hidden = false;
  setTimeout(() => $('#findInput').focus(), 50);
}

function closeFindBar() {
  $('#findBar').hidden = true;
  editor.clearFind();
  $('#findInput').value = '';
  $('#findCount').textContent = '0/0';
  editor.focus();
}

function updateFindUI(result) {
  const cnt = result.count || 0;
  const idx = result.index;
  if (!cnt) {
    $('#findCount').textContent = '0/0';
    $('#findPrev').disabled = true;
    $('#findNext').disabled = true;
  } else {
    $('#findCount').textContent = `${idx + 1}/${cnt}`;
    $('#findPrev').disabled = cnt < 2;
    $('#findNext').disabled = cnt < 2;
  }
}

function setupFindBar() {
  $('#findInput').addEventListener('input', (e) => {
    const q = e.target.value;
    if (!q) {
      editor.clearFind();
      updateFindUI({ count: 0, index: -1 });
      return;
    }
    editor.startFind(q);
    updateFindUI({ count: editor.findMatches.length, index: editor.findIndex });
  });

  $('#findInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const r = e.shiftKey ? editor.findPrev() : editor.findNext();
      updateFindUI(r);
    }
    if (e.key === 'Escape') closeFindBar();
  });

  $('#findNext').onclick = () => updateFindUI(editor.findNext());
  $('#findPrev').onclick = () => updateFindUI(editor.findPrev());
  $('#findClose').onclick = closeFindBar;

  document.addEventListener('open-find', openFindBar);
  document.addEventListener('close-find', closeFindBar);
}

// ==================== THEME ====================
function applyTheme(theme) {
  if (theme === 'auto') {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.classList.toggle('light', !dark);
  } else {
    document.body.classList.toggle('light', theme === 'light');
  }
}

// ==================== SETUP ====================
function setup() {
  editor.onChange = () => { markDirty(); };
  editor.onCursor = ({ line, col, selected }) => {
    const f = currentFile();
    if (!f) return;
    const ext = (f.path.split('.').pop() || 'text').toUpperCase();
    $('#fileInfo') && ($('#fileInfo').textContent = ext);
    // Not shown on mobile UI but kept for future
  };

  // Top bar
  $('#menuBtn').onclick = openDrawer;
  $('#moreBtn').onclick = toggleMoreMenu;
  $('#drawerClose').onclick = closeDrawer;
  $('#drawerBackdrop').onclick = closeDrawer;
  $('#moreBackdrop').onclick = closeMoreMenu;

  // Project name
  $('#projectName').onchange = async () => {
    await pm.rename($('#projectName').value);
    renderProjects();
  };

  // Drawer tabs
  $$('.drawer-tab').forEach(b => b.onclick = () => switchDrawerPanel(b.dataset.panel));

  // File actions
  $('#newFile').onclick = () => makeFile(false);
  $('#newFolder').onclick = () => makeFile(true);

  // Projects
  $('#projectAdd').onclick = makeProject;

  // More menu items
  $('#miNew').onclick = () => { closeMoreMenu(); makeProject(); };
  $('#miImport').onclick = () => { closeMoreMenu(); $('#fileInput').click(); };
  $('#miExport').onclick = () => { closeMoreMenu(); exportZip(); };
  $('#miSave').onclick = async () => { closeMoreMenu(); await saveFile(); toast('Saved'); };
  $('#miTemplates').onclick = () => { closeMoreMenu(); switchDrawerPanel('templates'); openDrawer(); };
  $('#miSettings').onclick = () => { closeMoreMenu(); switchDrawerPanel('settings'); openDrawer(); };
  $('#miFullscreen').onclick = () => {
    closeMoreMenu();
    if (state.mobile()) {
      openSheet();
      setTimeout(() => {
        $('#sheet').classList.add('fullscreen');
      }, 50);
    } else {
      document.body.classList.add('fullscreen-preview');
    }
  };

  // File input
  $('#fileInput').onchange = (e) => {
    const f = e.target.files[0];
    if (f) importAny(f);
    e.target.value = '';
  };

  // Action bar
  $('#abFiles').onclick = openDrawer;
  $('#abFind').onclick = openFindBar;
  $('#abUndo').onclick = () => editor.undo();
  $('#abRedo').onclick = () => editor.redo();
  $('#abRun').onclick = runPreview;

  // Desktop preview
  $$('.pv-tab').forEach(b => b.onclick = () => {
    $$('.pv-tab').forEach(x => x.classList.toggle('active', x === b));
    $$('.pv-view').forEach(v => v.classList.toggle('active', v.id === 'pv-' + b.dataset.pv));
  });
  $('#refreshPreview').onclick = runPreview;
  $('#previewFullDesktop').onclick = () => document.body.classList.toggle('fullscreen-preview');
  $('#viewport').onchange = () => {
    const val = $('#viewport').value;
    $('#previewFrameWrap').style.width = val === '100%' ? '100%' : val;
  };

  // Mobile sheet
  $('#sheetClose').onclick = closeSheet;
  $('#sheetBackdrop').onclick = closeSheet;
  $('#sheetRefresh').onclick = runPreview;
  $('#sheetFullscreen').onclick = () => {
    const s = $('#sheet');
    s.classList.toggle('fullscreen');
  };
  $$('.sheet-tab').forEach(b => b.onclick = () => switchSheetTab(b.dataset.sheet));

  // Settings
  $('#themeSelect').onchange = (e) => {
    localStorage.setItem('cn-theme', e.target.value);
    applyTheme(e.target.value);
  };
  $('#fontSize').oninput = (e) => {
    document.documentElement.style.setProperty('--editor-size', e.target.value + 'px');
    $('#fontSizeVal').textContent = e.target.value + 'px';
    localStorage.setItem('cn-font', e.target.value);
  };
  $('#clearAll').onclick = async () => {
    const ok = await confirmDialog({
      title: 'Clear all data',
      message: 'Delete ALL projects from this browser? Cannot be undone.',
      confirm: 'Delete all'
    });
    if (!ok) return;
    await clear('projects');
    pm.projects = [];
    await pm.init();
    state.activeFile = 'index.html';
    state.openTabs = ['index.html'];
    loadEditor();
    renderAll();
    toast('All projects cleared');
  };

  // Storage info
  $('#storageInfo').onclick = storageDetails;

  // Message bridge
  window.addEventListener('message', e => {
    if (e.data?.codenest) log(e.data.type, e.data.args || []);
  });

  // ESC closes overlays
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('#moreMenu').hidden) closeMoreMenu();
      else if ($('#drawer').classList.contains('open')) closeDrawer();
      else if ($('#sheet').classList.contains('open')) closeSheet();
      else if (document.body.classList.contains('fullscreen-preview')) document.body.classList.remove('fullscreen-preview');
    }
  });

  // Splitter + sheet drag
  setupSplitter();
  setupSheetDrag();
  setupFindBar();
  // Ctrl+S global
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveFile();
    }
  });
}

// ==================== INIT ====================
async function main() {
  try { await openDB(); }
  catch (e) { toast('IndexedDB unavailable: ' + e.message); }

  await pm.init();

  if (!pm.current.files.some(f => f.path === 'index.html'))
    await pm.addFile('index.html', '<!doctype html><html><body><h1>Welcome to CodeNest</h1></body></html>');

  state.activeFile = pm.current.files.find(f => !f.folder)?.path || 'index.html';
  state.openTabs = [state.activeFile];

  setup();
  loadEditor();
  renderAll();
  renderTemplates();
  renderLogs();

  // Theme
  const theme = localStorage.getItem('cn-theme') || 'dark';
  $('#themeSelect').value = theme;
  applyTheme(theme);

  // Font size
  const fs = localStorage.getItem('cn-font') || '14';
  document.documentElement.style.setProperty('--editor-size', fs + 'px');
  $('#fontSize').value = fs;
  $('#fontSizeVal').textContent = fs + 'px';

  // Service worker
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }

  previewDesktop.build(pm.current.files);
  previewMobile.build(pm.current.files);
  

  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      openFindBar();
    }
  });
}

main();

