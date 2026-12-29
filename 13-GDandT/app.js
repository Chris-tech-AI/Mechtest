/* ============================================================
   形位公差模块 —— 交互逻辑
   ============================================================ */
(function () {
  'use strict';

  var items = GDT_ITEMS;
  var byId = {};
  items.forEach(function (it) { byId[it.id] = it; });
  var G = GDT_GENERAL;

  var state = { grade: 'K', length: 50, group: 'all', activeTab: 'tab1',
                appbTable: 'B1', appbGrade: 6, appbSize: 50,
                itGrade: 7, itSize: 50, corrKey: 'roundness' };
  var inlineState = { B1: { grade: 6, size: 50 }, B2: { grade: 6, size: 30 },
                      B3: { grade: 6, size: 50 }, B4: { grade: 6, size: 50 } };
  var appbTables = {};
  GDT_APPENDIX_B.tables.forEach(function (t) { appbTables[t.key] = t; });

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(n) { return String(Number(n)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function frameText(item) {
    var parts = [item.name + ' ' + item.frameValue];
    (item.frameDatums || []).forEach(function (d) { parts.push(d); });
    return parts.join(' | ');
  }

  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '已复制 ✓';
      btn.classList.add('copied');
      setTimeout(function () { btn.textContent = old; btn.classList.remove('copied'); }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else { fallbackCopy(text, done); }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  /* ---------- 公差卡片（Tab1~4 与详情弹层共用） ---------- */
  function renderItemCard(item) {
    var grp = GDT_GROUPS[item.group];
    return '<article class="gdt-card" data-id="' + item.id + '">' +
      '<div class="gdt-card-head">' +
        '<div class="sym-badge ' + grp.cls + '">' + GDTSvg.symbol(item.symbolKey) + '</div>' +
        '<div class="head-text">' +
          '<div class="name-row"><h3>' + item.name + '</h3>' +
            '<span class="tag ' + grp.cls + '">' + grp.short + '</span>' +
            '<span class="datum-chip' + (item.datum.indexOf('无需') === 0 ? ' no-datum' : '') + '">' + item.datum + '</span>' +
          '</div>' +
          '<div class="en">' + item.en + '</div>' +
        '</div>' +
        '<button type="button" class="btn-copy copy-frame" data-copy="' + esc(frameText(item)) + '">复制标注</button>' +
      '</div>' +
      '<div class="gdt-card-body">' +
        '<div class="zone-box">' +
          '<div class="sub-label">公差带示意（浅蓝为公差带）</div>' +
          GDTSvg.zone(item.zoneKey) +
        '</div>' +
        '<div class="info-box">' +
          '<div class="info-row"><span class="info-k">公差带定义</span><p>' + item.zoneText + '</p></div>' +
          '<div class="info-row"><span class="info-k">选用判据</span><p>' + item.rule + '</p></div>' +
          '<div class="info-row"><span class="info-k">检测方法</span><p>' + item.measure + '</p></div>' +
          '<div class="info-row"><span class="info-k">易混辨析</span><p>' + item.confuse + '</p></div>' +
          '<div class="frame-demo-line">' +
            '<span class="sub-label">标注示例</span>' +
            '<span class="frame-svg-wrap">' + GDTSvg.frame(item) + '</span>' +
            '<span class="frame-note">' + frameText(item) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* ---------- Tab 1~4 ---------- */
  function renderMainTabs() {
    $$('.item-list').forEach(function (wrap) {
      var key = wrap.getAttribute('data-items');
      wrap.innerHTML = items.filter(function (it) { return it.tab === key; })
        .map(renderItemCard).join('');
    });
  }

  /* ---------- 顶部 14 符号快选条 ---------- */
  function renderSymbolRail() {
    $('#symbol-rail').innerHTML = items.map(function (it) {
      return '<button type="button" class="rail-btn" data-id="' + it.id + '" title="' + it.name + ' · ' + it.en + '">' +
        GDTSvg.symbol(it.symbolKey) +
        '<span>' + it.name + '</span></button>';
    }).join('');
  }

  /* ---------- Tab 5：GB/T 1184 未注公差 ---------- */
  function lookup(table, grade, len) {
    if (!table.upper || len > 3000) return null;
    for (var i = 0; i < table.upper.length; i++) {
      if (len <= table.upper[i]) return { value: table[grade][i], range: table.ranges[i], idx: i };
    }
    return null;
  }

  function renderGeneralResult() {
    var grade = state.grade, len = state.length;
    $('#gen-query-label').textContent = grade + ' 级 · 主参数 ' + fmt(len) + ' mm';
    var warn = $('#gen-warn');

    if (!len || len <= 0) {
      $('#gen-result').innerHTML = '<p class="empty-msg">请输入大于 0 的主参数长度。</p>';
      warn.hidden = true;
      return;
    }
    if (len > 3000) {
      $('#gen-result').innerHTML = '<p class="empty-msg">GB/T 1184 表列基本长度上限为 3000 mm，超出范围须按功能单独注出公差。</p>';
      warn.hidden = false;
      warn.innerHTML = '<strong>超出表列范围：</strong>表 1~表 3 最大基本长度范围为 1000~3000 mm，超过 3000 mm 无未注公差值可套用。';
      return;
    }
    warn.hidden = true;

    var t1 = lookup(G.table1, grade, len);
    var t2 = lookup(G.table2, grade, len);
    var t3 = lookup(G.table3, grade, len);
    var t4 = G.table4.values[grade];

    var cards = [
      { name: '直线度', v: t1.value, src: '表 1', range: t1.range, note: '按相应线的长度取段' },
      { name: '平面度', v: t1.value, src: '表 1', range: t1.range, note: '按表面较长边或圆面直径取段' },
      { name: '垂直度', v: t2.value, src: '表 2', range: t2.range, note: '两直角边中较长边作基准' },
      { name: '对称度', v: t3.value, src: '表 3', range: t3.range, note: '两要素中较长者作基准' },
      { name: '圆跳动', v: t4, src: '表 4', range: '不分尺寸', note: '径向 / 端面 / 斜向均适用' }
    ];

    $('#gen-result').innerHTML = cards.map(function (c) {
      return '<div class="res-card">' +
        '<div class="res-head">' + c.name + '<span class="res-src">' + c.src + '</span></div>' +
        '<div class="res-val">' + fmt(c.v) + '<small>mm</small></div>' +
        '<div class="res-meta">长度段 ' + c.range + '<br>' + c.note + '</div>' +
      '</div>';
    }).join('') +
    '<div class="res-foot">其余项目（平行度、圆度、圆柱度、同轴度、位置度、倾斜度、轮廓度、全跳动）不直接套用上述数值，判定口径见下方列表。</div>';

    renderGeneralTables();
  }

  function renderGeneralTables() {
    var grade = state.grade, len = state.length;
    var cols = '<th>公差等级</th>' + G.table1.ranges.map(function (r) { return '<th>' + r + '</th>'; }).join('');
    var head = '<thead><tr>' + cols + '</tr></thead>';

    function bodyRows(t) {
      return G.grades.map(function (g) {
        var activeRow = t.upper && len > 0 && len <= 3000 && lookup(t, grade, len).idx;
        var cl = (g === grade ? ' class="row-active"' : '');
        var cells = t.upper ? t.upper.map(function (_, i) {
          var hit = (g === grade && i === activeRow) ? ' class="cell-hit"' : '';
          return '<td' + hit + '>' + fmt(t[g][i]) + '</td>';
        }).join('') : '<td' + (g === grade ? ' class="cell-hit"' : '') + '>' + fmt(t.values[g]) + '</td>';
        return '<tr' + cl + '><th>' + g + '</th>' + cells + '</tr>';
      }).join('');
    }

    function tableBlock(t, extraHead) {
      var thead = t.upper ? head : '<thead><tr><th>公差等级</th><th>圆跳动公差值 (mm)</th></tr></thead>';
      return '<div class="std-table-block">' +
        '<div class="std-table-title">' + t.title + '</div>' +
        '<div class="table-wrap"><table class="data-table std-table">' + thead + '<tbody>' + bodyRows(t) + '</tbody></table></div>' +
        '<p class="clause">' + t.clause + '</p>' + extraHead + '</div>';
    }

    $('#gen-tables').innerHTML =
      tableBlock(G.table1, '') +
      tableBlock(G.table2, '') +
      tableBlock(G.table3, '') +
      tableBlock(G.table4, '');

    $('#gen-qualitative').innerHTML = G.qualitative.map(function (q) {
      return '<div class="qual-item"><div class="qual-name">' + q.name + '<span class="clause-tag">GB/T 1184 第 ' + q.clause + ' 条</span></div><p>' + q.text + '</p></div>';
    }).join('');

    $('#gen-notes').innerHTML = '<strong>使用要点</strong><ul>' +
      G.notes.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul>';
  }

  /* ---------- Tab 6：全符号速查 + 按要素反查 ---------- */
  function renderSymbolGrid() {
    var kw = ($('#gdt-search').value || '').trim().toLowerCase();
    var list = items.filter(function (it) {
      if (state.group !== 'all' && it.group !== state.group) return false;
      if (!kw) return true;
      var hay = [it.name, it.en, it.rule, it.tags, GDT_GROUPS[it.group].name].join(' ').toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
    var grid = $('#symbol-grid');
    if (!list.length) {
      grid.innerHTML = '<p class="empty-msg">没有匹配的公差项目，试试「圆柱」「跳动」「孔」或切换类别。</p>';
      return;
    }
    grid.innerHTML = list.map(function (it) {
      var grp = GDT_GROUPS[it.group];
      return '<button type="button" class="sym-card" data-id="' + it.id + '">' +
        '<span class="sym-card-top"><span class="sym-badge ' + grp.cls + '">' + GDTSvg.symbol(it.symbolKey) + '</span>' +
        '<span class="tag ' + grp.cls + '">' + grp.short + '</span></span>' +
        '<strong>' + it.name + '</strong>' +
        '<span class="sym-en">' + it.en + '</span>' +
        '<span class="sym-foot">' + it.datum + '</span>' +
      '</button>';
    }).join('');
  }

  function renderMatrix() {
    $('#selection-matrix').innerHTML = GDT_MATRIX.map(function (row) {
      return '<div class="matrix-row">' +
        '<div class="matrix-feature"><strong>' + row.feature + '</strong><span>' + row.hint + '</span></div>' +
        '<div class="matrix-picks">' + row.picks.map(function (p) {
          var it = byId[p.id];
          return '<button type="button" class="pick-btn" data-id="' + p.id + '">' +
            GDTSvg.symbol(it.symbolKey, 'pick-sym') +
            '<span><strong>' + it.name + '</strong><small>' + p.why + '</small></span></button>';
        }).join('') + '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- Tab 7：标注与检测 ---------- */
  function renderReference() {
    var demoItem = byId.position;
    $('#frame-demo').innerHTML =
      '<div class="frame-big">' + GDTSvg.frame({ symbolKey: 'position', frameValue: '⌀0.1 Ⓜ', frameDatums: ['A', 'B', 'C'] }) + '</div>' +
      '<div class="frame-legend">' +
        '<span><i>1</i> 几何特征符号</span><span><i>2</i> ⌀ 公差带形状 + 公差值</span>' +
        '<span><i>3</i> Ⓜ 实体状态修饰符</span><span><i>4</i> 第一 / 二 / 三基准</span>' +
      '</div>';

    $('#frame-parts').innerHTML = GDT_FRAME_PARTS.map(function (p) {
      return '<div class="part-item"><span class="part-no">' + p.no + '</span><div><strong>' + p.name + '</strong><p>' + p.desc + '</p></div></div>';
    }).join('');

    $('#mod-grid').innerHTML = GDT_MODIFIERS.map(function (m) {
      return '<div class="mod-card"><div class="mod-head">' + GDTSvg.modifier(m.letter) + '<strong>' + m.name + '</strong></div><p>' + m.desc + '</p></div>';
    }).join('');

    $('#metrology-body').innerHTML = GDT_METROLOGY.map(function (r) {
      return '<tr><td><strong>' + r[0] + '</strong></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>';
    }).join('');
  }

  /* ---------- 附录 B：等级 × 尺寸 注出公差值 ---------- */
  function mmOf(v) { return Number(v) / 1000; }

  function lookupAppB(t, grade, size) {
    if (!size || size <= 0) return null;
    for (var i = 0; i < t.upper.length; i++) {
      if (size <= t.upper[i]) return { value: t.rows[grade][i], idx: i, range: t.ranges[i] };
    }
    return null;
  }

  function appbNames(key) {
    return GDT_APPENDIX_B.itemsByTable[key].map(function (id) { return byId[id].name; });
  }

  function inlineValueHtml(t, grade, size) {
    var hit = lookupAppB(t, grade, size);
    var names = appbNames(t.key).join(' / ');
    if (!hit) {
      return '<span class="lookup-names">' + names + '</span>' +
        '<span class="lookup-warn">超出表列上限 ' + fmt(t.upper[t.upper.length - 1]) + ' mm</span>';
    }
    return '<span class="lookup-names">' + names + '</span>' +
      '<span class="lookup-val">' + fmt(hit.value) + '<small>μm</small><em>= ' + mmOf(hit.value) + ' mm</em></span>' +
      '<span class="lookup-range">' + hit.range + ' mm</span>' +
      '<span class="lookup-it">对应 IT：' + corrItSummary(t.key, grade) + ' · <button type="button" class="btn-link" data-open-corr="1">查看对应表 →</button></span>';
  }

  function updateInlineValue(key) {
    var el = $('[data-inline-value="' + key + '"]');
    if (el) el.innerHTML = inlineValueHtml(appbTables[key], inlineState[key].grade, inlineState[key].size);
  }

  function renderInlineLookups() {
    $$('.inline-lookup').forEach(function (wrap) {
      var key = wrap.getAttribute('data-table');
      var t = appbTables[key];
      var st = inlineState[key];
      var opts = t.grades.map(function (g) {
        return '<option value="' + g + '"' + (g === st.grade ? ' selected' : '') + '>' + g + ' 级</option>';
      }).join('');
      wrap.innerHTML =
        '<div class="inline-lookup-head">' +
          '<div><strong>本组注出公差速查</strong><span>GB/T 1184 附录 B · ' + t.title.replace('公差值', '') + '</span></div>' +
          '<button type="button" class="btn-link" data-open-appb="' + key + '">完整等级×尺寸表 →</button>' +
        '</div>' +
        '<div class="inline-controls">' +
          '<label>等级 <select data-inline-grade="' + key + '">' + opts + '</select></label>' +
          '<label>主参数 ' + t.param + ' (mm) <input type="number" data-inline-size="' + key + '" value="' + st.size + '" min="0.01" step="1"></label>' +
          '<div class="inline-value" data-inline-value="' + key + '">' + inlineValueHtml(t, st.grade, st.size) + '</div>' +
        '</div>';
    });
  }

  function appbQuickSizes(t) {
    if (t.key === 'B2') return [3, 6, 10, 18, 30, 50, 80, 120, 250, 400];
    if (t.key === 'B4') return [1, 3, 6, 10, 30, 50, 120, 250, 500, 1000];
    return [10, 16, 25, 40, 63, 100, 160, 250, 400, 630, 1000, 2500];
  }

  function setAppBSize(v) {
    state.appbSize = v;
    $('#appb-size').value = v;
    renderAppB();
  }

  function renderAppB() {
    var t = appbTables[state.appbTable];
    var grade = state.appbGrade, size = state.appbSize;
    if (t.grades.indexOf(grade) === -1) grade = state.appbGrade = 6;

    $('#appb-table-tabs').innerHTML = GDT_APPENDIX_B.tables.map(function (tb) {
      var on = tb.key === t.key;
      return '<button type="button" class="chip' + (on ? ' active' : '') + '" data-appb-table="' + tb.key + '">' +
        tb.key + ' · ' + appbNames(tb.key).join('/') + '</button>';
    }).join('');

    $('#appb-grade').innerHTML = t.grades.map(function (g) {
      return '<option value="' + g + '"' + (g === grade ? ' selected' : '') + '>' + g + ' 级</option>';
    }).join('');
    $('#appb-param-label').textContent = t.param;
    $('#appb-quick').innerHTML = '<span class="quick-label">常用主参数:</span>' +
      appbQuickSizes(t).map(function (s) {
        return '<button type="button" class="chip" data-appb-size="' + s + '">' + s + '</button>';
      }).join('');

    var hit = lookupAppB(t, grade, size);
    $('#appb-result').innerHTML = '<div class="appb-res">' +
      '<div class="appb-res-names">' + appbNames(t.key).join(' / ') +
        '<small>' + grade + ' 级 · 主参数 ' + fmt(size) + ' mm</small></div>' +
      (hit
        ? '<div class="appb-res-val">' + fmt(hit.value) + '<small>μm</small><em>= ' + mmOf(hit.value) + ' mm</em></div>' +
          '<div class="appb-res-range">所在参数段：' + hit.range + ' mm</div>'
        : '<div class="appb-res-val appb-oob">超范围</div>' +
          '<div class="appb-res-range">表列上限为 ' + fmt(t.upper[t.upper.length - 1]) + ' mm，须另行确定公差值</div>') +
      '</div>';

    $('#appb-table-title').textContent = t.title;
    var thead = '<thead><tr><th>等级</th>' + t.ranges.map(function (r) { return '<th>' + r + '</th>'; }).join('') + '</tr></thead>';
    var tbody = '<tbody>' + t.grades.map(function (g) {
      var cells = t.rows[g].map(function (v, i) {
        var isHit = (g === grade && hit && hit.idx === i);
        return '<td' + (isHit ? ' class="cell-hit"' : '') + '>' + fmt(v) + '</td>';
      }).join('');
      return '<tr' + (g === grade ? ' class="row-active"' : '') + '><th>' + g + '</th>' + cells + '</tr>';
    }).join('') + '</tbody>';
    $('#appb-table').innerHTML = '<table class="data-table appb-table">' + thead + tbody + '</table>';
    $('#appb-param-note').textContent = GDT_APPENDIX_B.paramNotes[t.key];
    $('#appb-note').innerHTML = '<strong>说明</strong>' + GDT_APPENDIX_B.note;
  }

  /* ---------- 形位 ↔ 尺寸公差对应 ---------- */
  var C = GDT_CORRESPONDENCE;
  var IT = GDT_IT;

  function itTol(size) {
    if (!size || size <= 0) return null;
    for (var i = 0; i < IT.upper.length; i++) {
      if (size <= IT.upper[i]) {
        return { idx: i, range: IT.ranges[i], T: IT.values[state.itGrade][i] };
      }
    }
    return null;
  }

  function parseIts(s) {
    return String(s).match(/\d+/g).map(function (x) { return Number(x); });
  }

  function gradeFromGroup(group, itNum) {
    var found = null;
    group.its.forEach(function (v, i) {
      if (found === null && v !== '—' && parseIts(v).indexOf(itNum) !== -1) found = group.grades[i];
    });
    return found;
  }

  function roundnessForIt(itNum) {
    var row = null;
    C.roundness.rows.forEach(function (r) { if (r.it === 'IT' + itNum) row = r; });
    if (!row) return null;
    var best = row.pairs[0];
    row.pairs.forEach(function (p) {
      if (Math.abs(p[1] - 40) <= Math.abs(best[1] - 40)) best = p;
    });
    return { grade: best[0], pct: best[1], all: row.pairs };
  }

  function itGdtValue(tKey, grade, size) {
    if (grade === null || grade === undefined) return null;
    var t = appbTables[tKey];
    if (t.grades.indexOf(grade) === -1) return null;
    return lookupAppB(t, grade, size);
  }

  function valText(tKey, grade, size) {
    var hit = itGdtValue(tKey, grade, size);
    if (!hit) return '—';
    return fmt(hit.value) + ' μm <small>= ' + mmOf(hit.value) + ' mm</small>';
  }

  function corrItSummary(tKey, grade) {
    var map = {
      B1: '5～7 级常按 IT7 或 IT8 制造；6 级为基本级',
      B2: '6 级 ≈ IT5～IT8；基本级 7 级 ≈ IT6～IT10',
      B3: '垂直/倾斜 6 级 ↔ IT7,8；平行度按距离尺寸 IT 另查',
      B4: '径向 6 级 ↔ IT7,8（端面 6 级 ↔ IT6）；7 级为基本级'
    };
    return map[tKey] || '';
  }

  function renderITResult() {
    var itNum = state.itGrade, size = state.itSize;
    var hit = itTol(size);
    var rnd = roundnessForIt(itNum);
    var gPar = gradeFromGroup(C.direction.groups[0], itNum);
    var gPer = gradeFromGroup(C.direction.groups[1], itNum);
    var gRad = gradeFromGroup(C.position.groups[0], itNum);
    var gFac = gradeFromGroup(C.position.groups[1], itNum);

    var rows = [
      { name:'直线度 / 平面度', grade:6, table:'B1', note:'形状基本级 6 级' },
      { name:'圆度 / 圆柱度', grade:rnd ? rnd.grade : null, table:'B2',
        note: rnd ? '占 T 约 ' + rnd.pct + '% · 可选 ' + rnd.all.map(function (p) { return p[0]; }).join('/') + ' 级' : '' },
      { name:'平行度（线对线、面对面）', grade:gPar, table:'B3', noVal:true,
        note:'原表按两要素间距离尺寸 IT 对应，须按跨距另查表 B3' },
      { name:'垂直度 / 倾斜度', grade:gPer, table:'B3', note:'方向基本级 6 级' },
      { name:'同轴度 / 对称度 / 径向跳动', grade:gRad, table:'B4', note:'定位基本级 7 级' },
      { name:'端面圆跳动 / 端面全跳动', grade:gFac, table:'B4', note:'按短边/端面方向查' }
    ];

    var head = '<div class="it-summary">' +
      '<div><span>尺寸公差等级</span><strong>IT' + itNum + '</strong></div>' +
      '<div><span>基本尺寸</span><strong>' + fmt(size) + ' mm</strong></div>' +
      '<div><span>尺寸公差 T（GB/T 1800.1）</span><strong>' +
        (hit ? fmt(hit.T) + ' μm <em>= ' + mmOf(hit.T) + ' mm</em>' : '超表列范围') + '</strong>' +
        '<small>' + (hit ? hit.range + ' mm 尺寸段' : '本表覆盖 ≤500 mm') + '</small></div>' +
      '</div>';

    var body = '<div class="table-wrap"><table class="data-table it-table">' +
      '<thead><tr><th>形位公差项目</th><th>对应等级</th><th>附录 B 标准公差值</th><th>说明</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td class="it-name">' + r.name + '</td>' +
          '<td class="it-grade">' + (r.grade === null ? '—' : r.grade + ' 级') + '</td>' +
          '<td class="it-val">' + (r.noVal ? '<span class="it-caution">另查表 B3</span>' : valText(r.table, r.grade, size)) + '</td>' +
          '<td class="it-note">' + r.note + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="tiny-note">公差值按 GB/T 1184-1996 附录 B 查得，主参数暂以输入尺寸试算；实际标注时直线度/平面度取被测长度、圆度/圆柱度取直径、同轴度与跳动取关联要素主参数。面对面平行度的对应 IT 针对两要素间距离尺寸，不能与本尺寸主参数直接代入，须另查表 B3。</p>';

    $('#it-result').innerHTML = head + body;
    $('#it-quick').innerHTML = '<span class="quick-label">常用尺寸:</span>' +
      [6,10,18,30,50,80,120,200,400].map(function (s) {
        return '<button type="button" class="chip' + (s === size ? ' active' : '') + '" data-it-size="' + s + '">' + s + '</button>';
      }).join('');
  }

  function renderCorr() {
    var key = state.corrKey;
    var tabs = [
      { k:'roundness', label:'圆度 / 圆柱度 ↔ IT' },
      { k:'direction', label:'平行 / 垂直 / 倾斜 ↔ IT' },
      { k:'position',  label:'同轴 / 对称 / 跳动 ↔ IT' }
    ];
    $('#corr-tabs').innerHTML = tabs.map(function (t) {
      return '<button type="button" class="chip' + (t.k === key ? ' active' : '') + '" data-corr="' + t.k + '">' + t.label + '</button>';
    }).join('');

    var html = '', note = '';
    if (key === 'roundness') {
      var rows = C.roundness.rows;
      html = '<table class="data-table corr-table"><colgroup><col style="width:24%"><col style="width:42%"><col style="width:34%"></colgroup><thead><tr>' +
        '<th>尺寸公差等级 IT</th><th>圆度、圆柱度公差等级</th><th>公差带占尺寸公差 %</th></tr></thead><tbody>';
      rows.forEach(function (r, ri) {
        var onIt = r.it === 'IT' + state.itGrade;
        r.pairs.forEach(function (p, pi) {
          var cls = (onIt && Math.abs(p[1] - 40) <= 15) ? ' class="corr-hit"' : '';
          html += '<tr' + cls + '>' +
            (pi === 0 ? '<th rowspan="' + r.pairs.length + '"' + (onIt ? ' class="corr-it-on"' : '') + '>' + r.it + '</th>' : '') +
            '<td>' + p[0] + ' 级</td><td>' + p[1] + '%</td></tr>';
        });
      });
      html += '</tbody></table>';
      note = '<strong>说明</strong>' + C.roundness.note;
    } else {
      var cfg = C[key];
      cfg.groups.forEach(function (g) {
        html += '<div class="corr-group-title">' + g.name + '</div>' +
          '<div class="table-wrap"><table class="data-table corr-grid"><thead><tr><th>形位公差等级</th>' +
          g.grades.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
          '<tr><th>尺寸公差等级 (IT)</th>' +
          g.its.map(function (v) {
            var on = v !== '—' && parseIts(v).indexOf(state.itGrade) !== -1;
            return '<td' + (on ? ' class="corr-hit"' : '') + '>' + (v === '—' ? '' : v) + '</td>';
          }).join('') + '</tr></tbody></table></div>';
      });
      note = '<strong>说明</strong>' + cfg.note + ' 表中当前选中的 IT' + state.itGrade + ' 已高亮。';
    }
    $('#corr-table').innerHTML = html;
    $('#corr-note').innerHTML = note;
    if (key === 'roundness') {
      var wrap = document.querySelector('.corr-table-wrap');
      var mark = $('#corr-table .corr-it-on');
      if (wrap && mark) {
        wrap.scrollTop = Math.max(0, mark.getBoundingClientRect().top - wrap.getBoundingClientRect().top + wrap.scrollTop - 60);
      }
    }
  }

  function renderPrinciples() {
    $('#principle-table').innerHTML = '<table class="data-table principle-table">' +
      '<thead><tr><th>公差原则</th><th>符号</th><th>控制边界</th><th>形位公差与尺寸公差的关系</th><th>检测方法</th></tr></thead><tbody>' +
      GDT_PRINCIPLES.map(function (p) {
        return '<tr><td class="p-name">' + p.name + '</td><td class="p-sym">' + p.sym + '</td>' +
          '<td>' + p.boundary + '</td><td>' + p.link + '</td><td>' + p.check + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function renderGeneralPairs() {
    $('#general-pair-table').innerHTML = '<table class="data-table pair-table">' +
      '<thead><tr><th>未注尺寸公差 GB/T 1804</th><th>未注形位公差 GB/T 1184</th><th>典型应用</th></tr></thead><tbody>' +
      C.general.map(function (r) {
        return '<tr><td>' + r.dim + '</td><td>' + r.gdt + '</td><td>' + r.use + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- 详情弹层 ---------- */
  function openModal(id) {
    var it = byId[id];
    if (!it) return;
    var grp = GDT_GROUPS[it.group];
    $('#modal-title').innerHTML = '<div class="modal-sym ' + grp.cls + '">' + GDTSvg.symbol(it.symbolKey) + '</div>' +
      '<div><h2 id="modal-title-text">' + it.name + '</h2><span>' + it.en + ' · ' + grp.name + ' · ' + it.datum + '</span></div>';
    $('#modal-body').innerHTML = renderItemCard(it);
    $('#detail-modal').hidden = false;
    document.body.classList.add('modal-open');
    $('#modal-close').focus();
  }

  function closeModal() {
    $('#detail-modal').hidden = true;
    document.body.classList.remove('modal-open');
  }

  /* ---------- 标签切换 ---------- */
  function activateTab(tabId, updateHash) {
    var btn = $('#tabbtn-' + tabId);
    if (!btn) return;
    $$('.tab-btn').forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.id === tabId); });
    state.activeTab = tabId;
    if (updateHash && history.replaceState) {
      history.replaceState(null, '', '#' + tabId);
    }
    if (tabId === 'tab6') renderSymbolGrid();
    if (tabId === 'tab9') renderCorr();
  }

  /* ---------- 搜索下拉 ---------- */
  function renderSearch() {
    var input = $('#gdt-search');
    var drop = $('#search-dropdown');
    var kw = input.value.trim().toLowerCase();
    if (!kw) { drop.hidden = true; drop.innerHTML = ''; return; }

    var hits = items.filter(function (it) {
      return [it.name, it.en, it.tags, it.rule, it.measure, it.confuse].join(' ').toLowerCase().indexOf(kw) !== -1;
    }).slice(0, 8);
    var matrixHits = GDT_MATRIX.filter(function (r) {
      return (r.feature + ' ' + r.hint).toLowerCase().indexOf(kw) !== -1;
    }).slice(0, 3);

    if (!hits.length && !matrixHits.length) {
      drop.innerHTML = '<div class="search-empty">无匹配结果</div>';
      drop.hidden = false;
      return;
    }
    var html = '';
    if (hits.length) {
      html += '<div class="search-group-label">公差项目</div>' + hits.map(function (it) {
        return '<button type="button" class="search-hit" data-id="' + it.id + '">' +
          '<span class="search-sym">' + GDTSvg.symbol(it.symbolKey) + '</span>' +
          '<span><strong>' + it.name + '</strong><small>' + GDT_GROUPS[it.group].name + ' · ' + it.en + '</small></span></button>';
      }).join('');
    }
    if (matrixHits.length) {
      html += '<div class="search-group-label">按零件特征</div>' + matrixHits.map(function (r, i) {
        return '<button type="button" class="search-hit" data-matrix="' + GDT_MATRIX.indexOf(r) + '">' +
          '<span class="search-matrix-icon">▤</span><span><strong>' + r.feature + '</strong><small>' + r.picks.map(function (p) { return byId[p.id].name; }).join(' / ') + '</small></span></button>';
      }).join('');
    }
    drop.innerHTML = html;
    drop.hidden = false;
  }

  /* ---------- 事件绑定 ---------- */
  function bind() {
    $$('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-tab'), true); });
    });

    $('#symbol-rail').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-id]');
      if (btn) openModal(btn.getAttribute('data-id'));
    });

    document.addEventListener('click', function (e) {
      var copy = e.target.closest('[data-copy]');
      if (copy) { copyText(copy.getAttribute('data-copy'), copy); return; }
      var target = e.target.closest('[data-id]');
      if (target && (target.closest('.symbol-grid') || target.closest('.matrix') || target.closest('.search-dropdown'))) {
        closeSearch();
        openModal(target.getAttribute('data-id'));
        return;
      }
      var mBtn = e.target.closest('[data-matrix]');
      if (mBtn) {
        closeSearch();
        activateTab('tab6', true);
        return;
      }
      var lenChip = e.target.closest('[data-len]');
      if (lenChip) {
        state.length = Number(lenChip.getAttribute('data-len'));
        $('#gen-length').value = state.length;
        renderGeneralResult();
        return;
      }
      var gradeBtn = e.target.closest('[data-grade]');
      if (gradeBtn) {
        state.grade = gradeBtn.getAttribute('data-grade');
        $$('#grade-seg .seg-btn').forEach(function (b) { b.classList.toggle('active', b === gradeBtn); });
        renderGeneralResult();
        return;
      }
      var filterBtn = e.target.closest('[data-group]');
      if (filterBtn) {
        state.group = filterBtn.getAttribute('data-group');
        $$('#group-filter .chip').forEach(function (b) { b.classList.toggle('active', b === filterBtn); });
        renderSymbolGrid();
        return;
      }
      var openAppb = e.target.closest('[data-open-appb]');
      if (openAppb) {
        state.appbTable = openAppb.getAttribute('data-open-appb');
        renderAppB();
        activateTab('tab8', true);
        return;
      }
      var appbTableBtn = e.target.closest('[data-appb-table]');
      if (appbTableBtn) {
        state.appbTable = appbTableBtn.getAttribute('data-appb-table');
        renderAppB();
        return;
      }
      var appbSizeChip = e.target.closest('[data-appb-size]');
      if (appbSizeChip) {
        setAppBSize(Number(appbSizeChip.getAttribute('data-appb-size')));
        return;
      }
      var corrBtn = e.target.closest('[data-corr]');
      if (corrBtn) {
        state.corrKey = corrBtn.getAttribute('data-corr');
        renderCorr();
        return;
      }
      var itSizeChip = e.target.closest('[data-it-size]');
      if (itSizeChip) {
        state.itSize = Number(itSizeChip.getAttribute('data-it-size'));
        $('#it-size').value = state.itSize;
        renderITResult();
        return;
      }
      if (e.target.closest('[data-open-corr]')) {
        activateTab('tab9', true);
        return;
      }
      if (!e.target.closest('.search-box')) closeSearch();
    });

    function closeSearch() { $('#search-dropdown').hidden = true; }
    var search = $('#gdt-search');
    search.addEventListener('input', function () { renderSearch(); renderSymbolGrid(); });
    search.addEventListener('focus', function () { if (search.value.trim()) renderSearch(); });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = $('#search-dropdown .search-hit');
        if (first) { first.click(); e.preventDefault(); }
      } else if (e.key === 'Escape') { closeSearch(); search.blur(); }
    });

    $('#gen-length').addEventListener('input', function (e) {
      var v = parseFloat(e.target.value);
      state.length = isNaN(v) ? 0 : v;
      renderGeneralResult();
    });

    document.addEventListener('change', function (e) {
      var inlineGrade = e.target.getAttribute('data-inline-grade');
      if (inlineGrade) {
        inlineState[inlineGrade].grade = Number(e.target.value);
        updateInlineValue(inlineGrade);
        return;
      }
      if (e.target.id === 'appb-grade') {
        state.appbGrade = Number(e.target.value);
        renderAppB();
      }
    });
    document.addEventListener('input', function (e) {
      var inlineSize = e.target.getAttribute('data-inline-size');
      if (inlineSize) {
        inlineState[inlineSize].size = parseFloat(e.target.value) || 0;
        updateInlineValue(inlineSize);
        return;
      }
      if (e.target.id === 'appb-size') {
        state.appbSize = parseFloat(e.target.value) || 0;
        renderAppB();
      }
      if (e.target.id === 'it-size') {
        state.itSize = parseFloat(e.target.value) || 0;
        renderITResult();
      }
    });

    $('#it-grade').addEventListener('change', function (e) {
      state.itGrade = Number(e.target.value);
      renderITResult();
      renderCorr();
    });

    $('#copy-it').addEventListener('click', function () {
      var itNum = state.itGrade, size = state.itSize, hit = itTol(size);
      var rnd = roundnessForIt(itNum);
      var gPar = gradeFromGroup(C.direction.groups[0], itNum);
      var gPer = gradeFromGroup(C.direction.groups[1], itNum);
      var gRad = gradeFromGroup(C.position.groups[0], itNum);
      var gFac = gradeFromGroup(C.position.groups[1], itNum);
      var txt = '尺寸公差 IT' + itNum + '，基本尺寸 ' + fmt(size) + ' mm' +
        (hit ? '（' + hit.range + ' mm，T=' + fmt(hit.T) + ' μm）' : '') +
        ' → 对应形位公差等级：直线度/平面度 6级' +
        (rnd ? '，圆度/圆柱度 ' + rnd.grade + '级' : '') +
        (gPar ? '，平行度 ' + gPar + '级' : '') +
        (gPer ? '，垂直度/倾斜度 ' + gPer + '级' : '') +
        (gRad ? '，同轴度/对称度/径向跳动 ' + gRad + '级' : '') +
        (gFac ? '，端面跳动 ' + gFac + '级' : '') +
        '（按 GB/T 1184-1996 附录 B 与等级对应关系）';
      copyText(txt, this);
    });

    $('#copy-appb').addEventListener('click', function () {
      var t = appbTables[state.appbTable];
      var hit = lookupAppB(t, state.appbGrade, state.appbSize);
      var txt = '按 ' + G.standard + ' 附录B ' + t.title + '：' + appbNames(t.key).join('、') +
        ' ' + state.appbGrade + '级，主参数 ' + t.param + '=' + fmt(state.appbSize) + ' mm' +
        (hit ? '（' + hit.range + ' mm）：' + fmt(hit.value) + ' μm（' + mmOf(hit.value) + ' mm）' : '：超出表列范围');
      copyText(txt, this);
    });

    $('#copy-general').addEventListener('click', function () {
      var len = state.length;
      var txt = '未注形位公差按 ' + G.standard + '-' + state.grade;
      if (len > 0 && len <= 3000) {
        var t1 = lookup(G.table1, state.grade, len);
        txt += '（主参数 L=' + fmt(len) + ' mm：直线度/平面度 ' + fmt(t1.value) +
          '，垂直度 ' + fmt(lookup(G.table2, state.grade, len).value) +
          '，对称度 ' + fmt(lookup(G.table3, state.grade, len).value) +
          '，圆跳动 ' + fmt(G.table4.values[state.grade]) + '，单位 mm）';
      }
      copyText(txt, this);
    });

    $('#modal-close').addEventListener('click', closeModal);
    $('#detail-modal').addEventListener('click', function (e) {
      if (e.target === $('#detail-modal')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#detail-modal').hidden) closeModal();
      if (e.key === 'Tab') {
        var modal = $('#detail-modal');
        if (!modal.hidden) {
          var focusables = $$('button, [href], input', modal);
          if (focusables.length) {
            var first = focusables[0], last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          }
        }
      }
    });
  }

  function init() {
    renderMainTabs();
    renderSymbolRail();
    renderGeneralResult();
    renderSymbolGrid();
    renderMatrix();
    renderReference();
    renderInlineLookups();
    renderAppB();
    $('#it-grade').innerHTML = IT.grades.map(function (g) {
      return '<option value="' + g + '"' + (g === state.itGrade ? ' selected' : '') + '>IT' + g + '</option>';
    }).join('');
    $('#it-size').value = state.itSize;
    renderITResult();
    renderCorr();
    renderPrinciples();
    renderGeneralPairs();
    bind();
    var hash = (location.hash || '').replace('#', '');
    if ($('#tabbtn-' + hash)) {
      activateTab(hash, false);
      // 带 #tabN 直接打开时，避免浏览器自动滚动到面板而跳过顶部导航
      window.scrollTo(0, 0);
      requestAnimationFrame(function () { window.scrollTo(0, 0); });
      setTimeout(function () { window.scrollTo(0, 0); }, 60);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
