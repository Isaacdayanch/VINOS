import { prisma } from "@/lib/prisma";

// Variantes del mismo proveedor que Isaac ya confirmó que son uno solo, para
// que no cuenten como proveedores distintos por una diferencia de captura.
const SINONIMOS_PROVEEDOR: Record<string, string> = {
  "rashbi wine corp": "Rashbi Wines Corp",
  "rashbi wines corp": "Rashbi Wines Corp",
};

/** Corrige variantes conocidas del mismo proveedor antes de guardarlas. */
export function normalizarProveedor(texto: string): string {
  const limpio = texto.trim();
  if (!limpio) return limpio;
  return SINONIMOS_PROVEEDOR[limpio.toLowerCase()] ?? limpio;
}

/** Proveedores ya usados antes, para sugerirlos al capturar uno nuevo. */
export async function proveedoresConocidos(): Promise<string[]> {
  const pedidos = await prisma.pedido.findMany({
    where: { proveedor: { not: null } },
    select: { proveedor: true },
  });
  const nombres = new Set(
    pedidos.flatMap((p) => (p.proveedor ? [normalizarProveedor(p.proveedor)] : [])),
  );
  return [...nombres].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * A quién le pidió Isaac cada vino -- no la bodega/marca (eso es
 * `Producto.proveedor`), sino el proveedor real del PEDIDO más reciente que
 * metió ese vino a stock (ej. "Rashbi Wines Corp", "Rafa Vinos"). Si un
 * producto se ha restockeado de más de un proveedor, se queda con el de la
 * entrada más reciente -- es el que importa para decidir con quién
 * restockear ahora.
 */
export async function proveedorPorProducto(): Promise<Map<string, string>> {
  const entradas = await prisma.entradaLinea.findMany({
    select: { productoId: true, createdAt: true, pedido: { select: { proveedor: true } } },
    orderBy: { createdAt: "asc" },
  });
  const mapa = new Map<string, string>();
  for (const e of entradas) {
    if (!e.pedido.proveedor) continue;
    mapa.set(e.productoId, normalizarProveedor(e.pedido.proveedor));
  }
  return mapa;
}
