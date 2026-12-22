import {
  actualizarLineaPedido,
  actualizarPedido,
  agregarAbonoPedido,
  agregarLineaPedido,
  aplicarBotellaMalaAPedido,
  desmarcarLineaRecibida,
  eliminarLineaPedido,
  marcarLineaRecibida,
} from "@/app/(app)/pedidos/actions";
import { AgregarLineaPedidoForm } from "@/components/AgregarLineaPedidoForm";
import { CostosPedidoForm } from "@/components/CostosPedidoForm";
import { DateField } from "@/components/DateField";
import { LineaPedidoRow } from "@/components/LineaPedidoRow";
import { SubmitButton } from "@/components/SubmitButton";
import { calcularCostosPedido, montoEnMXN, formatoMXN, tipoCambioEstimadoDePagos } from "@/lib/costeo";
import { proveedoresConocidos } from "@/lib/proveedores";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DetallePedidoPage({
  params,
  searchParams,
}: PageProps<"/pedidos/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const nuevoProducto = typeof sp.nuevoProducto === "string" ? sp.nuevoProducto : undefined;
  const [pedido, productos, socios, pagos, ubicaciones, proveedores] = await Promise.all([
    prisma.pedido.findUnique({
      where: { id },
      include: {
        entradas: { include: { producto: true, ubicacion: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.producto.findMany({ orderBy: { nombre: "asc" } }),
    prisma.socio.findMany(),
    prisma.pago.findMany({
      where: { pedidoId: id },
      include: { socio: true },
      orderBy: { fecha: "desc" },
    }),
    prisma.ubicacion.findMany({ orderBy: { createdAt: "asc" } }),
    proveedoresConocidos(),
  ]);
  if (!pedido) notFound();

  const botellasMalasPendientes = pedido.proveedor
    ? await prisma.ajusteStock.findMany({
        where: { proveedor: pedido.proveedor, pedidoAplicadoId: null },
        include: { producto: true },
        orderBy: { createdAt: "asc" },
      })
    : [];

  // Sin tipo de cambio no se puede pasar el costo en USD a pesos. Si Isaac no
  // puso uno fijo a mano, se usa el promedio de lo que ya ha pagado en
  // dólares a este pedido como estimado — y ese estimado se "reajusta" solo
  // según vaya registrando más pagos reales, hasta quedar exacto el día que
  // le termine de pagar al proveedor.
  const tipoCambioEstimado = tipoCambioEstimadoDePagos(pagos);
  const tipoCambioEfectivo = pedido.tipoCambio || tipoCambioEstimado;
  const tipoCambioEsEstimado = !pedido.tipoCambio && tipoCambioEstimado != null;
  const faltaTipoCambio = !tipoCambioEfectivo;
  const costosPorEntrada = faltaTipoCambio
    ? new Map<string, number>()
    : new Map((await calcularCostosPedido(pedido.id)).map((c) => [c.entradaId, c.costoPorBotella]));
  const totalBotellasPedido = pedido.entradas.reduce(
    (acc, l) => acc + l.cajasRecibidas * l.piezasPorCaja + l.botellasExtra,
    0,
  );
  const totalCajasPedido = pedido.entradas.reduce((acc, l) => acc + l.cajasRecibidas, 0);

  const hoy = new Date().toISOString().slice(0, 10);
  const guardarPedido = actualizarPedido.bind(null, pedido.id);
  const agregarLinea = agregarLineaPedido.bind(null, pedido.id);
  const agregarAbono = agregarAbonoPedido.bind(null, pedido.id);

  const totalAbonadoMXN = pagos.reduce(
    (acc, p) => acc + montoEnMXN(p.moneda, p.monto, p.tipoCambio),
    0,
  );
  const totalAbonadoUSD = pagos
    .filter((p) => p.moneda === "USD")
    .reduce((acc, p) => acc + p.monto, 0);

  // tipoCambio=1 es la señal de que Isaac capturó este pedido directo en
  // pesos (sin conversión que aplicar) -- todo lo de "cuánto vale este
  // pedido" se tiene que ver y sumar en esa misma moneda, no siempre en
  // dólares, o los abonos que haya hecho en pesos no cuentan.
  const monedaPedido: "USD" | "MXN" = pedido.tipoCambio === 1 ? "MXN" : "USD";
  const totalAbonadoEnMonedaPedido = pagos
    .filter((p) => p.moneda === monedaPedido)
    .reduce((acc, p) => acc + p.monto, 0);

  // Las botellas de más se le pagan al proveedor (y las de menos se
  // descuentan) al mismo precio por botella que el resto de la línea.
  const costoMercanciaBrutoUSD = pedido.entradas.reduce((acc, l) => {
    const costoPorBotella = l.piezasPorCaja > 0 ? l.costoPorCaja / l.piezasPorCaja : 0;
    return acc + (l.cajasRecibidas * l.piezasPorCaja + l.botellasExtra) * costoPorBotella;
  }, 0);
  const factorDescuento = 1 - (pedido.descuentoPct ?? 0) / 100;
  const costoMercanciaUSD = costoMercanciaBrutoUSD * factorDescuento;
  // creditoProveedorMXN siempre está en pesos; se pasa a la moneda del
  // pedido igual que todo lo demás aquí (tipoCambio=1 lo deja tal cual).
  const creditoProveedorEnMoneda = tipoCambioEfectivo ? (pedido.creditoProveedorMXN ?? 0) / tipoCambioEfectivo : 0;
  const costoTotalUSD = costoMercanciaUSD + (pedido.logisticaUSD ?? 0) - creditoProveedorEnMoneda;
  const pendienteUSD = costoTotalUSD - totalAbonadoEnMonedaPedido;

  const lineasSinRecibir = pedido.entradas.filter((l) => !l.recibida);

  let avisoCredito: { texto: string; vencido: boolean } | null = null;
  if (pedido.fechaVencimientoCredito && pendienteUSD > 0.5) {
    const hoyMedianoche = new Date();
    hoyMedianoche.setHours(0, 0, 0, 0);
    const diffDias = Math.round(
      (pedido.fechaVencimientoCredito.getTime() - hoyMedianoche.getTime()) / 86400000,
    );
    if (diffDias < 0) {
      avisoCredito = {
        texto: `Se venció hace ${Math.abs(diffDias)} día${Math.abs(diffDias) === 1 ? "" : "s"} — todavía debes $${pendienteUSD.toLocaleString("es-MX")} ${monedaPedido}`,
        vencido: true,
      };
    } else if (diffDias <= 7) {
      avisoCredito = {
        texto: `Vence en ${diffDias} día${diffDias === 1 ? "" : "s"} (${pedido.fechaVencimientoCredito.toLocaleDateString("es-MX")}) — debes $${pendienteUSD.toLocaleString("es-MX")} ${monedaPedido}`,
        vencido: false,
      };
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-lg">
      <div>
        <div className="flex items-center justify-between">
          <Link href="/pedidos" className="text-sm text-wine underline">
            ← Volver a Pedidos
          </Link>
          <Link href={`/pedidos/${pedido.id}/imprimir`} className="text-sm text-wine underline">
            Imprimir orden de compra
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-wine mt-2">{pedido.folio}</h1>
        <p className="text-muted text-sm">
          {new Date(pedido.fecha).toLocaleDateString("es-MX")}
          {pedido.proveedor ? ` · ${pedido.proveedor}` : ""}
        </p>
      </div>

      {totalBotellasPedido > 0 && (
        <div className="flex gap-6 rounded-lg border border-border bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🍾</span>
            <span className="text-sm">
              <span className="font-semibold text-wine">{totalBotellasPedido}</span>{" "}
              <span className="text-muted">botellas</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl">📦</span>
            <span className="text-sm">
              <span className="font-semibold text-wine">{totalCajasPedido}</span>{" "}
              <span className="text-muted">cajas</span>
            </span>
          </div>
        </div>
      )}

      {avisoCredito && (
        <div
          className={`rounded-lg border p-4 text-sm flex flex-col gap-1 ${
            avisoCredito.vencido ? "border-warn bg-warn-bg" : "border-wine bg-wine-light/40"
          }`}
        >
          <p className={`font-semibold ${avisoCredito.vencido ? "text-warn" : "text-wine"}`}>
            {avisoCredito.vencido ? "⚠️ Crédito vencido" : "📅 Tu crédito está por vencer"}
          </p>
          <p className="text-muted">{avisoCredito.texto}</p>
        </div>
      )}

      {lineasSinRecibir.length > 0 && (
        <div className="rounded-lg border border-warn bg-warn-bg p-4 text-sm flex flex-col gap-1">
          <p className="font-semibold text-warn">
            ⚠️ {lineasSinRecibir.length} producto{lineasSinRecibir.length === 1 ? "" : "s"} sin
            marcar como recibido
          </p>
          <p className="text-muted">
            Mientras no le des &quot;Marcar recibido&quot; a cada línea de abajo, esas botellas
            NO cuentan en tu Stock, ni su costo se reparte, ni se ven en Finanzas ni en la Hoja de
            precios — aunque ya hayas puesto los costos de flete y aduana aquí arriba.
          </p>
        </div>
      )}

      {botellasMalasPendientes.length > 0 && (
        <div className="rounded-lg border border-wine/30 bg-wine-light/30 p-4 text-sm flex flex-col gap-3">
          <p className="font-semibold text-wine">
            🍾 Botellas malas pendientes con {pedido.proveedor}
          </p>
          <div className="flex flex-col gap-2">
            {botellasMalasPendientes.map((a) => {
              const credito = Math.abs(a.botellas) * a.costoUnitario;
              const aplicar = aplicarBotellaMalaAPedido.bind(null, pedido.id, a.id);
              return (
                <div key={a.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate">
                      {Math.abs(a.botellas)} × {a.producto.nombre}
                    </p>
                    <p className="text-xs text-muted">{formatoMXN(credito)}</p>
                  </div>
                  <form action={aplicar}>
                    <SubmitButton
                      className="rounded-md bg-wine text-white px-3 py-1.5 text-xs font-medium whitespace-nowrap"
                      pendingText="..."
                    >
                      Aplicar a este pedido
                    </SubmitButton>
                  </form>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {faltaTipoCambio && pedido.entradas.some((l) => l.recibida) && (
        <div className="rounded-lg border border-warn bg-warn-bg p-4 text-sm flex flex-col gap-1">
          <p className="font-semibold text-warn">⚠️ Falta el tipo de cambio</p>
          <p className="text-muted">
            Sin eso no se puede pasar a pesos lo que pagaste en dólares, así que todavía no te
            puedo mostrar el costo final por botella. Ponlo tú en &quot;Proveedor y costos de
            importación&quot; aquí abajo, o abónale al proveedor con su tipo de cambio y lo tomo
            de ahí solo.
          </p>
        </div>
      )}

      {tipoCambioEsEstimado && (
        <div className="rounded-lg border border-wine/30 bg-wine-light/30 p-4 text-sm flex flex-col gap-1">
          <p className="font-semibold text-wine">
            💱 Usando tipo de cambio estimado: ${tipoCambioEstimado!.toFixed(2)}
          </p>
          <p className="text-muted">
            Es el promedio de lo que ya le has pagado en dólares a este pedido. En cuanto
            registres más pagos, se va ajustando solo — y va a quedar exacto el día que termines
            de pagarle al proveedor. Si prefieres fijar tú un tipo de cambio en vez de este
            estimado, ponlo en &quot;Proveedor y costos de importación&quot; aquí abajo.
          </p>
        </div>
      )}

      {costoTotalUSD > 0 && (
        <div className="rounded-lg border border-border bg-wine-light/40 p-4 flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Cuánto vale este pedido (mercancía + flete)</span>
            <span className="font-bold text-wine text-base">
              ${costoTotalUSD.toLocaleString("es-MX")} {monedaPedido}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Abonado</span>
            <span className="font-medium">${totalAbonadoEnMonedaPedido.toLocaleString("es-MX")} {monedaPedido}</span>
          </div>
          <div className="flex justify-between text-base">
            <span className="font-semibold">{pendienteUSD > 0.5 ? "Pendiente" : "Estatus"}</span>
            <span className={`font-bold ${pendienteUSD > 0.5 ? "text-warn" : "text-ok"}`}>
              {pendienteUSD > 0.5 ? `$${pendienteUSD.toLocaleString("es-MX")} ${monedaPedido}` : "✓ Pagado"}
            </span>
          </div>
          {pedido.descuentoPct ? (
            <p className="text-xs text-muted">
              Ya incluye {pedido.descuentoPct}% de descuento del proveedor (−$
              {(costoMercanciaBrutoUSD - costoMercanciaUSD).toLocaleString("es-MX", {
                maximumFractionDigits: 2,
              })}{" "}
              {monedaPedido})
            </p>
          ) : null}
          {pedido.logisticaMXN ? (
            <p className="text-xs text-muted">
              + envío y aduana en México: {formatoMXN(pedido.logisticaMXN)} (aparte, en pesos)
            </p>
          ) : null}
          {pedido.creditoProveedorMXN ? (
            <p className="text-xs text-ok">
              − crédito del proveedor por botellas malas: {formatoMXN(pedido.creditoProveedorMXN)}
            </p>
          ) : null}
        </div>
      )}

      <details className="rounded-lg border border-border bg-surface">
        <summary className="p-4 cursor-pointer text-sm font-medium">
          Proveedor y costos de importación
        </summary>
        <CostosPedidoForm
          action={guardarPedido}
          proveedor={pedido.proveedor ?? undefined}
          proveedoresConocidos={proveedores}
          tipoCambio={pedido.tipoCambio}
          logisticaUSD={pedido.logisticaUSD}
          logisticaMXN={pedido.logisticaMXN}
          descuentoPct={pedido.descuentoPct}
          creditoProveedorMXN={pedido.creditoProveedorMXN}
          fechaVencimientoCredito={pedido.fechaVencimientoCredito?.toISOString().slice(0, 10)}
          costoMercanciaBrutoUSD={costoMercanciaBrutoUSD}
        />
      </details>

      <div className="rounded-lg border border-border bg-surface divide-y divide-border overflow-hidden">
        {pedido.entradas.map((l) => {
          const actualizar = actualizarLineaPedido.bind(null, pedido.id, l.id);
          const marcarRecibida = marcarLineaRecibida.bind(null, pedido.id, l.id);
          const desmarcar = desmarcarLineaRecibida.bind(null, pedido.id, l.id);
          const eliminar = eliminarLineaPedido.bind(null, pedido.id, l.id);
          return (
            <LineaPedidoRow
              key={l.id}
              producto={l.producto}
              fecha={l.fecha.toISOString().slice(0, 10)}
              piezasPorCaja={l.piezasPorCaja}
              cajasRecibidas={l.cajasRecibidas}
              botellasExtra={l.botellasExtra}
              costoPorCaja={l.costoPorCaja}
              recibida={l.recibida}
              costoPorBotellaMXN={costosPorEntrada.get(l.id)}
              ubicacion={l.ubicacion?.nombre ?? null}
              ubicaciones={ubicaciones}
              ubicacionIdInicial={l.ubicacionId}
              actualizarAction={actualizar}
              marcarRecibidaAction={marcarRecibida}
              desmarcarAction={desmarcar}
              eliminarAction={eliminar}
              moneda={monedaPedido}
            />
          );
        })}
        {pedido.entradas.length === 0 && (
          <p className="p-6 text-center text-muted text-sm">
            Todavía no le has agregado productos a este pedido.
          </p>
        )}
      </div>

      <div className="rounded-lg border border-border bg-surface p-4 flex flex-col gap-4">
        <p className="text-sm font-medium">+ Agregar producto al pedido</p>
        {ubicaciones.length === 0 ? (
          <p className="text-sm text-warn">
            Primero necesitas crear al menos una ubicación.{" "}
            <Link href="/stock/ubicaciones" className="underline">
              Créala aquí
            </Link>
            .
          </p>
        ) : (
          <AgregarLineaPedidoForm
            action={agregarLinea}
            productos={productos}
            nuevoHref={`/productos/nuevo?volver=${encodeURIComponent(`/pedidos/${pedido.id}`)}${
              pedido.proveedor ? `&proveedor=${encodeURIComponent(pedido.proveedor)}` : ""
            }`}
            seleccionInicial={nuevoProducto}
            hoy={hoy}
            ubicaciones={ubicaciones}
            moneda={monedaPedido}
          />
        )}
        {productos.length === 0 && (
          <p className="text-sm text-warn">
            Todavía no tienes productos.{" "}
            <Link href={`/productos/nuevo?volver=/pedidos/${pedido.id}`} className="underline">
              Crea uno primero
            </Link>
            .
          </p>
        )}
      </div>

      <div className="rounded-lg border border-border bg-surface p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Dinero abonado a este pedido</p>
          <p className="text-right">
            <span className="font-bold text-wine">{formatoMXN(totalAbonadoMXN)}</span>
            {totalAbonadoUSD > 0 && (
              <span className="block text-xs text-muted">
                (incluye ${totalAbonadoUSD.toLocaleString("es-MX")} USD)
              </span>
            )}
          </p>
        </div>

        {pagos.length > 0 && (
          <div className="rounded-md border border-border divide-y divide-border overflow-hidden">
            {pagos.map((p) => (
              <div key={p.id} className="p-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    {new Date(p.fecha).toLocaleDateString("es-MX")} ·{" "}
                    {p.origen === "INYECCION_CAPITAL" ? "Inyección de capital" : "Reinversión"}
                    {p.socio ? ` · ${p.socio.nombre}` : p.dividido ? " · Isaac y Beto" : ""}
                  </p>
                  {p.notas && <p className="truncate">{p.notas}</p>}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-medium whitespace-nowrap">
                    {p.moneda === "USD" ? `$${p.monto} USD` : formatoMXN(p.monto)}
                  </span>
                  <Link
                    href={`/finanzas/pagos/${p.id}/editar?volver=${encodeURIComponent(`/pedidos/${pedido.id}`)}`}
                    className="text-xs text-wine underline"
                  >
                    Editar
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <details>
          <summary className="cursor-pointer text-sm font-medium text-wine">
            + Abonar dinero a este pedido
          </summary>
          <form action={agregarAbono} className="mt-4 flex flex-col gap-4">
            <DateField name="fecha" label="Fecha" defaultValue={hoy} />

            <div className="grid grid-cols-2 gap-4">
              <Campo label="Monto" name="monto" type="number" step="0.01" min="0" required />
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Moneda</span>
                <select
                  name="moneda"
                  defaultValue={monedaPedido}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                >
                  <option value="USD">Dólares (USD)</option>
                  <option value="MXN">Pesos (MXN)</option>
                </select>
              </label>
            </div>

            <Campo
              label="Tipo de cambio (solo si es en USD)"
              name="tipoCambio"
              type="number"
              step="0.01"
              defaultValue={pedido.tipoCambio?.toString()}
              placeholder="Ej. 17.20"
            />

            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">¿Quién lo pagó?</span>
              <select
                name="socioId"
                defaultValue=""
                className="rounded-md border border-border bg-surface px-3 py-2"
              >
                <option value="">Isaac y Beto (dividido)</option>
                {socios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </label>

            <Campo label="Nota / memo (opcional)" name="notas" placeholder="Ej. transferencia, referencia..." />

            <details className="rounded-md border border-border p-3">
              <summary className="cursor-pointer text-xs font-medium text-muted">
                Detalles contables (opcional)
              </summary>
              <div className="mt-3 flex flex-col gap-4">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">¿De dónde sale el dinero?</span>
                  <select
                    name="cuenta"
                    defaultValue="CUENTA"
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  >
                    <option value="CUENTA">Transferencia</option>
                    <option value="EFECTIVO">Caja (efectivo)</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">¿Es dinero nuevo o ya estaba en el negocio?</span>
                  <select
                    name="origen"
                    defaultValue="REINVERSION"
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  >
                    <option value="REINVERSION">Reinversión (ya estaba en Caja/Cuenta)</option>
                    <option value="INYECCION_CAPITAL">Inyección de capital (dinero nuevo)</option>
                  </select>
                </label>
              </div>
            </details>

            <SubmitButton className="rounded-md bg-wine text-white px-4 py-2 font-medium text-sm" pendingText="Guardando...">
              Registrar abono
            </SubmitButton>
          </form>
        </details>
      </div>
    </div>
  );
}

function Campo({
  label,
  name,
  type = "text",
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  step?: string;
  min?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        type={type}
        className="rounded-md border border-border bg-surface px-3 py-2"
        {...rest}
      />
    </label>
  );
}
