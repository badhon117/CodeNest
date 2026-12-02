export class Editor {
  constructor(el, linesEl) {
    this.el = el;
    this.lines = linesEl;
    this.history = [];
    this.future = [];
    this.onChange = () => {};
    this.onCursor = () => {};

    // Find state
    this.findMatches = [];
    this.findIndex = -1;
    this.findQuery = '';

    this.el.addEventListener('input', () => {
      this.updateLines();
      this.updateCursor();
      this.onChange(this.value);
      if (this.findQuery) this.refind();
    });
    this.el.addEventListener('scroll', () => { this.lines.scrollTop = this.el.scrollTop; });
    this.el.addEventListener('keyup', () => this.updateCursor());
    this.el.addEventListener('click', () => this.updateCursor());
    this.el.addEventListener('select', () => this.updateCursor());

    this.el.addEventListener('keydown', e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = this.el.selectionStart, t = this.el.selectionEnd;
        this.el.setRangeText('  ', s, t, 'end');
        this.updateLines();
        this.onChange(this.value);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        document.querySelector('#miSave')?.click();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('open-find'));
      }
      if (e.key === 'Escape' && this.findQuery) {
        document.dispatchEvent(new CustomEvent('close-find'));
      }
    });
  }

  get value() { return this.el.value; }
  set value(v) {
    this.el.value = v ?? '';
    this.history = [this.value];
    this.future = [];
    this.findQuery = '';
    this.findMatches = [];
    this.findIndex = -1;
    this.updateLines();
    this.updateCursor();
  }

  updateLines() {
    const n = this.value.split('\n').length;
    let out = '';
    for (let i = 1; i <= n; i++) out += i + '\n';
    this.lines.textContent = out;
  }

  updateCursor() {
    const p = this.el.selectionStart;
    const before = this.value.slice(0, p).split('\n');
    this.onCursor({
      line: before.length,
      col: before[before.length - 1].length + 1,
      selected: this.el.selectionEnd - this.el.selectionStart
    });
  }

  _pushHistory() {
    const last = this.history[this.history.length - 1];
    if (this.value !== last) {
      this.history.push(this.value);
      if (this.history.length > 100) this.history.shift();
      this.future = [];
    }
  }

  undo() {
    if (this.history.length < 2) return;
    this.future.push(this.history.pop());
    this.el.value = this.history[this.history.length - 1];
    this.updateLines();
    this.updateCursor();
    this.onChange(this.value);
  }

  redo() {
    if (!this.future.length) return;
    const v = this.future.pop();
    this.history.push(v);
    this.el.value = v;
    this.updateLines();
    this.updateCursor();
    this.onChange(this.value);
  }

  checkpoint() {
    this._pushHistory();
  }

  focus() { this.el.focus(); }

  // ==================== FIND IN FILE ====================

  startFind(query) {
    this.findQuery = query;
    this.refind();
  }

  refind() {
  const q = this.findQuery;
  this.findMatches = [];
  this.findIndex = -1;
  if (!q) {
    return { count: 0, index: -1 };
  }
  const text = this.value;
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  let i = 0;
  while ((i = lower.indexOf(qLower, i)) !== -1) {
    this.findMatches.push(i);
    i += Math.max(1, q.length);
  }
  if (this.findMatches.length) {
    const cur = this.el.selectionStart;
    let nearest = 0;
    for (let k = 0; k < this.findMatches.length; k++) {
      if (this.findMatches[k] >= cur) { nearest = k; break; }
    }
    this.findIndex = nearest;
    
    // হাইলাইট করবো না যদি ফাইন্ড বার ওপেন থাকে (শুধু স্ক্রল করবো)
    this._scrollToMatchOnly(); 
  }
  return { count: this.findMatches.length, index: this.findIndex };
}

_scrollToMatchOnly() {
  if (this.findIndex < 0) return;
  const start = this.findMatches[this.findIndex];
  const lineHeight = parseFloat(getComputedStyle(this.el).lineHeight) || 22;
  const before = this.value.slice(0, start);
  const lineNum = before.split('\n').length - 1;
  const targetScroll = lineNum * lineHeight - this.el.clientHeight / 2 + lineHeight;
  this.el.scrollTop = Math.max(0, targetScroll);
  this.lines.scrollTop = this.el.scrollTop;
}

  _highlight() {
  if (this.findIndex < 0) return;
  const start = this.findMatches[this.findIndex];
  const end = start + this.findQuery.length;
  
  // এখানে focus করা হচ্ছে, কিন্তু টেক্সট সিলেক্ট করা হচ্ছে না (যাতে ডিলিট না হয়)
  this.el.focus();
  
  // কার্সরটাকে ম্যাচের শুরুতে নিয়ে যাওয়া হচ্ছে (সিলেক্ট না করে)
  this.el.setSelectionRange(start, start); 

  // স্ক্রল করে ম্যাচটাকে স্ক্রিনের মাঝখানে নিয়ে আসা
  const lineHeight = parseFloat(getComputedStyle(this.el).lineHeight) || 22;
  const before = this.value.slice(0, start);
  const lineNum = before.split('\n').length - 1;
  const targetScroll = lineNum * lineHeight - this.el.clientHeight / 2 + lineHeight;
  this.el.scrollTop = Math.max(0, targetScroll);
  this.lines.scrollTop = this.el.scrollTop;
}

  findNext() {
    if (!this.findMatches.length) return { count: 0, index: -1 };
    this.findIndex = (this.findIndex + 1) % this.findMatches.length;
    this._highlight();
    return { count: this.findMatches.length, index: this.findIndex };
  }

  findPrev() {
    if (!this.findMatches.length) return { count: 0, index: -1 };
    this.findIndex = (this.findIndex - 1 + this.findMatches.length) % this.findMatches.length;
    this._highlight();
    return { count: this.findMatches.length, index: this.findIndex };
  }

  clearFind() {
    this.findQuery = '';
    this.findMatches = [];
    this.findIndex = -1;
  }
}