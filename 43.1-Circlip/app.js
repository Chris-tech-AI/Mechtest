(function () {
    "use strict";
    const DATA = window.CIRCLIP_DATA;
    if (!DATA) return;

    const $ = (s) => document.querySelector(s);
    const $$ = (s) => Array.from(document.querySelectorAll(s));
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    const TYPES = [
        { key: "holeA",  name: "孔用 A型", sub: "标准型", heavy: false },
        { key: "shaftA", name: "轴用 A型", sub: "标准型", heavy: false },
        { key: "holeB",  name: "孔用 B型", sub: "重型",   heavy: true  },
        { key: "shaftB", name: "轴用 B型", sub: "重型",   heavy: true  }
    ];
    const d3Label = (key) => key.startsWith("shaft") ? "d3挡圈内径" : "d3 挡圈外径";
    function headHtml(key) {
        const cols = ["h厚度", d3Label(key), "d2槽径", "m沟槽宽", "n最小边距"];
        return `<thead>
            <tr class="group-row">
                <th rowspan="2">公称规格 d1</th>
                <th colspan="2">挡圈</th>
                <th colspan="3" class="groove">沟槽</th>
            </tr>
            <tr class="col-row">
                ${cols.map((c) => `<th>${c}</th>`).join("")}
            </tr>
        </thead>`;
    }

    // ---------- 标签页 ----------
    $$(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => activateTab(btn.dataset.tab));
    });
    function activateTab(key) {
        $$(".tab-btn").forEach((b) => {
            const on = b.dataset.tab === key;
            b.classList.toggle("active", on);
            b.setAttribute("aria-selected", on ? "true" : "false");
        });
        $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + key));
    }

    // ---------- 四张数据表 + 动态示意图 ----------
    const tableState = {};
    TYPES.forEach(({ key }) => {
        tableState[key] = { q: "", hit: "" };
        const input = $("#" + key + "-search");
        input.addEventListener("input", (e) => {
            tableState[key].q = e.target.value.trim();
            tableState[key].hit = "";
            syncChips(key, tableState[key].q);
            renderTable(key);
        });
        renderTable(key);
    });

    function specOf(key, val) {
        const row = DATA[key].find((r) => parseFloat(r[0]) === val);
        return row ? { d1: +row[0], h: +row[1], d3: +row[2], d2: +row[3], m: +row[4], n: +row[5] } : null;
    }

    function paintDiagram(box, specBox, key, d) {
        const t = TYPES.find((x) => x.key === key);
        box.innerHTML = window.CirclipDiagram.buildSvg(key, d, t.name, t.sub, d3Label(key));
        if (specBox) {
            specBox.innerHTML = `<div class="current-spec-title"><span>当前规格参数</span><strong>d1 = ${esc(d.d1)}</strong></div>` +
                `<div class="spec-kv ring"><span>h 厚度</span><b>${esc(d.h)}</b></div>` +
                `<div class="spec-kv ring"><span>${d3Label(key)}</span><b>${esc(d.d3)}</b></div>` +
                `<div class="spec-kv groove"><span>d2 槽径</span><b>${esc(d.d2)}</b></div>` +
                `<div class="spec-kv groove"><span>m 沟槽宽</span><b>${esc(d.m)}</b></div>` +
                `<div class="spec-kv groove"><span>n 最小边距</span><b>${esc(d.n)}</b></div>`;
        }
    }

    function renderDiagram(key, q) {
        const box = $("#" + key + "-diagram");
        if (!box || !window.CirclipDiagram) return;
        const specBox = $("#" + key + "-spec");
        const val = q === "" ? 20 : parseFloat(q);
        const d = Number.isFinite(val) ? specOf(key, val) : null;
        if (!d) {
            box.innerHTML = `<div class="diagram-empty">${q === "" ? "请输入公称规格 d1" : "公称规格 " + esc(q) + " 无对应图示数据"}</div>`;
            if (specBox) specBox.innerHTML = "";
            return;
        }
        paintDiagram(box, specBox, key, d);
    }

    function syncChips(key, val) {
        $$(`[data-table-d="${key}"]`).forEach((c) => {
            c.classList.toggle("active", c.dataset.d === val);
        });
    }

    $$("[data-table-d]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const key = btn.dataset.tableD;
            const val = btn.dataset.d;
            tableState[key].q = val;
            tableState[key].hit = "";
            $("#" + key + "-search").value = val;
            syncChips(key, val);
            renderTable(key);
        });
    });

    function renderTable(key) {
        const q = tableState[key].q;
        const rows = DATA[key].filter((r) => {
            if (!q) return true;
            return r[0].includes(q) || parseFloat(r[0]) === parseFloat(q);
        });
        const body = rows.length
            ? rows.map((r) => {
                const hit = tableState[key].hit && parseFloat(r[0]) === parseFloat(tableState[key].hit);
                return `<tr${hit ? ' class="row-hit"' : ""}>` +
                    `<td class="dim">${esc(r[0])}</td>` +
                    r.slice(1).map((v) => `<td>${esc(v)}</td>`).join("") + "</tr>";
            }).join("")
            : `<tr><td colspan="6" class="section-empty">无匹配规格</td></tr>`;
        $("#" + key + "-table").innerHTML = headHtml(key) + `<tbody>${body}</tbody>`;
        if (tableState[key].hit) {
            const el = $("#" + key + "-table .row-hit");
            if (el) el.scrollIntoView({ block: "nearest" });
        }
        renderDiagram(key, tableState[key].q !== "" ? tableState[key].q : tableState[key].hit);
    }

    // ---------- 弹性挡圈查询：以动态装配示意图代替结果卡片 ----------
    const queryInput = $("#query-d");
    const queryType = $("#query-type");
    let queryView = "holeA";   // 「全部型式」时当前预览的型式

    function renderQuery() {
        const raw = queryInput.value.trim();
        const q = raw === "" ? NaN : parseFloat(raw);
        const type = queryType.value;
        $$("[data-query-d]").forEach((c) => c.classList.toggle("active", raw !== "" && parseFloat(c.dataset.queryD) === q));

        const box = $("#query-diagram"), specBox = $("#query-spec");
        if (!box) return;
        const keys = TYPES.filter((t) => type === "all" || t.key === type);
        if (!Number.isFinite(q)) {
            box.innerHTML = `<div class="diagram-empty">请输入公称规格 d1，显示对应型式的装配示意图</div>`;
            if (specBox) specBox.innerHTML = "";
            return;
        }
        const avail = keys.filter((t) => !!specOf(t.key, q));
        if (!avail.length) {
            const pool = keys.flatMap((t) => DATA[t.key].map((r) => parseFloat(r[0])));
            const uniq = [...new Set(pool)].sort((a, b) => Math.abs(a - q) - Math.abs(b - q)).slice(0, 6);
            const sug = uniq.map((d) => `<button class="chip sm" data-query-d="${d}">${d}</button>`).join(" ");
            box.innerHTML = `<div class="diagram-empty"><strong>公称规格 ${esc(raw)} 在所选型式中无对应数据</strong><div class="near-list">邻近规格：${sug}</div></div>`;
            if (specBox) specBox.innerHTML = "";
            return;
        }
        if (!avail.some((t) => t.key === queryView)) queryView = avail[0].key;
        const d = specOf(queryView, q);
        paintDiagram(box, specBox, queryView, d);
        if (keys.length > 1) {
            const bar = `<div class="query-views"><span>预览型式</span>` + keys.map((t) =>
                `<button class="qview-btn${t.key === queryView ? " active" : ""}" data-qview="${t.key}" ${avail.some((a) => a.key === t.key) ? "" : "disabled"}>${t.name}</button>`
            ).join("") + `</div>`;
            box.insertAdjacentHTML("afterbegin", bar);
        }
    }

    queryInput.addEventListener("input", renderQuery);
    queryType.addEventListener("change", renderQuery);
    $$("[data-query-d]").forEach((btn) => {
        btn.addEventListener("click", () => {
            queryInput.value = btn.dataset.queryD;
            renderQuery();
        });
    });

    // 查询图示区：预览型式切换 + 邻近规格回填
    $("#query-diagram").addEventListener("click", (e) => {
        const nearBtn = e.target.closest("[data-query-d]");
        if (nearBtn) {
            queryInput.value = nearBtn.dataset.queryD;
            renderQuery();
            return;
        }
        const viewBtn = e.target.closest("[data-qview]");
        if (viewBtn && !viewBtn.disabled) {
            queryView = viewBtn.dataset.qview;
            renderQuery();
        }
    });

    renderQuery();
})();
