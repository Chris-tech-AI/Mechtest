/* ============================================================
   单位换算页面逻辑
   依赖：units-data.js（CATEGORIES）
   ============================================================ */

var SUPERS = {
    '-': '⁻', '+': '', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
};

function superscript(s) {
    return String(s).split('').map(function (ch) {
        return Object.prototype.hasOwnProperty.call(SUPERS, ch) ? SUPERS[ch] : ch;
    }).join('');
}

/* 去掉小数尾部多余的 0 */
function trimZeros(s) {
    if (s.indexOf('.') !== -1) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
}

/* 数字格式：默认保留 3 位小数；对照表传 5。
   极小数（小于 10^-digits）与超大数用科学计数法，避免显示成全 0。 */
function fmt(n, digits) {
    digits = typeof digits === 'number' ? digits : 3;
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    if (n === 0) return '0';
    var abs = Math.abs(n);
    if (abs >= 1e9 || abs < Math.pow(10, -digits)) {
        var parts = n.toExponential(digits).split('e');
        return trimZeros(parts[0]) + ' × 10' + superscript(parts[1]);
    }
    return trimZeros(n.toFixed(digits));
}

/* 交换单位后回填输入框：普通数字按位数四舍五入，极小/极大数用 e 记法 */
function plainNumber(n, digits) {
    if (!isFinite(n) || n === 0) return '0';
    if (Math.abs(n) >= 1e9 || Math.abs(n) < Math.pow(10, -digits)) {
        return Number(n.toPrecision(digits + 1)).toString();
    }
    return trimZeros(n.toFixed(digits));
}

function getCat(key) {
    for (var i = 0; i < CATEGORIES.length; i++) {
        if (CATEGORIES[i].key === key) return CATEGORIES[i];
    }
    return null;
}

function unitIndex(cat, symbol) {
    for (var i = 0; i < cat.units.length; i++) {
        if (cat.units[i].symbol === symbol) return i;
    }
    return -1;
}

/* 默认值：基准单位 → 该类最常用的目标单位 */
var DEFAULT_PAIR = {
    length: ['m', 'mm'], area: ['m²', 'ft²'], volume: ['m³', 'L'],
    angle: ['rad', '°'], speed: ['m/s', 'km/h'], accel: ['m/s²', 'gₙ'],
    angvel: ['r/min', 'rad/s'], mass: ['kg', 'lb'], force: ['N', 'kgf'],
    pressure: ['MPa', 'bar'], torque: ['N·m', 'kgf·m'],
    energy: ['kW·h', 'J'], power: ['kW', 'HP'], temperature: ['°C', '°F']
};

var tabsEl = document.getElementById('cat-tabs');
var panelsEl = document.getElementById('panels');

