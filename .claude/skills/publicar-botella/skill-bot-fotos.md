# Skill para un bot: fotos de botella para la página de Cava 18

Versión 1 · 22 de diciembre de 2026 · Escrito para que lo siga un bot de
imágenes (o una persona) sin saber nada más del proyecto.

## 1. Qué tiene que entregar el bot

Por cada botella de vino que Isaac le mande (una foto de frente y una de
atrás, más el nombre), el bot entrega **5 imágenes** y nada más:

| Archivo | Qué es | Cómo se hace |
|---|---|---|
| `<nombre>-frente` | La botella sola, de frente, sobre fondo blanco | A partir de la foto real de Isaac |
| `<nombre>-servicio` | Alguien sirve el vino en una copa | Escena generada con la botella de referencia |
| `<nombre>-copa` | Primer plano de una copa con el vino | Escena generada |
| `<nombre>-maridaje` | Un plato con el vino | Escena generada |
| `<nombre>-mesa` | Una mesa o reunión con la botella como protagonista | Escena generada |

Formato de cada imagen: **vertical 4:5** (por ejemplo 960 × 1200 o
1024 × 1280 píxeles), JPG o PNG, sin marcas de agua, sin texto encima, sin
logos añadidos. `<nombre>` es el nombre corto del vino en minúsculas con
guiones (ejemplo: `beit-el-4-vineyards-cabernet-2025`). Si no sabe el
nombre, con "beit-el-frente", "beit-el-servicio", etc. basta.

La foto de atrás NO se publica nunca. Solo sirve para leer datos (año, uva,
alcohol, kosher). El bot no tiene que hacer nada con ella salvo tomar de ahí
el año y la uva para el nombre del archivo.

## 2. La botella de frente (la imagen más importante)

Es la foto que sale en la tarjeta del catálogo. Las reglas:

