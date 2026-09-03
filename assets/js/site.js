/* ==========================================================================
   林彥廷｜AI實驗室 · v4｜行為層
   原生 JS，無框架、無建置。每個功能各自 try/catch，一個壞掉不拖垮其他。
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;

  /* 這支檔案真的跑起來了，取消 index.html 的「拆掉 .js」保險絲 */
  if (window.__jsFallback) { clearTimeout(window.__jsFallback); window.__jsFallback = null; }

  var S = window.SITE || {};
  var $  = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  function safe(name, fn) {
    try { fn(); } catch (err) { if (window.console) console.warn('[site] ' + name + ' 略過：', err); }
  }
  function dig(path) {
    return path.split('.').reduce(function (o, k) { return (o && o[k] !== undefined) ? o[k] : undefined; }, S);
  }
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function isHttps(v) { return typeof v === 'string' && /^https:\/\//.test(v); }

  /* 捲動幫浦：每幀要跑的檢查清單。
     內容能不能出現、影片會不會載，一律走這條路，不押在 IntersectionObserver 上
     （IO 在不同瀏覽器與 iframe 情境下的派送時機並不可靠）。
     每個 callback 各自 try/catch，一個壞掉不影響其他。 */
  var onFrame = [];
  function everyFrame(fn) { onFrame.push(fn); }
  (function () {
    var ticking = false;
    function run() {
      ticking = false;
      for (var i = 0; i < onFrame.length; i++) {
        try { onFrame[i](); } catch (err) { if (window.console) console.warn('[frame]', err); }
      }
    }
    /* rAF 平常負責節流，但它綁在繪製生命週期上、可能被節流甚至餓死
       （背景分頁、部分無頭環境）。多掛一條 setTimeout 保底，
       確保「內容揭露」與「影片載入」這種不能不做的事一定會跑到。 */
    function tick() {
      if (ticking) return;
      ticking = true;
      var done = false;
      var go = function () { if (done) return; done = true; run(); };
      if (window.requestAnimationFrame) requestAnimationFrame(go);
      setTimeout(go, 120);
    }
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick, { passive: true });
    window.addEventListener('orientationchange', tick);
    window.addEventListener('load', tick);
    setTimeout(tick, 300);
    setTimeout(tick, 1200);
  })();

  /* ────────────────────────── 1. 內容綁定 ────────────────────────── */
  safe('text', function () {
    $$('[data-c]').forEach(function (n) {
      var v = dig(n.getAttribute('data-c'));
      if (typeof v === 'string' && v) n.textContent = v;
    });
  });

  safe('labels', function () {
    [['#about-label','about.label'],
     ['#themes-label','themesLabel'],
     ['#exps-label','experimentsLabel'],
     ['#follow-label','followLabel']].forEach(function (p) {
      var n = $(p[0]), v = dig(p[1]);
      if (n && v) n.textContent = v;
    });
  });

  safe('about', function () {
    var box = $('[data-c-about]'), lines = dig('about.lines');
    if (!box || !lines) return;
    box.innerHTML = '';
    lines.forEach(function (t, i) {
      var p = el('p', null, t);
      p.setAttribute('data-io', ''); p.setAttribute('data-io-d', '');
      p.style.setProperty('--d', 110 * i);
      box.appendChild(p);
    });
  });

  /* ────────────────── 2. Hero 垂直輪播 ──────────────────
     播放條件單一來源：inView && 分頁可見。
     推換 timer 與「跳回第一句」timer 都保存起來，停的時候一起清，
     避免離開再快速進入時舊 callback 把新一輪打回第 0 句。          */
  safe('promise', function () {
    var box = $('[data-promise]');
    var data = dig('heroPromise');
    if (!box || !data || !data.phrases || !data.phrases.length) return;

    var prefix = $('[data-promise-prefix]', box);
    var srLine = $('[data-promise-sr]', box);
    var stack  = $('[data-promise-stack]', box);
    if (prefix && data.prefix) prefix.textContent = data.prefix;
    if (!stack) return;

    var phrases = data.phrases;
    /* 螢幕閱讀器讀這一份完整靜態文字；動畫層由 HTML 的 aria-hidden 隱藏 */
    if (srLine) srLine.textContent = (data.prefix || '') + phrases.join('、');

    stack.innerHTML = '';
    phrases.concat([phrases[0]]).forEach(function (t) {   // 末尾補第一句副本，循環不倒帶
      stack.appendChild(el('span', 'promise__item', t));
    });

    var HOLD = 3600, WRAP = 820;
    var i = 0, inView = false, tickTimer = null, wrapTimer = null;

    function show(n, instant) {
      if (instant) stack.classList.add('is-instant');
      stack.style.setProperty('--i', n);
      if (instant) { void stack.offsetHeight; stack.classList.remove('is-instant'); }
    }
    function clearTimers() {
      if (tickTimer) { clearTimeout(tickTimer); tickTimer = null; }
      if (wrapTimer) { clearTimeout(wrapTimer); wrapTimer = null; }
    }
    function schedule(ms) { tickTimer = setTimeout(step, ms == null ? HOLD : ms); }
    function step() {
      tickTimer = null;
      i += 1; show(i, false);
      if (i >= phrases.length) {
        wrapTimer = setTimeout(function () {
          wrapTimer = null;
          i = 0; show(0, true);
          schedule(HOLD - WRAP);        // 讓第一句的總停留時間與其他句一致
        }, WRAP);
      } else {
        schedule();
      }
    }
    function sync() {
      if (inView && !doc.hidden) {
        if (!tickTimer && !wrapTimer) schedule();
      } else {
        clearTimers();
        i = 0; show(0, true);
      }
    }

    show(0, true);
    doc.addEventListener('visibilitychange', sync);

    everyFrame(function () {
      var vh = window.innerHeight || doc.documentElement.clientHeight;
      var r = box.getBoundingClientRect();
      var now = r.top < vh * 0.9 && r.bottom > vh * 0.1;
      if (now !== inView) { inView = now; sync(); }
    });
    inView = true; sync();   // Hero 一開始就在畫面上
  });

  /* ────────────────── 3. 三座工作站 ────────────────── */
  var DOCS_SVG =
    '<svg viewBox="0 0 320 200" fill="none" aria-hidden="true">' +
      '<g stroke="#F2E7DA" stroke-width="1.3" opacity=".38">' +
        '<rect x="20" y="44" width="52" height="34" rx="3" transform="rotate(-7 46 61)"/>' +
        '<rect x="26" y="88" width="52" height="34" rx="3" transform="rotate(5 52 105)"/>' +
        '<rect x="18" y="132" width="52" height="34" rx="3" transform="rotate(-3 44 149)"/>' +
      '</g>' +
      '<path d="M92 104 H132" stroke="#FFC06A" stroke-width="1.4" stroke-dasharray="4 5"/>' +
      '<path d="M128 99 l7 5 -7 5" stroke="#FFC06A" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g stroke="#FFC06A" stroke-width="1.4">' +
        '<rect x="150" y="50" width="150" height="34" rx="5"/>' +
        '<rect x="150" y="94" width="150" height="34" rx="5"/>' +
        '<rect x="150" y="138" width="150" height="34" rx="5"/>' +
      '</g>' +
      '<g stroke="#E8963C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M164 66 l5 5 9 -10"/><path d="M164 110 l5 5 9 -10"/>' +
      '</g>' +
      '<g stroke="#F2E7DA" stroke-width="2" stroke-linecap="round" opacity=".5">' +
        '<path d="M190 67 H272"/><path d="M190 111 H256"/><path d="M190 155 H264"/>' +
      '</g>' +
      '<circle cx="171" cy="155" r="5" stroke="#E8963C" stroke-width="2"/>' +
    '</svg>';

  safe('stations', function () {
    var box = $('[data-c-themes]');
    if (!box || !S.themes) return;
    box.innerHTML = '';

    S.themes.forEach(function (t, idx) {
      var li = el('li', 'station');
      li.setAttribute('data-io', ''); li.setAttribute('data-io-d', '');
      li.style.setProperty('--d', 120 * idx);

      var body = el('div', 'station__body');
      var eb = el('p', 'station__eyebrow');
      eb.appendChild(el('span', 'station__no', t.index || ''));
      if (t.eyebrow) eb.appendChild(el('span', null, t.eyebrow));
      body.appendChild(eb);
      body.appendChild(el('h3', 'station__title', t.title));   // 區段標題是 h2，這裡是 h3
      body.appendChild(el('p', 'station__desc', t.description));

      if (t.details && t.details.length) {
        var chips = el('ul', 'station__chips');
        t.details.forEach(function (d) { chips.appendChild(el('li', null, d)); });
        body.appendChild(chips);
      }
      if (t.action && t.action.label) {
        var href = t.action.href;
        var ok = href && (isHttps(href) || /^[\w./-]+\.html$/.test(href));
        if (ok) {
          var a = el('a', 'station__action', t.action.label);
          a.href = href;
          a.appendChild(el('i', null, '→'));
          body.appendChild(a);
        }
      }
      li.appendChild(body);

      var fig = el('figure', 'station__media');
      var frame = el('div', 'station__frame');
      var m = t.media;

      if (m && m.type === 'video' && m.src) {
        frame.className += ' station__frame--video';
        var v = doc.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.preload = 'none';
        v.width = m.width || 720; v.height = m.height || 1280;
        if (m.poster) v.poster = m.poster;
        v.setAttribute('aria-label', m.caption || t.title);
        v.dataset.lazySrc = m.src;
        frame.appendChild(v);
        frame.appendChild(el('span', 'station__playhint', '自動播放 · 無聲'));
      } else if (m && m.type === 'image' && m.src) {
        var img = doc.createElement('img');
        img.src = m.src; img.alt = m.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
        if (m.width) img.width = m.width;
        if (m.height) img.height = m.height;
        frame.appendChild(img);
      } else {
        frame.innerHTML = DOCS_SVG;
      }
      fig.appendChild(frame);
      if (m && m.caption) fig.appendChild(el('figcaption', 'station__cap', m.caption));
      li.appendChild(fig);

      box.appendChild(li);
    });
  });

  /* 影片：載入與播放分開兩個門檻。
     - 距離視窗 400px 就先抓檔（慢速網路不會等到看見才開始下載）
     - 真的看得見才播，離開就暫停
     - 瀏覽器拒絕自動播放時，改成可以手動點的播放器，不留下騙人的「自動播放」字樣 */
  safe('lazyVideo', function () {
    var vids = $$('video[data-lazy-src]');
    if (!vids.length) return;

    function hintOf(v) { return v.parentNode ? v.parentNode.querySelector('.station__playhint') : null; }

    function toManual(v) {
      if (v.controls) return;
      v.controls = true;
      var h = hintOf(v);
      if (h) h.textContent = '點一下播放';
    }
    function load(v) {
      if (v.src) return;
      v.addEventListener('error', function () {
        // 影片掛了就換成 poster 靜態圖，並移除播放提示，不留空框
        var f = v.parentNode; if (!f) return;
        var h = hintOf(v); if (h) f.removeChild(h);
        if (v.poster) {
          var i = doc.createElement('img');
          i.src = v.poster; i.alt = v.getAttribute('aria-label') || '';
          i.width = v.width; i.height = v.height;
          f.replaceChild(i, v);
        } else { f.removeChild(v); }
      }, { once: true });
      v.src = v.dataset.lazySrc;
    }
    function tryPlay(v) {
      load(v);
      var p = v.play();
      if (p && typeof p.catch === 'function') p.catch(function () { toManual(v); });
    }

    /* 用幾何位置判斷，跟著捲動每幀檢查一次：
       距離視窗 400px 以內先抓檔，真的看得見才播，離開就暫停。
       不依賴 IntersectionObserver，任何瀏覽器都一樣的行為。 */
    function check() {
      var vh = window.innerHeight || doc.documentElement.clientHeight;
      vids.forEach(function (v) {
        if (!v.isConnected) return;
        var r = v.getBoundingClientRect();
        if (r.height === 0 && r.width === 0) return;
        if (r.top < vh + 400 && r.bottom > -400) load(v);

        var visible = r.top < vh * 0.85 && r.bottom > vh * 0.15;
        v.dataset.inView = visible ? '1' : '';
        if (visible && !doc.hidden) { if (!v.controls && v.paused) tryPlay(v); }
        else if (!v.paused) { v.pause(); }
      });
    }
    everyFrame(check);
    check();

    // 分頁切走會被瀏覽器暫停，切回來 IO 不一定重新觸發，這裡自己接回去
    doc.addEventListener('visibilitychange', function () {
      vids.forEach(function (v) {
        if (doc.hidden) { if (!v.paused) v.pause(); }
        else if (v.dataset.inView && !v.controls) tryPlay(v);
      });
    });
  });

  /* ────────── 4. 精選實驗：0 篇整區不渲染；1 篇單卡；2 篇以上卡片列 ────────── */
  var COVERS = {
    frames: '<svg viewBox="0 0 320 180" fill="none" aria-hidden="true">' +
      '<g stroke="#E8963C" stroke-width="1.4" opacity=".9"><rect x="26" y="48" width="46" height="32" rx="3"/><rect x="26" y="86" width="46" height="32" rx="3"/><rect x="26" y="124" width="46" height="32" rx="3"/></g>' +
      '<g fill="#E8963C" opacity=".5"><rect x="15" y="54" width="5" height="5" rx="1"/><rect x="15" y="69" width="5" height="5" rx="1"/><rect x="15" y="92" width="5" height="5" rx="1"/><rect x="15" y="107" width="5" height="5" rx="1"/><rect x="15" y="130" width="5" height="5" rx="1"/><rect x="15" y="145" width="5" height="5" rx="1"/></g>' +
      '<path d="M86 102 H130" stroke="#FFC06A" stroke-width="1.4" stroke-dasharray="4 5"/><path d="M126 97 l7 5 -7 5" stroke="#FFC06A" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="146" y="52" width="150" height="104" rx="5" stroke="#FFC06A" stroke-width="1.4" opacity=".85"/>' +
      '<g stroke="#F2E7DA" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M164 74 H262"/><path d="M164 94 H278"/><path d="M164 114 H240"/><path d="M164 134 H268"/></g>' +
      '<circle cx="284" cy="66" r="3" fill="#E8963C"/></svg>',
    chart: '<svg viewBox="0 0 320 180" fill="none" aria-hidden="true">' +
      '<path d="M22 52 h104 a6 6 0 0 1 6 6 v40 a6 6 0 0 1 -6 6 h-82 l-14 15 v-15 h-8 a6 6 0 0 1 -6 -6 v-40 a6 6 0 0 1 6 -6 z" stroke="#E8963C" stroke-width="1.4"/>' +
      '<g stroke="#F2E7DA" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M38 72 H112"/><path d="M38 89 H92"/></g>' +
      '<path d="M146 100 H180" stroke="#FFC06A" stroke-width="1.4" stroke-dasharray="4 5"/><path d="M176 95 l7 5 -7 5" stroke="#FFC06A" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g stroke="#FFC06A" stroke-width="1.4" opacity=".9"><path d="M198 156 H302"/><rect x="206" y="120" width="16" height="36" rx="2" fill="rgba(232,150,60,.22)"/><rect x="232" y="98" width="16" height="58" rx="2" fill="rgba(232,150,60,.32)"/><rect x="258" y="110" width="16" height="46" rx="2" fill="rgba(232,150,60,.26)"/><rect x="284" y="76" width="16" height="80" rx="2" fill="rgba(232,150,60,.44)"/></g></svg>',
    verify: '<svg viewBox="0 0 320 180" fill="none" aria-hidden="true">' +
      '<g opacity=".38"><rect x="22" y="52" width="94" height="24" rx="12" stroke="#F2E7DA" stroke-width="1.3"/><rect x="22" y="128" width="94" height="24" rx="12" stroke="#F2E7DA" stroke-width="1.3"/></g>' +
      '<rect x="22" y="90" width="94" height="24" rx="12" stroke="#FFC06A" stroke-width="1.5" fill="rgba(232,150,60,.12)"/>' +
      '<path d="M126 102 H164" stroke="#FFC06A" stroke-width="1.4" stroke-dasharray="4 5"/><path d="M160 97 l7 5 -7 5" stroke="#FFC06A" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="212" cy="102" r="28" stroke="#FFC06A" stroke-width="1.6" fill="rgba(232,150,60,.10)"/>' +
      '<path d="M199 102 l9 9 18 -20" stroke="#FFC06A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g stroke="#E8963C" stroke-width="1.4" opacity=".85"><path d="M248 102 H272"/><rect x="272" y="84" width="30" height="36" rx="4"/><path d="M280 94 h14 M280 102 h14 M280 110 h9"/></g></svg>'
  };

  safe('experiments', function () {
    var section = $('[data-exps-section]');
    var box = $('[data-c-exps]');
    var list = (S.experiments || []).filter(function (x) { return x && isHttps(x.href); });

    if (!section || !box || !list.length) {
      if (section) { section.hidden = true; section.setAttribute('aria-hidden', 'true'); }
      return;
    }
    section.hidden = false;
    section.removeAttribute('aria-hidden');
    box.setAttribute('data-count', String(list.length));
    box.innerHTML = '';

    list.forEach(function (x, i) {
      var card = doc.createElement('a');
      card.className = 'card';
      card.href = x.href; card.target = '_blank'; card.rel = 'noopener noreferrer';
      card.setAttribute('data-io', ''); card.setAttribute('data-io-d', '');
      card.style.setProperty('--d', 120 * i);

      var cover = el('div', 'card__cover');
      cover.innerHTML = COVERS[x.cover] || COVERS.frames;
      var meta = el('div', 'card__meta');
      meta.appendChild(el('span', 'card__kind', x.kind || ''));
      meta.appendChild(el('span', null, x.date || ''));
      cover.appendChild(meta);
      card.appendChild(cover);

      var b = el('div', 'card__b');
      b.appendChild(el('h3', 'card__title', x.title));
      b.appendChild(el('p', 'card__finding', x.finding));
      var go = el('span', 'card__go', S.experimentCta || '查看完整紀錄');
      go.appendChild(el('i', null, '→'));
      b.appendChild(go);
      card.appendChild(b);
      box.appendChild(card);
    });
  });

  /* ────────────────── 5. 社群 ────────────────── */
  safe('socials', function () {
    var box = $('[data-c-socials]');
    if (!box || !S.socials) return;
    box.innerHTML = '';
    var blocked = 0;

    S.socials.forEach(function (s, i) {
      var wrap = el('div', 'follow__item');
      wrap.setAttribute('data-io', ''); wrap.setAttribute('data-io-d', '');
      wrap.style.setProperty('--d', 110 * i);

      var ok = isHttps(s.href);
      var a = doc.createElement(ok ? 'a' : 'span');
      a.className = 'btn ' + (s.primary ? 'btn--primary' : 'btn--ghost');
      if (ok) { a.href = s.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      else { a.setAttribute('aria-disabled', 'true'); blocked++; }
      if (s.primary) a.setAttribute('data-primary-cta', 'true');

      if (s.key === 'instagram') {
        var ico = el('span', 'btn__ico'); ico.setAttribute('aria-hidden', 'true');
        ico.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">' +
          '<rect x="3" y="3" width="18" height="18" rx="5.4"/><circle cx="12" cy="12" r="4.1"/>' +
          '<circle cx="17.4" cy="6.6" r="1.2" fill="currentColor" stroke="none"/></svg>';
        a.appendChild(ico);
      }
      a.appendChild(el('span', 'btn__label', ok ? ('前往 ' + s.label) : (s.label + '（網址未填）')));
      if (s.primary && ok) { var sh = el('span', 'btn__shine'); sh.setAttribute('aria-hidden', 'true'); a.appendChild(sh); }

      wrap.appendChild(a);
      if (s.handle) wrap.appendChild(el('span', 'follow__handle', s.handle));
      box.appendChild(wrap);
    });

    if (blocked) {
      box.appendChild(el('p', 'follow__blocked',
        '⚠ 有 ' + blocked + ' 個連結還沒有精確網址，依規格不放假連結，也不得公開部署。'));
    }
  });

  safe('heroCta', function () {
    var box = $('[data-hero-cta]');
    if (!box || !S.socials) return;
    var ig = S.socials.filter(function (s) { return s.primary; })[0];
    var a = $('a', box);
    if (!ig || !a) return;
    if (isHttps(ig.href)) {
      a.href = ig.href;
      a.setAttribute('data-primary-cta', 'true');
      $('.btn__label', a).textContent = '前往 ' + ig.label;
    } else {
      var span = doc.createElement('span');
      span.className = 'btn btn--primary';
      span.setAttribute('aria-disabled', 'true');
      span.textContent = ig.label + '（網址未填）';
      box.replaceChild(span, a);
    }
  });

  /* ────────────────── 6. 進場、捲動、揭露 ────────────────── */
  safe('stagger', function () {
    $$('[data-reveal]').forEach(function (n) { n.style.setProperty('--i', n.getAttribute('data-reveal') || 0); });
  });

  safe('ready', function () {
    var img = $('[data-portrait]'), fired = false;
    var go = function () { if (fired) return; fired = true; doc.documentElement.classList.add('is-ready'); };
    if (!img || img.complete) go();
    else {
      img.addEventListener('load', go, { once: true });
      img.addEventListener('error', go, { once: true });
    }
    setTimeout(go, 1200);
  });

  safe('scroll', function () {
    var bar = $('[data-progress]'), stage = $('.hero__stage'), copy = $('.hero__copy'), hero = $('#hero');
    var heroSettled = false;

    function frame() {
      var y = window.pageYOffset || doc.documentElement.scrollTop || 0;

      if (bar) {
        var max = doc.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
      }
      if (!hero) return;

      var h = hero.offsetHeight || 1;
      // Hero 已經完全捲出畫面：只寫一次終態就停手，不再每幀寫樣式
      if (y >= h) {
        if (!heroSettled) {
          heroSettled = true;
          if (stage) stage.style.transform = 'translate3d(0,14%,0)';
          if (copy) copy.style.opacity = '0';
        }
        return;
      }
      heroSettled = false;
      var t = y / h;
      if (stage) stage.style.transform = 'translate3d(0,' + (t * 14) + '%,0)';
      if (copy) copy.style.opacity = String(Math.max(0, 1 - t * 1.45));
    }
    everyFrame(frame);
    frame();
  });

  /* 揭露：同樣用幾何位置＋捲動事件，不押在 IntersectionObserver 上。
     內容看不看得到是底線，不能因為某個瀏覽器的 IO 行為差異就整段留在 opacity:0。 */
  safe('reveal', function () {
    var pending = $$('[data-io]');
    if (!pending.length) return;

    function check() {
      if (!pending.length) return;
      var vh = window.innerHeight || doc.documentElement.clientHeight;
      var rest = [];
      pending.forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (r.top < vh * 0.86 && r.bottom > 0) n.classList.add('is-in');
        else rest.push(n);
      });
      pending = rest;
    }
    everyFrame(check);
    check();
  });

  /* ────────────────── 7. 空氣塵埃 ────────────────── */
  safe('motes', function () {
    var cv = $('[data-motes]');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, dots = [], raf = null, visible = true;

    function spawn(anywhere) {
      var z = 0.35 + Math.random() * 0.65;
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 8,
               r: (0.5 + Math.random() * 1.5) * z, v: (0.10 + Math.random() * 0.30) * z,
               a: (0.14 + Math.random() * 0.45) * z, p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 0.9 };
    }
    function size() {
      var r = cv.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(18, Math.min(52, Math.round(W * H / 17000)));
      dots = []; for (var i = 0; i < n; i++) dots.push(spawn(true));
    }
    function tick() {
      raf = null;
      if (!visible || doc.hidden) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.y -= d.v; d.p += 0.008 * d.s;
        var x = d.x + Math.sin(d.p) * 9 * d.s;
        if (d.y < -8) dots[i] = spawn(false);
        ctx.beginPath(); ctx.arc(x, d.y, d.r, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,201,138,' + d.a.toFixed(3) + ')'; ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    function start() { if (!raf) raf = requestAnimationFrame(tick); }

    size(); start();
    window.addEventListener('resize', function () { size(); start(); }, { passive: true });
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) start(); });
    // Hero 捲出畫面就停掉粒子迴圈，省電
    everyFrame(function () {
      var r = cv.getBoundingClientRect();
      var now = r.bottom > 0 && r.top < (window.innerHeight || doc.documentElement.clientHeight);
      if (now !== visible) { visible = now; if (visible) start(); }
    });
  });

  /* ────────────────── 8. 發布前自我檢查（只在主控台） ────────────────── */
  safe('audit', function () {
    if (!window.console) return;
    var p = [];
    var primaries = (S.socials || []).filter(function (s) { return s.primary; });
    if (primaries.length !== 1) p.push('主要 CTA 必須剛好一個目的地，目前 ' + primaries.length + ' 個');

    // 頁面上可以有多顆主按鈕，但必須全部指向同一個網址
    var targets = {};
    $$('[data-primary-cta]').forEach(function (n) { targets[n.getAttribute('href') || '(未啟用)'] = 1; });
    var keys = Object.keys(targets);
    if (keys.length > 1) p.push('主按鈕指向了 ' + keys.length + ' 個不同網址：' + keys.join(' / '));

    (S.socials || []).forEach(function (s) {
      if (s.href == null) p.push('社群連結未填：' + s.label + '（阻擋部署）');
      else if (!isHttps(s.href)) p.push('社群連結非 https：' + s.label);
    });
    if ((S.themes || []).length !== 3) p.push('實驗方向應為 3 個，目前 ' + (S.themes || []).length);
    (S.experiments || []).forEach(function (x) {
      if (!isHttps(x.href)) p.push('實驗連結未填或非 https：' + x.title);
    });
    $$('a[href="#"]').forEach(function () { p.push('頁面出現假的 # 連結'); });

    var n = (S.experiments || []).length;
    console.log('%c[精選實驗] 目前 ' + n + ' 篇 → ' + (n === 0 ? '整區隱藏（方案 A）' : n === 1 ? '單張卡' : '卡片列'), 'color:#8A7B6D');
    if (p.length) {
      console.warn('%c[發布前檢查] 有 ' + p.length + ' 項待處理', 'color:#E8963C;font-weight:700');
      p.forEach(function (x) { console.warn('  · ' + x); });
    } else {
      console.log('%c[發布前檢查] 全數通過', 'color:#3FB984;font-weight:700');
    }
  });

})();