/* ---------- 渲染标签与面板 ---------- */
function render() {
    tabsEl.innerHTML = CATEGORIES.map(function (c, i) {
        return '<button class="tab-btn' + (i === 0 ? ' active' : '') + '" data-key="' + c.key + '"' +
            ' id="tab-' + c.key + '" role="tab" aria-selected="' + (i === 0) + '"' +
            ' aria-controls="panel-' + c.key + '">' + c.name + '</button>';
    }).join('');

    panelsEl.innerHTML = CATEGORIES.map(function (c, i) {
        var pair = DEFAULT_PAIR[c.key] || [c.units[0].symbol, c.units[1].symbol];
        var fromIdx = Math.max(0, unitIndex(c, pair[0]));
        var toIdx = Math.max(0, unitIndex(c, pair[1]));

        var options = c.units.map(function (u, j) {
            return '<option value="' + j + '">' + u.name + ' (' + u.symbol + ')</option>';
        }).join('');

        var rows = c.units.map(function (u, j) {
            var isBase = !u.toBase && u.factor === 1;
            var relation = u.desc || ('1 ' + u.symbol + ' = ' + fmt(u.factor, 5) + ' ' + c.base);
            return '<tr data-idx="' + j + '">' +
                '<td>' + u.name + (isBase ? '<span class="base-tag">基准</span>' : '') + '</td>' +
                '<td>' + u.symbol + '</td>' +
                '<td>' + relation + '</td>' +
                '<td class="cell-result">—</td>' +
                '</tr>';
        }).join('');

        var quick = (c.quick || []).map(function (p) {
            return '<button type="button" class="chip" data-from="' + p[0] + '" data-to="' + p[1] + '">' +
                p[0] + ' → ' + p[1] + '</button>';
        }).join('');

        return '<section class="tab-panel' + (i === 0 ? ' active' : '') + '" id="panel-' + c.key + '"' +
            ' role="tabpanel" aria-labelledby="tab-' + c.key + '" data-key="' + c.key + '">' +

            '<div class="card">' +
            '<div class="card-title">快速换算<span class="card-subtitle">' + c.name + ' · 基准单位 ' + c.base + '</span></div>' +
            '<div class="conv-row">' +
            '<div class="conv-field"><label for="value-' + c.key + '">输入数值</label>' +
            '<input type="number" id="value-' + c.key + '" class="conv-value" value="1" step="any" inputmode="decimal"></div>' +
            '<div class="conv-field"><label>从</label><select class="conv-from">' + options + '</select></div>' +
            '<button type="button" class="swap-btn" aria-label="交换单位" title="交换单位">⇄</button>' +
            '<div class="conv-field"><label>到</label><select class="conv-to">' + options + '</select></div>' +
            '<div class="conv-field"><label>换算结果</label><div class="result-box" aria-live="polite"></div></div>' +
            '</div>' +
            '<div class="conv-formula"></div>' +
            '<div class="quick-row"><span class="quick-label">常用组合：</span>' + quick + '</div>' +
            '</div>' +

            '<div class="card">' +
            '<div class="card-title">全单位对照表' +
            '<span class="table-hint">输入 ' + c.base + ' 数值 <input type="number" class="table-value" value="1" step="any" inputmode="decimal" aria-label="基准单位数值"></span>' +
            '</div>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>单位名称</th><th>单位符号</th><th>换算关系</th><th>对应数值</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
            '</div>' +

            '<div class="card note-card"><div class="card-title">说明</div><p>' + c.note + '</p></div>' +
            '</section>';
    }).join('');

    // 设定默认单位
    Array.prototype.forEach.call(panelsEl.querySelectorAll('.tab-panel'), function (panel) {
        var pair = DEFAULT_PAIR[panel.dataset.key];
        var cat = getCat(panel.dataset.key);
        panel.querySelector('.conv-from').value = Math.max(0, unitIndex(cat, pair[0]));
        panel.querySelector('.conv-to').value = Math.max(0, unitIndex(cat, pair[1]));
    });
}

/* ---------- 换算核心：源单位 → 基准 → 目标单位 ---------- */
function toBase(unit, v) {
    return unit.toBase ? unit.toBase(v) : v * unit.factor;
}
function fromBase(unit, base) {
    return unit.fromBase ? unit.fromBase(base) : base / unit.factor;
}
function convert(v, from, to) {
    return fromBase(to, toBase(from, v));
}

/* ---------- 更新快速换算区 ---------- */
function updateResult(panel) {
    var cat = getCat(panel.dataset.key);
    var raw = panel.querySelector('.conv-value').value;
    var v = parseFloat(raw);
    var from = cat.units[Number(panel.querySelector('.conv-from').value)];
    var to = cat.units[Number(panel.querySelector('.conv-to').value)];
    var resultBox = panel.querySelector('.result-box');
    var formula = panel.querySelector('.conv-formula');

    if (isNaN(v)) {
        resultBox.textContent = '—';
        formula.innerHTML = '<span class="formula-main">请输入有效数值</span>';
        updateHighlights(panel);
        return;
    }

    var out = convert(v, from, to);
    var one = convert(1, from, to);
    resultBox.innerHTML = fmt(out, 3) + '<span class="unit-symbol">' + to.symbol + '</span>';
    formula.innerHTML = '<span class="formula-main"><strong>' + raw + ' ' + from.symbol + '</strong>' +
        '<span class="arrow">→</span><strong>' + fmt(out, 3) + ' ' + to.symbol + '</strong></span>' +
        '<span class="formula-rel">1 ' + from.symbol + ' = ' + fmt(one, 3) + ' ' + to.symbol + '</span>';

    updateHighlights(panel);
}

