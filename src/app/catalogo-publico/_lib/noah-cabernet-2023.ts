import type { EditorialWine } from "./editorial-wine";

// Facts transcribed from Isaac's photos of the real bottle (noah-cabernet-2023-front-original.jpeg and
// -label-original.jpeg, 4-dic-2026). Front: "Jerusalem Valley · Noah Estate · Product of Israel · קברנה סוביניון ·
// Cabernet Sauvignon" (burgundy engraving). Rear: "Noah Winery · Cabernet Sauvignon · 2023 · Alc. 13% by vol · 750 ml ·
// Dry red wine · Judean Hills · Product of Israel · Noah Cabernet Sauvignon hails from the foothills of the Judean
// Mountains, south and east from Jerusalem near Beth Shemesh. This vibrant wine features forward fruit along with black
// currants and tobacco notes. Open and decant at least a half hour prior to drinking. Best served at 18°C (65°F) with
// T-bone steack, tajine of lamb or flavorful hard cheeses · Produced by Noah Winery, Geulim, Israel · Kosher for Passover ·
// Mevushal · Contains sulfites · 100% Vegan". The label's own pairing mixes meat and cheese; the page keeps them apart.
// CRM product was "Noah 2" (N-755). No back photo in the gallery.
export const noahCabernet2023: EditorialWine = {
  slug: "noah-cabernet-2023",
  name: "Noah Estate Cabernet Sauvignon 2023",
  title: "Noah Estate Cabernet Sauvignon",
  year: 2023,
  producer: "NOAH WINERY · COLINAS DE JUDEA, ISRAEL",
  style: "Cabernet Sauvignon · Tinto seco · Mevushal · Vegano · Jerusalem Valley",
  storyHeading: "Fruta al frente, grosella negra y un toque de tabaco.",
  description: "Un Cabernet Sauvignon de Noah Winery, de las faldas de los montes de Judea al sur y al este de Jerusalén, cerca de Beit Shemesh, según la contraetiqueta. La bodega lo describe como un vino vibrante, con la fruta al frente y notas de grosella negra y tabaco. Es un tinto seco de 13% de alcohol, mevushal y cien por ciento vegano, hermano del Merlot de la misma línea: la misma etiqueta de papel texturizado, ahora con el grabado en color vino.",
  pairing: "La propia bodega lo recomienda con un T-bone a la parrilla o con un tajine de cordero. Nuestra sugerencia principal: T-bone de res a la parrilla con pimientos y cebollas asadas y papas al horno con romero, todo sin lácteos. La estructura y la grosella negra del Cabernet piden un corte con carácter. También proponemos tajine de cordero con ciruelas y almendras o, como alternativa vegetal, hongos portobello a la parrilla con romero. La etiqueta sugiere abrirlo y decantarlo al menos media hora antes y servirlo a 18 °C (65 °F). Son sugerencias editoriales salvo donde se indica que vienen de la bodega.",
  wineryStory: "Noah Winery está en Geulim, Israel, y hace sus vinos con uvas del valle de Jerusalén, en las faldas de los montes de Judea cerca de Beit Shemesh, según la etiqueta. La línea Noah Estate reúne vinos jóvenes, mevushal y veganos. Las escenas de la galería son ambientaciones creadas para el catálogo, no fotografías de la bodega.",
  facts: [
    ["Bodega", "Noah Winery · Geulim"], ["Línea", "Noah Estate · Jerusalem Valley"],
    ["Añada", "2023"], ["Origen", "Colinas de Judea (Judean Hills), cerca de Beit Shemesh · Israel"], ["Tipo", "Tinto seco, según etiqueta"],
    ["Uva", "Cabernet Sauvignon"],
    ["Carácter según etiqueta", "Vibrante, con la fruta al frente, grosella negra y notas de tabaco"],
    ["Servicio según etiqueta", "Decantar al menos media hora antes; servir a 18 °C (65 °F)"],
    ["Alcohol", "13%"], ["Contenido", "750 ml"], ["Alérgenos", "Contiene sulfitos"],
    ["Vegano", "100% vegano, según sello de la etiqueta"],
    ["Mevushal", "Sí, mevushal, según etiqueta"],
    ["Kosher", "Kosher para Pésaj, según etiqueta; consulta los sellos originales"],
  ],
  photos: ["front", "service", "glass", "pairing", "table"].map(view => `/catalogo/noah-cabernet-2023-${view}.webp`),
  captions: ["La botella, sobre blanco", "El servicio, entre las vides a la hora dorada", "Una copa con grosellas negras, a la luz de la biblioteca", "Maridaje sugerido: T-bone a la parrilla con pimientos y papas al romero", "Una cena de viernes con Jerusalén de fondo"],
};
