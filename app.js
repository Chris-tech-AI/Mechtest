/* ============================================================
   渲染与交互
   文案：静态部分见 i18n.js，模块数据里的英文字段见 data.js
   ============================================================ */
(function () {
  'use strict';

  var $         = function (s) { return document.querySelector(s); };
  var qEl       = $('#q');
  var chipsEl   = $('#chips');
  var groupsEl  = $('#groups');
  var emptyEl   = $('#empty');
  var toastEl   = $('#toast');
  var I         = window.I18N;

  var GROUP_NAME = {}, GROUP_NAME_EN = {};
  GROUPS.forEach(function (g) {
    GROUP_NAME[g.key]    = g.name;
    GROUP_NAME_EN[g.key] = g.nameEn || g.name;
  });

  /* 全局序号，跨分类连续编号 01…18（按索引，不随语言变化） */
  var CODE = ITEMS.map(function (it, i) { return ('0' + (i + 1)).slice(-2); });

  var state = { group: 'all', kw: '' };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function isEn()      { return I.current === 'en'; }
  function itemName(it){ return isEn() ? it.en : it.name; }
  function itemDesc(it){ return isEn() ? (it.descEn || it.desc) : it.desc; }
  /* 英文模式下副标题显示所属分类，避免与主标题重复 */
  function itemSub(it) { return isEn() ? GROUP_NAME_EN[it.group] : it.en; }
  function groupName(g){ return isEn() ? (g.nameEn || g.name) : g.name; }

  /* ---------------- 分类筛选条 ---------------- */
  function renderChips() {
    var html = '<button class="chip' + (state.group === 'all' ? ' is-on' : '') +
               '" data-g="all">' + esc(I.t('chipAll')) + '<b>' + ITEMS.length + '</b></button>';
    GROUPS.forEach(function (g) {
      var n = ITEMS.filter(function (it) { return it.group === g.key; }).length;
      html += '<button class="chip' + (state.group === g.key ? ' is-on' : '') +
              '" data-g="' + g.key + '">' + esc(groupName(g)) + '<b>' + n + '</b></button>';
    });
    chipsEl.innerHTML = html;
  }

  chipsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.chip');
    if (!btn) return;
    state.group = btn.dataset.g;
    Array.prototype.forEach.call(chipsEl.children, function (c) {
      c.classList.toggle('is-on', c === btn);
    });
    render();
  });

  /* ---------------- 卡片 ---------------- */
  function cardHTML(it, i) {
    var isSoon = !it.url;
    var nm = itemName(it);
    var svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
              'stroke-linecap="round" stroke-linejoin="round">' + (ICONS[it.icon] || '') + '</svg>';

    return '' +
      '<a class="card' + (isSoon ? ' is-soon' : '') + '" href="' + (it.url || '#') + '"' +
        (isSoon ? '' : ' target="_blank" rel="noopener"') +
        ' data-name="' + esc(nm) + '" data-url="' + esc(it.url || '') + '">' +
        '<div class="card__head">' +
          '<span class="ic">' + svg + '</span>' +
          '<span class="card__code">' + CODE[i] + '</span>' +
        '</div>' +
        '<h3 class="card__name">' + esc(nm) + '</h3>' +
        '<div class="card__en">' + esc(itemSub(it)) + '</div>' +
        '<p class="card__desc">' + esc(itemDesc(it)) + '</p>' +
        '<div class="card__foot">' +
          '<span class="st">' + esc(I.t(isSoon ? 'statusSoon' : 'statusLive')) + '</span>' +
          '<span class="arw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
          'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M5 12h13M13.5 6.8 19 12l-5.5 5.2"/></svg></span>' +
        '</div>' +
      '</a>';
  }

  /* ---------------- 匹配（中英双语都可搜） ---------------- */
  function match(it) {
    if (state.group !== 'all' && it.group !== state.group) return false;
    if (!state.kw) return true;
    var hay = (it.name + ' ' + it.en + ' ' + it.desc + ' ' + (it.descEn || '') + ' ' +
               GROUP_NAME[it.group] + ' ' + GROUP_NAME_EN[it.group]).toLowerCase();
    return hay.indexOf(state.kw) > -1;
  }

  /* ---------------- 主渲染 ---------------- */
  function render() {
    var html = '';
    var shown = 0;

    GROUPS.forEach(function (g) {
      if (state.group !== 'all' && state.group !== g.key) return;
      var list = ITEMS.filter(function (it) { return it.group === g.key && match(it); });
      if (!list.length) return;
      shown += list.length;

      html += '<section class="group">' +
        '<h2 class="sec__title"><span class="sec__sq"></span>' + esc(groupName(g)) +
        ' <em>' + esc(g.en) + '</em><i>' + list.length + esc(I.t('moduleUnit')) + '</i></h2>' +
        '<div class="grid">' + list.map(cardHTML).join('') + '</div>' +
      '</section>';
    });

    groupsEl.innerHTML = html;
    emptyEl.hidden = shown > 0;
  }

  /* ---------------- 搜索 ---------------- */
  var timer;
  qEl.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      state.kw = qEl.value.trim().toLowerCase();
      render();
    }, 110);
  });

  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) {
      e.preventDefault();
      qEl.focus();
      qEl.select();
    } else if (e.key === 'Escape' && typing) {
      qEl.value = '';
      state.kw = '';
      render();
      qEl.blur();
    }
  });

  /* ---------------- 点击模块 ---------------- */
  var toastTimer;
  function toast(msg) {
    toastEl.innerHTML = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  groupsEl.addEventListener('click', function (e) {
    var card = e.target.closest('.card');
    if (!card) return;
    /* 已接入的模块：放行原生跳转（target=_blank 新标签打开） */
    if (card.dataset.url) return;
    /* 未接入的模块：拦住跳转并提示 */
    e.preventDefault();
    toast(I.fmt('toastSoon', esc(card.dataset.name)));
  });

  /* ---------------- 导航滚动高亮 ---------------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__a'));
  var targets  = navLinks.map(function (a) { return $(a.getAttribute('href')); });
  window.addEventListener('scroll', function () {
    var y = window.scrollY + 120, idx = 0;
    targets.forEach(function (t, i) { if (t && t.offsetTop <= y) idx = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('is-on', i === idx); });
  }, { passive: true });

  /* ---------------- 顶栏 / 页脚 ---------------- */
  function updateVersion() {
    var liveN = ITEMS.filter(function (it) { return !!it.url; }).length;
    $('#tagLine').textContent = I.fmt('tagOnline', VERSION, liveN, ITEMS.length);
    $('#footVer').textContent = VERSION;
  }

  /* ---------------- 语言切换 ---------------- */
  document.addEventListener('langchange', function () {
    updateVersion();
    renderChips();
    render();
  });

  /* ---------------- 启动 ---------------- */
  updateVersion();
  renderChips();
  render();
})();
