(function () {
    "use strict";
    const DATA = window.THREAD_DATA;
    if (!DATA) return;

    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    // ---------- 标签页 ----------
    $$(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            $$(".tab-btn").forEach((b) => {
                const on = b === btn;
                b.classList.toggle("active", on);
                b.setAttribute("aria-selected", on ? "true" : "false");
            });
            $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + btn.dataset.tab));
        });
    });

    function setChips(attr, value) {
        $$(`.chip[${attr}]`).forEach((c) => c.classList.toggle("active", c.getAttribute(attr) === value));
    }

    // ---------- 普通螺纹 ----------
    const metricState = { series: "all", q: "", usage: "all" };
    const METRIC_SERIES = ["第一系列", "第二系列", "第三系列"];
    const METRIC_ALL = METRIC_SERIES.flatMap((s) => DATA.metric[s]);
    const METRIC_USAGE_OPTS = [["all", "全部"], ["coarse", "粗牙"], ["fine", "细牙"], ["avoid", "尽量避免选用"]];

    function matchMetric(r, q, mode) {
        if (metricState.usage === "coarse" && !r.coarse) return false;
        if (metricState.usage === "fine" && (r.coarse || r.avoid)) return false;
        if (metricState.usage === "avoid" && !r.avoid) return false;
        if (!q) return true;
        const q0 = q.toLowerCase();
        if (mode === "d") return String(r.d).toLowerCase() === q0;
        return String(r.P).toLowerCase() === q0 || String(r.mark).toLowerCase() === q0;
    }

    function markExample(items) {
        return `<div class="mark-example"><span class="ex-label">标记示例</span>` +
            items.map(([code, note]) => `<span class="ex-item"><code>${esc(code)}</code>${esc(note)}</span>`).join("") +
            "</div>";
    }

    const PROFILE_SVG = window.PROFILE_SVG || {};
    const PROFILE_FORMULA = window.PROFILE_FORMULA || {};
    const PROFILE_SUB = window.PROFILE_SUB || {};
    const PROFILE_NOTE = window.PROFILE_NOTE || {};

    function pipeProfile(key) {
        if (!PROFILE_SVG[key]) return "";
        return `<div class="pipe-profile">
            <div class="pipe-profile-svg">
                ${PROFILE_SVG[key]}
                <div class="pipe-profile-formula">${esc(PROFILE_FORMULA[key])}</div>
            </div>
            <div class="pipe-profile-info">
                <div class="pipe-profile-sub">${esc(PROFILE_SUB[key])}</div>
                <div class="pipe-profile-note">${esc(PROFILE_NOTE[key])}</div>
            </div>
        </div>`;
    }

    const METRIC_EXAMPLES = {
        "第一系列": [["M10", "粗牙，P=1.5 不标螺距"], ["M10×1.25", "细牙，须标螺距"], ["M10×1-LH", "左旋加 LH"]],
        "第二系列": [["M14", "粗牙，P=2 不标螺距"], ["M14×1.5", "细牙"], ["M14×1.25-LH", "左旋加 LH"]],
        "第三系列": [["M15×1.5", "P=1.5，须标螺距"], ["M15×1", "细牙，尽量避免选用"], ["M15×1.5-LH", "左旋加 LH"]],
    };
    const PIPE_EXAMPLES = {
        nonSealing: [["G1/2", "圆柱内螺纹"], ["G1/2A / G1/2B", "圆柱外螺纹 A/B 级"], ["G1/2-LH", "左旋"]],
        sealing: [["Rp1/2", "圆柱内螺纹"], ["Rc1/2", "圆锥内螺纹"], ["R1 1/2 / R2 1/2", "圆锥外螺纹"], ["Rc/R2 1/2", "螺纹副"]],
        taper: [["NPT 1/2", "圆锥管螺纹，右旋省略"], ["NPT 1/2-LH", "左旋"]],
        metricTaper: [["ZM10", "标准基准距离"], ["ZM10-S", "短基准距离"], ["ZM10/ZM10", "锥/锥配合"], ["Mc / Mp", "新版特征代号"]],
    };
    const TRAP_EXAMPLES = {
        "第一系列": [["Tr40×7", "单线右旋，P=7（优先）"], ["Tr40×7-LH", "左旋"], ["Tr40×14(P7)", "双线，导程 14、螺距 7"]],
        "第二系列": [["Tr50×8", "单线右旋，P=8（优先）"], ["Tr50×8-LH", "左旋"], ["Tr50×16(P8)", "双线，导程 16、螺距 8"]],
    };

    function colFilter(options, value, attr) {
        return `<select class="col-filter" ${attr} aria-label="按选用筛选">` +
            options.map(([v, t]) => `<option value="${v}"${v === value ? " selected" : ""}>${t}</option>`).join("") +
            "</select>";
    }

    function renderMetric() {
        const q = metricState.q.trim();
        const q0 = q.toLowerCase();
        // 优先按公称直径精确匹配；若无对应直径，再按螺距或螺纹标记精确匹配
        const mode = q && METRIC_ALL.some((r) => String(r.d).toLowerCase() === q0) ? "d" : "p";
        const host = $("#metric-blocks");
        const parts = [];
        METRIC_SERIES.forEach((series) => {
            if (metricState.series !== "all" && metricState.series !== series) return;
            const rows = DATA.metric[series].filter((r) => matchMetric(r, q, mode));
            let body = rows.map((r) => {
                const tags = [];
                if (r.coarse) tags.push('<span class="tag tag-green">粗牙</span>');
                if (r.avoid) tags.push('<span class="tag tag-amber">尽量避免选用</span>');
                if (!tags.length) tags.push('<span class="tag tag-plain">细牙</span>');
                return `<tr>
                    <td class="dim">${esc(r.d)}</td>
                    <td class="pitch-cell">${esc(r.P)}</td>
                    <td>${esc(r.d2)}</td>
                    <td>${esc(r.d1)}</td>
                    <td class="mark-cell">${esc(r.mark)}</td>
                    <td class="mark-cell">${tags.join(" ")}</td>
                </tr>`;
            }).join("");
            if (!body) body = '<tr><td colspan="6" class="section-empty">该系列无匹配规格</td></tr>';
            parts.push(`<div class="card" data-metric-card="${series}">
                <div class="card-title">${series}</div>
                ${markExample(METRIC_EXAMPLES[series])}
                <div class="table-wrap"><table class="data-table"><thead><tr>
                    <th>公称直径 d</th><th>螺距 P</th><th>中径 d2=D2</th>
                    <th>小径 d1=D1</th><th>螺纹标记</th>
                    <th>选用${colFilter(METRIC_USAGE_OPTS, metricState.usage, "data-metric-usage")}</th>
                </tr></thead><tbody>${body}</tbody></table></div>
            </div>`);
        });
        host.innerHTML = parts.join("");
    }

    $("#metric-search").addEventListener("input", (e) => { metricState.q = e.target.value; renderMetric(); });
    $$("[data-metric-series]").forEach((b) => b.addEventListener("click", () => {
        metricState.series = b.dataset.metricSeries;
        setChips("data-metric-series", metricState.series);
        renderMetric();
    }));
    $("#metric-blocks").addEventListener("change", (e) => {
        if (!e.target.matches("[data-metric-usage]")) return;
        metricState.usage = e.target.value;
        renderMetric();
    });

    // ---------- 管螺纹 ----------
    const pipeState = { q: "" };
    const PIPE_KEYS = ["nonSealing", "sealing", "taper", "metricTaper"];

    function renderPipe() {
        const q = pipeState.q.trim().toLowerCase();
        const host = $("#pipe-blocks");
        const parts = PIPE_KEYS.map((key) => {
            const g = DATA.pipe[key];
            const rows = g.rows.filter((r) => !q || r.some((c) => String(c).toLowerCase().includes(q)));
            const head = g.cols.map((c) => `<th>${esc(c)}</th>`).join("");
            let body = rows.map((r) => `<tr>${r.map((c, i) =>
                `<td${i === 0 ? ' class="dim"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("");
            if (!body) body = `<tr><td colspan="${g.cols.length}" class="section-empty">无匹配规格</td></tr>`;
            return `<div class="card" id="pipe-card-${key}">
                <div class="card-title">${esc(g.title)}</div>
                ${markExample(PIPE_EXAMPLES[key])}
                ${pipeProfile(key)}
                <div class="table-wrap"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
            </div>`;
        });
        host.innerHTML = parts.join("");
    }

    $("#pipe-search").addEventListener("input", (e) => { pipeState.q = e.target.value; renderPipe(); });
    $$("[data-pipe-jump]").forEach((b) => b.addEventListener("click", () => {
        pipeState.q = "";
        $("#pipe-search").value = "";
        renderPipe();
        const el = $("#pipe-card-" + b.dataset.pipeJump);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }));

    // ---------- 梯形螺纹 ----------
    const trapState = { series: "all", q: "", usage: "all", quickD: "" };
    const TRAP_SERIES = ["第一系列", "第二系列"];
    const TRAP_USAGE_OPTS = [["all", "全部"], ["优先", "优先"], ["非优先", "非优先"]];
    const trapAll = DATA.trapezoidal.diameters;

    function renderTrapPitch() {
        $("#trap-pitch-body").innerHTML = DATA.trapezoidal.pitch.map((r) => `<tr>
            <td class="dim">${esc(r.P)}</td><td>${esc(r.ac)}</td><td>${esc(r.H4)}</td>
            <td>${esc(r.R1)}</td><td>${esc(r.R2)}</td>
        </tr>`).join("");
    }

    function matchTrap(r, q, mode) {
        if (!q) return true;
        const q0 = q.toLowerCase();
        if (mode === "d") return String(r.d).toLowerCase() === q0;
        return String(r.P).toLowerCase() === q0;
    }

    function renderTrap() {
        const q = trapState.q.trim();
        const q0 = q.toLowerCase();
        // 优先按公称直径精确匹配；若无对应直径，再按螺距精确匹配
        const mode = q && trapAll.some((r) => String(r.d).toLowerCase() === q0) ? "d" : "p";
        const parts = [];
        TRAP_SERIES.forEach((series) => {
            if (trapState.series !== "all" && trapState.series !== series) return;
            const rows = trapAll.filter((r) => {
                if (r.series !== series) return false;
                if (trapState.usage === "优先" && !r.prefer) return false;
                if (trapState.usage === "非优先" && r.prefer) return false;
                if (trapState.quickD && String(r.d) !== trapState.quickD) return false;
                return matchTrap(r, q, mode);
            });
            let body = rows.map((r) => `<tr>
                <td class="dim">${esc(r.d)}</td>
                <td class="pitch-cell">${esc(r.P)}</td>
                <td>${esc(r.ac)}</td>
                <td>${esc(r.d2)}</td>
                <td>${esc(r.D4)}</td>
                <td>${esc(r.d3)}</td>
                <td>${esc(r.D1)}</td>
                <td class="mark-cell">${r.prefer ? '<span class="tag tag-green">优先</span>' : "—"}</td>
            </tr>`).join("");
            if (!body) body = '<tr><td colspan="8" class="section-empty">该系列无匹配规格</td></tr>';
            parts.push(`<div class="card" data-trap-card="${series}">
                <div class="card-title">${series}</div>
                ${markExample(TRAP_EXAMPLES[series])}
                <div class="table-wrap"><table class="data-table"><thead><tr>
                    <th>公称直径 d</th><th>螺距 P</th><th>间隙 ac</th>
                    <th>中径 d2=D2</th><th>大径 D4</th><th>小径 d3</th><th>小径 D1</th>
                    <th>选用${colFilter(TRAP_USAGE_OPTS, trapState.usage, "data-trap-usage")}</th>
                </tr></thead><tbody>${body}</tbody></table></div>
            </div>`);
        });
        $("#trap-blocks").innerHTML = parts.join("");
    }

    $("#trap-search").addEventListener("input", (e) => { trapState.q = e.target.value; renderTrap(); });
    $$("[data-trap-series]").forEach((b) => b.addEventListener("click", () => {
        trapState.series = b.dataset.trapSeries;
        setChips("data-trap-series", trapState.series);
        renderTrap();
    }));
    function syncTrapUsage() {
        $("#trap-prefer-only").classList.toggle("active", trapState.usage === "优先");
        $$("[data-trap-usage]").forEach((s) => { s.value = trapState.usage; });
        renderTrap();
    }
    $("#trap-prefer-only").addEventListener("click", () => {
        trapState.usage = trapState.usage === "优先" ? "all" : "优先";
        syncTrapUsage();
    });
    $("#tab-trap").addEventListener("change", (e) => {
        if (!e.target.matches("[data-trap-usage]")) return;
        trapState.usage = e.target.value;
        syncTrapUsage();
    });
    $$("[data-trap-d]").forEach((b) => b.addEventListener("click", () => {
        trapState.quickD = b.dataset.trapD;
        $$("[data-trap-d]").forEach((c) => c.classList.toggle("active", c === b && !!trapState.quickD));
        renderTrap();
    }));

    $("#metric-profile").innerHTML = PROFILE_SVG.metric || "";
    renderMetric();
    renderPipe();
    renderTrapPitch();
    renderTrap();
})();
