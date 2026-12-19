/* ===================================================================
 * 主应用逻辑
 * =================================================================== */

(function () {
    const TD = window.ToleranceData;

    // ---------- 工具函数 ----------
    function $(id) { return document.getElementById(id); }
    function fmtMm(v) { return (v >= 0 ? '+' : '') + v.toFixed(3) + ' mm'; }
    function fmtUm(v) { return (v >= 0 ? '+' : '') + Math.round(v * 1000) + ' μm'; }

    // ---------- Tab 切换 ----------
    const tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
    const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

    function activateTab(btn) {
        tabBtns.forEach(b => {
            const on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
            b.tabIndex = on ? 0 : -1;
        });
        tabPanels.forEach(p => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
    }

    tabBtns.forEach(btn => btn.addEventListener('click', () => activateTab(btn)));

    // 方向键 / Home / End 切换，符合 WAI-ARIA tablist 交互规范
    document.querySelector('.tab-bar').addEventListener('keydown', e => {
        const i = tabBtns.indexOf(document.activeElement);
        if (i < 0) return;
        let j = -1;
        if (e.key === 'ArrowRight') j = (i + 1) % tabBtns.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabBtns.length) % tabBtns.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabBtns.length - 1;
        if (j < 0) return;
        e.preventDefault();
        activateTab(tabBtns[j]);
        tabBtns[j].focus();
    });

    activateTab(tabBtns[0]);   // 初始化 aria-selected 与 tabindex

    // ---------- IT 速查表初始化 ----------
    (function buildITTable() {
        const thead = $('it-thead');
        const tbody = $('it-tbody');
        const bounds = TD.SIZE_SEGMENT_BOUNDS;
        let hdr = '<th>IT</th>';
        for (let i = 0; i < bounds.length; i++) {
            const lo = i === 0 ? '~' + bounds[0] : bounds[i - 1] + '~';
            const hi = '≤' + bounds[i];
            hdr += `<th>${lo}${hi}</th>`;
        }
        thead.innerHTML = hdr;

        const labels = {1:'IT01',2:'IT0',3:'IT1',4:'IT2',5:'IT3',6:'IT4',7:'IT5',8:'IT6',9:'IT7',10:'IT8',11:'IT9',12:'IT10',13:'IT11',14:'IT12',15:'IT13',16:'IT14',17:'IT15',18:'IT16',19:'IT17',20:'IT18'};
        const rowIds = [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]; // IT01-IT18 全等级
        let html = '';
        rowIds.forEach(idx => {
            const val = TD.STANDARD_TOLERANCES[idx];
            if (!val) return;
            html += `<tr><td><strong>${labels[idx]}</strong></td>`;
            val.forEach(v => {
                const display = v < 1 ? v.toFixed(2) : v;
                html += `<td>${display}</td>`;
            });
            html += '</tr>';
        });
        tbody.innerHTML = html;
    })();

    // ===================================================================
    // 单尺寸公差查询
    // ===================================================================

    // 取一个"整齐"的刻度步长 (1 / 2 / 5 × 10^n)
    function niceStep(x) {
        if (!isFinite(x) || x <= 0) return 1;
        const e = Math.floor(Math.log10(x));
        const base = Math.pow(10, e);
        const f = x / base;
        const m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
        return m * base;
    }
    function axisLabel(v) {
        if (v === 0) return '0';
        return (Math.abs(v) < 1 ? v.toFixed(1) : String(Math.round(v)));
    }
    function umText(v) {
        return (v > 0 ? '+' : '') + (Number.isInteger(v) ? String(v) : v.toFixed(1));
    }

    // 公差带图: 偏差标注/公差带/IT 同处一条水平线，整体压扁
    function buildSingleBandSvg(r) {
        const lowerUm = r.lowerDev * 1000;
        const upperUm = r.upperDev * 1000;
        const maxAbs = Math.max(Math.abs(lowerUm), Math.abs(upperUm), r.IT * 1000, 0.1);
        const step = niceStep(maxAbs / 3);
        const D = Math.max(step * 2, Math.ceil(maxAbs / step) * step);
        const cx = 300, half = 140, k = half / D;   // 留出两侧胶囊的空间
        const X = um => cx + um * k;
        const loX = X(lowerUm), hiX = X(upperUm);
        const bandL = Math.min(loX, hiX), bandR = Math.max(loX, hiX);
        const bandW = Math.max(bandR - bandL, 2);
        const lx = Math.max(58, bandL - 60);        // 下偏差胶囊在蓝带左侧
        const ux = Math.min(542, bandR + 60);       // 上偏差胶囊在蓝带右侧

        const uc = r.upperDev >= 0 ? '#16a34a' : '#dc2626';
        const lc = r.lowerDev >= 0 ? '#16a34a' : '#dc2626';
        const uf = r.upperDev >= 0 ? '#dcfce7' : '#fee2e2';
        const lf = r.lowerDev >= 0 ? '#dcfce7' : '#fee2e2';
        const ut = r.upperDev >= 0 ? '#15803d' : '#b91c1c';
        const lt = r.lowerDev >= 0 ? '#15803d' : '#b91c1c';
        const zeroLabel = `${r.dim} 基本尺寸`;
        const zeroW = Math.max(50, zeroLabel.length * 6 + 10);

        // 偏差胶囊：外框按文字自适应（字体 9px，每字符约 5.4px + 左右各 8px 内边距）
        const lowText = `${umText(lowerUm)} μm`;
        const upText = `${umText(upperUm)} μm`;
        const capW = t => Math.max(36, t.length * 5.4 + 16);
        const lowW = capW(lowText), upW = capW(upText);
        const capH = 22, capY = 92, capBaseline = 106, capRx = 6;

        let ticks = '';
        const n = Math.round(D / step);
        for (let i = -n; i <= n; i++) {
            const um = i * step;
            const x = X(um);
            const zero = i === 0;
            ticks += `<line x1="${x.toFixed(1)}" y1="${zero ? 34 : 36}" x2="${x.toFixed(1)}" y2="40" stroke="${zero ? '#334155' : '#94a3b8'}" stroke-width="${zero ? 2 : 1}"/>`;
            ticks += `<text x="${x.toFixed(1)}" y="23" text-anchor="middle" font-size="6.6" font-family="Consolas,monospace" font-weight="${zero ? 700 : 400}" fill="${zero ? '#1e293b' : '#64748b'}">${axisLabel(um)}</text>`;
        }

        return `
            <div class="tolerance-band">
                <div class="band-title">公差带图示 · 横轴为相对基本尺寸的偏差（单位 μm，左负右正）</div>
                <svg class="band-svg" viewBox="0 0 600 185" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${r.code} 公差带图">
                    <defs>
                        <linearGradient id="singleBandGrad" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stop-color="#3b82f6"/>
                            <stop offset="100%" stop-color="#1e3a8a"/>
                        </linearGradient>
                        <filter id="singleBandShadow" x="-10%" y="-30%" width="120%" height="160%">
                            <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.25"/>
                        </filter>
                    </defs>

                    <!-- 负偏差区淡灰 / 正偏差区白 -->
                    <rect x="0" y="0" width="300" height="185" fill="#f3f4f6"/>
                    <rect x="300" y="0" width="300" height="185" fill="#ffffff"/>

                    <!-- μm 刻度尺 -->
                    <line x1="160" y1="40" x2="440" y2="40" stroke="#cbd5e1" stroke-width="1"/>
                    ${ticks}
                    <text x="452" y="23" font-size="6.6" font-weight="600" fill="#64748b">μm</text>

                    <!-- 零线：标签显示实际基本尺寸，整体缩至 0.5 倍 -->
                    <line x1="300" y1="46" x2="300" y2="150" stroke="#475569" stroke-width="2" stroke-dasharray="6 4"/>
                    <rect x="${(300 - zeroW / 2).toFixed(1)}" y="156" width="${zeroW}" height="12" rx="6" fill="#1e293b"/>
                    <text x="300" y="165" text-anchor="middle" font-size="5.5" font-weight="700" fill="#ffffff">${zeroLabel}</text>
                    <text x="16" y="167" font-size="11" font-weight="600" fill="#64748b">− 负偏差</text>
                    <text x="584" y="167" text-anchor="end" font-size="11" font-weight="600" fill="#64748b">正偏差 +</text>

                    <!-- 公差带（与两侧偏差标注同一水平线） -->
                    <rect x="${bandL.toFixed(1)}" y="78" width="${bandW.toFixed(1)}" height="50" rx="10" fill="url(#singleBandGrad)" filter="url(#singleBandShadow)"/>
                    <text x="${((bandL + bandR) / 2).toFixed(1)}" y="110" text-anchor="middle" font-size="${bandW < 70 ? 11 : 14}" font-weight="600" fill="white" opacity="0.95">IT${r.grade}</text>

                    <!-- 下偏差胶囊（左） + 引线 -->
                    <line x1="${(lx + lowW / 2).toFixed(1)}" y1="103" x2="${loX.toFixed(1)}" y2="103" stroke="${lc}" stroke-width="2.5"/>
                    <circle cx="${loX.toFixed(1)}" cy="103" r="5" fill="${lc}" stroke="white" stroke-width="1.5"/>
                    <rect x="${(lx - lowW / 2).toFixed(1)}" y="${capY}" width="${lowW}" height="${capH}" rx="${capRx}" fill="${lf}" stroke="${lc}" stroke-width="2"/>
                    <text x="${lx}" y="${capBaseline}" text-anchor="middle" font-size="9" font-family="Consolas,monospace" font-weight="700" fill="${lt}">${lowText}</text>

                    <!-- 上偏差胶囊（右） + 引线 -->
                    <line x1="${hiX.toFixed(1)}" y1="103" x2="${(ux - upW / 2).toFixed(1)}" y2="103" stroke="${uc}" stroke-width="2.5"/>
                    <circle cx="${hiX.toFixed(1)}" cy="103" r="5" fill="${uc}" stroke="white" stroke-width="1.5"/>
                    <rect x="${(ux - upW / 2).toFixed(1)}" y="${capY}" width="${upW}" height="${capH}" rx="${capRx}" fill="${uf}" stroke="${uc}" stroke-width="2"/>
                    <text x="${ux}" y="${capBaseline}" text-anchor="middle" font-size="9" font-family="Consolas,monospace" font-weight="700" fill="${ut}">${upText}</text>
                </svg>
                <div class="band-info">
                    <span>公差带宽度 = ${r.IT.toFixed(3)} mm (${(r.IT * 1000).toFixed(1)} μm)</span>
                    <span>基本尺寸 = ${r.dim} mm</span>
                </div>
            </div>
        `;
    }

    // 配合公差带图: 复用单尺寸页视觉语言（刻度尺 + 压扁 + 自适应胶囊 + 正负着色）
    // 保留孔/轴双带以体现间隙/过盈关系
    function buildFitBandSvg(f) {
        const holeLowUm = f.hole.lowerDev * 1000;
        const holeHighUm = f.hole.upperDev * 1000;
        const shaftLowUm = f.shaft.lowerDev * 1000;
        const shaftHighUm = f.shaft.upperDev * 1000;
        const allLow = Math.min(holeLowUm, shaftLowUm);
        const allHigh = Math.max(holeHighUm, shaftHighUm);
        const maxAbs = Math.max(Math.abs(allLow), Math.abs(allHigh), 0.1);
        const step = niceStep(maxAbs / 3);
        const D = Math.max(step * 2, Math.ceil(maxAbs / step) * step);
        const cx = 300, half = 140, k = half / D;
        const X = um => cx + um * k;

        const capW = t => Math.max(36, t.length * 5.4 + 16);
        const capH = 22, capRx = 6;

        // 一条带 + 两侧偏差胶囊（同一水平线）
        function oneBand(lowUm, highUm, code, gradId, yMid) {
            const loX = X(lowUm), hiX = X(highUm);
            const bandL = Math.min(loX, hiX), bandR = Math.max(loX, hiX);
            const bandW = Math.max(bandR - bandL, 2);
            const loTxt = `${umText(lowUm)} μm`;
            const hiTxt = `${umText(highUm)} μm`;
            const loW = capW(loTxt), hiW = capW(hiTxt);
            const lx = Math.max(8 + loW / 2, bandL - 60);
            const ux = Math.min(592 - hiW / 2, bandR + 60);
            const lc = lowUm >= 0 ? '#16a34a' : '#dc2626';
            const uc = highUm >= 0 ? '#16a34a' : '#dc2626';
            const lf = lowUm >= 0 ? '#dcfce7' : '#fee2e2';
            const uf = highUm >= 0 ? '#dcfce7' : '#fee2e2';
            const lt = lowUm >= 0 ? '#15803d' : '#b91c1c';
            const ut = highUm >= 0 ? '#15803d' : '#b91c1c';
            const capY = yMid - capH / 2, capBase = yMid + 3;
            return `
                <rect x="${bandL.toFixed(1)}" y="${(yMid - 22)}" width="${bandW.toFixed(1)}" height="44" rx="10" fill="url(#${gradId})" filter="url(#fitBandShadow)"/>
                <text x="${((bandL + bandR) / 2).toFixed(1)}" y="${yMid + 5}" text-anchor="middle" font-size="${bandW < 70 ? 11 : 14}" font-weight="600" fill="white" opacity="0.95">${code}</text>
                <line x1="${(lx + loW / 2).toFixed(1)}" y1="${yMid}" x2="${loX.toFixed(1)}" y2="${yMid}" stroke="${lc}" stroke-width="2.5"/>
                <circle cx="${loX.toFixed(1)}" cy="${yMid}" r="5" fill="${lc}" stroke="white" stroke-width="1.5"/>
                <rect x="${(lx - loW / 2).toFixed(1)}" y="${capY}" width="${loW}" height="${capH}" rx="${capRx}" fill="${lf}" stroke="${lc}" stroke-width="2"/>
                <text x="${lx.toFixed(1)}" y="${capBase}" text-anchor="middle" font-size="9" font-family="Consolas,monospace" font-weight="700" fill="${lt}">${loTxt}</text>
                <line x1="${hiX.toFixed(1)}" y1="${yMid}" x2="${(ux - hiW / 2).toFixed(1)}" y2="${yMid}" stroke="${uc}" stroke-width="2.5"/>
                <circle cx="${hiX.toFixed(1)}" cy="${yMid}" r="5" fill="${uc}" stroke="white" stroke-width="1.5"/>
                <rect x="${(ux - hiW / 2).toFixed(1)}" y="${capY}" width="${hiW}" height="${capH}" rx="${capRx}" fill="${uf}" stroke="${uc}" stroke-width="2"/>
                <text x="${ux.toFixed(1)}" y="${capBase}" text-anchor="middle" font-size="9" font-family="Consolas,monospace" font-weight="700" fill="${ut}">${hiTxt}</text>
            `;
        }

        let ticks = '';
        const n = Math.round(D / step);
        for (let i = -n; i <= n; i++) {
            const um = i * step;
            const x = X(um);
            const zero = i === 0;
            ticks += `<line x1="${x.toFixed(1)}" y1="${zero ? 34 : 36}" x2="${x.toFixed(1)}" y2="40" stroke="${zero ? '#334155' : '#94a3b8'}" stroke-width="${zero ? 2 : 1}"/>`;
            ticks += `<text x="${x.toFixed(1)}" y="23" text-anchor="middle" font-size="6.6" font-family="Consolas,monospace" font-weight="${zero ? 700 : 400}" fill="${zero ? '#1e293b' : '#64748b'}">${axisLabel(um)}</text>`;
        }

        const zeroLabel = `${f.dim} 基本尺寸`;
        const zeroW = Math.max(50, zeroLabel.length * 6 + 10);

        return `
            <div class="tolerance-band">
                <div class="band-title">配合公差带图示 · 横轴为相对基本尺寸的偏差（单位 μm，左负右正）</div>
                <svg class="band-svg" viewBox="0 0 600 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${f.holeCode}/${f.shaftCode} 配合公差带图">
                    <defs>
                        <linearGradient id="fitHoleGrad" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stop-color="#3b82f6"/>
                            <stop offset="100%" stop-color="#1e3a8a"/>
                        </linearGradient>
                        <linearGradient id="fitShaftGrad" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stop-color="#64748b"/>
                            <stop offset="100%" stop-color="#334155"/>
                        </linearGradient>
                        <filter id="fitBandShadow" x="-10%" y="-30%" width="120%" height="160%">
                            <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.25"/>
                        </filter>
                    </defs>

                    <!-- 负偏差区淡灰 / 正偏差区白 -->
                    <rect x="0" y="0" width="300" height="250" fill="#f3f4f6"/>
                    <rect x="300" y="0" width="300" height="250" fill="#ffffff"/>

                    <!-- μm 刻度尺 -->
                    <line x1="160" y1="40" x2="440" y2="40" stroke="#cbd5e1" stroke-width="1"/>
                    ${ticks}
                    <text x="452" y="23" font-size="6.6" font-weight="600" fill="#64748b">μm</text>

                    <!-- 零线 -->
                    <line x1="300" y1="46" x2="300" y2="228" stroke="#475569" stroke-width="2" stroke-dasharray="6 4"/>
                    <rect x="${(300 - zeroW / 2).toFixed(1)}" y="228" width="${zeroW}" height="12" rx="6" fill="#1e293b"/>
                    <text x="300" y="237" text-anchor="middle" font-size="5.5" font-weight="700" fill="#ffffff">${zeroLabel}</text>
                    <text x="16" y="235" font-size="11" font-weight="600" fill="#64748b">− 负偏差</text>
                    <text x="584" y="235" text-anchor="end" font-size="11" font-weight="600" fill="#64748b">正偏差 +</text>

                    ${oneBand(holeLowUm, holeHighUm, `孔 ${f.holeCode}`, 'fitHoleGrad', 88)}
                    <text x="300" y="140" text-anchor="middle" font-size="10" font-weight="600" fill="#64748b">${f.fitName}</text>
                    ${oneBand(shaftLowUm, shaftHighUm, `轴 ${f.shaftCode}`, 'fitShaftGrad', 184)}
                </svg>
                <div class="band-info">
                    <span>孔 ${f.holeCode} · IT${f.hole.grade} = ${(f.hole.IT * 1000).toFixed(1)} μm　|　轴 ${f.shaftCode} · IT${f.shaft.grade} = ${(f.shaft.IT * 1000).toFixed(1)} μm</span>
                    <span>基本尺寸 = ${f.dim} mm</span>
                </div>
            </div>
        `;
    }

    // 优选公差带图谱（可点击联动）
    function buildPreferredChart(letter, activeCode) {
        const isHole = letter === letter.toUpperCase();
        const table = isHole ? window.PreferredData.hole : window.PreferredData.shaft;
        const kindName = { B: '常用公差带', R: '优先选用公差带', G: '普通公差带' };
        // 阶梯对齐：以等级 9 的列为基准，各代号列固定；用 CSS grid 按列号定位
        const COLS = ['A','B','C','D','E','F','G','H','J','JS','K','M','N','P','R','S','T','U','V','X','Y','Z'];
        const colIdx = {};
        COLS.forEach((c, i) => { colIdx[c] = i; colIdx[c.toLowerCase()] = i; });
        let cells = '';
        // 从高等级到低等级排列（IT13 在底，IT1 在顶）—— 与图片一致：上小下大
        const grades = Object.keys(table).map(Number).sort((a, b) => a - b);
        grades.forEach(g => {
            table[g].forEach(cell => {
                const active = cell.code === activeCode;
                cells += `<button type="button" class="pref-cell kind-${cell.kind}${active ? ' active' : ''}" data-code="${cell.code}" style="grid-column:${colIdx[cell.letter] + 1};grid-row:${g + 1}" title="${cell.code} · ${kindName[cell.kind]}">${cell.code}</button>`;
            });
        });
        return `
            <div class="pref-chart">
                <div class="pref-chart-title">尺寸范围不大于 <strong>500</strong></div>
                <div class="pref-grid">${cells}</div>
                <div class="pref-legend">
                    <span><i class="swatch kind-B"></i>常用公差带</span>
                    <span><i class="swatch kind-R"></i>优先选用公差带</span>
                </div>
                <div class="pref-chart-caption">${isHole ? '孔优选公差' : '轴优选公差'}</div>
            </div>
        `;
    }

    // 配合优选图谱（可点击联动）：基孔制 / 基轴制
    function buildPreferredFitChart(holeCode, shaftCode) {
        const PF = window.PreferredFitData;
        // 基准轴为 h（小写 h 开头）→ 基轴制；否则为基孔制（基准孔 H）
        const byHole = shaftCode[0].toLowerCase() !== 'h';
        const table = byHole ? PF.hole : PF.shaft;
        const rows = Object.keys(table).map(Number).sort((a, b) => a - b);
        const rowMap = {};
        rows.forEach((g, i) => { rowMap[g] = i + 1; });
        // 列 = 配合代号字母（与参考图一致）
        const COLS = ['a','b','c','d','e','f','g','h','js','k','m','n','p','r','s','t','u','v','x','y','z'];
        const colIdx = {};
        COLS.forEach((c, i) => { colIdx[c] = i; colIdx[c.toUpperCase()] = i; });
        const kindName = { M: '常用间隙配合', B: '常用过盈配合', D: '过渡配合', R: '优先配合' };
        const activeKey = (holeCode + '/' + shaftCode).toLowerCase();
        let cells = '';
        rows.forEach(g => {
            // 最左侧基准列：基孔制显示 H{g}，基轴制显示 h{g}
            const baseLabel = (byHole ? 'H' : 'h') + g;
            cells += `<div class="fitpref-rowlabel" style="grid-column:1;grid-row:${rowMap[g]}">${baseLabel}</div>`;
            table[g].forEach(cell => {
                const other = byHole ? cell.shaft : cell.hole;
                const letter = other.replace(/\d+$/, '').toLowerCase();
                const ci = colIdx[letter] !== undefined ? colIdx[letter] : 0;
                const active = (cell.hole + '/' + cell.shaft).toLowerCase() === activeKey;
                cells += `<button type="button" class="fitpref-cell kind-${cell.kind}${active ? ' active' : ''}" data-hole="${cell.hole}" data-shaft="${cell.shaft}" style="grid-column:${ci + 2};grid-row:${rowMap[g]}" title="${cell.hole}/${cell.shaft} · ${kindName[cell.kind]}">${cell.hole}<br>${cell.shaft}</button>`;
            });
        });
        return `
            <div class="fit-pref-chart">
                <div class="fitpref-band">
                    <span class="fitpref-band-head">${byHole ? '轴' : '孔'}</span>
                    <span class="fitpref-zone zone-gap">间隙配合</span>
                    <span class="fitpref-zone zone-trans">过渡配合</span>
                    <span class="fitpref-zone zone-inter">过盈配合</span>
                </div>
                <div class="fitpref-letters">${COLS.map(c => `<span>${byHole ? c : c.toUpperCase()}</span>`).join('')}</div>
                <div class="fitpref-grid">${cells}</div>
                <div class="fitpref-foot">
                    <div class="pref-legend fit-legend">
                        <span><i class="swatch kind-R"></i>优先配合</span>
                        <span>尺寸小于 <strong>500</strong> 毫米</span>
                    </div>
                    <div class="fitpref-caption">${byHole ? '基孔配合优选公差' : '基轴配合优选公差'}</div>
                </div>
            </div>
        `;
    }

    // 图谱点击委托：点击代号 → 联动基本偏差代号 + 公差等级 → 重新渲染
    function onPrefClick(e) {
        const cell = e.target.closest('.pref-cell');
        if (!cell) return;
        const m = cell.dataset.code.match(/^([A-Za-z]+)(\d+)$/);
        if (!m) return;
        $('single-letter').value = m[1];
        $('single-grade').value = m[2];
        renderSingle();
    }

    function renderSingle() {
        const dimStr = $('single-dim').value.trim();
        const letter = $('single-letter').value;
        const grade = $('single-grade').value;
        const dim = parseFloat(dimStr);
        const code = letter + grade;
        const empty = $('single-empty');
        const result = $('single-result');

        if (!dim || dim <= 0 || dim > 500) {
            result.style.display = 'none';
            empty.style.display = '';
            empty.innerHTML = `<div style="font-size:48px">⚠️</div><div>尺寸范围: 0.01 ~ 500 mm</div>`;
            return;
        }

        const r = TD.queryTolerance(dim, code);
        if (r.error) {
            result.style.display = 'none';
            empty.style.display = '';
            empty.innerHTML = `<div class="error-banner">${r.error}</div>`;
            return;
        }

        empty.style.display = 'none';
        result.style.display = '';

        const isHole = r.type === 'hole';
        const typeLabel = isHole ? '孔' : '轴';
        const upperLabel = isHole ? '上偏差 ES' : '上偏差 es';
        const lowerLabel = isHole ? '下偏差 EI' : '下偏差 ei';

        const upperClass = r.upperDev >= 0 ? 'positive' : 'negative';
        const lowerClass = r.lowerDev >= 0 ? 'positive' : 'negative';

        result.innerHTML = `
            <div class="result-header">
                <div class="pref-slot" id="pref-slot"></div>
                <div class="header-info">
                    <div class="header-code">φ${r.dim} <span>${r.code}</span></div>
                    <div class="header-dev-list">
                        <div class="header-dev ${upperClass}"><span class="dev-bar"></span><span class="dev-val">${fmtMm(r.upperDev)}</span><span class="dev-name">上偏差 ${isHole ? 'ES' : 'es'}</span></div>
                        <div class="header-dev ${lowerClass}"><span class="dev-bar"></span><span class="dev-val">${fmtMm(r.lowerDev)}</span><span class="dev-name">下偏差 ${isHole ? 'EI' : 'ei'}</span></div>
                    </div>
                </div>
            </div>

            ${buildSingleBandSvg(r)}

            <table class="dim-table">
                <thead>
                    <tr><th>参数</th><th>数值 (mm)</th></tr>
                </thead>
                <tbody>
                    <tr><td>基本尺寸</td><td>${r.dim.toFixed(3)}</td></tr>
                    <tr><td>最大极限尺寸</td><td class="highlight">${r.maxDim.toFixed(3)}</td></tr>
                    <tr><td>最小极限尺寸</td><td class="highlight">${r.minDim.toFixed(3)}</td></tr>
                    <tr><td>上偏差 (${isHole?'ES':'es'})</td><td>${fmtMm(r.upperDev).replace(' mm','')}</td></tr>
                    <tr><td>下偏差 (${isHole?'EI':'ei'})</td><td>${fmtMm(r.lowerDev).replace(' mm','')}</td></tr>
                    <tr><td>公差 IT${r.grade}</td><td>${r.IT.toFixed(4)}</td></tr>
                </tbody>
            </table>
        `;

        // 渲染优选公差图（按当前代号大小写切换孔/轴表，高亮当前代号）
        const slot = $('pref-slot');
        if (slot && window.PreferredData) {
            slot.innerHTML = buildPreferredChart(letter, r.code);
        }
    }

    // 单尺寸事件绑定
    ['single-dim', 'single-letter', 'single-grade'].forEach(id => $(id).addEventListener('input', renderSingle));
    $('single-result').addEventListener('click', onPrefClick);
    document.querySelectorAll('[data-quick]').forEach(btn => {
        btn.addEventListener('click', () => {
            const code = btn.dataset.quick;
            // 拆分代号, 最后一个数字是 grade
            const m = code.match(/^([A-Za-z]+)(\d+)$/);
            if (m) {
                $('single-letter').value = m[1];
                $('single-grade').value = m[2];
                renderSingle();
            }
        });
    });

    // ===================================================================
    // 孔轴配合查询
    // ===================================================================

    function renderFit() {
        const dimStr = $('fit-dim').value.trim();
        const holeCode = $('fit-hole').value.trim();
        const shaftCode = $('fit-shaft').value.trim();
        const dim = parseFloat(dimStr);
        const empty = $('fit-empty');
        const result = $('fit-result');

        if (!dim || dim <= 0 || dim > 500) {
            result.style.display = 'none';
            empty.style.display = '';
            empty.innerHTML = `<div style="font-size:48px">⚠️</div><div>尺寸范围: 0.01 ~ 500 mm</div>`;
            return;
        }

        const f = TD.queryFit(dim, holeCode, shaftCode);
        if (f.error) {
            result.style.display = 'none';
            empty.style.display = '';
            empty.innerHTML = `<div class="error-banner">${f.error}</div>`;
            return;
        }

        empty.style.display = 'none';
        result.style.display = '';

        const xMaxClass = f.Xmax >= 0 ? 'positive' : 'negative';
        const xMinClass = f.Xmin >= 0 ? 'positive' : 'negative';

        result.innerHTML = `
            <div class="result-header">
                <div class="pref-slot" id="fit-pref-slot"></div>
                <div class="header-info">
                    <div class="header-code">φ${f.dim} <span>${f.holeCode}/${f.shaftCode}</span></div>
                    <div class="header-fit-type fit-${f.fitType}">${f.fitName}</div>
                    <div class="header-dev-list">
                        <div class="header-dev ${xMaxClass}"><span class="dev-bar"></span><span class="dev-val">${f.Xmax >= 0 ? '+' : ''}${(f.Xmax*1000).toFixed(0)} μm</span><span class="dev-name">最大间隙 Xmax</span></div>
                        <div class="header-dev ${xMinClass}"><span class="dev-bar"></span><span class="dev-val">${f.Xmin >= 0 ? '+' : ''}${(f.Xmin*1000).toFixed(0)} μm</span><span class="dev-name">最小间隙 Xmin</span></div>
                    </div>
                </div>
            </div>

            ${buildFitBandSvg(f)}

            <table class="dim-table">
                <thead><tr><th>项目</th><th>孔 (${f.holeCode})</th><th>轴 (${f.shaftCode})</th></tr></thead>
                <tbody>
                    <tr><td>上偏差</td><td class="highlight">${fmtMm(f.hole.upperDev)}</td><td class="highlight">${fmtMm(f.shaft.upperDev)}</td></tr>
                    <tr><td>下偏差</td><td class="highlight">${fmtMm(f.hole.lowerDev)}</td><td class="highlight">${fmtMm(f.shaft.lowerDev)}</td></tr>
                    <tr><td>公差 IT</td><td>${f.hole.IT.toFixed(4)} mm</td><td>${f.shaft.IT.toFixed(4)} mm</td></tr>
                    <tr><td>最大极限尺寸</td><td>${f.hole.maxDim.toFixed(3)}</td><td>${f.shaft.maxDim.toFixed(3)}</td></tr>
                    <tr><td>最小极限尺寸</td><td>${f.hole.minDim.toFixed(3)}</td><td>${f.shaft.minDim.toFixed(3)}</td></tr>
                </tbody>
            </table>
        `;

        // 渲染配合优选图谱
        const fitSlot = $('fit-pref-slot');
        if (fitSlot && window.PreferredFitData) {
            fitSlot.innerHTML = buildPreferredFitChart(f.holeCode, f.shaftCode);
        }
    }

    // 配合图谱点击委托：点击格子 → 联动孔/轴代号 → 重新渲染
    function onPrefFitClick(e) {
        const cell = e.target.closest('.fitpref-cell');
        if (!cell) return;
        $('fit-hole').value = cell.dataset.hole;
        $('fit-shaft').value = cell.dataset.shaft;
        renderFit();
    }

    ['fit-dim', 'fit-hole', 'fit-shaft'].forEach(id => $(id).addEventListener('input', renderFit));
    $('fit-result').addEventListener('click', onPrefFitClick);
    document.querySelectorAll('[data-fit]').forEach(btn => {
        btn.addEventListener('click', () => {
            const txt = btn.dataset.fit;
            const parts = txt.split('/');
            if (parts.length === 2) {
                $('fit-hole').value = parts[0];
                $('fit-shaft').value = parts[1];
                renderFit();
            }
        });
    });

    // ---------- 初始渲染 ----------
    renderSingle();
    renderFit();
})();
