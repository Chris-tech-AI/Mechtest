/* ============================================================
   形位公差模块 —— 矢量符号 / 公差带示意 / 公差框格
   全部用内联 SVG 绘制，不依赖系统 GD&T 字体。
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- 14 个标准几何特征符号（viewBox 0 0 48 32） ---------- */
  const SYMBOL_PATHS = {
    straightness: '<line x1="6" y1="16" x2="42" y2="16"/>',
    flatness: '<path d="M10 23 L18 9 L42 9 L34 23 Z"/>',
    circularity: '<circle cx="24" cy="16" r="10"/>',
    cylindricity: '<circle cx="24" cy="16" r="8"/><path d="M10 26 L20 6"/><path d="M28 26 L38 6"/>',
    profileLine: '<path d="M8 22 A16 14 0 0 1 40 22"/>',
    profileSurface: '<path d="M10 20 A14 12 0 0 1 38 20"/><line x1="8" y1="24" x2="40" y2="24"/>',
    parallelism: '<path d="M16 26 L24 6"/><path d="M27 26 L35 6"/>',
    perpendicularity: '<line x1="10" y1="23" x2="38" y2="23"/><line x1="24" y1="23" x2="24" y2="5"/>',
    angularity: '<path d="M10 26 L38 26"/><path d="M10 26 L32 8"/>',
    position: '<circle cx="24" cy="16" r="9"/><line x1="24" y1="3" x2="24" y2="29"/><line x1="11" y1="16" x2="37" y2="16"/>',
    coaxiality: '<circle cx="24" cy="16" r="10"/><circle cx="24" cy="16" r="5"/>',
    symmetry: '<line x1="7" y1="16" x2="41" y2="16"/><line x1="14" y1="9" x2="34" y2="9"/><line x1="14" y1="23" x2="34" y2="23"/>',
    circularRunout: '<path d="M11 25 L34 8"/><path d="M26 8 L34 8 L34 16"/>',
    totalRunout: '<path d="M9 25 L23 10"/><path d="M16 10 L23 10 L23 17"/><path d="M22 25 L36 10"/><path d="M29 10 L36 10 L36 17"/>'
  };

  function symbol(key, cls) {
    const body = SYMBOL_PATHS[key] || '';
    return '<svg class="gdt-sym ' + (cls || '') + '" viewBox="0 0 48 32" role="img" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      body + '</g></svg>';
  }

  /* ---------- 公差带示意（viewBox 0 0 240 120） ----------
     配色语义：
       .z-part  零件实际轮廓（深灰实线）
       .z-tol   公差带（蓝底 + 蓝虚线边界）
       .z-base  基准（深蓝粗线 / 基准三角）
       .z-theo  理论正确轮廓（蓝色点划线）
       .z-txt   标注文字
  ----------------------------------------------------------- */
  const ZONES = {
    straightness: `
      <rect class="z-tol" x="36" y="48" width="168" height="18" rx="1"/>
      <path class="z-part" d="M36 59 C70 50 96 64 132 54 S186 61 204 55"/>
      <line class="z-base" x1="24" y1="57" x2="216" y2="57" stroke-dasharray="4 4" opacity=".45"/>
      <text class="z-txt" x="210" y="45">t</text>
      <text class="z-txt z-sub" x="36" y="88">给定平面内：两平行直线间距 t</text>`,

    flatness: `
      <polygon class="z-tol" points="36,58 78,34 204,34 162,58"/>
      <polygon class="z-tol2" points="36,76 78,52 204,52 162,76"/>
      <line class="z-part" x1="36" y1="68" x2="162" y2="68"/>
      <line class="z-part" x1="78" y1="44" x2="204" y2="44"/>
      <path class="z-part" d="M58 64 L84 49 L110 61 L140 47 L168 59 L186 50"/>
      <text class="z-txt" x="196" y="46">t</text>
      <text class="z-txt z-sub" x="36" y="98">两平行平面间距 t</text>`,

    circularity: `
      <circle class="z-tol" cx="84" cy="56" r="36"/>
      <circle class="z-tol" cx="84" cy="56" r="28"/>
      <path class="z-part" d="M84 22 C102 23 119 37 118 56 C117 75 101 90 83 90 C63 90 49 74 50 55 C51 37 66 21 84 22 Z"/>
      <line class="z-base" x1="84" y1="56" x2="84" y2="20" stroke-dasharray="3 3"/>
      <text class="z-txt" x="122" y="44">t = R−r</text>
      <text class="z-txt z-sub" x="36" y="105">同一正截面：两同心圆半径差 t</text>`,

    cylindricity: `
      <ellipse class="z-tol" cx="92" cy="40" rx="42" ry="13"/>
      <ellipse class="z-tol" cx="92" cy="78" rx="42" ry="13"/>
      <path class="z-tol" d="M50 40 L50 78 M134 40 L134 78"/>
      <ellipse class="z-tol" cx="92" cy="40" rx="35" ry="10"/>
      <ellipse class="z-tol" cx="92" cy="78" rx="35" ry="10"/>
      <path class="z-tol" d="M57 40 L57 78 M127 40 L127 78"/>
      <path class="z-part" d="M62 40 L62 78 M122 40 L122 78"/>
      <text class="z-txt" x="142" y="46">t</text>
      <text class="z-txt z-sub" x="36" y="106">两同轴圆柱面半径差 t（含圆度+素线）</text>`,

    parallelism: `
      <rect class="z-base" x="30" y="88" width="180" height="10" rx="1"/>
      <text class="z-txt" x="204" y="97">A</text>
      <rect class="z-tol" x="44" y="30" width="152" height="16" rx="1"/>
      <line class="z-base" x1="36" y1="38" x2="204" y2="38" stroke-dasharray="5 4" opacity=".5"/>
      <path class="z-part" d="M50 42 C88 34 128 44 190 38"/>
      <text class="z-txt" x="200" y="28">t ∥ A</text>
      <text class="z-txt z-sub" x="36" y="114">平行于基准 A 的两平行面间距 t</text>`,

    perpendicularity: `
      <rect class="z-base" x="30" y="90" width="180" height="10" rx="1"/>
      <text class="z-txt" x="204" y="99">A</text>
      <rect class="z-tol" x="92" y="22" width="16" height="68" rx="1"/>
      <line class="z-base" x1="100" y1="16" x2="100" y2="90" stroke-dasharray="5 4" opacity=".5"/>
      <path class="z-part" d="M96 26 C102 46 94 62 100 84"/>
      <text class="z-txt" x="114" y="24">t ⊥ A</text>
      <text class="z-txt z-sub" x="36" y="114">垂直于基准 A 的两平行面间距 t</text>`,

    angularity: `
      <rect class="z-base" x="30" y="90" width="180" height="10" rx="1"/>
      <text class="z-txt" x="204" y="99">A</text>
      <g transform="rotate(-28 100 88)">
        <rect class="z-tol" x="92" y="18" width="16" height="70" rx="1"/>
        <line class="z-theo" x1="100" y1="14" x2="100" y2="88"/>
        <path class="z-part" d="M96 22 C102 42 94 60 100 82"/>
        <text class="z-txt" x="114" y="22">t</text>
      </g>
      <path class="z-base" d="M156 90 A56 56 0 0 0 145 64" fill="none"/>
      <text class="z-txt" x="160" y="72">α</text>
      <text class="z-txt z-sub" x="36" y="114">与基准 A 成理论正确角 α 的两平行面间距 t</text>`,

    coaxiality: `
      <line class="z-base" x1="24" y1="56" x2="216" y2="56" stroke-dasharray="8 4 2 4"/>
      <text class="z-txt" x="212" y="46">A</text>
      <rect class="z-tol" x="66" y="34" width="108" height="44" rx="2"/>
      <ellipse class="z-tol" cx="66" cy="56" rx="12" ry="22"/>
      <ellipse class="z-tol" cx="174" cy="56" rx="12" ry="22"/>
      <line class="z-part" x1="78" y1="44" x2="162" y2="44"/>
      <line class="z-part" x1="78" y1="68" x2="162" y2="68"/>
      <text class="z-txt" x="180" y="34">⌀t</text>
      <text class="z-txt z-sub" x="36" y="106">与基准轴线 A 同轴、直径 t 的圆柱公差带</text>`,

    symmetry: `
      <rect class="z-base" x="30" y="88" width="180" height="9" rx="1"/>
      <line class="z-base" x1="30" y1="56" x2="210" y2="56" stroke-dasharray="8 4 2 4"/>
      <text class="z-txt" x="204" y="98">A</text>
      <rect class="z-tol" x="58" y="42" width="124" height="28" rx="1"/>
      <line class="z-theo" x1="50" y1="56" x2="190" y2="56"/>
      <line class="z-part" x1="58" y1="62" x2="182" y2="62"/>
      <line class="z-part" x1="58" y1="50" x2="182" y2="50"/>
      <text class="z-txt" x="186" y="40">t</text>
      <text class="z-txt z-sub" x="36" y="112">相对基准中心面 A 对称、间距 t 的两平行面</text>`,

    circularRunout: `
      <line class="z-base" x1="24" y1="56" x2="216" y2="56" stroke-dasharray="8 4 2 4"/>
      <text class="z-txt" x="210" y="46">A</text>
      <rect class="z-part" x="62" y="36" width="116" height="40" rx="2"/>
      <line class="z-tol" x1="62" y1="40" x2="62" y2="72" stroke-width="3"/>
      <path class="z-base" d="M42 56 L30 48 M42 56 L30 64 M30 48 L30 64" fill="none"/>
      <text class="z-txt" x="182" y="30">单截面 Δ ≤ t</text>
      <text class="z-txt z-sub" x="36" y="106">绕 A 回转一周，单截面指示器读数差 t</text>`,

    totalRunout: `
      <line class="z-base" x1="24" y1="56" x2="216" y2="56" stroke-dasharray="8 4 2 4"/>
      <text class="z-txt" x="210" y="46">A</text>
      <rect class="z-tol" x="58" y="34" width="124" height="44" rx="2"/>
      <rect class="z-part" x="62" y="38" width="116" height="36" rx="1"/>
      <path class="z-base" d="M46 36 L32 28 M46 76 L32 84" fill="none"/>
      <path class="z-base" d="M24 30 L24 82" fill="none"/>
      <text class="z-txt" x="184" y="28">全表面 Δ ≤ t</text>
      <text class="z-txt z-sub" x="36" y="106">连续回转 + 测头轴向移动，全表面读数差 t</text>`,

    position: `
      <rect class="z-tol" x="88" y="30" width="64" height="52" rx="26"/>
      <line class="z-theo" x1="72" y1="56" x2="168" y2="56" stroke-dasharray="6 3"/>
      <line class="z-theo" x1="120" y1="20" x2="120" y2="92" stroke-dasharray="6 3"/>
      <circle class="z-part" cx="120" cy="56" r="18"/>
      <text class="z-txt" x="156" y="36">⌀t</text>
      <text class="z-txt z-sub" x="36" y="108">理论正确位置处直径 t 的圆形/圆柱形公差带</text>`,

    profileLine: `
      <path class="z-theo" d="M40 82 Q120 10 200 82" fill="none"/>
      <path class="z-tol" d="M40 70 Q120 -2 200 70" fill="none" stroke-width="2"/>
      <path class="z-tol" d="M40 94 Q120 22 200 94" fill="none" stroke-width="2"/>
      <path class="z-part" d="M40 78 Q120 14 200 78" fill="none"/>
      <text class="z-txt" x="204" y="62">t</text>
      <text class="z-txt z-sub" x="36" y="110">沿理论轮廓均匀分布、宽度 t 的两条包络线</text>`,

    profileSurface: `
      <path class="z-theo" d="M36 84 Q120 22 204 84" fill="none"/>
      <path class="z-tol" d="M36 74 Q120 12 204 74" fill="none" stroke-width="2"/>
      <path class="z-tol" d="M36 94 Q120 32 204 94" fill="none" stroke-width="2"/>
      <path class="z-part" d="M36 80 Q120 26 204 80" fill="none"/>
      <circle class="z-tol" cx="84" cy="48" r="5"/><circle class="z-tol" cx="120" cy="42" r="5"/><circle class="z-tol" cx="156" cy="48" r="5"/>
      <text class="z-txt" x="206" y="64">t</text>
      <text class="z-txt z-sub" x="36" y="110">包络直径 t 的球，两面间距 t</text>`
  };

  function zone(key) {
    return '<svg class="gdt-zone" viewBox="0 0 240 120" role="img" aria-label="公差带示意图">' +
      (ZONES[key] || '') + '</svg>';
  }

  /* ---------- 公差框格示意（按 GB/T 1182-2018 从左至右） ---------- */
  function frame(item) {
    const hasMod = item.frameValue.indexOf('Ⓜ') !== -1;
    const valText = item.frameValue.replace('Ⓜ', '').trim();
    const cells = [
      { type: 'symbol', w: 38 },
      { type: 'value', w: hasMod ? 78 : 60, text: valText, mod: hasMod ? 'M' : '' }
    ];
    (item.frameDatums || []).forEach(function (d) {
      cells.push({ type: 'text', w: 30, text: d });
    });
    const totalW = cells.reduce(function (s, c) { return s + c.w; }, 0);
    let x = 0;
    let out = '<svg class="gdt-frame" viewBox="0 0 ' + totalW + ' 36" role="img" aria-label="公差框格示例">';
    cells.forEach(function (c) {
      out += '<rect x="' + x + '" y="1" width="' + c.w + '" height="34" fill="white" stroke="currentColor" stroke-width="1.5"/>';
      if (c.type === 'symbol') {
        out += '<g class="frame-sym-g" transform="translate(' + (x + 5) + ',3) scale(0.58)">' +
          '<g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' +
          SYMBOL_PATHS[item.symbolKey] + '</g></g>';
      } else if (c.type === 'value' && c.mod) {
        out += '<text x="' + (x + 26) + '" y="23" text-anchor="middle" class="z-txt">' + c.text + '</text>';
        out += '<g transform="translate(' + (x + 48) + ',7) scale(0.9)">' +
          '<circle cx="12" cy="12" r="10" fill="none" stroke="var(--accent)" stroke-width="1.8"/>' +
          '<text x="12" y="16.5" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">M</text></g>';
      } else {
        out += '<text x="' + (x + c.w / 2) + '" y="23" text-anchor="middle" class="z-txt">' + c.text + '</text>';
      }
      x += c.w;
    });
    out += '</svg>';
    return out;
  }

  /* ---------- 圆圈修饰符（Ⓜ Ⓛ Ⓡ Ⓔ Ⓕ Ⓟ） ---------- */
  function modifier(letter) {
    return '<svg class="gdt-mod" viewBox="0 0 24 24" role="img" aria-label="修饰符 ' + letter + '">' +
      '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<text x="12" y="16.5" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">' + letter + '</text>' +
      '</svg>';
  }

  global.GDTSvg = { symbol: symbol, zone: zone, frame: frame, modifier: modifier, SYMBOL_PATHS: SYMBOL_PATHS };
})(window);
