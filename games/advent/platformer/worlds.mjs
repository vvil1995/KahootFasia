const surface=(x,y,w,kind="solid",extra={})=>({x,y,w,kind,...extra});
const gifts=points=>points.map(([x,y])=>({x,y}));
const foe=(x,y,range)=>({x,y,range});
export const worlds=[
  {name:"El bosc nevat",width:2150,start:{x:80,y:430},check:{x:1040,y:430},
   platforms:[surface(0,430,700),surface(750,430,680),surface(1490,430,660),surface(300,387,170),surface(1120,385,175)],
   items:gifts([[205,403],[380,360],[833,403],[1190,357],[1660,401]]),enemies:[foe(1850,430,36)]},
  {name:"El poble nadalenc",width:2540,start:{x:80,y:430},check:{x:1270,y:396},
   platforms:[surface(0,430,470),surface(510,400,385),surface(947,376,160,"moving",{dx:24,period:4}),surface(1140,396,430),surface(1620,362,345),surface(2020,390,520)],
   chimneys:[{x:717,y:400,w:48,h:35}],
   items:gifts([[210,403],[605,366],[845,368],[1290,360],[1740,329],[2260,358]]),enemies:[foe(1480,396,32),foe(2370,390,35)]},
  {name:"La fàbrica del Grinch",width:2850,start:{x:80,y:430},check:{x:1420,y:409},
   platforms:[surface(0,430,525),surface(570,412,380,"belt",{speed:32}),surface(1000,381,225,"moving",{dy:14,period:4}),surface(1260,409,460),surface(1770,380,385,"belt",{speed:-30}),surface(2200,401,650)],
   crates:[{x:2030,y:380,range:25}],
   items:gifts([[240,400],[740,380],[1110,345],[1390,378],[1850,350],[2330,368],[2620,368]]),enemies:[foe(845,412,36),foe(1570,409,43),foe(2430,401,38)]}
];
