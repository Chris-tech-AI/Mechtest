/* ============================================================
   工程单位换算数据 —— 14 大类
   ------------------------------------------------------------
   结构：
     key / name / en   类别标识与名称
     base              该类基准单位（统一用 SI 基本或导出单位）
     units[]           单位表：name 名称 / symbol 符号 / factor 相对基准的倍数
                       温度类用 toBase / fromBase 函数处理偏移
     quick[]           常用换算快捷键（fromSymbol, toSymbol）
     note              数据来源与取值说明

   取值口径：优先采用 SI 精确定义与国际标准值；参考图片/工作簿中的
   旧制近似值或印刷误差已在 note 中说明，正文中按标准值计算。
   ============================================================ */

var CATEGORIES = [
  {
    key: 'length', name: '长度', en: 'Length', base: 'm',
    note: '以米（m）为基准。1 in = 0.0254 m、1 ft = 0.3048 m、1 yd = 0.9144 m 均为国际精确定义；海里按 1852 m。',
    quick: [['in', 'mm'], ['ft', 'm'], ['mile', 'km'], ['n mile', 'km']],
    units: [
      { name: '米', symbol: 'm', factor: 1 },
      { name: '千米', symbol: 'km', factor: 1000 },
      { name: '厘米', symbol: 'cm', factor: 0.01 },
      { name: '毫米', symbol: 'mm', factor: 0.001 },
      { name: '微米', symbol: 'μm', factor: 1e-6 },
      { name: '纳米', symbol: 'nm', factor: 1e-9 },
      { name: '海里', symbol: 'n mile', factor: 1852 },
      { name: '英里', symbol: 'mile', factor: 1609.344 },
      { name: '英尺', symbol: 'ft', factor: 0.3048 },
      { name: '英寸', symbol: 'in', factor: 0.0254 },
      { name: '码', symbol: 'yd', factor: 0.9144 },
      { name: '密耳', symbol: 'mil', factor: 2.54e-5 },
      { name: '埃', symbol: 'Å', factor: 1e-10 },
      { name: '费密', symbol: 'fm', factor: 1e-15 }
    ]
  },
  {
    key: 'area', name: '面积', en: 'Area', base: 'm²',
    note: '以平方米（m²）为基准。',
    quick: [['ft²', 'm²'], ['in²', 'mm²'], ['亩', 'm²'], ['ha', '亩']],
    units: [
      { name: '平方米', symbol: 'm²', factor: 1 },
      { name: '平方千米', symbol: 'km²', factor: 1e6 },
      { name: '平方厘米', symbol: 'cm²', factor: 1e-4 },
      { name: '平方毫米', symbol: 'mm²', factor: 1e-6 },
      { name: '公顷', symbol: 'ha', factor: 1e4 },
      { name: '公亩', symbol: 'a', factor: 100 },
      { name: '亩', symbol: '亩', factor: 2000 / 3 },
      { name: '坪', symbol: '坪', factor: 400 / 121 },
      { name: '平方英里', symbol: 'mile²', factor: 2589988.110336 },
      { name: '平方英尺', symbol: 'ft²', factor: 0.09290304 },
      { name: '平方英寸', symbol: 'in²', factor: 0.00064516 }
    ]
  },
  {
    key: 'volume', name: '体积', en: 'Volume', base: 'm³',
    note: '以立方米（m³）为基准。英加仑为 4.54609 L。',
    quick: [['L', 'm³'], ['ft³', 'L'], ['USgal', 'L'], ['UKgal', 'L']],
    units: [
      { name: '立方米', symbol: 'm³', factor: 1 },
      { name: '升', symbol: 'L (dm³)', factor: 1e-3 },
      { name: '毫升', symbol: 'mL (cm³)', factor: 1e-6 },
      { name: '立方英尺', symbol: 'ft³', factor: 0.028316846592 },
      { name: '立方英寸', symbol: 'in³', factor: 1.6387064e-5 },
      { name: '英加仑', symbol: 'UKgal', factor: 4.54609e-3 },
      { name: '美加仑', symbol: 'USgal', factor: 3.785411784e-3 }
    ]
  },
  {
    key: 'angle', name: '平面角', en: 'Plane angle', base: 'rad',
    note: '以弧度（rad）为基准。度、角分、角秒按 π/180、π/10800、π/648000 精确换算；1 圈 = 2π rad。',
    quick: [['°', 'rad'], ['rad', '°'], ['′', '°'], ['″', '′']],
    units: [
      { name: '弧度', symbol: 'rad', factor: 1 },
      { name: '度', symbol: '°', factor: Math.PI / 180 },
      { name: '角分', symbol: '′', factor: Math.PI / 10800 },
      { name: '角秒', symbol: '″', factor: Math.PI / 648000 },
      { name: '圈', symbol: 'rev', factor: 2 * Math.PI }
    ]
  },
  {
    key: 'speed', name: '速度', en: 'Speed', base: 'm/s',
    note: '以米每秒（m/s）为基准。1 kn = 1852/3600 m/s。',
    quick: [['km/h', 'm/s'], ['m/s', 'km/h'], ['ft/s', 'm/s'], ['kn', 'km/h']],
    units: [
      { name: '米每秒', symbol: 'm/s', factor: 1 },
      { name: '千米每小时', symbol: 'km/h', factor: 1 / 3.6 },
      { name: '米每分', symbol: 'm/min', factor: 1 / 60 },
      { name: '米每小时', symbol: 'm/h', factor: 1 / 3600 },
      { name: '英尺每秒', symbol: 'ft/s (fps)', factor: 0.3048 },
      { name: '英尺每分', symbol: 'ft/min (fpm)', factor: 0.00508 },
      { name: '英里每小时', symbol: 'mph', factor: 0.44704 },
      { name: '节', symbol: 'kn', factor: 1852 / 3600 }
    ]
  },
  {
    key: 'accel', name: '加速度', en: 'Acceleration', base: 'm/s²',
    note: '以米每二次方秒（m/s²）为基准。伽（Gal）为 1 cm/s²；标准重力加速度 gₙ = 9.80665 m/s²。',
    quick: [['gₙ', 'm/s²'], ['ft/s²', 'm/s²'], ['Gal', 'm/s²']],
    units: [
      { name: '米每二次方秒', symbol: 'm/s²', factor: 1 },
      { name: '厘米每二次方秒', symbol: 'cm/s²', factor: 0.01 },
      { name: '英尺每二次方秒', symbol: 'ft/s²', factor: 0.3048 },
      { name: '伽', symbol: 'Gal', factor: 0.01 },
      { name: '标准重力加速度', symbol: 'gₙ', factor: 9.80665 }
    ]
  },
  {
    key: 'angvel', name: '角速度', en: 'Angular velocity', base: 'rad/s',
    note: '以弧度每秒（rad/s）为基准。r/min = 2π/60 rad/s；度每秒 = π/180 rad/s，度每分 = π/10800 rad/s。',
    quick: [['r/min', 'rad/s'], ['rad/s', 'r/min'], ['°/s', 'rad/s']],
    units: [
      { name: '弧度每秒', symbol: 'rad/s', factor: 1 },
      { name: '转每分', symbol: 'r/min', factor: Math.PI / 30 },
      { name: '转每秒', symbol: 'r/s', factor: 2 * Math.PI },
      { name: '度每秒', symbol: '°/s', factor: Math.PI / 180 },
      { name: '度每分', symbol: '°/min', factor: Math.PI / 10800 }
    ]
  },
  {
    key: 'mass', name: '质量', en: 'Mass', base: 'kg',
    note: '以千克（kg）为基准。磅定义为 0.45359237 kg。',
    quick: [['lb', 'kg'], ['kg', 'lb'], ['oz', 'g'], ['t', 'kg']],
    units: [
      { name: '千克（公斤）', symbol: 'kg', factor: 1 },
      { name: '吨', symbol: 't', factor: 1000 },
      { name: '克', symbol: 'g', factor: 0.001 },
      { name: '原子质量单位', symbol: 'u', factor: 1.66053906660e-27 },
      { name: '夸特', symbol: 'qtr', factor: 12.70058636 },
      { name: '磅', symbol: 'lb', factor: 0.45359237 },
      { name: '盎司', symbol: 'oz', factor: 0.028349523125 },
      { name: '格令', symbol: 'gr', factor: 6.479891e-5 },
      { name: '市斤', symbol: '斤', factor: 0.5 }
    ]
  },
  {
    key: 'force', name: '力', en: 'Force', base: 'N',
    note: '以牛顿（N）为基准。1 kgf = 标准重力 gₙ × 1 kg = 9.80665 N；1 lbf = 4.44822 N。',
    quick: [['kgf', 'N'], ['lbf', 'N'], ['N', 'kgf'], ['kN', 'N']],
    units: [
      { name: '牛顿', symbol: 'N', factor: 1 },
      { name: '千牛', symbol: 'kN', factor: 1000 },
      { name: '千克力', symbol: 'kgf', factor: 9.80665 },
      { name: '磅力', symbol: 'lbf', factor: 4.4482216152605 },
      { name: '吨力', symbol: 'tf', factor: 9806.65 },
      { name: '达因', symbol: 'dyn', factor: 1e-5 }
    ]
  },
  {
    key: 'pressure', name: '压力', en: 'Pressure', base: 'Pa',
    note: '以帕斯卡（Pa）为基准。采用标准值：1 psi = 6894.757 Pa，1 mmHg = 133.3224 Pa。工程大气压 at = 98066.5 Pa，与 1 kgf/cm² 相同。',
    quick: [['bar', 'MPa'], ['MPa', 'bar'], ['psi', 'MPa'], ['kgf/cm²', 'MPa']],
    units: [
      { name: '帕斯卡', symbol: 'Pa', factor: 1 },
      { name: '千帕', symbol: 'kPa', factor: 1000 },
      { name: '兆帕', symbol: 'MPa', factor: 1e6 },
      { name: '巴', symbol: 'bar', factor: 1e5 },
      { name: '毫巴', symbol: 'mbar', factor: 100 },
      { name: '标准大气压', symbol: 'atm', factor: 101325 },
      { name: '工程大气压', symbol: 'at', factor: 98066.5 },
      { name: '托', symbol: 'Torr', factor: 101325 / 760 },
      { name: '毫米汞柱', symbol: 'mmHg', factor: 133.322387415 },
      { name: '毫米水柱', symbol: 'mmH₂O', factor: 9.80665 },
      { name: '磅力每平方英寸', symbol: 'psi', factor: 6894.757293168 },
      { name: '千克力每平方厘米', symbol: 'kgf/cm²', factor: 98066.5 }
    ]
  },
  {
    key: 'torque', name: '力矩', en: 'Torque', base: 'N·m',
    note: '以牛顿米（N·m）为基准。1 kgf·m = 9.80665 N·m；1 gf·m = 9.80665×10⁻³ N·m。',
    quick: [['kgf·m', 'N·m'], ['N·m', 'kgf·m'], ['lbf·ft', 'N·m']],
    units: [
      { name: '牛顿米', symbol: 'N·m', factor: 1 },
      { name: '千牛米', symbol: 'kN·m', factor: 1000 },
      { name: '公斤力米', symbol: 'kgf·m', factor: 9.80665 },
      { name: '克力米', symbol: 'gf·m', factor: 9.80665e-3 },
      { name: '达因厘米', symbol: 'dyn·cm', factor: 1e-7 },
      { name: '磅力英尺', symbol: 'lbf·ft', factor: 1.3558179483314004 },
      { name: '磅力英寸', symbol: 'lbf·in', factor: 0.1129848290276167 }
    ]
  },
  {
    key: 'energy', name: '能量（功）', en: 'Energy / Work', base: 'J',
    note: '以焦耳（J）为基准。1 eV = 1.602176634×10⁻¹⁹ J；1 cal 按国际蒸汽卡 4.1868 J；1 Btu ≈ 1055.06 J。',
    quick: [['kWh', 'J'], ['J', 'cal'], ['kgf·m', 'J'], ['Btu', 'kJ']],
    units: [
      { name: '焦耳', symbol: 'J', factor: 1 },
      { name: '千焦', symbol: 'kJ', factor: 1000 },
      { name: '兆焦', symbol: 'MJ', factor: 1e6 },
      { name: '电子伏', symbol: 'eV', factor: 1.602176634e-19 },
      { name: '千瓦小时', symbol: 'kW·h', factor: 3.6e6 },
      { name: '千克力米', symbol: 'kgf·m', factor: 9.80665 },
      { name: '卡', symbol: 'cal', factor: 4.1868 },
      { name: '尔格', symbol: 'erg', factor: 1e-7 },
      { name: '英热单位', symbol: 'Btu', factor: 1055.06 }
    ]
  },
  {
    key: 'power', name: '功率', en: 'Power', base: 'W',
    note: '以瓦特（W）为基准。1 kgf·m/s = 9.80665 W；HP 为英制马力 745.7 W，PS 为公制马力 735.5 W。',
    quick: [['kW', 'HP'], ['HP', 'kW'], ['PS', 'kW'], ['kgf·m/s', 'W']],
    units: [
      { name: '瓦特', symbol: 'W', factor: 1 },
      { name: '千瓦', symbol: 'kW', factor: 1000 },
      { name: '公斤力米每秒', symbol: 'kgf·m/s', factor: 9.80665 },
      { name: '英制马力', symbol: 'HP', factor: 745.6998715822702 },
      { name: '公制马力', symbol: 'PS', factor: 735.49875 },
      { name: '卡每秒', symbol: 'cal/s', factor: 4.1868 },
      { name: '英热单位每小时', symbol: 'Btu/h', factor: 0.2930710701722222 }
    ]
  },
  {
    key: 'temperature', name: '温度', en: 'Temperature', base: 'K',
    note: '以热力学温度开尔文（K）为基准。℃ = K − 273.15；℉ = ℃ × 9/5 + 32。',
    quick: [['°C', '°F'], ['°F', '°C'], ['K', '°C'], ['°C', 'K']],
    units: [
      { name: '开尔文', symbol: 'K', factor: 1, desc: 'K = ℃ + 273.15', toBase: function (v) { return v; }, fromBase: function (b) { return b; } },
      { name: '摄氏度', symbol: '°C', factor: 1, desc: '℃ = K − 273.15', toBase: function (v) { return v + 273.15; }, fromBase: function (b) { return b - 273.15; } },
      { name: '华氏度', symbol: '°F', factor: 1, desc: '℉ = ℃ × 9/5 + 32', toBase: function (v) { return (v + 459.67) * 5 / 9; }, fromBase: function (b) { return b * 9 / 5 - 459.67; } }
    ]
  }
];