1. **Fondo completamente blanco y uniforme** (#FFFFFF). Sin mesa, sin pared,
   sin reflejos de ambiente, sin otras botellas ni objetos. Solo una sombra
   suave y pequeña bajo la base.
2. **Botella recta, centrada y completa**, de la cápsula a la base, ocupando
   casi toda la altura de la imagen (alrededor del 90–94 %).
3. **La botella es IDÉNTICA a la foto real**: misma forma, mismo color de
   cápsula, misma etiqueta, mismos dibujos, mismos colores. Nada de
   "mejorar" el diseño.
4. **Todos los textos exactamente iguales, letra por letra y número por
   número**: nombre, añada (año), porcentaje de alcohol, mililitros, el
   texto en hebreo, la letra chica. Los modelos de imagen suelen cambiar
   años (2018 → 2010), inventar palabras en la letra chica y deformar el
   hebreo. Por eso el paso 5.
5. **Verificación obligatoria**: generar 2 o 3 versiones, hacer zoom a la
   etiqueta de cada una y comparar con la foto real palabra por palabra.
   Entregar solo la que no cambie nada. Si todas cambian algo, entregar la
   mejor y **decir exactamente qué línea quedó mal** (ejemplo: "la línea
   PRODUCT OF ISRAEL salió borrosa") para que se corrija aparte.

Texto listo para pegar (sustituir lo que va entre corchetes):

> A partir de la foto adjunta, extrae SOLO la botella de vino [nombre] y
> preséntala de frente. Es [descripción corta: forma de la botella, color de
> la cápsula, color y dibujos de la etiqueta, textos principales]. Packshot
> de producto para catálogo: fondo completamente blanco y uniforme, sin mesa,
> sin pared, sin reflejos de ambiente; sombra suave y pequeña bajo la base;
> botella perfectamente recta y centrada, encuadre completo de la cápsula a
> la base; formato vertical 4:5; iluminación de estudio pareja. Mantén la
> botella IDÉNTICA a la foto: misma forma, misma etiqueta, mismos dibujos,
> mismos colores y TODOS los textos exactamente como están (no cambies,
> inventes ni traduzcas ninguna letra ni número). Sin texto ni logos
> añadidos. Ignora cualquier otra botella u objeto que salga en la foto.

## 3. Las 4 escenas

Cada escena se genera **con la imagen de la botella de frente como
referencia** (la del paso 2, ya verificada), nunca con la foto de celular.
Reglas para todas:

- La botella de la escena debe ser **la misma** de la referencia (misma
  etiqueta, mismos colores). Si cambia el diseño o se ve otra edición, se
  descarta.
- **El vino es rojo granate** (no morado, no rosa) salvo que sea blanco o
  rosado. Decirlo en el texto: "vino tinto color granate (no morado)".
- **Formato vertical 4:5**, foto realista, luz cálida, poca profundidad de
  campo (fondo un poco desenfocado). Estilo de revista de vinos, no de
  catálogo de supermercado.
- **Sin texto añadido** en ninguna parte (ni en copas, ni carteles, ni
  marcas de agua). Si el modelo escribe el nombre del vino en la copa o en
  el mantel, se descarta.
- **Sin rostros reconocibles**: las personas, si salen, de espaldas, de
  lado, desenfocadas o solo las manos.
- **Una sola botella** en las escenas de servicio y copa. Los modelos
  tienden a poner una botella de pie además de la que sirve: hay que decir
  "UNA SOLA botella en toda la imagen; no pongas ninguna otra botella de
  pie".
- **Variar las escenas entre botellas**: dos vinos distintos no deben tener
  la misma terraza o el mismo plato. En la sección 6 hay ideas para cada una
  de las 11 botellas de este lote.

Textos base (sustituir corchetes):

**Servicio**
> Usa exactamente esta botella, sin cambiarle la etiqueta. [Lugar y
> momento: p. ej. terraza de piedra entre colinas al atardecer]. UNA SOLA
> botella en toda la imagen: la de referencia, sostenida e inclinada por una
> mano (sin que se vea la persona), sirviendo vino tinto color granate (no
> morado) en una copa sobre [mesa], junto a [un detalle: aceitunas, pan,
> uvas]. No pongas ninguna otra botella de pie. Foto realista, luz cálida,
> poca profundidad de campo, formato vertical 4:5.

**Copa**
> Usa exactamente esta botella, sin cambiarle la etiqueta. Primer plano de
> una copa de vino tinto color granate (no morado) sobre [superficie], con
> [2 o 3 elementos que evoquen el aroma del vino: moras, cerezas, vainilla,
> canela, chocolate, tierra roja, romero] al lado, [luz]; la botella de
> referencia un poco desenfocada detrás. Sin texto en la copa. Foto
> realista, formato vertical 4:5.

**Maridaje**
> Usa exactamente esta botella, sin cambiarle la etiqueta. Mesa de madera
> con mantel de lino y luz cálida: [el plato, descrito con detalle]; sin
> queso, sin crema, sin mantequilla. Una copa de vino tinto color granate y
> la botella de referencia detrás, un poco desenfocada. Foto realista,
> formato vertical 4:5.

**Mesa**
> Usa exactamente esta botella, sin cambiarle la etiqueta. [Reunión y
> lugar: comida de mediodía bajo olivos, cena de viernes en una azotea,
> tarde con amigos en un jardín]: mesa larga de madera con mantel [color],
> pan, hummus con aceite de oliva, ensalada de jitomate y pepino,
> aceitunas, uvas e higos, varias copas de vino tinto color granate y la
> botella de referencia como protagonista. Sin carne y sin queso a la vista.
> Foto realista, luz dorada, formato vertical 4:5.

## 4. Reglas de comida (obligatorias, sin excepción)

Los clientes de Cava 18 son en su mayoría de mercado kosher, pero **esto
no debe notarse**: nada de sellos, símbolos ni la palabra "kosher" en las
fotos. Lo que sí se aplica siempre en platos y mesas:

- **Nunca cerdo**: nada de jamón, tocino, prosciutto, chorizo, salami,
  costillas de cerdo.
- **Nunca mariscos**: nada de camarón, pulpo, langosta, cangrejo, almejas,
  mejillones. Pescado con escamas sí (salmón, atún, lubina, dorada).
- **Carnes permitidas**: res (rib eye, costillas de res, asado, brisket,
  pastrami), cordero, pollo y pato.
- **Nunca carne y lácteos en la misma imagen**: si hay carne, no hay
  queso, crema, mantequilla ni yogur en la foto (ni una salsa cremosa).
  Si hay queso, no hay carne. Por eso el plato de maridaje lleva "sin queso,
  sin crema, sin mantequilla" cuando es de carne, y la mesa lleva "sin carne
  y sin queso a la vista".
- Si el modelo mete algo de esto por su cuenta, la imagen se descarta y se
  genera otra.

## 5. Lista para revisar antes de entregar

Cada imagen pasa esta lista; si falla un punto, se regenera:

- [ ] Es vertical 4:5 y se ve nítida.
- [ ] La botella es la correcta (misma etiqueta, misma cápsula, misma
      añada) y hay una sola donde debe haber una sola.
- [ ] En la de frente, el texto de la etiqueta coincide letra por letra con
      la foto real (zoom hecho). Si algo quedó mal, está anotado.
- [ ] El vino se ve granate, no morado.
- [ ] No hay texto, letreros ni marcas de agua añadidos.
- [ ] No hay rostros reconocibles.
- [ ] No hay cerdo, mariscos, ni carne junto con lácteos.
- [ ] No hay símbolos kosher ni religiosos a la vista.
- [ ] La escena no repite la de otra botella del mismo lote.

## 6. El lote de diciembre de 2026 (11 botellas) con ideas de escena

Para que ninguna se repita. Los platos cumplen la sección 4. El bot puede
ajustar detalles, no la regla.

| Vino | Servicio | Copa | Maridaje | Mesa |
|---|---|---|---|---|
| Beit El Jacob's Dream 4 Vineyards Cabernet 2025 | Terraza de piedra caliza entre colinas verdes al atardecer | Copa sobre roca plana con tierra roja y un racimo de uvas oscuras | Costillas de res braseadas con romero, puré de papa al aceite de oliva, zanahorias glaseadas | Comida de mediodía bajo olivos, colinas de piedra al fondo |
| Dalton Nadav Single Vineyard | Balcón de madera sobre un viñedo de Galilea al amanecer | Copa sobre barrica con cerezas negras y una hoja de laurel | Pierna de cordero al horno con ajo, hierbas y papas cambray | Cena larga en una bodega de piedra con velas |
| Dalton Alma Deep Red (Crimson) | Cocina moderna con isla de mármol, luz de tarde | Copa junto a moras y una ramita de tomillo sobre pizarra | Pato rostizado con salsa de ciruela y arroz salvaje | Sobremesa en una sala con chimenea |
| Dalton Alma Red (Scarlet) | Picnic sobre manta a rayas en un campo de flores silvestres | Copa sobre madera clara con frambuesas y pétalos de rosa | Pollo al horno con jitomates cherry, aceitunas y limón | Mesa de brunch en jardín con frutas y pan |
| Dalton 30 Yr Anniversary Blend | Mesa con mantel blanco en un salón elegante, luz de candelabro | Copa de cristal fino junto a una caja de madera con corcho y cedro | Rib eye a la parrilla con costra de pimienta y espárragos | Celebración de aniversario: mesa larga con flores blancas y copas |
| Dalton Galileo Blend Mevushal | Azotea urbana con luces de la ciudad al fondo | Copa junto a higos abiertos y ciruelas sobre lino gris | Brisket ahumado en rebanadas con cebolla caramelizada | Cena de viernes en una terraza con velas y pan trenzado |
| Dalton Asufa Majestic | Pérgola de madera con parra, mediodía | Copa junto a granada abierta y pimienta negra | Shawarma de pollo en plato con tahini, pepinillos y pan pita | Mesa de mezze (hummus, berenjena, ensaladas) sin carne ni queso |
| Dalton Asufa Coast to Coast | Playa rocosa del Mediterráneo al atardecer | Copa sobre madera de deriva con un ramito de romero y sal de mar | Salmón al horno con za'atar, limón y hierbas | Cena junto al mar con farolitos y pescado entero al horno |
| Dalton Asufa Grounded Zuriman | Patio de piedra en un pueblo antiguo, luz de tarde | Copa junto a tierra oscura, raíces y un puñado de aceitunas negras | Guiso de cordero con chabacanos secos y almendras (sin lácteos) | Comida de campo sobre mesa rústica con verduras asadas |
| Gva'ot Be'eri | Mirador de madera sobre colinas de Samaria al anochecer | Copa sobre piedra con moras y una ramita de salvia | Chuletas de cordero a la parrilla con berenjena asada y granada | Cena de otoño entre viñedos en terrazas |
| Gva'ot Vineyard Dance | Fiesta al aire libre entre hileras de viñedo con foquitos | Copa junto a uvas recién cortadas y tijeras de vendimia | Pollo asado con uvas y echalotes al horno | Comida de vendimia: mesa larga entre las vides, canastas de uvas |

(Las añadas, uvas y datos exactos de cada etiqueta se toman de las fotos de
atrás cuando lleguen. Si una botella resulta ser vino blanco o rosado, el
vino en las copas cambia a dorado pálido o rosa, y los platos a pescado,
pollo o verduras.)

## 7. Ejemplo completo: Beit El Jacob's Dream 4 Vineyards Cabernet 2025

Descripción para el texto de la botella de frente:

> botella bordelesa de vidrio oscuro, cápsula color cobre/bronce mate,
> etiqueta principal de papel blanco texturizado con marco de línea
> dorada, una acuarela de una torre de piedra antigua con una escalera de
> madera apoyada y una vid con uvas moradas, un sello redondo café arriba a
> la derecha con las letras "BE" y "Beit El", el nombre "Beit El" en letra
> cursiva dorada grande, y debajo "JACOB'S DREAM" en letras negras; más
> abajo, separada por una franja de vidrio, una etiqueta chica blanca con
> borde dorado que dice en negro "4 Vineyards", "Cabernet Sauvignon",
> "2025/5785" y "Beit EL בית א-ל"

Escenas: las de la primera fila de la tabla de la sección 6.

Entrega: 5 archivos, `beit-el-4-vineyards-cabernet-2025-frente`,
`-servicio`, `-copa`, `-maridaje`, `-mesa`, más una nota de una línea si
alguna letra de la etiqueta no quedó exacta.

## 8. Qué pasa después (no lo hace el bot)

Las imágenes se mandan a Claude en el chat del proyecto VINOS. Claude las
revisa con la misma lista de la sección 5, las ajusta al tamaño exacto de la
página (960 × 1200, fondo blanco que el servidor pinta en crema), arma la
ficha con los datos de la etiqueta, le enseña capturas a Isaac y, con su
"va", sube todo al CRM y a lacava18.com.
