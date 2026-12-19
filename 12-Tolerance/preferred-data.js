/* ===================================================================
 * 公差带优选表数据（GB/T 1800.1，尺寸范围 ≤500mm）
 * 颜色: B=常用公差带(蓝)  R=优先选用公差带(红)  G=普通(灰)
 * 格式: 每行 = 该公差等级下所有可选代号, "代号颜色" 空格分隔
 * =================================================================== */
(function () {
    // 孔（大写代号）
    const HOLE = {
        1:  'H1G JS1G',
        2:  'H2G JS2G',
        3:  'H3G JS3G',
        4:  'H4G JS4G K4G M4G',
        5:  'G5G H5G JS5G K5G M5G N5G P5G R5G S5G',
        6:  'F6B G6B H6B J6G JS6B K6B M6B N6B P6B R6B S6B T6B U6G V6G X6G Y6G Z6G',
        7:  'D7G E7G F7B G7R H7R J7G JS7B K7R M7B N7R P7R R7B S7R T7B U7R V7G X7G Y7G Z7G',
        8:  'C8G D8G E8G F8R G8G H8R J8G JS8B K8G M8B N8G P8G R8G S8G T8G U8G V8G X8G Y8G Z8G',
        9:  'A9G B9G C9G D9R E9G F9G G9G H9R J9G JS9G K9G M9G N9G P9G R9G S9G T9G U9G V9G X9G Y9G Z9G',
        10: 'A10G B10G C10G D10R E10G F10G G10G H10B J10G JS10G',
        11: 'A11B B11B C11R D11B E11G F11G G11G H11R J11G JS11G',
        12: 'A12G B12B C12G D12G E12G F12G G12G H12B J12G JS12G',
        13: 'H13G JS13G'
    };

    // 轴（小写代号）
    const SHAFT = {
        1:  'h1G js1G',
        2:  'h2G js2G',
        3:  'h3G js3G',
        4:  'g4G h4G js4G k4G m4G',
        5:  'f5B g5B h5B j5G js5B k5B m5B n5B p5B r5B s5B t5G u5G v5G x5G y5G z5G',
        6:  'e6B f6B g6R h6R j6G js6B k6R m6B n6R p6R r6B s6R t6B u6R v6B x6B y6B z6B',
        7:  'd7G e7B f7R g7G h7R j7G js7B k7B m7B n7B p7B r7B s7B t7B u7B v7G x7G y7G z7G',
        8:  'c8G d8B e8B f8B g8G h8B js8G k8G m8G n8G p8G r8G s8G t8G u8G v8G x8G y8G z8G',
        9:  'a9G b9G c9R d9R e9B f9B js9G',
        10: 'a10G b10G c10B d10B e10G js10G',
        11: 'a11B b11B c11R d11B js11G',
        12: 'a12G b12B c12G js12G',
        13: 'a13G b13G c13G js13G'
    };

    // 解析为 { code, letter, grade, kind } 的二维数组（按等级降序展示用）
    function parse(raw) {
        const out = {};
        Object.keys(raw).forEach(g => {
            out[g] = raw[g].trim().split(/\s+/).map(tok => {
                const m = tok.match(/^([A-Za-z]+)(\d+)([BRG])$/);
                return m ? { code: m[1] + m[2], letter: m[1], grade: m[2], kind: m[3] } : null;
            }).filter(Boolean);
        });
        return out;
    }

    window.PreferredData = {
        hole: parse(HOLE),
        shaft: parse(SHAFT)
    };
})();
