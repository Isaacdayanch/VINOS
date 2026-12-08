import { prisma } from "@/lib/prisma";
import {
  calcularResumenInventario,
  calcularMovimientosStock,
  calcularMovimientosFinanzas,
  calcularFinanzas,
  calcularPedidosSinTipoCambio,
  formatoMXN,
  totalOrden,
} from "@/lib/costeo";
import { AvisoPedidosSinCosto } from "@/components/AvisoPedidosSinCosto";
import { AvisoPedidosWeb } from "@/components/AvisoPedidosWeb";
import Link from "next/link";

export const dynamic = "force-dynamic";

const ETIQUETA_TIPO_STOCK: Record<string, string> = {
  entrada: "Entrada",
  salida: "Salida",
  ajuste: "Ajuste",
};

export default async function DashboardPage() {
  const [resumen, productos, ordenes, movimientosStock, movimientosFinanzas, finanzas, pedidosSinCosto] =
    await Promise.all([
      calcularResumenInventario(),
      prisma.producto.findMany(),
      prisma.orden.findMany({
        include: { lineas: true, cliente: true },
        orderBy: { fecha: "desc" },
      }),
      calcularMovimientosStock(5),
      calcularMovimientosFinanzas(5),
      calcularFinanzas(),
      calcularPedidosSinTipoCambio(),
    ]);

  const alertas: { id: string; nombre: string; stock: number; minimo: number }[] = [];
  for (const p of productos) {
    const r = resumen.get(p.id);
    if (!r) continue;
    const minimo = p.stockMinimo ?? 8;
    if (r.stockActual <= minimo) {
      alertas.push({ id: p.id, nombre: p.nombre, stock: r.stockActual, minimo });
    }
  }

  const topProductos = [...productos]
    .map((p) => ({ p, r: resumen.get(p.id) }))
    .filter((x) => x.r)
    .sort((a, b) => (b.r!.stockActual) - (a.r!.stockActual))
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-wine">Dashboard</h1>
        <p className="text-muted text-sm">Resumen general de tu negocio de vinos</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon="💰" label="Valor del inventario" value={formatoMXN(finanzas.valorInventario)} tono="text-wine" />
        <StatCard icon="🍷" label="Botellas en stock" value={finanzas.botellasStock.toString()} tono="text-foreground" />
        <StatCard icon="📈" label="Ganancia total" value={formatoMXN(finanzas.gananciaTotal)} tono="text-ok" />
        <StatCard
          icon="💵"
          label="Cobrado"
          value={formatoMXN(finanzas.totalCobrado)}
          sub={`Pendiente: ${formatoMXN(finanzas.totalPendiente)}`}
          tono="text-wine"
        />
      </div>

      <AvisoPedidosWeb />
      <AvisoPedidosSinCosto pedidos={pedidosSinCosto} />

      {alertas.length > 0 && (
        <details className="rounded-xl border border-border bg-surface">
          <summary className="p-4 cursor-pointer text-sm font-medium flex items-center justify-between gap-3">
            <span>⚠ Qué hay que reponer</span>
            <span className="text-xs text-muted font-normal">{alertas.length}</span>
          </summary>
          <div className="divide-y divide-border">
            {alertas.map((a) => (
              <Link
                key={a.id}
                href={`/productos/${a.id}/editar`}
                className="p-3 flex items-center justify-between gap-3 text-sm hover:bg-wine-light/40"
              >
                <span className="truncate">{a.nombre}</span>
                <span className="text-warn font-medium whitespace-nowrap">
                  {a.stock} bot. (mínimo {a.minimo})
                </span>
              </Link>
            ))}
          </div>
        </details>
      )}

      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">🍷 Inventario por vino</h2>
          <Link href="/stock" className="text-sm text-wine underline">
            Ver todo
          </Link>
        </div>
        <ul className="flex flex-col gap-2 text-sm">
          {topProductos.map(({ p, r }) => (
            <li key={p.id} className="flex justify-between">
              <span>{p.nombre}</span>
              <span className="text-muted">{r!.stockActual} botellas</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="font-semibold mb-3">🧾 Últimas órdenes</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {ordenes.slice(0, 5).map((o) => {
            const total = totalOrden(o);
            return (
              <li key={o.id} className="flex justify-between">
                <span>
                  {o.folio} · {o.cliente.nombre.replace("Cliente Especial - ", "")}
                </span>
                <span className="text-muted">{formatoMXN(total)}</span>
              </li>
            );
          })}
          {ordenes.length === 0 && <p className="text-center text-muted text-sm py-2">Sin órdenes todavía.</p>}
        </ul>
      </div>

      <div>
        <h2 className="font-semibold mb-3">🕒 Últimos movimientos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-4 flex flex-col gap-1">
            <p className="text-sm font-medium mb-2">📦 Stock</p>
            {movimientosStock.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-sm gap-2">
                <span className="truncate">
                  {ETIQUETA_TIPO_STOCK[m.tipo]} · {m.producto}
                </span>
                <span className={`whitespace-nowrap ${m.signo > 0 ? "text-ok" : "text-warn"}`}>
                  {m.signo > 0 ? "+" : "-"}
                  {m.botellas}
                </span>
              </div>
            ))}
            {movimientosStock.length === 0 && (
              <p className="text-center text-muted text-sm py-2">Sin movimientos todavía.</p>
            )}
            <Link href="/stock/movimientos" className="text-xs text-wine underline mt-2 self-start">
              Ver más movimientos de stock →
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 flex flex-col gap-1">
            <p className="text-sm font-medium mb-2">💵 Dinero</p>
            {movimientosFinanzas.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-sm gap-2">
                <span className="truncate">{m.concepto}</span>
                <span className={`whitespace-nowrap ${m.tipo === "entrada" ? "text-ok" : "text-warn"}`}>
                  {m.tipo === "entrada" ? "+" : "-"}
                  {formatoMXN(m.monto)}
                </span>
              </div>
            ))}
            {movimientosFinanzas.length === 0 && (
              <p className="text-center text-muted text-sm py-2">Sin movimientos todavía.</p>
            )}
            <Link href="/finanzas/movimientos" className="text-xs text-wine underline mt-2 self-start">
              Ver más movimientos de dinero →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  tono,
}: {
  icon: string;
  label: string;
  value: string;
  sub?: string;
  tono: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <span className="text-base leading-none">{icon}</span>
        <p className="text-xs text-muted">{label}</p>
      </div>
      <p className={`text-xl font-bold ${tono}`}>{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}
