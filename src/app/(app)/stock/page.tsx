import { prisma } from "@/lib/prisma";
import {
  calcularResumenInventario,
  calcularStockPorUbicacion,
  calcularMargenPorProducto,
  stockEnUbicacion,
  formatearCajasYBotellas,
  formatoMXN,
} from "@/lib/costeo";
import { proveedorPorProducto } from "@/lib/proveedores";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function StockPage({ searchParams }: PageProps<"/stock">) {
  const sp = await searchParams;
  const ubicacionSeleccionada = typeof sp.ubicacion === "string" ? sp.ubicacion : null;
  const proveedorSeleccionado = typeof sp.proveedor === "string" ? sp.proveedor : null;

  const [productos, resumen, ubicaciones, stockPorUbicacion, proveedorDeCadaProducto, margenPorProducto] =
    await Promise.all([
      prisma.producto.findMany({ orderBy: { nombre: "asc" } }),
      calcularResumenInventario(),
      prisma.ubicacion.findMany({ orderBy: { createdAt: "asc" } }),
      calcularStockPorUbicacion(),
      proveedorPorProducto(),
      calcularMargenPorProducto(),
    ]);

  const ubicacionActual = ubicaciones.find((u) => u.id === ubicacionSeleccionada) ?? null;
  const consolidado = !ubicacionActual;

  // A quién se le pidió cada vino (el proveedor real del pedido, no la
  // bodega/marca) -- "Rashbi Wines Corp" y "Rashbi Wine Corp" ya cuentan
  // como uno solo (ver proveedorPorProducto).
  const proveedores = [...new Set(proveedorDeCadaProducto.values())].sort((a, b) => a.localeCompare(b, "es"));

  const productosFiltrados = proveedorSeleccionado
    ? productos.filter((p) => proveedorDeCadaProducto.get(p.id) === proveedorSeleccionado)
    : productos;

  const filas = productosFiltrados.map((p) => {
    const r = resumen.get(p.id);
    const stock = consolidado
      ? r?.stockActual ?? 0
      : stockEnUbicacion(stockPorUbicacion, p.id, ubicacionActual.id);
    return { producto: p, stock, valor: stock * (r?.costoPromedioPorBotella ?? 0) };
  });

  const valorTotal = [...resumen.values()].reduce((acc, r) => acc + r.valorInventario, 0);
  const valorMostrado = proveedorSeleccionado
    ? filas.reduce((acc, f) => acc + f.valor, 0)
    : ubicacionActual
      ? [...resumen.values()].reduce(
          (acc, r) =>
            acc + stockEnUbicacion(stockPorUbicacion, r.productoId, ubicacionActual.id) * r.costoPromedioPorBotella,
          0,
        )
      : valorTotal;
  const etiquetaValor = proveedorSeleccionado
    ? `Valor del inventario de ${proveedorSeleccionado}`
    : ubicacionActual
      ? `Valor del inventario en ${ubicacionActual.nombre}`
      : "Valor total del inventario";

  // Resumen de lo que de verdad ha dejado de ganancia este proveedor, para
  // cuando Isaac ya vendió todo lo que le compró y quiere ver cómo le fue.
  const margenProveedor = proveedorSeleccionado
    ? productosFiltrados.reduce(
        (acc, p) => {
          const m = margenPorProducto.get(p.id);
          if (m) {
            acc.ventas += m.ventas;
            acc.costo += m.costo;
          }
          return acc;
        },
        { ventas: 0, costo: 0 },
      )
    : null;
  const gananciaProveedor = margenProveedor ? margenProveedor.ventas - margenProveedor.costo : 0;
  const margenPctProveedor = margenProveedor && margenProveedor.ventas > 0 ? (gananciaProveedor / margenProveedor.ventas) * 100 : null;

  // "Reponer" es un checklist aparte, no algo que Isaac quiera ver siempre
  // encima de cada vino -- se calcula sobre el total consolidado, sin
  // importar en qué bodega o proveedor esté parado ahorita.
  const porReponer = productos.flatMap((p) => {
    const stock = resumen.get(p.id)?.stockActual ?? 0;
    const minimo = p.stockMinimo ?? 8;
    return stock <= minimo ? [{ producto: p, stock, minimo }] : [];
  });

  function hrefCon(cambios: { ubicacion?: string | null; proveedor?: string | null }) {
    const params = new URLSearchParams();
    const ubicacion = cambios.ubicacion !== undefined ? cambios.ubicacion : ubicacionSeleccionada;
    const proveedor = cambios.proveedor !== undefined ? cambios.proveedor : proveedorSeleccionado;
    if (ubicacion) params.set("ubicacion", ubicacion);
    if (proveedor) params.set("proveedor", proveedor);
    const query = params.toString();
    return query ? `/stock?${query}` : "/stock";
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-wine">Stock</h1>
          <p className="text-muted text-sm">
            {etiquetaValor}: {formatoMXN(valorMostrado)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Link
            href="/pedidos"
            className="rounded-md bg-wine text-white px-4 py-2 text-sm font-medium whitespace-nowrap"
          >
            Pedidos a proveedores
          </Link>
          <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs">
            <Link href="/stock/imprimir?precios=si" className="text-wine underline whitespace-nowrap">
              Imprimir con precios
            </Link>
            <Link href="/stock/imprimir" className="text-wine underline whitespace-nowrap">
              Imprimir sin precios
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-muted shrink-0">Bodega</span>
            <div className="flex gap-2 flex-wrap">
              <Link
                href={hrefCon({ ubicacion: null })}
                className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                  consolidado ? "bg-wine text-white" : "bg-surface border border-border text-muted"
                }`}
              >
                Consolidado
              </Link>
              {ubicaciones.map((u) => (
                <Link
                  key={u.id}
                  href={hrefCon({ ubicacion: u.id })}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                    ubicacionActual?.id === u.id ? "bg-wine text-white" : "bg-surface border border-border text-muted"
                  }`}
                >
                  {u.nombre}
                </Link>
              ))}
            </div>
          </div>
          <Link
            href="/stock/ubicaciones"
            className="rounded-full bg-wine text-white text-xs font-medium px-3 py-2 whitespace-nowrap"
          >
            Ubicaciones →
          </Link>
        </div>

        {proveedores.length > 0 && (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-muted shrink-0">Proveedor</span>
            <div className="flex gap-2 flex-wrap">
              <Link
                href={hrefCon({ proveedor: null })}
                className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                  !proveedorSeleccionado ? "bg-wine text-white" : "bg-surface border border-border text-muted"
                }`}
              >
                Todos
              </Link>
              {proveedores.map((prov) => (
                <Link
                  key={prov}
                  href={hrefCon({ proveedor: prov })}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                    proveedorSeleccionado === prov ? "bg-wine text-white" : "bg-surface border border-border text-muted"
                  }`}
                >
                  {prov}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {!consolidado && (
        <p className="text-xs text-muted -mt-2">
          Solo se cuentan los movimientos que ya se registraron con esta ubicación. Lo que
          entró o salió antes de tener ubicaciones sigue sumando al Consolidado, pero no
          aparece aquí.
        </p>
      )}

      {margenProveedor && margenProveedor.ventas > 0 && (
        <div className="rounded-lg border border-border bg-wine-light/40 p-4 flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Has vendido de {proveedorSeleccionado}</span>
            <span className="font-medium">{formatoMXN(margenProveedor.ventas)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Te costó</span>
            <span className="font-medium">{formatoMXN(margenProveedor.costo)}</span>
          </div>
          <div className="flex justify-between text-base">
            <span className="font-semibold">Ganancia</span>
            <span className={`font-bold ${gananciaProveedor < 0 ? "text-warn" : "text-ok"}`}>
              {formatoMXN(gananciaProveedor)} ({margenPctProveedor!.toFixed(0)}%)
            </span>
          </div>
        </div>
      )}

      <Link
        href="/productos"
        className="rounded-lg border border-border bg-surface p-4 flex items-center justify-between gap-3 hover:bg-wine-light/40"
      >
        <div>
          <p className="font-semibold text-wine">Productos</p>
          <p className="text-xs text-muted">Catálogo, precios y fotos de cada vino</p>
        </div>
        <span className="text-wine text-xl">→</span>
      </Link>

      {porReponer.length > 0 && (
        <details className="rounded-lg border border-border bg-surface">
          <summary className="p-4 cursor-pointer text-sm font-medium flex items-center justify-between gap-3">
            <span>⚠ Qué hay que reponer</span>
            <span className="text-xs text-muted font-normal">{porReponer.length}</span>
          </summary>
          <div className="divide-y divide-border">
            {porReponer.map(({ producto, stock }) => (
              <Link
                key={producto.id}
                href={`/productos/${producto.id}/editar`}
                className="p-3 flex items-center justify-between gap-3 text-sm hover:bg-wine-light/40"
              >
                <span className="truncate">{producto.nombre}</span>
                <span className="text-warn font-medium whitespace-nowrap">{stock} bot.</span>
              </Link>
            ))}
          </div>
        </details>
      )}

      <div className="rounded-lg border border-border bg-surface divide-y divide-border overflow-hidden">
        {filas.map(({ producto: p, stock }) => {
          const margen = margenPorProducto.get(p.id);
          return (
            <div key={p.id} className="p-4 flex items-center gap-3 hover:bg-wine-light/40">
              <Link href={`/productos/${p.id}/editar`} className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-12 aspect-[2/3] rounded-md bg-surface border border-border overflow-hidden flex items-center justify-center shrink-0 p-1">
                  {p.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.fotoUrl} alt={p.nombre} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xl">🍷</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.nombre}</p>
                  <p className="text-xs text-muted">
                    {p.sku} · {formatearCajasYBotellas(stock, p.piezasPorCaja)}
                  </p>
                </div>
              </Link>
              <div className="text-right shrink-0">
                <p className="font-semibold">{stock} bot.</p>
                <p className={`text-xs ${margen ? (margen.margenPct < 0 ? "text-warn" : "text-ok") : "text-muted"}`}>
                  {margen ? `${margen.margenPct.toFixed(0)}% margen` : "Sin ventas"}
                </p>
                <Link
                  href={`/stock/${p.id}/ajustar${ubicacionActual ? `?ubicacion=${ubicacionActual.id}` : ""}`}
                  className="text-xs text-wine underline whitespace-nowrap"
                >
                  Ajustar
                </Link>
                <Link
                  href={`/stock/${p.id}/botella-mala${ubicacionActual ? `?ubicacion=${ubicacionActual.id}` : ""}`}
                  className="text-xs text-muted underline whitespace-nowrap block"
                >
                  Botella mala
                </Link>
              </div>
            </div>
          );
        })}
        {filas.length === 0 && (
          <p className="p-6 text-center text-muted text-sm">
            {proveedorSeleccionado
              ? "Este proveedor no tiene productos."
              : (
                <>
                  Todavía no tienes productos.{" "}
                  <Link href="/productos/nuevo" className="text-wine underline">
                    Crea el primero
                  </Link>
                  .
                </>
              )}
          </p>
        )}
      </div>
    </div>
  );
}
