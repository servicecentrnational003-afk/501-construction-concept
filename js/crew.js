// The layers from top to bottom: who puts them in, how long it takes, what share of the price. All figures are invented.
export const PRICE = 1240000;
export const LAYERS = [
  { name: 'Roof', who: 'Roofers', weeks: 3, share: 9, say: 'Black steel, on before the first big snow. It has to carry two metres of it.' },
  { name: 'Insulation', who: 'Insulators', weeks: 2, share: 6, say: 'Forty centimetres of mineral wool. Minus thirty stays outside.' },
  { name: 'Trusses', who: 'Crane and riggers', weeks: 1, share: 7, say: 'Cut in a shop in Calgary, then lifted into place in a single day.' },
  { name: 'Upper floor', who: 'Carpenters', weeks: 4, share: 14, say: 'Larch from British Columbia on all four sides. The round window goes in last.' },
  { name: 'Frame, pipes, wires', who: 'Plumbers and electricians', weeks: 7, share: 25, say: 'Three trades in one space. This is where most houses run late, so one of us is on site every day.' },
  { name: 'Ground floor', who: 'Glaziers', weeks: 4, share: 18, say: 'Triple glazing from wall to wall, and the door you will close every night.' },
  { name: 'Floor deck', who: 'Framers', weeks: 2, share: 6, say: 'It takes the weight of everything above and must not creak. We walk every board.' },
  { name: 'Foundation', who: 'Excavation and concrete', weeks: 4, share: 15, say: 'Poured before the ground freezes, or it waits until May.' },
];
