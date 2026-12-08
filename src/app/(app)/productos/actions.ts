"use server";

import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { subirFotoProducto } from "@/lib/supabaseStorage";
import { sincronizarActivoPorStock, sincronizarActivoPorStockVarios } from "@/lib/costeo";
import { normalizarProveedor } from "@/lib/proveedores";

function numeroOpcional(valor: FormDataEntryValue | null) {
  if (!valor || valor === "") return null;
  const n = Number(valor);
  return Number.isNaN(n) ? null : n;
}

function enteroOpcional(valor: FormDataEntryValue | null) {
  const n = numeroOpcional(valor);
  return n === null ? null : Math.round(n);
}

async function guardarFoto(foto: FormDataEntryValue | null): Promise<string | null> {
  if (!(foto instanceof File) || foto.size === 0) return null;
  return subirFotoProducto(foto);
}

const MAPA_ACENTOS: Record<string, string> = {
  Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ü: "U", Ñ: "N",
};

function quitarAcentos(texto: string) {
  return texto
    .toUpperCase()
    .split("")
    .map((c) => MAPA_ACENTOS[c] ?? c)
    .join("");
}

async function generarSku(nombre: string): Promise<string> {
  const letras =
    quitarAcentos(nombre)
      .replace(/[^A-Z\s]/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .map((palabra) => palabra[0])
      .join("")
      .slice(0, 4) || "VIN";

  for (let intento = 0; intento < 50; intento++) {
    const numero = String(Math.floor(Math.random() * 900) + 100);
    const candidato = `${letras}-${numero}`;
    const existe = await prisma.producto.findUnique({ where: { sku: candidato } });
    if (!existe) return candidato;
  }
  return `${letras}-${Date.now().toString().slice(-6)}`;
}

function datosDesdeFormulario(formData: FormData) {
  return {
    nombre: String(formData.get("nombre") ?? "").trim(),
    sku: String(formData.get("sku") ?? "").trim(),
    piezasPorCaja: Number(formData.get("piezasPorCaja")),
    anio: enteroOpcional(formData.get("anio")),
    proveedor: normalizarProveedor(String(formData.get("proveedor") ?? "")) || null,
    tipo: formData.get("tipo") === "DESTILADO" ? ("DESTILADO" as const) : ("VINO" as const),
    categoria: String(formData.get("categoria") ?? "").trim() || null,
    stockMinimo: enteroOpcional(formData.get("stockMinimo")),
    precioLista: numeroOpcional(formData.get("precioLista")),
    precioDescuentoChico: numeroOpcional(formData.get("precioDescuentoChico")),
    precioDescuentoGrande: numeroOpcional(formData.get("precioDescuentoGrande")),
    precioDistribuidor: numeroOpcional(formData.get("precioDistribuidor")),
    descripcion: String(formData.get("descripcion") ?? "").trim() || null,
    maridaje: String(formData.get("maridaje") ?? "").trim() || null,
    notas: String(formData.get("notas") ?? "").trim() || null,
    varietal: String(formData.get("varietal") ?? "").trim() || null,
    region: String(formData.get("region") ?? "").trim() || null,
    cuerpo: String(formData.get("cuerpo") ?? "").trim() || null,
    alcohol: numeroOpcional(formData.get("alcohol")),
  };
}

export async function crearProducto(formData: FormData) {
  const datos = datosDesdeFormulario(formData);
  if (!datos.nombre || !datos.piezasPorCaja) {
    throw new Error("Nombre y piezas por caja son obligatorios");
  }
  const sku = datos.sku || (await generarSku(datos.nombre));
  const fotoUrl = await guardarFoto(formData.get("foto"));
  const volver = String(formData.get("volver") ?? "").trim();

  const producto = await prisma.producto.create({
    data: { ...datos, sku, fotoUrl },
  });

  // Un producto recién creado no tiene stock todavía (hasta que se le
  // registre una entrada), así que "activo" debe reflejar eso desde el
  // principio -- si no, se queda marcado como disponible por default.
  await sincronizarActivoPorStock(producto.id);

  revalidatePath("/productos");
  revalidatePath("/stock");

  if (volver.startsWith("/")) {
    revalidatePath(volver);
    redirect(`${volver}?nuevoProducto=${producto.id}`);
  }
  redirect("/productos");
}

export async function actualizarProducto(productoId: string, formData: FormData) {
  const datos = datosDesdeFormulario(formData);
  if (!datos.nombre || !datos.piezasPorCaja) {
    throw new Error("Nombre y piezas por caja son obligatorios");
  }
  const sku = datos.sku || (await generarSku(datos.nombre));
  const fotoUrl = await guardarFoto(formData.get("foto"));

  await prisma.producto.update({
    where: { id: productoId },
    data: { ...datos, sku, ...(fotoUrl ? { fotoUrl } : {}) },
  });

  await sincronizarActivoPorStock(productoId);

  revalidatePath("/productos");
  revalidatePath("/stock");
  redirect("/productos");
}

// Crea un producto nuevo con los mismos datos que uno existente (foto, descripción,
// uva, región, maridaje, notas, categoría, proveedor, precios, piezas por caja...),
// con un SKU nuevo y sin stock todavía. Sirve para restockear una añada distinta del
// mismo vino (ej. Dadah Cabernet 2019 -> 2023) sin volver a capturar todo a mano.
export async function duplicarProducto(formData: FormData) {
  const productoId = String(formData.get("productoId") ?? "");
  const original = await prisma.producto.findUnique({
    where: { id: productoId },
    include: { imagenesExtra: true },
  });
  if (!original) throw new Error("Producto no encontrado");

  const sku = await generarSku(original.nombre);
  const nuevo = await prisma.producto.create({
    data: {
      nombre: original.nombre,
      sku,
      piezasPorCaja: original.piezasPorCaja,
      anio: original.anio,
      proveedor: original.proveedor,
      tipo: original.tipo,
      categoria: original.categoria,
      fotoUrl: original.fotoUrl,
      stockMinimo: original.stockMinimo,
      precioLista: original.precioLista,
      precioDescuentoChico: original.precioDescuentoChico,
      precioDescuentoGrande: original.precioDescuentoGrande,
      precioDistribuidor: original.precioDistribuidor,
      descripcion: original.descripcion,
      maridaje: original.maridaje,
      notas: original.notas,
      varietal: original.varietal,
      region: original.region,
      cuerpo: original.cuerpo,
      alcohol: original.alcohol,
      imagenesExtra: {
        create: original.imagenesExtra.map((img) => ({ url: img.url, orden: img.orden })),
      },
    },
  });

  await sincronizarActivoPorStock(nuevo.id);

  revalidatePath("/productos");
  revalidatePath("/stock");
  redirect(`/productos/${nuevo.id}/editar?duplicado=1`);
}

// Pausa un producto a mano (ej. le queda 1 pieza que Isaac no quiere vender):
// se esconde de la Cava pública y el stock ya no lo reactiva solo.
export async function pausarProducto(formData: FormData) {
  const productoId = String(formData.get("productoId") ?? "");
  await prisma.producto.update({ where: { id: productoId }, data: { pausado: true, activo: false } });

  revalidatePath("/productos");
  revalidatePath("/stock");
}

// Quita la pausa y regresa a que el stock real decida si está activo.
export async function reactivarProducto(formData: FormData) {
  const productoId = String(formData.get("productoId") ?? "");
  await prisma.producto.update({ where: { id: productoId }, data: { pausado: false } });
  await sincronizarActivoPorStock(productoId);

  revalidatePath("/productos");
  revalidatePath("/stock");
}

// Corrige "activo" de TODOS los productos según su stock real ahora mismo.
// Sirve para arreglar de un jalón productos que se quedaron mal marcados
// (por ejemplo, de antes de que crearProducto empezara a corregirlo solo).
export async function corregirActivoTodos() {
  const productos = await prisma.producto.findMany({ select: { id: true } });
  await sincronizarActivoPorStockVarios(productos.map((p) => p.id));

  revalidatePath("/productos");
  revalidatePath("/stock");
  revalidatePath("/");
  redirect("/productos?corregido=1");
}

const MAX_IMAGENES_EXTRA = 7;

export async function agregarImagenExtra(productoId: string, formData: FormData) {
  const archivo = formData.get("imagen");
  if (!(archivo instanceof File) || archivo.size === 0) {
    throw new Error("Elige una foto");
  }
  const actuales = await prisma.productoImagenExtra.count({ where: { productoId } });
  if (actuales >= MAX_IMAGENES_EXTRA) {
    throw new Error(`Ya tienes el máximo de ${MAX_IMAGENES_EXTRA} fotos extra`);
  }
  const url = await subirFotoProducto(archivo);
  await prisma.productoImagenExtra.create({
    data: { productoId, url, orden: actuales },
  });

  revalidatePath(`/productos/${productoId}/editar`);
  revalidatePath(`/catalogo-publico/${productoId}`);
}

export async function eliminarImagenExtra(imagenId: string, productoId: string) {
  await prisma.productoImagenExtra.delete({ where: { id: imagenId } });
  revalidatePath(`/productos/${productoId}/editar`);
  revalidatePath(`/catalogo-publico/${productoId}`);
}

export async function publicarCatalogo() {
  const productos = await prisma.producto.findMany({
    where: { activo: true },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true, fotoUrl: true, tipo: true, categoria: true, anio: true, precioLista: true },
  });

  await prisma.catalogoPublicado.create({
    data: { productos },
  });

  revalidatePath("/productos/publicar-catalogo");
  revalidatePath("/catalogo-publico");
  revalidatePath("/catalogo-publico/catalogo");
  revalidatePath("/catalogo-publico/destilados");
}
