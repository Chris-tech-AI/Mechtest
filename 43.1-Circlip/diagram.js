/* 弹性挡圈动态装配示意图：按输入规格实时生成 SVG，版式与 samples/*_d20.svg 一致。
   正视图采用用户提供的标准外形图（samples/front_*.png），形状固定；剖面与标注随参数联动。
   每个 SVG 的 defs id 按标签页 key 唯一化，避免隐藏标签页内重复 id 导致 pattern 失效。 */
(function () {
    "use strict";
    const W = 1440, H = 1045;

    const C = {
        bg: "#FFFFFF", head: "#f0fdf4", ink: "#0F172A", sub: "#475569",
        muted: "#94A3B8", line: "#334155",
        blue: "#15803d", blue2: "#16a34a", bluefill: "#dcfce7",
        part: "#EFF6FF", metal: "#E2E8F0", hatch: "#94A3B8",
        orange: "#F59E0B", orangeBg: "#FEF3C7",
        dim: "#475569", ext: "#64748B"
    };

    // 正视图按 target_h=300（单图）/210（轴用A双图）缩放；r、dx、dy 与 target_h 同比例
    const FRONTS = {
        holeA: [{ file: "samples/front_holeA.png", x: 330, y: 320, h: 300, w: 312.66,
                  dx: -0.21, dy: 3.22, r: 152.40, rot: true }],
        holeB: [{ file: "samples/front_holeB.png", x: 330, y: 320, h: 300, w: 312.83,
                  dx: -0.31, dy: 3.19, r: 150.89, rot: true }],
        shaftA: [
            { file: "samples/front_shaftA.png", x: 195, y: 320, h: 210, w: 192.30,
              dx: -0.16, dy: -5.66, r: 94.75, rot: false, caption: "d1 ≥ 10" },
            { file: "samples/front_shaftA_small.png", x: 475, y: 320, h: 210, w: 184.59,
              dx: -0.10, dy: -8.72, r: 91.03, rot: false, caption: "d1 ≤ 9" }
        ],
        shaftB: [{ file: "samples/front_shaftB.png", x: 330, y: 320, h: 300, w: 275.95,
                   dx: -0.15, dy: -8.00, r: 137.80, rot: false }]
    };

    const fmt = (v) => String(+(+v).toFixed(4));
    const f1 = (v) => v.toFixed(1);
    const esc = (s) => String(s).replace(/[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    function defs(key) {
        const hm = "hatch-metal-" + key, hp = "hatch-part-" + key;
        const ar = "arr-" + key, la = "leaderArrow-" + key;
        return `<defs>
  <pattern id="${hm}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <line x1="0" y1="0" x2="0" y2="12" stroke="${C.hatch}" stroke-width="2"/>
  </pattern>
  <pattern id="${hp}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(135)">
    <line x1="0" y1="0" x2="0" y2="12" stroke="#93C5FD" stroke-width="2"/>
  </pattern>
  <marker id="${ar}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
    <path d="M0,0 L10,5 L0,10 z" fill="${C.dim}"/>
  </marker>
  <marker id="${la}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
    <path d="M0,0 L10,5 L0,10 z" fill="${C.ext}"/>
  </marker>
  <style>
    .t { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; }
    .dimline { stroke: ${C.dim}; stroke-width: 1.5; fill: none; }
    .extline { stroke: ${C.ext}; stroke-width: 1; fill: none; }
    .leader { stroke: ${C.ext}; stroke-width: 1.2; fill: none; }
    .center { stroke: ${C.muted}; stroke-width: 1.4; stroke-dasharray: 22 6 4 6; fill: none; }
    .outline { stroke: ${C.ink}; stroke-width: 2.6; fill: none; stroke-linejoin: round; stroke-linecap: round; }
    .val { font-family: "Microsoft YaHei", sans-serif; font-size: 19px; font-weight: 700; fill: ${C.ink}; }
    .lbl { font-family: "Microsoft YaHei", sans-serif; font-size: 17px; fill: ${C.sub}; }
  </style>
</defs>`;
    }

    function frontViewFull(key, d, d3label) {
        const ar = "url(#arr-" + key + ")";
        const s = [];
        FRONTS[key].forEach((o) => {
            const x = o.x - o.w / 2, y = o.y - o.h / 2;
            const rot = o.rot ? ` transform="rotate(180 ${f1(o.x)} ${f1(o.y)})"` : "";
            s.push(`<image x="${f1(x)}" y="${f1(y)}" width="${f1(o.w)}" height="${f1(o.h)}"${rot} href="${o.file}" preserveAspectRatio="xMidYMid meet"/>`);
            const scx = o.x + o.dx, scy = o.y + o.dy;
            s.push(`<line class="dimline" x1="${f1(scx - o.r)}" y1="${f1(scy)}" x2="${f1(scx + o.r)}" y2="${f1(scy)}" marker-start="${ar}" marker-end="${ar}"/>`);
            if (o.caption) {
                s.push(`<text class="lbl" x="${f1(o.x)}" y="${f1(y + o.h + 28)}" text-anchor="middle" style="fill:${C.blue};font-weight:700">${o.caption}</text>`);
            }
        });
        const first = FRONTS[key][0];
        const text = FRONTS[key].length > 1
            ? `d3 = ${fmt(d.d3)}`
            : `${d3label} = ${fmt(d.d3)}`;
        s.push(`<text class="val" x="${f1(first.x + first.dx)}" y="${f1(first.y + first.dy - 14)}" text-anchor="middle">${text}</text>`);
        return s.join("\n");
    }

    function sideView(key, x, y0, h, d3) {
        const ar = "url(#arr-" + key + ")";
        const Sf = 180 / d3;   // 侧视总高恒定 200px
        const hpx = Math.max(8.0, h * Sf);
        const height = 200.0;
        const y1 = y0 - height / 2, y2 = y0 + height / 2;
        const x1 = x - hpx / 2, x2 = x + hpx / 2;
        const dy = y1 - 30;
        return [
            `<line class="center" x1="${f1(x-50)}" y1="${f1(y0)}" x2="${f1(x+50)}" y2="${f1(y0)}"/>`,
            `<rect x="${f1(x1)}" y="${f1(y1)}" width="${f1(hpx)}" height="${f1(height)}" fill="#FFFFFF" stroke="${C.blue}" stroke-width="2.4" rx="2"/>`,
            `<rect x="${f1(x1)}" y="${f1(y1)}" width="${f1(hpx)}" height="24" fill="${C.blue2}"/>`,
            `<rect x="${f1(x1)}" y="${f1(y2-24)}" width="${f1(hpx)}" height="24" fill="${C.blue2}"/>`,
            `<line class="extline" x1="${f1(x1)}" y1="${f1(y1-8)}" x2="${f1(x1)}" y2="${f1(dy-8)}"/>`,
            `<line class="extline" x1="${f1(x2)}" y1="${f1(y1-8)}" x2="${f1(x2)}" y2="${f1(dy-8)}"/>`,
            `<line class="dimline" x1="${f1(x1)}" y1="${f1(dy)}" x2="${f1(x2)}" y2="${f1(dy)}" marker-start="${ar}" marker-end="${ar}"/>`,
            `<text class="val" x="${f1(x+18)}" y="${f1(dy+6)}">h ${fmt(h)}</text>`
        ].join("\n");
    }

    function hdim(key, x1, x2, y, label, extFrom, labelPos) {
        const ar = "url(#arr-" + key + ")";
        const s = [];
        if (extFrom != null) {
            s.push(`<line class="extline" x1="${f1(x1)}" y1="${f1(extFrom)}" x2="${f1(x1)}" y2="${f1(y-7)}"/>`);
            s.push(`<line class="extline" x1="${f1(x2)}" y1="${f1(extFrom)}" x2="${f1(x2)}" y2="${f1(y-7)}"/>`);
        }
        s.push(`<line class="dimline" x1="${f1(x1)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y)}" marker-start="${ar}" marker-end="${ar}"/>`);
        let tx = (x1 + x2) / 2, anchor = "middle";
        if (labelPos === "left") { tx = x1 - 12; anchor = "end"; }
        else if (labelPos === "right") { tx = x2 + 12; anchor = "start"; }
        s.push(`<text class="val" x="${f1(tx)}" y="${f1(y-9)}" text-anchor="${anchor}">${label}</text>`);
        return s.join("\n");
    }

    function vdim(key, y1, y2, x, label, extTo) {
        const ar = "url(#arr-" + key + ")";
        const s = [];
        if (extTo != null) {
            const xe = extTo < x ? x - 7 : x + 7;
            s.push(`<line class="extline" x1="${f1(extTo)}" y1="${f1(y1)}" x2="${f1(xe)}" y2="${f1(y1)}"/>`);
            s.push(`<line class="extline" x1="${f1(extTo)}" y1="${f1(y2)}" x2="${f1(xe)}" y2="${f1(y2)}"/>`);
        }
        s.push(`<line class="dimline" x1="${f1(x)}" y1="${f1(y1)}" x2="${f1(x)}" y2="${f1(y2)}" marker-start="${ar}" marker-end="${ar}"/>`);
        s.push(`<text class="val" x="${f1(x-14)}" y="${f1((y1 + y2) / 2 + 6)}" text-anchor="end">${label}</text>`);
        return s.join("\n");
    }

    function assembly(key, y0, d, hole) {
        // 纵向（d1/d2 直径方向）总高 300px，为原 600px 的一半；
        // 横向 m/n/h 保持原 600/d1 比例，避免沟槽与尺寸箭头被压扁。
        const Sy = 300 / d.d1, Sx = 600 / d.d1;
        const R1 = d.d1 / 2 * Sy;
        const yTop = y0 - R1, yBot = y0 + R1;
        const wall = 42.0, xStart = 190.0, xEnd = 1160.0;
        const xGR = xEnd - d.n * Sx, xGL = xGR - d.m * Sx;
        const xCL = xGL, xCR = xCL + d.h * Sx;
        const t = Math.abs(d.d2 - d.d1) / 2 * Sy;
        const reach = 0.8 * Sy;
        const hm = "url(#hatch-metal-" + key + ")";
        const hp = "url(#hatch-part-" + key + ")";
        const s = [`<line class="center" x1="${f1(xStart-30)}" y1="${f1(y0)}" x2="${f1(xEnd+70)}" y2="${f1(y0)}"/>`];
        let yRefG;

        if (hole) {
            const yg = yTop - t, ygb = yBot + t;
            const top = `M ${f1(xStart)},${f1(yTop-wall)} L ${f1(xEnd)},${f1(yTop-wall)} L ${f1(xEnd)},${f1(yTop)} L ${f1(xGR)},${f1(yTop)} L ${f1(xGR)},${f1(yg)} L ${f1(xGL)},${f1(yg)} L ${f1(xGL)},${f1(yTop)} L ${f1(xStart)},${f1(yTop)} Z`;
            const bot = `M ${f1(xStart)},${f1(yBot+wall)} L ${f1(xEnd)},${f1(yBot+wall)} L ${f1(xEnd)},${f1(yBot)} L ${f1(xGR)},${f1(yBot)} L ${f1(xGR)},${f1(ygb)} L ${f1(xGL)},${f1(ygb)} L ${f1(xGL)},${f1(yBot)} L ${f1(xStart)},${f1(yBot)} Z`;
            [top, bot].forEach((path) => {
                s.push(`<path d="${path}" fill="${C.metal}" stroke="${C.line}" stroke-width="2.4"/>`);
                s.push(`<path d="${path}" fill="${hm}"/>`);
            });
            s.push(`<rect x="${f1(xGL)}" y="${f1(yg)}" width="${f1(d.m*Sx)}" height="${f1(t)}" fill="${C.orangeBg}" opacity="0.9"/>`);
            s.push(`<rect x="${f1(xGL)}" y="${f1(yBot)}" width="${f1(d.m*Sx)}" height="${f1(t)}" fill="${C.orangeBg}" opacity="0.9"/>`);
            s.push(`<rect x="${f1(xCL)}" y="${f1(yg)}" width="${f1(d.h*Sx)}" height="${f1(t+reach)}" fill="${C.blue2}" stroke="${C.blue}" stroke-width="2"/>`);
            s.push(`<rect x="${f1(xCL)}" y="${f1(yBot-reach)}" width="${f1(d.h*Sx)}" height="${f1(t+reach)}" fill="${C.blue2}" stroke="${C.blue}" stroke-width="2"/>`);
            const px1 = xStart + 520, pyTop = yTop, pyBot = yBot;
            s.push(`<rect x="${f1(px1)}" y="${f1(pyTop)}" width="${f1(xCL-px1)}" height="${f1(pyBot-pyTop)}" fill="${C.part}" stroke="${C.blue}" stroke-width="2"/>`);
            s.push(`<rect x="${f1(px1)}" y="${f1(pyTop)}" width="${f1(xCL-px1)}" height="${f1(pyBot-pyTop)}" fill="${hp}"/>`);
            s.push(`<text class="lbl" x="${f1(px1+32)}" y="${f1(y0-16)}">孔内零件</text>`);
            s.push(`<text class="lbl" x="${f1(px1+32)}" y="${f1(y0+22)}">（被挡圈限位）</text>`);
            yRefG = yg;
        } else {
            const yg = yTop + t, ygb = yBot - t;
            const axis = `M ${f1(xStart)},${f1(yTop)} L ${f1(xGL)},${f1(yTop)} L ${f1(xGL)},${f1(yg)} L ${f1(xGR)},${f1(yg)} L ${f1(xGR)},${f1(yTop)} L ${f1(xEnd)},${f1(yTop)} L ${f1(xEnd)},${f1(yBot)} L ${f1(xGR)},${f1(yBot)} L ${f1(xGR)},${f1(ygb)} L ${f1(xGL)},${f1(ygb)} L ${f1(xGL)},${f1(yBot)} L ${f1(xStart)},${f1(yBot)} Z`;
            s.push(`<path d="${axis}" fill="${C.metal}" stroke="${C.line}" stroke-width="2.4"/>`);
            s.push(`<path d="${axis}" fill="${hm}"/>`);
            s.push(`<rect x="${f1(xGL)}" y="${f1(yTop)}" width="${f1(d.m*Sx)}" height="${f1(t)}" fill="${C.orangeBg}" opacity="0.9"/>`);
            s.push(`<rect x="${f1(xGL)}" y="${f1(ygb)}" width="${f1(d.m*Sx)}" height="${f1(t)}" fill="${C.orangeBg}" opacity="0.9"/>`);
            s.push(`<rect x="${f1(xCL)}" y="${f1(yTop-reach)}" width="${f1(d.h*Sx)}" height="${f1(t+reach)}" fill="${C.blue2}" stroke="${C.blue}" stroke-width="2"/>`);
            s.push(`<rect x="${f1(xCL)}" y="${f1(ygb)}" width="${f1(d.h*Sx)}" height="${f1(t+reach)}" fill="${C.blue2}" stroke="${C.blue}" stroke-width="2"/>`);
            const px1 = xStart + 520;
            [[yTop-wall, wall], [yBot, wall]].forEach(([yy, hh]) => {
                s.push(`<rect x="${f1(px1)}" y="${f1(yy)}" width="${f1(xCL-px1)}" height="${f1(hh)}" fill="${C.part}" stroke="${C.blue}" stroke-width="2"/>`);
                s.push(`<rect x="${f1(px1)}" y="${f1(yy)}" width="${f1(xCL-px1)}" height="${f1(hh)}" fill="${hp}"/>`);
            });
            s.push(`<text class="lbl" x="${f1(px1+30)}" y="${f1(yTop-wall/2+6)}">轴上零件（被挡圈限位）</text>`);
            s.push(`<text class="lbl" x="${f1(xStart+90)}" y="${f1(y0+6)}">轴</text>`);
            yRefG = yg;
        }

        s.push(vdim(key, yTop, yBot, 140, `d1 = ${fmt(d.d1)}`, xStart));
        s.push(vdim(key, yRefG, 2 * y0 - yRefG, 1280, `d2 = ${fmt(d.d2)}`, xCR));
        s.push(hdim(key, xGL, xGR, 610, `m ${fmt(d.m)}`, yTop - wall * 0.55, "left"));
        s.push(hdim(key, xGR, xEnd, 610, `n ${fmt(d.n)}`, yTop - wall * 0.55, "right"));
        return s.join("\n");
    }

    function buildSvg(key, d, name, sub, d3label) {
        const hole = key.startsWith("hole");
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}弹性挡圈 d1=${fmt(d.d1)} 装配示意图">
${defs(key)}
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect x="0" y="0" width="${W}" height="76" fill="${C.head}"/>
<rect x="0" y="72" width="${W}" height="4" fill="${C.blue}"/>
<text class="t" x="60" y="48" font-size="32" font-weight="700" fill="${C.ink}">${esc(name)}弹性挡圈 · 装配示意图</text>
<rect x="1150" y="16" width="230" height="44" rx="22" fill="${C.blue}"/>
<text class="t" x="1265" y="45" text-anchor="middle" font-size="20" font-weight="700" fill="#FFFFFF">${hole ? "装在孔内" : "装在轴上"}</text>

<text class="t" x="60" y="122" font-size="19" font-weight="700" fill="${C.blue}">① 挡圈正视图</text>
${frontViewFull(key, d, d3label)}
<text class="t" x="1040" y="122" font-size="19" font-weight="700" fill="${C.blue}">② 侧视厚度图</text>
${sideView(key, 1150, 300, d.h, d.d3)}

<g transform="translate(940, 440)">
  <rect x="0" y="0" width="18" height="18" rx="2" fill="${C.blue2}"/>
  <text class="t" x="30" y="15" font-size="16" fill="${C.sub}">弹性挡圈</text>
  <rect x="150" y="0" width="18" height="18" rx="2" fill="${C.metal}" stroke="${C.hatch}"/>
  <text class="t" x="180" y="15" font-size="16" fill="${C.sub}">${hole ? "孔壁 / 机座" : "轴"}</text>
  <rect x="0" y="34" width="18" height="18" rx="2" fill="${C.orangeBg}" stroke="${C.orange}"/>
  <text class="t" x="30" y="49" font-size="16" fill="${C.sub}">卡簧沟槽</text>
  <rect x="150" y="34" width="18" height="18" rx="2" fill="${C.part}" stroke="#93C5FD"/>
  <text class="t" x="180" y="49" font-size="16" fill="${C.sub}">被限位零件</text>
</g>

<line x1="60" y1="525" x2="${W-60}" y2="525" stroke="#CBD5E1" stroke-width="1.5"/>
<text class="t" x="60" y="560" font-size="19" font-weight="700" fill="${C.blue}">③ 轴向装配剖面（挡圈嵌入沟槽，限位零件）</text>
${assembly(key, 820, d, hole)}
</svg>`;
    }

    window.CirclipDiagram = { buildSvg };
})();
