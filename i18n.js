/* ============================================================
   语言层 —— 中文 / English
   静态文案放这里；模块数据里的英文字段在 data.js（唯一维护点）。
   切换后派发 langchange 事件，app.js 收到后重渲染动态内容。
   ============================================================ */
window.I18N = (function () {
  'use strict';

  var KEY = 'hub-lang';

  var DICT = {
    zh: {
      docTitle:   '工程参考工具库 · Engineering Reference Hub',
      metaDesc:   '机械设计 / 电气设计 / 工程设计的在线参考工具集：公差配合、轴承规格、单位换算等查表与计算模块，离线可用。',
      ogTitle:    '工程参考工具库 · Engineering Reference Hub',
      ogDesc:     '把标准、公式、规格与经验值收在一处，按模块进入对应的参考工具。',
      brandName:  '工程参考工具库',
      brandSub:   'ENGINEERING REFERENCE HUB',
      navHome:    '首页',
      navModules: '模块总览',
      navAbout:   '关于',
      heroTitle:  '设计选型，先查这里',
      heroSub:    '把标准、公式、规格与经验值收在一处。按模块进入对应参考工具，减少翻手册与重复计算的时间。',
      searchPh:   '搜索模块，例如：公差、齿轮、单位换算……',
      empty:      '没有匹配的模块，换个关键词试试。',
      chipAll:    '全部',
      statusLive: '已上线 · 打开',
      statusSoon: '待接入',
      moduleUnit: ' 个模块',
      aboutTitle: '关于本站',
      aboutEm:    'ABOUT',
      aboutP:     '这是一个面向机械设计、电气设计与工程设计的在线参考工具集。所有模块按类别归档，目标是让查表、算参数、选型号这类高频动作都能在一个入口内完成。',
      footText:   '工程参考工具库 &nbsp;·&nbsp; ENGINEERING REFERENCE HUB',
      noscript:   '本站的模块列表由 JavaScript 渲染，当前浏览器禁用了 JavaScript。请在浏览器设置中开启后重新打开本页。',
      toastSoon:  '「<b>%s</b>」页面尚未接入 · 敬请期待',
      tagOnline:  '%s · 已接入 %s / %s',
      langLabel:  '语言选择'
    },
    en: {
      docTitle:   'Engineering Reference Hub',
      metaDesc:   'An online reference library for mechanical, electrical and general engineering design: tolerance and fit, bearing specifications, unit conversion and more. Works offline.',
      ogTitle:    'Engineering Reference Hub',
      ogDesc:     'Standards, formulas, specifications and rules of thumb in one place. Open a module to reach the matching reference tool.',
      brandName:  'Engineering Reference Hub',
      brandSub:   'DESIGN REFERENCE LIBRARY',
      navHome:    'Home',
      navModules: 'Modules',
      navAbout:   'About',
      heroTitle:  'Design selection starts here',
      heroSub:    'Standards, formulas, specifications and rules of thumb in one place. Open a module to reach the matching reference tool, and spend less time flipping through handbooks and recalculating.',
      searchPh:   'Search modules, e.g. tolerance, gears, unit conversion…',
      empty:      'No matching modules. Try another keyword.',
      chipAll:    'All',
      statusLive: 'Live · Open',
      statusSoon: 'Coming soon',
      moduleUnit: ' modules',
      aboutTitle: 'About this site',
      aboutEm:    'ABOUT',
      aboutP:     'An online reference library for mechanical, electrical and general engineering design. Modules are grouped by category so that lookups, parameter calculations and model selection all start from a single entry point.',
      footText:   'ENGINEERING REFERENCE HUB',
      noscript:   'The module list is rendered by JavaScript, which is currently disabled in this browser. Enable it in your browser settings and reload this page.',
      toastSoon:  '<b>%s</b> is not available yet · Coming soon',
      tagOnline:  '%s · %s / %s online',
      langLabel:  'Language'
    }
  };

  var current = 'zh';

  function read() {
    try {
      var v = localStorage.getItem(KEY);
      return v === 'en' ? 'en' : 'zh';
    } catch (e) { return 'zh'; }
  }
  function save(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
  }
  function t(key) { return DICT[current][key]; }
  function fmt(key) {
    var s = DICT[current][key], a = Array.prototype.slice.call(arguments, 1), i = 0;
    return s.replace(/%s/g, function () { return a[i++] === undefined ? '' : a[i - 1]; });
  }

  function apply(lang) {
    current = (lang === 'en') ? 'en' : 'zh';
    var d = DICT[current];

    document.documentElement.lang = (current === 'en') ? 'en' : 'zh-CN';
    document.body.classList.toggle('lang-en', current === 'en');
    document.title = d.docTitle;

    var meta = [
      ['meta[name="description"]', 'content', d.metaDesc],
      ['meta[property="og:title"]', 'content', d.ogTitle],
      ['meta[property="og:description"]', 'content', d.ogDesc]
    ];
    meta.forEach(function (m) {
      var el = document.querySelector(m[0]);
      if (el) el.setAttribute(m[1], m[2]);
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var v = d[el.getAttribute('data-i18n')];
      if (v !== undefined) el.innerHTML = v;
    });

    var q = document.getElementById('q');
    if (q) q.setAttribute('placeholder', d.searchPh);

    var lg = document.querySelector('.lang');
    if (lg) lg.setAttribute('aria-label', d.langLabel);
    Array.prototype.forEach.call(document.querySelectorAll('.lang button'), function (b) {
      var on = b.getAttribute('data-lang') === current;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    save(current);
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: current } }));
  }

  function init() {
    var lg = document.querySelector('.lang');
    if (lg) {
      lg.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-lang]');
        if (!b) return;
        var lang = b.getAttribute('data-lang');
        if (lang !== current) apply(lang);
      });
    }
    apply(read());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { get current() { return current; }, t: t, fmt: fmt, apply: apply, dict: DICT };
})();
