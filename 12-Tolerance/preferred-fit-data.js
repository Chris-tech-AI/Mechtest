// 基孔制 / 基轴制 优选配合带谱数据
// 来源: GB/T 1801 优先配合表 (尺寸 ≤ 500 mm), 由参考图逐格转录
// kind: M=常用间隙配合(洋红) B=常用过盈配合(蓝) D=过渡配合(藏青) R=优先配合(红)
window.PreferredFitData = {
  // 基孔制: 行 = 基准孔 H6..H12
  hole: {
  6: [{hole:'H6',shaft:'f5',kind:'M'}, {hole:'H6',shaft:'g5',kind:'M'}, {hole:'H6',shaft:'h5',kind:'M'}, {hole:'H6',shaft:'js5',kind:'D'}, {hole:'H6',shaft:'k5',kind:'D'}, {hole:'H6',shaft:'m5',kind:'D'}, {hole:'H6',shaft:'n5',kind:'B'}, {hole:'H6',shaft:'p5',kind:'B'}, {hole:'H6',shaft:'r5',kind:'B'}, {hole:'H6',shaft:'s5',kind:'B'}, {hole:'H6',shaft:'t5',kind:'B'}],
  7: [{hole:'H7',shaft:'f6',kind:'M'}, {hole:'H7',shaft:'g6',kind:'R'}, {hole:'H7',shaft:'h6',kind:'R'}, {hole:'H7',shaft:'js6',kind:'D'}, {hole:'H7',shaft:'k6',kind:'R'}, {hole:'H7',shaft:'m6',kind:'D'}, {hole:'H7',shaft:'n6',kind:'R'}, {hole:'H7',shaft:'p6',kind:'R'}, {hole:'H7',shaft:'r6',kind:'B'}, {hole:'H7',shaft:'s6',kind:'R'}, {hole:'H7',shaft:'t6',kind:'B'}, {hole:'H7',shaft:'u6',kind:'R'}, {hole:'H7',shaft:'v6',kind:'B'}, {hole:'H7',shaft:'x6',kind:'B'}, {hole:'H7',shaft:'y6',kind:'B'}, {hole:'H7',shaft:'z6',kind:'B'}],
  8: [{hole:'H8',shaft:'e7',kind:'M'}, {hole:'H8',shaft:'f7',kind:'R'}, {hole:'H8',shaft:'g7',kind:'M'}, {hole:'H8',shaft:'h7',kind:'R'}, {hole:'H8',shaft:'js7',kind:'D'}, {hole:'H8',shaft:'k7',kind:'D'}, {hole:'H8',shaft:'m7',kind:'D'}, {hole:'H8',shaft:'n7',kind:'D'}, {hole:'H8',shaft:'p7',kind:'D'}, {hole:'H8',shaft:'r7',kind:'B'}, {hole:'H8',shaft:'s7',kind:'B'}, {hole:'H8',shaft:'t7',kind:'B'}, {hole:'H8',shaft:'u7',kind:'B'}],
  9: [{hole:'H9',shaft:'c9',kind:'M'}, {hole:'H9',shaft:'d9',kind:'R'}, {hole:'H9',shaft:'e9',kind:'M'}, {hole:'H9',shaft:'f9',kind:'M'}, {hole:'H9',shaft:'h9',kind:'R'}],
  10: [{hole:'H10',shaft:'c10',kind:'M'}, {hole:'H10',shaft:'d10',kind:'M'}, {hole:'H10',shaft:'h10',kind:'R'}],
  11: [{hole:'H11',shaft:'a11',kind:'M'}, {hole:'H11',shaft:'b11',kind:'M'}, {hole:'H11',shaft:'c11',kind:'R'}, {hole:'H11',shaft:'d11',kind:'M'}, {hole:'H11',shaft:'h11',kind:'R'}],
  12: [{hole:'H12',shaft:'b12',kind:'M'}, {hole:'H12',shaft:'h12',kind:'M'}]
},
  // 基轴制: 行 = 基准轴 h5..h12
  shaft: {
  5: [{hole:'F6',shaft:'h5',kind:'M'}, {hole:'G6',shaft:'h5',kind:'M'}, {hole:'H6',shaft:'h5',kind:'M'}, {hole:'JS6',shaft:'h5',kind:'D'}, {hole:'K6',shaft:'h5',kind:'D'}, {hole:'M6',shaft:'h5',kind:'D'}, {hole:'N6',shaft:'h5',kind:'B'}, {hole:'P6',shaft:'h5',kind:'B'}, {hole:'R6',shaft:'h5',kind:'B'}, {hole:'S6',shaft:'h5',kind:'B'}, {hole:'T6',shaft:'h5',kind:'B'}],
  6: [{hole:'F7',shaft:'h6',kind:'M'}, {hole:'G7',shaft:'h6',kind:'R'}, {hole:'H7',shaft:'h6',kind:'R'}, {hole:'JS7',shaft:'h6',kind:'D'}, {hole:'K7',shaft:'h6',kind:'R'}, {hole:'M7',shaft:'h6',kind:'D'}, {hole:'N7',shaft:'h6',kind:'R'}, {hole:'P7',shaft:'h6',kind:'R'}, {hole:'R7',shaft:'h6',kind:'B'}, {hole:'S7',shaft:'h6',kind:'R'}, {hole:'T7',shaft:'h6',kind:'B'}, {hole:'U7',shaft:'h6',kind:'R'}],
  7: [{hole:'E8',shaft:'h7',kind:'M'}, {hole:'F8',shaft:'h7',kind:'R'}, {hole:'H8',shaft:'h7',kind:'R'}, {hole:'JS8',shaft:'h7',kind:'D'}, {hole:'K8',shaft:'h7',kind:'D'}, {hole:'M8',shaft:'h7',kind:'D'}, {hole:'N8',shaft:'h7',kind:'D'}],
  8: [{hole:'D8',shaft:'h8',kind:'M'}, {hole:'E8',shaft:'h8',kind:'M'}, {hole:'F8',shaft:'h8',kind:'M'}, {hole:'H8',shaft:'h8',kind:'M'}],
  9: [{hole:'D9',shaft:'h9',kind:'R'}, {hole:'E9',shaft:'h9',kind:'M'}, {hole:'F9',shaft:'h9',kind:'M'}, {hole:'H9',shaft:'h9',kind:'R'}],
  10: [{hole:'D10',shaft:'h10',kind:'M'}, {hole:'H10',shaft:'h10',kind:'M'}],
  11: [{hole:'B11',shaft:'h11',kind:'M'}, {hole:'C11',shaft:'h11',kind:'R'}, {hole:'D11',shaft:'h11',kind:'M'}, {hole:'H11',shaft:'h11',kind:'R'}],
  12: [{hole:'B12',shaft:'h12',kind:'M'}, {hole:'H12',shaft:'h12',kind:'M'}]
}
};
