/* ===================================================================
   平键与键槽参数查询 —— 交互逻辑
   数据源：keypin-data.js（键槽设计查询.xlsx / 平键和键槽）
   =================================================================== */

(function () {
    'use strict';

    var KD = window.KeywayData;
    function $(id) { return document.getElementById(id); }
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    /* ---------------- Tab 切换 ---------------- */
    var tabBtns = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
    var tabPanels = Array.prototype.slice.call(document.querySelectorAll('.tab-panel'));

    function activateTab(btn) {
        tabBtns.forEach(function (b) {
            var on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
            b.tabIndex = on ? 0 : -1;
        });
        tabPanels.forEach(function (p) {
            p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab);
        });
    }
    tabBtns.forEach(function (btn) { btn.addEventListener('click', function () { activateTab(btn); }); });
    document.querySelector('.tab-bar').addEventListener('keydown', function (e) {
        var i = tabBtns.indexOf(document.activeElement);
        if (i < 0) return;
        var j = -1;
        if (e.key === 'ArrowRight') j = (i + 1) % tabBtns.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabBtns.length) % tabBtns.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabBtns.length - 1;
        if (j < 0) return;
        e.preventDefault();
        activateTab(tabBtns[j]);
        tabBtns[j].focus();
    });
    activateTab(tabBtns[0]);
    // 支持 ?tab=table 直接打开对照表
    var initialTab = new URLSearchParams(window.location.search).get('tab');
    if (initialTab) {
        var target = tabBtns.filter(function (b) { return b.dataset.tab === initialTab; })[0];
        if (target) activateTab(target);
    }

    /* ---------------- 偏差解析与展示 ----------------
       源表写法：
         "下偏差 / 上偏差"  → 如 "+0.02 / +0.06"
         "±0.0125"          → 对称偏差
       展示：上偏差在上、下偏差在下，不用斜杠。
    ------------------------------------------------ */
    function toNumber(token) {
        var t = String(token).trim();
        if (t === '0' || t === '+0' || t === '-0') return 0;
        return parseFloat(t);
    }
    function formatToken(token) {
        var t = String(token).trim();
        if (t === '' || isNaN(parseFloat(t))) return t;
        if (parseFloat(t) === 0) return '0';
        return (/^[+-]/.test(t) ? t : '+' + t);
    }
    function parseDev(text) {
        var s = String(text).trim();
        var m = s.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
        if (m) {
            return {
                raw: s,
                lowerText: formatToken(m[1]), upperText: formatToken(m[2]),
                lower: toNumber(m[1]), upper: toNumber(m[2]),
                symmetric: false
            };
        }
        var sm = s.match(/^±\s*(\d+(?:\.\d+)?)$/);
        if (sm) {
            var v = toNumber(sm[1]);
            return {
                raw: s,
                lowerText: formatToken('-' + sm[1].trim()), upperText: formatToken(sm[1]),
                lower: -v, upper: v, symmetric: true
            };
        }
        var n = toNumber(s);
        return {
            raw: s,
            lowerText: formatToken(s), upperText: formatToken(s),
            lower: n, upper: n, symmetric: true
        };
    }
    function signClass(v) { return v > 0 ? 'positive' : (v < 0 ? 'negative' : 'zero'); }
    function devStack(text, compact) {
        var d = parseDev(text);
        return '<span class="dev-stack' + (compact ? ' compact' : '') + '" title="源表写法：' + esc(d.raw) + '">' +
            '<span class="dev-line">' + (compact ? '' : '<span class="dev-k">上</span>') +
            '<span class="dev-v ' + signClass(d.upper) + '">' + esc(d.upperText) + '</span></span>' +
            '<span class="dev-line">' + (compact ? '' : '<span class="dev-k">下</span>') +
            '<span class="dev-v ' + signClass(d.lower) + '">' + esc(d.lowerText) + '</span></span>' +
            '</span>';
    }
    function devRange(text) {
        var d = parseDev(text);
        return d.lowerText + ' ~ ' + d.upperText;
    }

    /* ---------------- 直径匹配 ----------------
       区间规则：首档 6~8 两端均含；其余 ＞lo~hi 为 lo < d ≤ hi。
    ------------------------------------------------ */
    function findRow(d) {
        var rows = KD.rows;
        for (var i = 0; i < rows.length; i++) {
            var r = rows[i];
            if (i === 0 ? (d >= r.low && d <= r.high) : (d > r.low && d <= r.high)) return r;
        }
        return null;
    }

    function fitRow(label, code, text) {
        return '<div class="fit-row">' +
            '<div class="fit-who">' + label + '<code>' + code + '</code></div>' +
            devStack(text, false) + '</div>';
    }

    /* ---------------- 示意图标注跟随查询结果 ----------------
       图上 b / h / t / t₁ / d / (d−t) / (d+t₁) 用 id 定位，
       查询后写入实际数值；无结果时还原为符号。测量尺寸取公称值。
    ------------------------------------------------ */
    function fmtNum(v) {
        var n = Math.round(v * 1000) / 1000;
        return String(n);
    }
    function svgText(id, txt) {
        var el = $(id);
        if (el) el.textContent = txt;
    }
    function updateSchematic(row, d) {
        if (!row) {
            svgText('sv-b', 'b'); svgText('sv-h', 'h');
            svgText('sv-t', 't'); svgText('sv-t1', 't₁');
            svgText('sv-d', 'd'); svgText('sv-dmt', '(d−t)'); svgText('sv-dpt1', '(d+t₁)');
            return;
        }
        svgText('sv-b', 'b=' + fmtNum(row.b));
        svgText('sv-h', 'h=' + fmtNum(row.h));
        svgText('sv-t', 't=' + fmtNum(row.t));
        svgText('sv-t1', 't₁=' + fmtNum(row.t1));
        svgText('sv-d', 'd=' + fmtNum(d));
        svgText('sv-dmt', 'd−t=' + fmtNum(d - row.t));
        svgText('sv-dpt1', 'd+t₁=' + fmtNum(d + row.t1));
    }

    function renderResult(row, d) {
        var html = '';

        html += '<div class="section-label">轴槽/毂槽 宽度公差</div>' +
            '<div class="fit-grid">' +

            '<article class="fit-card" data-fit="loose">' +
            '<div class="fit-card-head"><span class="fit-name">较松</span><span class="fit-tag">间隙配合</span></div>' +
            fitRow('轴槽', 'H9', row.looseShaft) +
            fitRow('毂槽', 'D10', row.looseHub) +
            '</article>' +

            '<article class="fit-card" data-fit="normal">' +
            '<div class="fit-card-head"><span class="fit-name">一般</span><span class="fit-tag">过渡配合</span></div>' +
            fitRow('轴槽', 'N9', row.normalShaft) +
            fitRow('毂槽', 'JS9', row.normalHub) +
            '</article>' +

            '<article class="fit-card" data-fit="tight">' +
            '<div class="fit-card-head"><span class="fit-name">较紧</span><span class="fit-tag">过盈配合</span></div>' +
            fitRow('轴槽 / 毂槽', 'P9', row.tight) +
            '</article>' +

            '</div>';

        $('query-result').innerHTML = html;
        $('query-result').style.display = 'block';
        $('query-empty').style.display = 'none';
        $('query-error').style.display = 'none';
        updateSchematic(row, d);
    }

    function clearResult(msg) {
        $('query-result').style.display = 'none';
        $('query-result').innerHTML = '';
        updateSchematic(null, null);
        $('query-empty').style.display = msg ? 'none' : 'block';
        if (msg) {
            $('query-error').textContent = msg;
            $('query-error').style.display = 'block';
        } else {
            $('query-error').style.display = 'none';
        }
    }

    function runQuery(value) {
        if (value === '' || value === null || value === undefined) { clearResult(''); return; }
        var d = parseFloat(value);
        if (isNaN(d)) { clearResult('请输入有效的轴径数值。'); return; }
        var range = KD.meta.range;
        if (d < range[0] || d > range[1]) {
            clearResult('轴径 ' + d + ' mm 超出数据范围（' + range[0] + ' ~ ' + range[1] + ' mm）。');
            return;
        }
        var row = findRow(d);
        if (!row) { clearResult('未找到对应档位，请检查输入。'); return; }
        renderResult(row, d);
    }

    /* ---------------- 输入交互 ---------------- */
    var input = $('shaft-d');
    var timer = null;
    input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () { runQuery(input.value); }, 120);
    });
    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { clearTimeout(timer); runQuery(input.value); }
    });

    document.querySelectorAll('.chip[data-d]').forEach(function (chip) {
        chip.addEventListener('click', function () {
            input.value = chip.dataset.d;
            runQuery(input.value);
            $('query-result').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    /* ---------------- 对照表 ---------------- */
    (function buildTable() {
        var html = KD.rows.map(function (r) {
            return '<tr data-i="' + r.index + '" title="点击查询该轴径区间">' +
                '<td>' + esc(r.label) + '</td>' +
                '<td>' + r.b + '</td><td>' + r.h + '</td>' +
                '<td>' + devStack(r.looseShaft, true) + '</td>' +
                '<td>' + devStack(r.looseHub, true) + '</td>' +
                '<td>' + devStack(r.normalShaft, true) + '</td>' +
                '<td>' + devStack(r.normalHub, true) + '</td>' +
                '<td>' + devStack(r.tight, true) + '</td>' +
                '<td>' + r.t + '</td><td>' + devStack(r.tDev, true) + '</td>' +
                '<td>' + r.t1 + '</td><td>' + devStack(r.t1Dev, true) + '</td>' +
                '<td>' + r.r1 + '</td><td>' + r.r2 + '</td>' +
                '</tr>';
        }).join('');
        $('key-tbody').innerHTML = html;

        $('key-tbody').addEventListener('click', function (e) {
            var tr = e.target.closest('tr[data-i]');
            if (!tr) return;
            var r = KD.rows[Number(tr.dataset.i)];
            var mid = Math.round((r.low + r.high) / 2 * 10) / 10;
            input.value = mid;
            runQuery(input.value);
            activateTab(tabBtns[0]);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    })();

    /* ---------------- 初始化 ---------------- */
    runQuery(input.value);
})();
