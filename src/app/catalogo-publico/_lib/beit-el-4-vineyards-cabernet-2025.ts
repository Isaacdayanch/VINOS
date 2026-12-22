import type { EditorialWine } from "./editorial-wine";

// Facts transcribed from Isaac's photos of the real bottle (beit-el-4-vineyards-cabernet-2025-front-original.jpeg and
// -label-original.jpeg, 22-dic-2026). Front: watercolor of a stone tower with a ladder and a vine, round seal "BE · Beit El ·
// Estate grown and bottled by Hillel Manne", "Beit El" in gold script, "JACOB'S DREAM"; lower strip "4 Vineyards · Cabernet
// Sauvignon · 2025/5785 · Beit EL בית א-ל". Rear: "Four Vineyards · Cabernet Sauvignon | Vineyard: Four different vineyards ·
// Variety: Cabernet Sauvignon · Altitude: 850M / 2789F · Oak months: 8-10 | Brix at harvest: 25 · Color: Red, black plum |
// OU-P · NSK Kosher for Passover and year round · Skvira · Mevushal by pasteurization | This barrel aged Cabernet Sauvignon is
// produced using carefully ripened fruit grown in some of the finest vineyards our area offers. These high-altitude vineyards
// are all 800 meters above sea level, planted in unique terra rosa soil... a delightfully complex wine filled with aromas. The
// palate texture of this vintage is wondrous and otherworldly. It combines richness and viscosity with a silk and velvet feel
// that no other variety can offer | Please join us for a visit in the vineyard... Visit by appointment | Red wine · Product of
// Israel · 14.5% alc by vol · 750 ml · Contains sulfites · Produced and bottled by Beit-El Winery, Israel · Imported by Allied
// Importers, Brooklyn NY". CRM product BEI-4VINCS (created by another session, 22-dic). No back photo in the gallery.
export const beitEl4VineyardsCabernet2025: EditorialWine = {
  slug: "beit-el-4-vineyards-cabernet-2025",
  name: "Beit El Jacob's Dream 4 Vineyards Cabernet Sauvignon 2025",
  title: "Beit El Jacob's Dream 4 Vineyards Cabernet Sauvignon",
  year: 2025,
  producer: "BEIT EL WINERY · COLINAS DE BINYAMÍN, ISRAEL",
  style: "Cabernet Sauvignon · Tinto · Mevushal · 8 a 10 meses en roble · Viñedos a 850 m",
  storyHeading: "Cuatro viñedos de altura, tierra roja y una escalera hacia el cielo.",
  description: "El Jacob's Dream de Beit El reúne Cabernet Sauvignon de cuatro viñedos distintos de su zona, todos a unos 850 metros sobre el nivel del mar y plantados en suelo de terra rossa, la tierra roja de las colinas, según la contraetiqueta. La fruta se cosechó bien madura (25 grados Brix) y el vino pasó de ocho a diez meses en roble. La bodega lo describe como un vino complejo y lleno de aromas, con una textura en boca que combina riqueza y viscosidad con una sensación de seda y terciopelo. Es un tinto de 14.5% de alcohol, mevushal por pasteurización, de la cosecha 2025 (5785 en el calendario hebreo). El nombre y la escalera de la etiqueta evocan el sueño de Jacob, que la tradición ubica en Beit El.",
  pairing: "Nuestra sugerencia principal: costillas de res braseadas con vino tinto y romero, con puré de papa al aceite de oliva y zanahorias glaseadas, todo sin lácteos. Un Cabernet de altura con barrica y 14.5% de alcohol pide un plato de cuchara con cuerpo. También proponemos una pierna de cordero al horno con ajo y hierbas o, como alternativa vegetal, berenjenas asadas con tahini, granada y nueces. Sírvelo a unos 17 °C y, si puedes, ábrelo media hora antes. Son sugerencias editoriales, no indicaciones impresas por la bodega.",
  wineryStory: "Beit El Winery es una bodega familiar de Hillel Manne en Beit El, en las colinas de Binyamín al norte de Jerusalén, en Israel. Sus viñedos están a unos 850 metros de altura sobre terra rossa, según la contraetiqueta, que además invita a visitar el viñedo con cita previa. Las escenas de la galería son ambientaciones creadas para el catálogo, no fotografías de la bodega.",
  facts: [
    ["Bodega", "Beit El Winery · Hillel Manne"], ["Vino", "Jacob's Dream · 4 Vineyards Cabernet Sauvignon"],
    ["Añada", "2025 (5785)"], ["Origen", "Beit El, colinas de Binyamín · Israel"], ["Tipo", "Tinto, según etiqueta"],
    ["Uva", "Cabernet Sauvignon, según etiqueta"],
    ["Viñedos", "Cuatro viñedos distintos, a 850 metros sobre el nivel del mar, en suelo de terra rossa, según etiqueta"],
    ["Crianza", "De 8 a 10 meses en roble, según etiqueta"],
    ["Cosecha", "25 grados Brix, según etiqueta"],
    ["Color según etiqueta", "Rojo ciruela negra"],
    ["Alcohol", "14.5%"], ["Contenido", "750 ml"], ["Alérgenos", "Contiene sulfitos"],
    ["Mevushal", "Sí, mevushal por pasteurización, según etiqueta"],
    ["Kosher", "Kosher para Pésaj y todo el año (OU-P, NSK y Skvira), según etiqueta; consulta los sellos originales"],
  ],
  photos: ["front", "service", "glass", "pairing", "table"].map(view => `/catalogo/beit-el-4-vineyards-cabernet-2025-${view}.webp`),
  captions: ["La botella, sobre blanco", "El servicio, en una terraza de piedra entre las colinas", "Una copa junto a la tierra roja del viñedo", "Maridaje sugerido: costillas de res braseadas con romero", "Una comida de mediodía bajo los olivos, con las colinas al fondo"],
};
