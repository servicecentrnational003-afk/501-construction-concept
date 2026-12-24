// Where things are, in the pixels of the 4000 x 2250 photos.
export const PHOTO = { w: 4000, h: 2250 };
export const HOUSE = { w: 1204, cx: 2014, cy: 1460, ground: 2056, zero: { x: 2153, y: 1355, r: 203 }, roof: [[1412, 1238], [1953, 866], [2616, 1155]] };
export const STACK = { w: 1204, cx: 2014, cy: 1110 };
// [x, y, w, h, how far down it sits when the house is shut]
export const CUT = {
  roof: [1400, 50, 1225, 400, 810], wool: [1400, 125, 1225, 425, 772], truss: [1450, 250, 1100, 375, 700], wall: [1450, 625, 1100, 875, 290],
  frame: [1450, 1500, 1100, 225, 30], ground: [1450, 1725, 1100, 250, 26], deck: [1425, 1975, 1150, 100, -62], slab: [1450, 2075, 1100, 100, -98],
  'shut-roof': [1400, 850, 1225, 500, 0], 'shut-wall': [1450, 900, 1100, 875, 0], plinth: [1450, 1975, 1100, 100, 0], glow: [1050, 1925, 1900, 275, 0], pit: [1150, 2050, 1700, 200, 0],
};
// top, bottom of each layer in the open house, in the order of crew.js
// (the roof parts reach further down once their long side comes into view: DEEP)
export const DEEP = [690, 600, 770];
export const BANDS = [[52, 440], [136, 530], [254, 604], [634, 1476], [1506, 1700], [1728, 1962], [1992, 2057], [2076, 2160]];
// the point on each layer where its line starts, at four moments of the walk round it (TURNS)
export const TURNS = [0, 0.337, 0.674, 1];
export const EDGE = [
  [[2480, 305], [2500, 311], [2356, 286], [2195, 272]], [[2600, 430], [2486, 417], [2356, 372], [2189, 365]], [[2535, 565], [2604, 698], [2681, 673], [2722, 645]],
  [[2530, 1220], [2611, 1222], [2736, 1222], [2811, 1222]], [[2530, 1600], [2622, 1597], [2742, 1620], [2814, 1617]], [[2530, 1845], [2620, 1819], [2739, 1819], [2811, 1806]],
  [[2545, 2020], [2617, 1967], [2739, 1978], [2811, 1978]], [[2535, 2137], [2611, 2061], [2733, 2050], [2811, 2050]],
];