/* ---------- 更新对照表 ---------- */
function updateTable(panel) {
    var cat = getCat(panel.dataset.key);
    var raw = panel.querySelector('.table-value').value;
    var v = parseFloat(raw);
    var rows = panel.querySelectorAll('tbody tr');
    Array.prototype.forEach.call(rows, function (tr, i) {
        var cell = tr.querySelector('.cell-result');
        cell.textContent = isNaN(v) ? '—' : fmt(fromBase(cat.units[i], v), 5);
    });
    updateHighlights(panel);
}

/* 源单位与目标单位在对照表中高亮 */
function updateHighlights(panel) {
    var fromIdx = Number(panel.querySelector('.conv-from').value);
    var toIdx = Number(panel.querySelector('.conv-to').value);
    var rows = panel.querySelectorAll('tbody tr');
    Array.prototype.forEach.call(rows, function (tr, i) {
        tr.classList.toggle('row-from', i === fromIdx);
        tr.classList.toggle('row-to', i === toIdx);
    });
    var chips = panel.querySelectorAll('.chip');
    Array.prototype.forEach.call(chips, function (chip) {
        var cat = getCat(panel.dataset.key);
        var a = unitIndex(cat, chip.dataset.from);
        var b = unitIndex(cat, chip.dataset.to);
        chip.classList.toggle('active', a === fromIdx && b === toIdx);
    });
}

/* ---------- 标签切换 ---------- */
function activate(key, updateHash) {
    var found = false;
    Array.prototype.forEach.call(tabsEl.querySelectorAll('.tab-btn'), function (btn) {
        var on = btn.dataset.key === key;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', String(on));
        if (on) found = true;
    });
    if (!found) return;
    Array.prototype.forEach.call(panelsEl.querySelectorAll('.tab-panel'), function (panel) {
        panel.classList.toggle('active', panel.dataset.key === key);
    });
    if (updateHash) history.replaceState(null, '', '#' + key);
}

/* ---------- 事件 ---------- */
tabsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.tab-btn');
    if (btn) activate(btn.dataset.key, true);
});

panelsEl.addEventListener('input', function (e) {
    var panel = e.target.closest('.tab-panel');
    if (!panel) return;
    if (e.target.classList.contains('conv-value')) updateResult(panel);
    if (e.target.classList.contains('table-value')) updateTable(panel);
});

panelsEl.addEventListener('change', function (e) {
    var panel = e.target.closest('.tab-panel');
    if (!panel) return;
    if (e.target.classList.contains('conv-from') || e.target.classList.contains('conv-to')) {
        updateResult(panel);
    }
});

panelsEl.addEventListener('click', function (e) {
    var panel = e.target.closest('.tab-panel');
    if (!panel) return;

    if (e.target.closest('.swap-btn')) {
        var fromSel = panel.querySelector('.conv-from');
        var toSel = panel.querySelector('.conv-to');
        var tmp = fromSel.value;
        fromSel.value = toSel.value;
        toSel.value = tmp;
        var v = parseFloat(panel.querySelector('.conv-value').value);
        var cat = getCat(panel.dataset.key);
        if (!isNaN(v)) {
            var out = convert(v, cat.units[Number(toSel.value)], cat.units[Number(fromSel.value)]);
            panel.querySelector('.conv-value').value = plainNumber(out, 3);
        }
        updateResult(panel);
        return;
    }

    var chip = e.target.closest('.chip');
    if (chip) {
        var cat2 = getCat(panel.dataset.key);
        var a = unitIndex(cat2, chip.dataset.from);
        var b = unitIndex(cat2, chip.dataset.to);
        if (a >= 0 && b >= 0) {
            panel.querySelector('.conv-from').value = a;
            panel.querySelector('.conv-to').value = b;
            updateResult(panel);
        }
    }
});

/* ---------- 初始化 ---------- */
render();
Array.prototype.forEach.call(panelsEl.querySelectorAll('.tab-panel'), function (panel) {
    updateResult(panel);
    updateTable(panel);
});
var initial = location.hash.replace('#', '');
activate(getCat(initial) ? initial : CATEGORIES[0].key, false);
