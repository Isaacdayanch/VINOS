import type { EditorialWine } from "./editorial-wine";

// Facts transcribed from Isaac's photos of the real bottle (noah-cabernet-semidry-2024-front-original.jpeg and
// -label-original.jpeg, 8-dic-2026). Front: "Jerusalem Valley · Noah Estate · Product of Israel · אדום חצי יבש · Cabernet
// Semi Dry" (black engraving on peach paper, burgundy capsule). Rear: "Noah Winery · Cabernet Sauvignon Semi Dry · 2024 ·
// Alc. 13% by vol · 750 ml · Semi dry red wine · Judean Hills · Product of Israel · Noah Cabernet Sauvignon Semi Dry Red
// hails from the foothills of the Judean Mountains, south and east from Jerusalem near Beth Shemesh. This pleasant semi dry
// red wine features forward fruit along with oriental spices, vanilla and chocolate notes. A delicious wine for all your
// events with friends and family. Best served at 18°C (65°F) with roast fish, tajine of chicken or hard cheeses · Produced by
// Noah Winery, Geulim, Israel · Kosher for Passover · Mevushal · Contains sulfites · 100% Vegan". The label's own pairing
// mixes chicken and cheese; the page keeps them apart. CRM product was "Noah 3" (N-360). No back photo in the gallery.
export const noahCabernetSemiDry2024: EditorialWine = {
  slug: "noah-cabernet-semidry-2024",
  name: "Noah Estate Cabernet Semi Dry 2024",
  title: "Noah Estate Cabernet Semi Dry",
  year: 2024,
  producer: "NOAH WINERY · COLINAS DE JUDEA, ISRAEL",
  style: "Cabernet Sauvignon · Tinto semiseco · Mevushal · Vegano · Jerusalem Valley",
  storyHeading: "Un tinto semiseco para la mesa de todos: fruta, especias y vainilla.",
  description: "El semiseco de la línea Noah Estate: un Cabernet Sauvignon de las faldas de los montes de Judea, al sur y al este de Jerusalén, cerca de Beit Shemesh, según la contraetiqueta. La bodega lo describe como un tinto agradable, con la fruta al frente y notas de especias orientales, vainilla y chocolate, pensado para todas las reuniones con amigos y familia. Es un tinto semiseco de 13% de alcohol, mevushal y cien por ciento vegano, con la etiqueta de papel color durazno y grabado negro que lo distingue de sus hermanos secos.",
  pairing: "La propia bodega lo recomienda con pescado al horno o con un tajine de pollo. Nuestra sugerencia principal: tajine de pollo con aceitunas y limón confitado, con cuscús de almendras, todo sin lácteos. El toque dulce del semiseco acompaña muy bien las especias y el limón. También proponemos salmón al horno con miel y zaatar o, como alternativa, una tabla de quesos duros con higos y nueces en otra ocasión. La etiqueta sugiere servirlo a 18 °C (65 °F). Son sugerencias editoriales salvo donde se indica que vienen de la bodega.",
  wineryStory: "Noah Winery está en Geulim, Israel, y hace sus vinos con uvas del valle de Jerusalén, en las faldas de los montes de Judea cerca de Beit Shemesh, según la etiqueta. La línea Noah Estate reúne vinos jóvenes, mevushal y veganos. Las escenas de la galería son ambientaciones creadas para el catálogo, no fotografías de la bodega.",
  facts: [
    ["Bodega", "Noah Winery · Geulim"], ["Línea", "Noah Estate · Jerusalem Valley"],
    ["Añada", "2024"], ["Origen", "Colinas de Judea (Judean Hills), cerca de Beit Shemesh · Israel"], ["Tipo", "Tinto semiseco, según etiqueta"],
    ["Uva", "Cabernet Sauvignon"],
    ["Carácter según etiqueta", "Fruta al frente, especias orientales, vainilla y chocolate"],
    ["Servicio según etiqueta", "18 °C (65 °F)"],
    ["Alcohol", "13%"], ["Contenido", "750 ml"], ["Alérgenos", "Contiene sulfitos"],
    ["Vegano", "100% vegano, según sello de la etiqueta"],
    ["Mevushal", "Sí, mevushal, según etiqueta"],
    ["Kosher", "Kosher para Pésaj, según etiqueta; consulta los sellos originales"],
  ],
  photos: ["front", "service", "glass", "pairing", "table"].map(view => `/catalogo/noah-cabernet-semidry-2024-${view}.webp`),
  captions: ["La botella, sobre blanco", "El servicio, en una reunión al aire libre", "Una copa con especias y vainilla", "Maridaje sugerido: tajine de pollo con aceitunas y limón", "Una tarde con amigos en un jardín de Beit Shemesh"],
};
