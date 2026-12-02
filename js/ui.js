// ==================== TOAST ====================
export function toast(message, duration = 2200) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), duration);
}

// ==================== MODAL (input) ====================
export function modal({ title = 'Create', label = 'Name', value = '', confirm = 'Create', placeholder = '', type = 'text' }) {
  return new Promise(resolve => {
    const m = document.querySelector('#modal');
    const body = document.querySelector('#modalBody');
    const inp = document.createElement('input');
    inp.value = value;
    inp.placeholder = placeholder;
    inp.type = type;
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    const lab = document.createElement('label');
    lab.className = 'modal-field';
    lab.textContent = label;
    lab.append(inp);
    body.replaceChildren(lab);
    document.querySelector('#modalTitle').textContent = title;
    document.querySelector('#modalConfirm').textContent = confirm;
    m.classList.remove('hidden');
    setTimeout(() => inp.focus(), 50);

    const cleanup = () => {
      m.classList.add('hidden');
      document.querySelector('#modalConfirm').removeEventListener('click', ok);
      document.querySelector('#modalCancel').removeEventListener('click', no);
      document.querySelector('#modalClose').removeEventListener('click', no);
      inp.removeEventListener('keydown', key);
    };
    const ok = () => { const v = inp.value.trim(); if (!v) return; cleanup(); resolve(v); };
    const no = () => { cleanup(); resolve(null); };
    const key = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); ok(); }
      if (e.key === 'Escape') no();
    };
    document.querySelector('#modalConfirm').addEventListener('click', ok);
    document.querySelector('#modalCancel').addEventListener('click', no);
    document.querySelector('#modalClose').addEventListener('click', no);
    inp.addEventListener('keydown', key);
  });
}

// ==================== CONFIRM DIALOG ====================
export function confirmDialog({ title = 'Confirm', message = 'Are you sure?', confirm = 'Delete', danger = true }) {
  return new Promise(resolve => {
    const m = document.querySelector('#confirmModal');
    document.querySelector('#confirmTitle').textContent = title;
    document.querySelector('#confirmMsg').textContent = message;
    const okBtn = document.querySelector('#confirmOk');
    const cancelBtn = document.querySelector('#confirmCancel');
    okBtn.textContent = confirm;
    okBtn.className = danger ? 'btn-danger' : 'btn-primary';
    m.classList.remove('hidden');

    const cleanup = () => {
      m.classList.add('hidden');
      okBtn.removeEventListener('click', ok);
      cancelBtn.removeEventListener('click', no);
    };
    const ok = () => { cleanup(); resolve(true); };
    const no = () => { cleanup(); resolve(false); };
    okBtn.addEventListener('click', ok);
    cancelBtn.addEventListener('click', no);
  });
}

// ==================== DOWNLOAD ====================
export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==================== FORMAT BYTES ====================
export function formatBytes(n) {
  if (!n) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return n.toFixed(i ? 1 : 0) + ' ' + u[i];
}

