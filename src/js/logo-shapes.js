// Geometry of the MWM monogram, traced from the brand logo.
// Units: cap height = 100, baseline at y = 0, y points up.
// Shared by the inline SVG logo (build time) and the 3D monogram (runtime).

const H = 0.7; // hairline thickness

function m(ox) {
  return [
    // thin left stem
    { tone: 'stroke', pts: [[9.3 + ox, 0], [9.3 + H + ox, 0], [9.3 + H + ox, 100], [9.3 + ox, 100]] },
    // thick diagonal
    { tone: 'fill', pts: [[10 + ox, 100], [24.5 + ox, 100], [49.6 + ox, 2.5], [47.4 + ox, -1.5]] },
    // thin diagonal
    { tone: 'stroke', pts: [[47.4 + ox, -1.5], [48.6 + ox, -1.5], [83.4 + ox, 100], [82.6 + ox, 100]] },
    // thick right stem
    { tone: 'fill', pts: [[83 + ox, 0], [97 + ox, 0], [97 + ox, 100], [83 + ox, 100]] },
    // serifs
    { tone: 'stroke', pts: [[0 + ox, 0], [20 + ox, 0], [20 + ox, H], [0 + ox, H]] },
    { tone: 'stroke', pts: [[72 + ox, 0], [105 + ox, 0], [105 + ox, H], [72 + ox, H]] },
    { tone: 'stroke', pts: [[0 + ox, 100 - H], [24.5 + ox, 100 - H], [24.5 + ox, 100], [0 + ox, 100]] },
    { tone: 'stroke', pts: [[76 + ox, 100 - H], [105 + ox, 100 - H], [105 + ox, 100], [76 + ox, 100]] },
  ];
}

function w(ox) {
  return [
    { tone: 'fill', pts: [[13 + ox, 100], [31 + ox, 100], [22.3 + ox, -1.5], [20.2 + ox, -1.5]] },
    { tone: 'stroke', pts: [[21 + ox, -1.5], [22 + ox, -1.5], [83.8 + ox, 100], [82.8 + ox, 100]] },
    { tone: 'fill', pts: [[46.5 + ox, 100], [62.5 + ox, 100], [55.8 + ox, -1.5], [53.8 + ox, -1.5]] },
    { tone: 'stroke', pts: [[54.6 + ox, -1.5], [55.6 + ox, -1.5], [111.6 + ox, 100], [110.6 + ox, 100]] },
    { tone: 'stroke', pts: [[0 + ox, 100 - H], [94 + ox, 100 - H], [94 + ox, 100], [0 + ox, 100]] },
  ];
}

export const LETTERS = [
  { key: 'm1', color: 'mint', parts: m(0) },
  { key: 'w', color: 'gold', parts: w(115) },
  { key: 'm2', color: 'sage', parts: m(215) },
];

export const LOGO_WIDTH = 320;
export const LOGO_HEIGHT = 100;
