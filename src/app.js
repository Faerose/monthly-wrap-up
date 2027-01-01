(function () {
  'use strict';

  const SIZES = { portrait: { w: 1080, h: 1350 }, landscape: { w: 1920, h: 1080 } };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const STAR_ON = '#ffd24a';
  const STAR_OFF = 'rgba(255,255,255,0.35)';
  const HEADER_SIZE = 96;
  const HEADER_FONT = '"Segoe UI", system-ui, sans-serif';

  const now = new Date();
  const state = {
    orient: 'portrait',
    month: now.getMonth(),
    year: now.getFullYear(),
    textColor: '#ffffff',
    bg: null, // { url, img }
    books: [], // { x, y, w, rating, url, img }
    selected: -1,
  };

  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const stageWrap = $('stageWrap');

  // ---------- helpers ----------
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ url, img });
      img.onerror = reject;
      img.src = url;
    });
  }

  function size() { return SIZES[state.orient]; }

  function defaultLayout(count) {
    // Returns [{x,y,w}] for a tidy grid centred below the header.
    const { w: W, h: H } = size();
    const top = 230, margin = 60;
    const gap = Math.max(16, 40 - count); // tighter gaps for bigger grids
    const availW = W - margin * 2, availH = H - top - margin;
    let best = null;
    for (let cols = 1; cols <= count; cols++) {
      const rows = Math.ceil(count / cols);
      const cellW = (availW - gap * (cols - 1)) / cols;
      // book is 2:3 plus a star row of ~0.2 * width
      const cellH = cellW * 1.5 + cellW * 0.2;
      const totalH = rows * cellH + (rows - 1) * gap;
      let scale = Math.min(1, availH / totalH);
      const bw = cellW * scale;
      if (!best || bw > best.bw) best = { cols, rows, bw, scale, cellW };
    }
    const { cols, rows, bw } = best;
    const bh = bw * 1.7;
    const gridW = cols * bw + (cols - 1) * gap;
    const gridH = rows * bh + (rows - 1) * gap;
    const x0 = (W - gridW) / 2;
    const y0 = top + (availH - gridH) / 2;
    const out = [];
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      // centre a partial last row
      const inRow = r === rows - 1 ? count - r * cols : cols;
      const rowW = inRow * bw + (inRow - 1) * gap;
      const rx = (W - rowW) / 2;
      out.push({ x: rx + c * (bw + gap), y: y0 + r * (bh + gap), w: bw });
    }
    return out;
  }

  function newBook(x, y, w) {
    return { x, y, w, rating: 0, url: null, img: null };
  }

  function setCount(n) {
    n = Math.max(1, Math.min(20, n | 0));
    $('count').value = n;
    while (state.books.length < n) state.books.push(newBook(0, 0, 200));
    state.books.length = n;
    if (state.selected >= n) state.selected = -1;
    // Changing the count re-flows the grid; covers and ratings are kept.
    const layout = defaultLayout(n);
    state.books.forEach((b, i) => { b.x = layout[i].x; b.y = layout[i].y; b.w = layout[i].w; });
    renderAll();
  }

  function arrange() {
    const layout = defaultLayout(state.books.length);
    state.books.forEach((b, i) => { b.x = layout[i].x; b.y = layout[i].y; b.w = layout[i].w; });
    renderStage();
  }

  // ---------- rendering ----------
  function fitStage() {
    const { w, h } = size();
    const ws = $('workspace');
    const scale = Math.min((ws.clientWidth - 40) / w, (ws.clientHeight - 40) / h, 1);
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
    stage.style.transform = 'scale(' + scale + ')';
    stageWrap.style.width = w * scale + 'px';
    stageWrap.style.height = h * scale + 'px';
    stage.dataset.scale = scale;
  }

  // Fraction (0..1) of star number `i` (1-based) that is filled for a rating like 2.75.
  function starFill(rating, i) {
    return Math.max(0, Math.min(1, rating - (i - 1)));
  }

  // Click logic: each click on the star that holds the rating adds 25%; at 100% the next click clears.
  // Clicking any other star makes earlier stars full and puts that star at 25%.
  function nextRating(rating, v) {
    if (rating > v - 1 && rating <= v) return rating >= v ? 0 : rating + 0.25;
    return v - 1 + 0.25;
  }

  // "3", "3.5", "3.25": whole numbers without decimals, trailing zeros trimmed. Empty when unrated.
  function ratingLabel(rating) {
    return rating > 0 ? String(parseFloat(rating.toFixed(2))) : '';
  }
  const NUM_SCALE = 0.7; // number font size relative to the star font size

  function starsText(rating) {
    let html = rating > 0 ? '<div class="num">' + ratingLabel(rating) + '</div>' : '';
    for (let i = 1; i <= 5; i++) {
      const fill = starFill(rating, i);
      html += '<span data-star="' + i + '" style="color:' + STAR_OFF + '">★' +
        (fill > 0 ? '<span class="fill" style="width:' + fill * 100 + '%;color:' + STAR_ON + '">★</span>' : '') +
        '</span>';
    }
    return html;
  }

  function renderStage() {
    fitStage();
    stage.innerHTML = '';
    if (state.bg) {
      const bg = document.createElement('img');
      bg.className = 'bg';
      bg.src = state.bg.url;
      stage.appendChild(bg);
    }
    const header = document.createElement('div');
    header.className = 'header';
    header.style.color = state.textColor;
    header.style.fontSize = HEADER_SIZE + 'px';
    header.style.fontFamily = HEADER_FONT;
    header.style.textShadow = '0 2px 8px rgba(0,0,0,.45)';
    header.textContent = MONTHS[state.month] + ' ' + state.year;
    stage.appendChild(header);

    state.books.forEach((b, i) => {
      const el = document.createElement('div');
      el.className = 'book' + (i === state.selected ? ' selected' : '');
      el.style.left = b.x + 'px';
      el.style.top = b.y + 'px';
      el.style.width = b.w + 'px';
      if (b.url) {
        const im = document.createElement('img');
        im.src = b.url;
        el.appendChild(im);
      } else {
        const ph = document.createElement('div');
        ph.className = 'placeholder';
        ph.textContent = 'Book ' + (i + 1);
        ph.style.fontSize = b.w * 0.12 + 'px';
        el.appendChild(ph);
      }
      const stars = document.createElement('div');
      stars.className = 'stars';
      stars.style.fontSize = b.w * 0.16 + 'px';
      stars.innerHTML = starsText(b.rating);
      el.appendChild(stars);
      const handle = document.createElement('div');
      handle.className = 'handle';
      el.appendChild(handle);

      attachBookEvents(el, b, i, stars, handle);
      stage.appendChild(el);
    });
  }

  function renderBookList() {
    const list = $('bookList');
    list.innerHTML = '';
    state.books.forEach((b, i) => {
      const row = document.createElement('div');
      row.className = 'bookItem';
      const label = document.createElement('span');
      label.textContent = (i + 1) + '.';
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/*';
      input.addEventListener('change', async () => {
        if (!input.files[0]) return;
        await setCover(b, input.files[0]);
      });
      row.append(label, input);
      list.appendChild(row);
    });
  }

  async function setCover(b, file) {
    const { url, img } = await loadImage(file);
    const old = b.url;
    b.url = url; b.img = img;
    if (old) URL.revokeObjectURL(old);
    renderStage();
  }

  let pasteTimer;
  function pasteStatus(msg) {
    const el = $('pasteStatus');
    el.textContent = msg;
    clearTimeout(pasteTimer);
    pasteTimer = setTimeout(() => { el.textContent = ''; }, 5000);
  }

  // Ctrl+V: paste an image from the clipboard into the selected book,
  // otherwise into the first book that has no cover yet.
  document.addEventListener('paste', async (e) => {
    const items = e.clipboardData ? Array.from(e.clipboardData.items) : [];
    const item = items.find((it) => it.kind === 'file' && it.type.startsWith('image/'));
    if (!item) return; // not an image: let normal text pasting work
    e.preventDefault();
    const file = item.getAsFile();
    let i = state.selected;
    if (i < 0 || i >= state.books.length) i = state.books.findIndex((b) => !b.url);
    if (i < 0) {
      pasteStatus('All books have covers. Click a book to select it, then paste to replace its cover.');
      return;
    }
    try {
      await setCover(state.books[i], file);
      pasteStatus('Pasted cover into book ' + (i + 1) + '.');
    } catch (err) {
      pasteStatus('Could not read the pasted image.');
    }
  });

  function renderAll() {
    renderBookList();
    renderStage();
  }

  // ---------- dragging / resizing / rating ----------
  function attachBookEvents(el, b, i, stars, handle) {
    const scale = () => parseFloat(stage.dataset.scale) || 1;

    stars.addEventListener('pointerdown', (e) => e.stopPropagation());
    stars.addEventListener('click', (e) => {
      const s = e.target.closest('[data-star]');
      if (!s) return;
      const v = parseInt(s.dataset.star, 10);
      b.rating = nextRating(b.rating, v);
      renderStage();
    });

    el.addEventListener('pointerdown', (e) => {
      if (e.target === handle) return;
      e.preventDefault();
      state.selected = i;
      el.parentNode.querySelectorAll('.book').forEach((n) => n.classList.remove('selected'));
      el.classList.add('selected');
      el.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, ox = b.x, oy = b.y;
      const move = (ev) => {
        b.x = ox + (ev.clientX - sx) / scale();
        b.y = oy + (ev.clientY - sy) / scale();
        el.style.left = b.x + 'px';
        el.style.top = b.y + 'px';
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up);
    });

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handle.setPointerCapture(e.pointerId);
      const sx = e.clientX, ow = b.w;
      const move = (ev) => {
        b.w = Math.max(60, ow + (ev.clientX - sx) / scale());
        el.style.width = b.w + 'px';
        stars.style.fontSize = b.w * 0.16 + 'px';
        const ph = el.querySelector('.placeholder');
        if (ph) ph.style.fontSize = b.w * 0.12 + 'px';
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
    });
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.target === stage || e.target.classList.contains('bg') || e.target.classList.contains('header')) {
      state.selected = -1;
      stage.querySelectorAll('.book').forEach((n) => n.classList.remove('selected'));
    }
  });

  // ---------- export ----------
  function drawCover(ctx, img, W, H) {
    const s = Math.max(W / img.width, H / img.height);
    const w = img.width * s, h = img.height * s;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }

  function exportPng() {
    const { w: W, h: H } = size();
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#3b3b4f';
    ctx.fillRect(0, 0, W, H);
    if (state.bg) drawCover(ctx, state.bg.img, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = state.textColor;
    ctx.font = '800 ' + HEADER_SIZE + 'px ' + HEADER_FONT;
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    const title = (MONTHS[state.month] + ' ' + state.year).toUpperCase();
    // match the CSS letter-spacing (.06em) by drawing with canvas letterSpacing when available
    if ('letterSpacing' in ctx) ctx.letterSpacing = (HEADER_SIZE * 0.06) + 'px';
    ctx.fillText(title, W / 2, 40);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    state.books.forEach((b) => {
      let imgH;
      if (b.img) {
        imgH = b.w * (b.img.height / b.img.width);
        ctx.drawImage(b.img, b.x, b.y, b.w, imgH);
      } else {
        imgH = b.w * 1.5;
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(b.x, b.y, b.w, imgH);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(b.x, b.y, b.w, imgH);
        ctx.setLineDash([]);
      }
      const fs = b.w * 0.16;
      ctx.font = fs + 'px ' + HEADER_FONT;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      const starW = ctx.measureText('★').width;
      const total = starW * 5 + 2 * 4; // 1px padding each side of a star, as in the preview
      let x = b.x + (b.w - total) / 2;
      const label = ratingLabel(b.rating);
      const numFs = fs * NUM_SCALE;
      const numH = label ? numFs * 1.2 : 0;
      const y = b.y + imgH + numH + (fs * 1.2 - fs) / 2;
      if (label) {
        ctx.font = numFs + 'px ' + HEADER_FONT;
        ctx.textAlign = 'center';
        ctx.fillStyle = STAR_ON;
        ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
        ctx.fillText(label, b.x + b.w / 2, b.y + imgH + (numFs * 1.2 - numFs) / 2);
        ctx.font = fs + 'px ' + HEADER_FONT;
        ctx.textAlign = 'left';
      }
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
      for (let i = 1; i <= 5; i++) {
        ctx.fillStyle = STAR_OFF;
        ctx.fillText('★', x + 1, y);
        const fill = starFill(b.rating, i);
        if (fill > 0) {
          ctx.save();
          ctx.shadowColor = 'transparent';
          ctx.beginPath();
          ctx.rect(x + 1, y - fs, starW * fill, fs * 3);
          ctx.clip();
          ctx.fillStyle = STAR_ON;
          ctx.fillText('★', x + 1, y);
          ctx.restore();
        }
        x += starW + 2;
      }
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    });

    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wrap-up-' + state.year + '-' + String(state.month + 1).padStart(2, '0') + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, 'image/png');
  }

  // ---------- wire up controls ----------
  MONTHS.forEach((m, i) => {
    const o = document.createElement('option');
    o.value = i; o.textContent = m;
    $('month').appendChild(o);
  });
  $('month').value = state.month;
  $('year').value = state.year;

  $('month').addEventListener('change', (e) => { state.month = parseInt(e.target.value, 10); renderStage(); });
  $('year').addEventListener('input', (e) => {
    const y = parseInt(e.target.value, 10);
    if (y >= 1900 && y <= 2100) { state.year = y; renderStage(); }
  });
  $('textColor').addEventListener('input', (e) => { state.textColor = e.target.value; renderStage(); });
  $('count').addEventListener('change', (e) => setCount(parseInt(e.target.value, 10) || 1));
  $('arrange').addEventListener('click', arrange);
  document.querySelectorAll('input[name=orient]').forEach((r) => {
    r.addEventListener('change', () => {
      if (!r.checked) return;
      state.orient = r.value;
      arrange(); // positions depend on the canvas size
    });
  });
  $('bg').addEventListener('change', async (e) => {
    if (!e.target.files[0]) return;
    const loaded = await loadImage(e.target.files[0]);
    if (state.bg) URL.revokeObjectURL(state.bg.url);
    state.bg = loaded;
    renderStage();
  });
  $('clearBg').addEventListener('click', () => {
    if (state.bg) URL.revokeObjectURL(state.bg.url);
    state.bg = null;
    $('bg').value = '';
    renderStage();
  });
  $('export').addEventListener('click', exportPng);
  window.addEventListener('resize', fitStage);

  setCount(parseInt($('count').value, 10));
})();
