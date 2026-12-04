import type { EditorialWine } from "./editorial-wine";

// Facts transcribed from Isaac's photos of the real bottle (gvaot-cabernet-2019-front-original.jpeg and -label-original.jpeg,
// 4-dic-2026). Front: "Gva'ot · Gofna גופנה · Reserve · Cabernet Sauvignon 2019 · 750 ml. Alc. 13.5% by Vol. Bottle No. 1066
// out of 3,600". Rear: "Gva'ot · Gofna Reserve · Cabernet Sauvignon 2019 · Dry red wine | Shomron region · Varieties: Cabernet
// Sauvignon | Vineyards: Central Hills, 700-900 meters above sea level | Barrel aging: 16 months in French oak barrels |
// Characteristics: Intense, deep, long and complex · Dr. Shivi Drori – Winemaker · Produced and bottled by Gva'ot Winery Ltd.,
// Israel · Alc. 13.5% by volume 750 ml · Product of Israel · Kosher lemehadrin for Passover · Not mevushal · Contains sulfites".
// The front's fine-print line was retyped on the packshot (Gemini garbled it). No back photo in the gallery.
export const gvaotCabernet2019: EditorialWine = {
  slug: "gvaot-cabernet-2019",
  name: "Gva'ot Gofna Reserve Cabernet Sauvignon 2019",
  title: "Gva'ot Gofna Reserve Cabernet Sauvignon",
  year: 2019,
  producer: "GVA'OT WINERY · SAMARIA, ISRAEL",
  style: "Cabernet Sauvignon · Tinto seco · Reserve · 16 meses en roble francés · Edición numerada",
  storyHeading: "Intenso, profundo, largo y complejo.",
  description: "Un Cabernet Sauvignon de la línea Gofna Reserve de Gva'ot, con uvas de las colinas centrales de Samaria, entre 700 y 900 metros sobre el nivel del mar, según la contraetiqueta. Madura dieciséis meses en barricas de roble francés y la bodega lo resume en cuatro palabras: intenso, profundo, largo y complejo. Es un tinto seco de 13.5% de alcohol y una edición numerada: esta botella es la 1,066 de 3,600. Su enólogo es el doctor Shivi Drori, el mismo del Pinot Noir de la casa.",
  pairing: "Nuestra sugerencia principal: asado de res (prime rib) con costra de hierbas, con raíces asadas (zanahoria, betabel y camote) y cebollas caramelizadas, todo con aceite de oliva y sin lácteos. Un Cabernet de altura con dieciséis meses de barrica pide un asado con cuerpo. También proponemos chuletas de cordero a la parrilla o, como alternativa vegetal, hongos portobello rellenos de lentejas y hierbas. Sírvelo a unos 17 °C, decantado media hora antes. Son sugerencias editoriales, no indicaciones impresas por la bodega.",
  wineryStory: "Gva'ot Winery está en las colinas de Samaria (Shomron), en Israel, y cultiva viñedos de altura en las colinas centrales, según la contraetiqueta. Su enólogo, el doctor Shivi Drori, firma la línea Gofna Reserve. Las escenas de la galería son ambientaciones creadas para el catálogo, no fotografías de la bodega.",
  facts: [
    ["Bodega", "Gva'ot Winery"], ["Vino", "Gofna Reserve Cabernet Sauvignon"],
    ["Añada", "2019"], ["Origen", "Región de Samaria (Shomron) · Israel"], ["Tipo", "Tinto seco, según etiqueta"],
    ["Uva", "Cabernet Sauvignon, según etiqueta"],
    ["Viñedos", "Colinas centrales, de 700 a 900 metros sobre el nivel del mar, según etiqueta"],
    ["Crianza", "16 meses en barricas de roble francés, según etiqueta"],
    ["Carácter según etiqueta", "Intenso, profundo, largo y complejo"],
    ["Edición", "Numerada: botella 1,066 de 3,600, según etiqueta"],
    ["Enólogo", "Dr. Shivi Drori"],
    ["Alcohol", "13.5%"], ["Contenido", "750 ml"], ["Alérgenos", "Contiene sulfitos"],
    ["Mevushal", "No mevushal, según etiqueta"],
    ["Kosher", "Kosher lemehadrin para Pésaj, según etiqueta; consulta los sellos originales"],
  ],
  photos: ["front", "service", "glass", "pairing", "table"].map(view => `/catalogo/gvaot-cabernet-2019-${view}.webp`),
  captions: ["La botella, sobre blanco", "El servicio, en una terraza de Samaria al anochecer", "Una copa sobre la barrica, con moras", "Maridaje sugerido: asado de res con raíces asadas", "Una cena de otoño sobre los viñedos en terrazas"],
};
