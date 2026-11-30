(function () {
  'use strict';

  /* ---------- 작업 표시줄 시계 ---------- */
  var clock = document.querySelector('[data-clock]');
  if (clock && window.Intl) {
    var fmtTime = new Intl.DateTimeFormat('ko-KR', { hour: 'numeric', minute: '2-digit' });
    var fmtDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' });
    var tick = function () {
      var now = new Date();
      clock.textContent = fmtTime.format(now);
      clock.title = fmtDate.format(now);
      clock.setAttribute('datetime', now.toISOString());
    };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------- 시작 메뉴 ---------- */
  var startBtn = document.querySelector('[data-start]');
  var startMenu = document.getElementById('start-menu');
  function setStart(open) {
    if (!startBtn || !startMenu) return;
    startMenu.hidden = !open;
    startBtn.setAttribute('aria-expanded', String(open));
  }
  if (startBtn && startMenu) {
    startBtn.addEventListener('click', function (e) { e.stopPropagation(); setStart(startMenu.hidden); });
    startMenu.addEventListener('click', function (e) { if (e.target.closest('a, button')) setStart(false); });
    document.addEventListener('click', function (e) { if (!startMenu.hidden && !startMenu.contains(e.target)) setStart(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !startMenu.hidden) { setStart(false); startBtn.focus(); }
    });
  }

  /* ---------- 창 관리: 최소화 · 최대화 · 닫기 ---------- */
  var body = document.body;
  var taskBtn = document.querySelector('[data-task]');
  var main = document.getElementById('main');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MIN_FRAMES = [
    { transform: 'none', opacity: 1 },
    { transform: 'translate(-35%, 45vh) scale(.08)', opacity: 0 }
  ];
  function canAnimate() { return !reduceMotion && main && main.animate; }

  function minimize() {
    if (!main || body.classList.contains('is-closed')) return;
    if (taskBtn) taskBtn.setAttribute('aria-pressed', 'false');
    // 애니메이션이 끝난 뒤 숨김 (그 사이 복원했으면 무시)
    var done = function () { if (!taskBtn || taskBtn.getAttribute('aria-pressed') === 'false') body.classList.add('is-minimized'); };
    if (canAnimate()) { main.animate(MIN_FRAMES, { duration: 180, easing: 'ease-in' }); setTimeout(done, 170); }
    else done();
  }
  function restore() {
    var wasHidden = body.classList.contains('is-minimized') || body.classList.contains('is-closed');
    body.classList.remove('is-minimized', 'is-closed');
    if (taskBtn) { taskBtn.hidden = false; taskBtn.setAttribute('aria-pressed', 'true'); }
    if (wasHidden && canAnimate()) main.animate(MIN_FRAMES.slice().reverse(), { duration: 180, easing: 'ease-out' });
  }
  function closeWin() {
    body.classList.remove('is-minimized');
    body.classList.add('is-closed');
    if (taskBtn) { taskBtn.hidden = true; taskBtn.setAttribute('aria-pressed', 'false'); }
  }
  function syncMaxLabels() {
    var on = body.classList.contains('is-maximized');
    document.querySelectorAll('[data-win="max"]').forEach(function (b) { b.setAttribute('aria-label', on ? '이전 크기로' : '최대화'); });
  }
  function toggleMax() {
    var on = body.classList.toggle('is-maximized');
    try { localStorage.setItem('win-max', on ? '1' : '0'); } catch (e) {}
    syncMaxLabels();
  }
  syncMaxLabels();

  if (main) {
    if (taskBtn) taskBtn.addEventListener('click', function () {
      if (taskBtn.getAttribute('aria-pressed') === 'true') minimize(); else restore();
    });
    document.querySelectorAll('.window > .win-bar').forEach(function (bar) {
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-win]');
        if (!b) return;
        var act = b.getAttribute('data-win');
        if (act === 'min') minimize();
        else if (act === 'max') toggleMax();
        else if (act === 'close') closeWin();
      });
      // 제목 표시줄 더블클릭 = 최대화 / 이전 크기로
      bar.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) toggleMax(); });
    });
    // 바탕 화면 아이콘·시작 메뉴에서 지금 페이지를 열면 새로고침 없이 창 복구
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.desktop-icons a, .start-menu a');
      if (!a || a.origin !== location.origin) return;
      var here = a.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '');
      if (here && (body.classList.contains('is-minimized') || body.classList.contains('is-closed'))) {
        e.preventDefault();
        restore();
      }
    });
  }

  /* ---------- 코드 블록: MS-DOS 프롬프트 창 + 복사 버튼 ---------- */
  var DOS_ICON = '<svg width="16" height="16" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true"><rect x="2.5" y="4.5" width="27" height="23" fill="#000" stroke="#c0c0c0"/><rect x="3" y="5" width="26" height="4" fill="#000080"/><path d="M6 14l4 3-4 3" fill="none" stroke="#c0c0c0" stroke-width="2"/><rect x="12" y="19" width="8" height="2" fill="#c0c0c0"/></svg>';
  document.querySelectorAll('.prose div.highlighter-rouge').forEach(function (block) {
    var m = block.className.match(/language-([\w+-]+)/);
    var lang = m && m[1] !== 'plaintext' ? m[1] : '';
    var bar = document.createElement('div');
    bar.className = 'win-bar code-bar';
    bar.innerHTML = '<span class="win-icon">' + DOS_ICON + '</span><span class="win-title"></span><span class="win-controls" aria-hidden="true"><i class="wc-min"></i><i class="wc-max"></i><i class="wc-close"></i></span>';
    bar.querySelector('.win-title').textContent = 'MS-DOS 프롬프트' + (lang ? ' - ' + lang : '');
    if (navigator.clipboard) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = '복사';
      btn.addEventListener('click', function () {
        var code = block.querySelector('pre code') || block.querySelector('pre');
        navigator.clipboard.writeText(code.innerText).then(function () {
          btn.textContent = '복사됨';
          setTimeout(function () { btn.textContent = '복사'; }, 1500);
        });
      });
      bar.insertBefore(btn, bar.querySelector('.win-controls'));
    }
    block.insertBefore(bar, block.firstChild);
  });

  /* ---------- 스크롤: 읽기 진행률 + 맨 위로 ---------- */
  var bar = document.querySelector('.reading-progress span');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();
  document.querySelectorAll('[data-to-top]').forEach(function (b) {
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });

  /* ---------- 검색 ---------- */
  var modal = document.getElementById('search');
  var input = document.getElementById('search-input');
  var list = document.getElementById('search-results');
  var posts = null;
  var active = -1;
  var lastFocus = null;

  function load() {
    if (posts) return Promise.resolve(posts);
    return fetch('/assets/search.json').then(function (r) { return r.json(); }).then(function (d) { posts = d; return d; });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function mark(text, q) {
    var t = esc(text);
    if (!q) return t;
    var re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
    return t.replace(re, '<mark>$1</mark>');
  }
  function render(q) {
    q = q.trim();
    active = -1;
    if (!q) { list.innerHTML = ''; return; }
    var lq = q.toLowerCase();
    var hits = posts.filter(function (p) {
      return (p.title + ' ' + p.tags + ' ' + p.category + ' ' + p.excerpt).toLowerCase().indexOf(lq) !== -1;
    }).slice(0, 10);
    if (!hits.length) { list.innerHTML = '<li class="search-empty">검색 결과가 없습니다</li>'; return; }
    list.innerHTML = hits.map(function (p) {
      return '<li><a href="' + esc(p.url) + '"><strong>' + mark(p.title, q) + '</strong><span>' +
        esc(p.date) + (p.tags ? ' · ' + mark(p.tags, q) : '') + '</span></a></li>';
    }).join('');
  }
  function setActive(i) {
    var items = list.querySelectorAll('a');
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach(function (a, k) { a.classList.toggle('active', k === active); });
    items[active].scrollIntoView({ block: 'nearest' });
  }
  function open() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    input.focus();
    load().then(function () { render(input.value); });
  }
  function close() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  if (modal) {
    document.querySelectorAll('[data-search-open]').forEach(function (b) { b.addEventListener('click', open); });
    modal.querySelectorAll('[data-search-close]').forEach(function (b) { b.addEventListener('click', close); });
    input.addEventListener('input', function () { if (posts) render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); list.querySelectorAll('a')[active].click(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) { close(); return; }
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
      if (!typing && modal.hidden && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {
        e.preventDefault();
        open();
      }
    });
  }
})();
