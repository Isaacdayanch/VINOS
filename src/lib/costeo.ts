import { prisma } from "@/lib/prisma";

/**
 * Isaac a veces compra a crédito y no sabe el tipo de cambio final hasta que
 * termina de pagarle al proveedor (puede tardar semanas). Mientras tanto,
 * usa el promedio ponderado de lo que ya ha pagado en dólares como estimado
 * — y ese estimado se va "reajustando" solo, sin que nadie tenga que hacer
 * nada: según va registrando más pagos reales, el promedio se acerca más a
 * lo que de verdad le costó, hasta quedar exacto el día que le termine de
 * pagar.
 */
export function tipoCambioEstimadoDePagos(
  pagos: { moneda: "MXN" | "USD"; monto: number; tipoCambio: number | null }[],
): number | null {
  const pagosUSD = pagos.filter((p) => p.moneda === "USD" && p.tipoCambio);
  const totalUSD = pagosUSD.reduce((acc, p) => acc + p.monto, 0);
  if (totalUSD <= 0) return null;
  const sumaPonderada = pagosUSD.reduce((acc, p) => acc + p.monto * (p.tipoCambio ?? 0), 0);
  return sumaPonderada / totalUSD;
}

/**
 * Reparte la logística de un pedido (flete+seguro en USD, aduana+maniobras en MXN)
 * entre todas las botellas del pedido, y calcula el costo por botella de cada
 * línea de entrada. Replica la lógica del Sheet original de Isaac.
 */
export async function calcularCostosPedido(pedidoId: string) {
  const pedido = await prisma.pedido.findUniqueOrThrow({
    where: { id: pedidoId },
    include: { entradas: { where: { recibida: true } }, pagos: true },
  });

  // Si Isaac no puso un tipo de cambio fijo a mano, se usa el estimado de
  // sus pagos reales a este pedido (ver tipoCambioEstimadoDePagos arriba).
  const tipoCambio = pedido.tipoCambio ?? tipoCambioEstimadoDePagos(pedido.pagos) ?? 0;
  // creditoProveedorMXN es lo que el proveedor te descontó por botellas
  // malas de un pedido anterior (ver "Botella mala" en Stock) -- se resta
  // igual que se suma el envío/aduana, repartido entre todas las botellas.
  const logisticaTotalMXN =
    (pedido.logisticaUSD ?? 0) * tipoCambio +
    (pedido.logisticaMXN ?? 0) -
    (pedido.creditoProveedorMXN ?? 0);
  const factorDescuento = 1 - (pedido.descuentoPct ?? 0) / 100;

  const lineas = pedido.entradas.map((e) => {
    // botellasExtra es un ajuste con signo: positivo si llegaron botellas
    // sueltas de más (se las paga al proveedor, al mismo precio por botella
    // que el resto), negativo si llegaron de menos (se le descuentan).
    const botellas = e.cajasRecibidas * e.piezasPorCaja + e.botellasExtra;
    const costoPorBotellaUSD = e.piezasPorCaja > 0 ? e.costoPorCaja / e.piezasPorCaja : 0;
    // El descuento del proveedor es sobre el costo de la mercancía; el
    // envío/aduana no se descuenta.
    const costoMercanciaMXN = botellas * costoPorBotellaUSD * tipoCambio * factorDescuento;
    return { entrada: e, botellas, costoMercanciaMXN };
  });

  const totalBotellas = lineas.reduce((acc, l) => acc + l.botellas, 0);
  const logisticaPorBotella =
    totalBotellas > 0 ? logisticaTotalMXN / totalBotellas : 0;

  return lineas.map((l) => {
    const costoTotalMXN =
      l.costoMercanciaMXN + logisticaPorBotella * l.botellas;
    const costoPorBotella = l.botellas > 0 ? costoTotalMXN / l.botellas : 0;
    return {
      entradaId: l.entrada.id,
      productoId: l.entrada.productoId,
      botellas: l.botellas,
      costoTotalMXN,
      costoPorBotella,
    };
  });
}

export type ResumenProducto = {
  productoId: string;
  botellasRecibidas: number;
  botellasSalidas: number;
  stockActual: number;
  costoPromedioPorBotella: number;
  valorInventario: number;
};

/**
 * Calcula, para cada producto, cuántas botellas tiene disponibles ahora mismo
 * y su costo promedio ponderado (entradas de todos los pedidos, menos salidas).
 */
export async function calcularResumenInventario(): Promise<
  Map<string, ResumenProducto>
> {
  const pedidos = await prisma.pedido.findMany({
    where: { entradas: { some: { recibida: true } } },
  });

  const acumPorProducto = new Map<
    string,
    { botellas: number; costoTotalMXN: number }
  >();

  for (const pedido of pedidos) {
    const lineas = await calcularCostosPedido(pedido.id);
    for (const l of lineas) {
      const acc = acumPorProducto.get(l.productoId) ?? {
        botellas: 0,
        costoTotalMXN: 0,
      };
      acc.botellas += l.botellas;
      acc.costoTotalMXN += l.costoTotalMXN;
      acumPorProducto.set(l.productoId, acc);
    }
  }

  const salidas = await prisma.salida.groupBy({
    by: ["productoId"],
    _sum: { botellas: true },
  });
  const salidasPorProducto = new Map(
    salidas.map((s) => [s.productoId, s._sum.botellas ?? 0]),
  );

  // Ajustes de inventario (conteo físico): positivo suma como si hubiera
  // entrado, negativo se resta como si hubiera salido — sin tocar el costo
  // de las botellas que sí quedan.
  const ajustes = await prisma.ajusteStock.findMany();
  for (const a of ajustes) {
    if (a.botellas > 0) {
      const acc = acumPorProducto.get(a.productoId) ?? { botellas: 0, costoTotalMXN: 0 };
      acc.botellas += a.botellas;
      acc.costoTotalMXN += a.botellas * a.costoUnitario;
      acumPorProducto.set(a.productoId, acc);
    } else if (a.botellas < 0) {
      salidasPorProducto.set(
        a.productoId,
        (salidasPorProducto.get(a.productoId) ?? 0) + Math.abs(a.botellas),
      );
    }
  }

  const resumen = new Map<string, ResumenProducto>();
  for (const [productoId, acc] of acumPorProducto) {
    const botellasSalidas = salidasPorProducto.get(productoId) ?? 0;
    const costoPromedioPorBotella =
      acc.botellas > 0 ? acc.costoTotalMXN / acc.botellas : 0;
    const stockActual = acc.botellas - botellasSalidas;
    resumen.set(productoId, {
      productoId,
      botellasRecibidas: acc.botellas,
      botellasSalidas,
      stockActual,
      costoPromedioPorBotella,
      valorInventario: stockActual * costoPromedioPorBotella,
    });
  }

  return resumen;
}

export type MargenProducto = {
  ventas: number;
  costo: number;
  ganancia: number;
  margenPct: number; // 0-100
};

/**
 * Cuánto le dejó de ganancia a Isaac cada vino en sus ventas REALES ya
 * hechas (precio y costo tal como quedaron en cada venta, no precio de
 * lista contra costo de hoy) -- para decidir qué restockear según lo que de
 * verdad le ha dejado más margen. Los regalos no cuentan (son gasto de
 * marketing, no venta); en consignación solo cuentan las botellas que ya le
 * pagaron, no las pendientes ni las devueltas.
 */
export async function calcularMargenPorProducto(): Promise<Map<string, MargenProducto>> {
  const [lineasOrden, lineasConsignacion] = await Promise.all([
    // Una orden cancelada no cuenta como venta real (ver calcularFinanzas).
    prisma.ordenLinea.findMany({ where: { esRegalo: false, orden: { estatus: { not: "Cancelada" } } } }),
    prisma.notaConsignacionLinea.findMany({ where: { botellasPagadas: { gt: 0 } } }),
  ]);

  const acum = new Map<string, { ventas: number; costo: number }>();
  const sumar = (productoId: string, botellas: number, precioUnitario: number, costoUnitario: number) => {
    const acc = acum.get(productoId) ?? { ventas: 0, costo: 0 };
    acc.ventas += botellas * precioUnitario;
    acc.costo += botellas * costoUnitario;
    acum.set(productoId, acc);
  };

  for (const l of lineasOrden) sumar(l.productoId, l.cantidadBotellas, l.precioUnitario, l.costoUnitario);
  for (const l of lineasConsignacion) sumar(l.productoId, l.botellasPagadas, l.precioUnitario, l.costoUnitario);

  const margenes = new Map<string, MargenProducto>();
  for (const [productoId, { ventas, costo }] of acum) {
    const ganancia = ventas - costo;
    margenes.set(productoId, {
      ventas,
      costo,
      ganancia,
      margenPct: ventas > 0 ? (ganancia / ventas) * 100 : 0,
    });
  }
  return margenes;
}

/**
 * Igual que calcularResumenInventario, pero separado por ubicación (bodega)
 * además de por producto — para la vista de Stock por ubicación. El costo
 * promedio por botella no cambia por ubicación: una botella cuesta lo mismo
 * esté donde esté, así que ese número se sigue sacando de
 * calcularResumenInventario (global).
 *
 * Los movimientos de antes de que existieran las ubicaciones no tienen
 * ubicacionId (quedan en null) — por eso no aparecen en ninguna bodega
 * específica, solo en el consolidado, hasta que Isaac haga un conteo físico
 * por bodega y los registre con su ubicación.
 */
export async function calcularStockPorUbicacion(): Promise<
  Map<string, Map<string | null, number>>
> {
  const [entradas, salidas, ajustes] = await Promise.all([
    prisma.entradaLinea.findMany({
      where: { recibida: true },
      select: { productoId: true, ubicacionId: true, cajasRecibidas: true, piezasPorCaja: true, botellasExtra: true },
    }),
    prisma.salida.findMany({ select: { productoId: true, ubicacionId: true, botellas: true } }),
    prisma.ajusteStock.findMany({ select: { productoId: true, ubicacionId: true, botellas: true } }),
  ]);

  const mapa = new Map<string, Map<string | null, number>>();
  function sumar(productoId: string, ubicacionId: string | null, delta: number) {
    const porProducto = mapa.get(productoId) ?? new Map<string | null, number>();
    porProducto.set(ubicacionId, (porProducto.get(ubicacionId) ?? 0) + delta);
    mapa.set(productoId, porProducto);
  }

  for (const e of entradas) {
    sumar(e.productoId, e.ubicacionId, e.cajasRecibidas * e.piezasPorCaja + e.botellasExtra);
  }
  for (const s of salidas) {
    sumar(s.productoId, s.ubicacionId, -s.botellas);
  }
  for (const a of ajustes) {
    sumar(a.productoId, a.ubicacionId, a.botellas);
  }

  return mapa;
}

export function stockEnUbicacion(
  mapa: Map<string, Map<string | null, number>>,
  productoId: string,
  ubicacionId: string | null,
): number {
  return mapa.get(productoId)?.get(ubicacionId) ?? 0;
}

export type ResumenSocio = {
  socioId: string;
  nombre: string;
  aportado: number; // capital que puso de su bolsillo (pagos "Inyección de capital" a su nombre)
  consumoPersonal: number; // costo de botellas que se llevó él solo, menos lo que ya repuso a Caja/Cuenta
  neto: number; // aportado - consumoPersonal
  botellasPersonal: number; // botellas que se llevó él solo (consumo personal), sin contar lo repuesto
  costoPersonalBruto: number; // costo total de esas botellas, sin restar lo repuesto
};

export type SaldoEntreSocios = {
  deudorId: string;
  deudorNombre: string;
  acreedorId: string;
  acreedorNombre: string;
  monto: number;
} | null;

// Entre 2 socios, quién le debe a quién para que ambos queden igual en el
// valor que se les pase (aportado, consumo personal, etc.): se divide la
// diferencia a la mitad. Con más o menos de 2 socios no hay a quién
// comparar, así que no hay saldo que calcular.
function saldoEntrePorValor(
  socios: ResumenSocio[],
  valor: (s: ResumenSocio) => number,
): SaldoEntreSocios {
  if (socios.length !== 2) return null;
  const [a, b] = socios;
  const diferencia = valor(a) - valor(b);
  const monto = Math.abs(diferencia) / 2;
  if (monto < 1) return null;
  return diferencia > 0
    ? { deudorId: b.socioId, deudorNombre: b.nombre, acreedorId: a.socioId, acreedorNombre: a.nombre, monto }
    : { deudorId: a.socioId, deudorNombre: a.nombre, acreedorId: b.socioId, acreedorNombre: b.nombre, monto };
}

export type ResumenFinanzas = {
  inversionTotal: number;
  totalInyeccionCapital: number;
  totalReinversion: number;
  pagadoDesdeCaja: number;
  pagadoDesdeCuenta: number;
  valorInventario: number;
  botellasStock: number;
  ventasTotales: number; // solo botellas, sin envío
  enviosCobrados: number; // envío que pagaron los clientes
  enviosCosto: number; // lo que costaron esos envíos (gasto)
  totalCobrado: number;
  totalPendiente: number;
  gananciaTotal: number;
  saldoCaja: number;
  saldoCuenta: number;
  socios: ResumenSocio[];
  saldoAportaciones: SaldoEntreSocios; // quién le debe a quién por dinero puesto a proveedores (capital)
  saldoConsumo: SaldoEntreSocios; // quién le debe a quién por botellas de consumo personal
  maaserDebido: number;
  maaserDado: number;
  saldoMaaser: number; // positivo = a favor, negativo = debe
  consumoCompartido: { botellas: number; costo: number }; // botellas que Isaac y Beto se repartieron
  regalosClientes: { botellas: number; costo: number }; // botellas regaladas a clientes (marketing)
  perdidaAjusteInventario: { botellas: number; costo: number }; // faltantes sin dueño (pérdida del negocio)
  gananciaAjusteInventario: { botellas: number; costo: number }; // sobrantes encontrados (ganancia extra)
  ventaConsignacionReconocida: number; // solo la parte de consignación ya cobrada (ver gananciaConsignacion)
  gananciaConsignacion: number; // ganancia de consignación, incluida ya en gananciaTotal
};

const PORCENTAJE_MAASER = 0.1;

// Prefijos de motivo de AjusteStock que son puro acomodo administrativo (no
// un faltante o sobrante real), así que no deben contarse como pérdida ni
// ganancia en Finanzas. Incluye los nombres viejos de herramientas ya
// renombradas, por si queda algún ajuste histórico con ese motivo.
const MOTIVOS_AJUSTE_ADMINISTRATIVO = [
  "Devolución de consignación",
  "Consolidación de bodegas",
  "Transferencia de bodega",
  "Asignación inicial de todo el stock a una bodega",
  "Reparto de stock por bodega",
  "Corrección:",
];

export function montoEnMXN(moneda: "MXN" | "USD", monto: number, tipoCambio: number | null) {
  return moneda === "USD" ? monto * (tipoCambio ?? 0) : monto;
}

export type PedidoSinCosto = { id: string; folio: string; botellas: number };

/**
 * Pedidos que ya recibiste pero a los que todavía no se les puede sacar un
 * costo real -- no tienen tipo de cambio fijo, ni pagos en USD de dónde
 * estimarlo (ver tipoCambioEstimadoDePagos). Mientras tanto, esas botellas
 * entran casi gratis al costo promedio de su producto, lo que puede inflar
 * la Ganancia que se ve en Dashboard/Finanzas y hacer que el Valor de
 * inventario se vea más bajo de lo real -- hasta que se les ponga tipo de
 * cambio o se les registre un pago en dólares.
 */
export async function calcularPedidosSinTipoCambio(): Promise<PedidoSinCosto[]> {
  const pedidos = await prisma.pedido.findMany({
    where: { entradas: { some: { recibida: true } } },
    include: { entradas: { where: { recibida: true } }, pagos: true },
  });

  const resultado: PedidoSinCosto[] = [];
  for (const p of pedidos) {
    const tipoCambio = p.tipoCambio ?? tipoCambioEstimadoDePagos(p.pagos);
    if (tipoCambio) continue;
    const botellas = p.entradas.reduce(
      (acc, e) => acc + e.cajasRecibidas * e.piezasPorCaja + e.botellasExtra,
      0,
    );
    if (botellas > 0) resultado.push({ id: p.id, folio: p.folio, botellas });
  }
  return resultado;
}

/**
 * Junta todos los números de Finanzas: inversión, stock, cobros, ganancia,
 * saldo de Caja/Cuenta, y el saldo entre socios (quién le debe a quién).
 */
/** Total de una orden: botellas (regalos a $0) más el envío cobrado al cliente. */
export function totalOrden(orden: { envioCobrado?: number | null; lineas: { cantidadBotellas: number; precioUnitario: number }[] }): number {
  return orden.lineas.reduce((acc, l) => acc + l.cantidadBotellas * l.precioUnitario, 0) + (orden.envioCobrado ?? 0);
}

/** Qué tan seguido es esta orden: la N-ésima con este cliente, y la N-ésima en general. */
export async function calcularOrdinalesOrden(orden: { clienteId: string; createdAt: Date }) {
  const [numeroCliente, numeroGeneral] = await Promise.all([
    prisma.orden.count({ where: { clienteId: orden.clienteId, createdAt: { lte: orden.createdAt } } }),
    prisma.orden.count({ where: { createdAt: { lte: orden.createdAt } } }),
  ]);
  return { numeroCliente, numeroGeneral };
}

export async function calcularFinanzas(): Promise<ResumenFinanzas> {
  const [resumenInventario, socios, pagos, cobros, abonosCliente, cobrosConsignacion, ordenes, salidasPersonales, ajustesStock, lineasConsignacion, transferencias] =
    await Promise.all([
      calcularResumenInventario(),
      prisma.socio.findMany(),
      prisma.pago.findMany(),
      prisma.cobro.findMany(),
      prisma.abonoCliente.findMany(),
      prisma.cobroConsignacion.findMany(),
      prisma.orden.findMany({ include: { lineas: true } }),
      prisma.salida.findMany({ where: { motivo: "Consumo personal" } }),
      prisma.ajusteStock.findMany(),
      prisma.notaConsignacionLinea.findMany(),
      prisma.transferenciaCuenta.findMany(),
    ]);

  let valorInventario = 0;
  let botellasStock = 0;
  for (const r of resumenInventario.values()) {
    valorInventario += r.valorInventario;
    botellasStock += r.stockActual;
  }

  let ventasTotales = 0;
  let costoVentas = 0;
  let regalosBotellas = 0;
  let regalosCosto = 0;
  // Envíos: lo cobrado al cliente suma a la venta; lo que costó es gasto.
  let enviosCobrados = 0;
  let enviosCosto = 0;
  for (const o of ordenes) {
    // Una orden cancelada no cuenta como venta, costo, ganancia ni envío --
    // sus botellas y movimientos de stock se dejan tal cual (ver Salida).
    if (o.estatus === "Cancelada") continue;
    enviosCobrados += o.envioCobrado;
    enviosCosto += o.envioCosto ?? 0;
    for (const l of o.lineas) {
      ventasTotales += l.cantidadBotellas * l.precioUnitario;
      costoVentas += l.cantidadBotellas * l.costoUnitario;
      if (l.esRegalo) {
        regalosBotellas += l.cantidadBotellas;
        regalosCosto += l.cantidadBotellas * l.costoUnitario;
      }
    }
  }
  // La consignación solo se vuelve "venta" de verdad hasta que el distribuidor
  // (o quien recibió el evento) paga esas botellas -- lo que se le regresa a
  // Isaac sin vender nunca cuenta como venta ni ganancia, solo vuelve al stock.
  let ventaConsignacionReconocida = 0;
  let costoConsignacionReconocido = 0;
  for (const l of lineasConsignacion) {
    ventaConsignacionReconocida += l.botellasPagadas * l.precioUnitario;
    costoConsignacionReconocido += l.botellasPagadas * l.costoUnitario;
  }
  const gananciaConsignacion = ventaConsignacionReconocida - costoConsignacionReconocido;

  const gananciaTotal = ventasTotales - costoVentas + gananciaConsignacion + enviosCobrados - enviosCosto;

  const totalCobrado =
    cobros.reduce((acc, c) => acc + c.monto, 0) +
    abonosCliente.reduce((acc, a) => acc + a.monto, 0);
  const totalPendiente = ventasTotales + enviosCobrados - totalCobrado;

  let inversionTotal = 0;
  let totalInyeccionCapital = 0;
  let totalReinversion = 0;
  let pagadoDesdeCaja = 0;
  let pagadoDesdeCuenta = 0;
  let saldoCaja = 0;
  let saldoCuenta = 0;
  let maaserDado = 0;
  const aportadoPorSocio = new Map<string, number>();

  for (const p of pagos) {
    const monto = montoEnMXN(p.moneda, p.monto, p.tipoCambio);

    // El maaser (diezmo) sí mueve el efectivo real de Caja/Cuenta, pero no
    // cuenta como inversión del negocio ni como aportación de un socio.
    if (p.origen === "REINVERSION") {
      if (p.cuenta === "EFECTIVO") saldoCaja -= monto;
      else saldoCuenta -= monto;
    }

    if (p.esMaaser) {
      maaserDado += monto;
      continue;
    }

    inversionTotal += monto;

    if (p.origen === "INYECCION_CAPITAL") {
      totalInyeccionCapital += monto;
      if (p.socioId) {
        aportadoPorSocio.set(p.socioId, (aportadoPorSocio.get(p.socioId) ?? 0) + monto);
      }
    }
    if (p.origen === "REINVERSION") {
      totalReinversion += monto;
    }

    if (p.cuenta === "EFECTIVO") pagadoDesdeCaja += monto;
    else pagadoDesdeCuenta += monto;
  }

  for (const c of cobros) {
    const montoNeto = c.monto * (1 - c.comisionPct / 100);
    if (c.cuenta === "EFECTIVO") saldoCaja += montoNeto;
    else saldoCuenta += montoNeto;
  }

  for (const a of abonosCliente) {
    const montoNeto = a.monto * (1 - a.comisionPct / 100);
    if (a.cuenta === "EFECTIVO") saldoCaja += montoNeto;
    else saldoCuenta += montoNeto;
  }

  // Lo que pagan los distribuidores también es efectivo/transferencia real,
  // aunque esa venta todavía no cuente como ganancia reconocida (eso se
  // queda en el circuito separado de Distribuidores).
  for (const c of cobrosConsignacion) {
    const montoNeto = c.monto * (1 - c.comisionPct / 100);
    if (c.cuenta === "EFECTIVO") saldoCaja += montoNeto;
    else saldoCuenta += montoNeto;
  }

  // Transferir entre Efectivo y Transferencia no es venta, gasto ni
  // inversión -- solo mueve el dinero de un lado a otro. A la cuenta de
  // origen le sale el monto completo; a la de destino le llega el monto
  // menos la comisión (si hay).
  for (const t of transferencias) {
    const montoNeto = t.monto * (1 - t.comisionPct / 100);
    if (t.origen === "EFECTIVO") saldoCaja -= t.monto;
    else saldoCuenta -= t.monto;
    if (t.destino === "EFECTIVO") saldoCaja += montoNeto;
    else saldoCuenta += montoNeto;
  }

  const consumoPorSocio = new Map<string, number>();
  const botellasPorSocio = new Map<string, number>();
  const costoBrutoPorSocio = new Map<string, number>();
  let compartidoBotellas = 0;
  let compartidoCosto = 0;
  for (const s of salidasPersonales) {
    // Si ya repuso el dinero a Caja/Cuenta, ese efectivo entra directo (abajo) y
    // aquí se descuenta para no generarle deuda contra el otro socio.
    if (s.montoRepuesto) {
      if (s.cuentaRepuesto === "CUENTA") saldoCuenta += s.montoRepuesto;
      else saldoCaja += s.montoRepuesto;
    }
    const costoBruto = (s.costoUnitario ?? 0) * s.botellas;
    if (s.dividido) {
      compartidoBotellas += s.botellas;
      compartidoCosto += costoBruto;
    } else if (s.socioId) {
      const costoNeto = costoBruto - (s.montoRepuesto ?? 0);
      consumoPorSocio.set(s.socioId, (consumoPorSocio.get(s.socioId) ?? 0) + costoNeto);
      botellasPorSocio.set(s.socioId, (botellasPorSocio.get(s.socioId) ?? 0) + s.botellas);
      costoBrutoPorSocio.set(s.socioId, (costoBrutoPorSocio.get(s.socioId) ?? 0) + costoBruto);
    }
  }

  // Ajustes de inventario: si un faltante se le carga a un socio (se lo
  // llevó él), cuenta igual que un consumo personal. Si nadie se lo llevó,
  // es pérdida del negocio; si sobraron botellas, es ganancia extra.
  let perdidaAjusteBotellas = 0;
  let perdidaAjusteCosto = 0;
  let gananciaAjusteBotellas = 0;
  let gananciaAjusteCosto = 0;
  for (const a of ajustesStock) {
    // Estos ajustes no son un faltante/sobrante real de inventario -- son
    // puro acomodo administrativo (mover stock entre bodegas, devolver una
    // consignación, corregir un error de otro ajuste), así que no cuentan
    // como pérdida ni ganancia. Si no se filtran, cada traspaso entre
    // bodegas o corrección se ve como si hubiera aparecido/desaparecido
    // inventario de la nada.
    if (MOTIVOS_AJUSTE_ADMINISTRATIVO.some((prefijo) => a.motivo?.startsWith(prefijo))) continue;
    if (a.botellas < 0) {
      const botellas = Math.abs(a.botellas);
      const costoBruto = a.costoUnitario * botellas;
      if (a.socioId) {
        consumoPorSocio.set(a.socioId, (consumoPorSocio.get(a.socioId) ?? 0) + costoBruto);
        botellasPorSocio.set(a.socioId, (botellasPorSocio.get(a.socioId) ?? 0) + botellas);
        costoBrutoPorSocio.set(a.socioId, (costoBrutoPorSocio.get(a.socioId) ?? 0) + costoBruto);
      } else {
        perdidaAjusteBotellas += botellas;
        perdidaAjusteCosto += costoBruto;
      }
    } else if (a.botellas > 0) {
      gananciaAjusteBotellas += a.botellas;
      gananciaAjusteCosto += a.botellas * a.costoUnitario;
    }
  }

  const resumenSocios: ResumenSocio[] = socios.map((s) => {
    const aportado = aportadoPorSocio.get(s.id) ?? 0;
    const consumoPersonal = consumoPorSocio.get(s.id) ?? 0;
    return {
      socioId: s.id,
      nombre: s.nombre,
      aportado,
      consumoPersonal,
      neto: aportado - consumoPersonal,
      botellasPersonal: botellasPorSocio.get(s.id) ?? 0,
      costoPersonalBruto: costoBrutoPorSocio.get(s.id) ?? 0,
    };
  });

  const saldoAportaciones = saldoEntrePorValor(resumenSocios, (s) => s.aportado);
  const saldoConsumo = saldoEntrePorValor(resumenSocios, (s) => s.consumoPersonal);

  const maaserDebido = gananciaTotal * PORCENTAJE_MAASER;
  const saldoMaaser = maaserDado - maaserDebido;

  return {
    inversionTotal,
    totalInyeccionCapital,
    totalReinversion,
    pagadoDesdeCaja,
    pagadoDesdeCuenta,
    valorInventario,
    botellasStock,
    ventasTotales,
    enviosCobrados,
    enviosCosto,
    totalCobrado,
    totalPendiente,
    gananciaTotal,
    saldoCaja,
    saldoCuenta,
    socios: resumenSocios,
    saldoAportaciones,
    saldoConsumo,
    consumoCompartido: { botellas: compartidoBotellas, costo: compartidoCosto },
    regalosClientes: { botellas: regalosBotellas, costo: regalosCosto },
    perdidaAjusteInventario: { botellas: perdidaAjusteBotellas, costo: perdidaAjusteCosto },
    gananciaAjusteInventario: { botellas: gananciaAjusteBotellas, costo: gananciaAjusteCosto },
    ventaConsignacionReconocida,
    gananciaConsignacion,
    maaserDebido,
    maaserDado,
    saldoMaaser,
  };
}

export type MovimientoCuenta = {
  id: string;
  fecha: Date;
  tipo: "entrada" | "salida";
  monto: number; // siempre positivo; el signo lo da "tipo"
  concepto: string;
  detalle: string | null;
  href: string | null;
};

/**
 * Historial de movimientos de una cuenta (Efectivo o Transferencia): junta
 * cobros de órdenes, pagos de distribuidores, pagos/gastos (reinversión),
 * reposiciones de consumo personal y transferencias entre cuentas — los
 * mismos que usa calcularFinanzas para sacar el saldo, para que cuadren
 * siempre entre sí.
 */
export async function calcularMovimientosCuenta(
  cuenta: "EFECTIVO" | "CUENTA",
): Promise<{ saldo: number; movimientos: MovimientoCuenta[] }> {
  const [cobros, abonosCliente, cobrosConsignacion, pagos, salidasRepuesto, transferenciasSalida, transferenciasEntrada] = await Promise.all([
    prisma.cobro.findMany({
      where: { cuenta },
      include: { orden: { include: { cliente: true } } },
    }),
    prisma.abonoCliente.findMany({
      where: { cuenta },
      include: { cliente: true },
    }),
    prisma.cobroConsignacion.findMany({
      where: { cuenta },
      include: { notaConsignacion: { include: { distribuidor: true } } },
    }),
    prisma.pago.findMany({
      where: { cuenta, origen: "REINVERSION" },
      include: { pedido: true },
    }),
    prisma.salida.findMany({
      where: { motivo: "Consumo personal", cuentaRepuesto: cuenta, montoRepuesto: { not: null } },
    }),
    prisma.transferenciaCuenta.findMany({ where: { origen: cuenta } }),
    prisma.transferenciaCuenta.findMany({ where: { destino: cuenta } }),
  ]);

  const movimientos: MovimientoCuenta[] = [];

  for (const c of cobros) {
    movimientos.push({
      id: `cobro-${c.id}`,
      fecha: c.fecha,
      tipo: "entrada",
      monto: c.monto * (1 - c.comisionPct / 100),
      concepto: `Cobro — ${c.orden.cliente.nombre.replace("Cliente Especial - ", "")}`,
      detalle: c.orden.folio,
      href: `/ordenes/${c.orden.id}`,
    });
  }

  for (const a of abonosCliente) {
    movimientos.push({
      id: `abonocliente-${a.id}`,
      fecha: a.fecha,
      tipo: "entrada",
      monto: a.monto * (1 - a.comisionPct / 100),
      concepto: `Abono — ${a.cliente.nombre.replace("Cliente Especial - ", "")}`,
      detalle: "Abono a cuenta",
      href: `/clientes/${a.cliente.id}`,
    });
  }

  for (const c of cobrosConsignacion) {
    movimientos.push({
      id: `cobroconsig-${c.id}`,
      fecha: c.fecha,
      tipo: "entrada",
      monto: c.monto * (1 - c.comisionPct / 100),
      concepto: `Pago de ${c.notaConsignacion.distribuidor.nombre}`,
      detalle: c.notaConsignacion.folio,
      href: `/notas-consignacion/${c.notaConsignacion.id}`,
    });
  }

  for (const p of pagos) {
    movimientos.push({
      id: `pago-${p.id}`,
      fecha: p.fecha,
      tipo: "salida",
      monto: montoEnMXN(p.moneda, p.monto, p.tipoCambio),
      concepto: p.concepto,
      detalle: p.pedido?.folio ?? "Gasto interno",
      href: p.pedido ? `/pedidos/${p.pedido.id}` : `/finanzas/pagos/${p.id}/editar`,
    });
  }

  for (const s of salidasRepuesto) {
    movimientos.push({
      id: `repuesto-${s.id}`,
      fecha: s.fecha,
      tipo: "entrada",
      monto: s.montoRepuesto ?? 0,
      concepto: "Reposición de consumo personal",
      detalle: null,
      href: `/finanzas/consumo-personal/${s.id}/editar`,
    });
  }

  for (const t of transferenciasSalida) {
    movimientos.push({
      id: `transferencia-${t.id}`,
      fecha: t.fecha,
      tipo: "salida",
      monto: t.monto,
      concepto: `Transferencia a ${t.destino === "EFECTIVO" ? "Efectivo" : "Transferencia"}`,
      detalle: t.notas,
      href: `/finanzas/cuentas/transferir/${t.id}/editar`,
    });
  }

  for (const t of transferenciasEntrada) {
    movimientos.push({
      id: `transferencia-${t.id}`,
      fecha: t.fecha,
      tipo: "entrada",
      monto: t.monto * (1 - t.comisionPct / 100),
      concepto: `Transferencia desde ${t.origen === "EFECTIVO" ? "Efectivo" : "Transferencia"}`,
      detalle: t.comisionPct > 0 ? `Comisión ${t.comisionPct}%` : t.notas,
      href: `/finanzas/cuentas/transferir/${t.id}/editar`,
    });
  }

  movimientos.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  const saldo = movimientos.reduce(
    (acc, m) => acc + (m.tipo === "entrada" ? m.monto : -m.monto),
    0,
  );

  return { saldo, movimientos };
}

export type MovimientoFinanzas = MovimientoCuenta & { cuenta: "EFECTIVO" | "CUENTA" };

/** Junta los movimientos de Efectivo y Transferencia en una sola línea de tiempo. */
export async function calcularMovimientosFinanzas(limite?: number): Promise<MovimientoFinanzas[]> {
  const [efectivo, cuenta] = await Promise.all([
    calcularMovimientosCuenta("EFECTIVO"),
    calcularMovimientosCuenta("CUENTA"),
  ]);

  const movimientos: MovimientoFinanzas[] = [
    ...efectivo.movimientos.map((m) => ({ ...m, cuenta: "EFECTIVO" as const })),
    ...cuenta.movimientos.map((m) => ({ ...m, cuenta: "CUENTA" as const })),
  ].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

  return limite ? movimientos.slice(0, limite) : movimientos;
}

export type MovimientoStock = {
  id: string;
  fecha: Date;
  tipo: "entrada" | "salida" | "ajuste";
  signo: 1 | -1;
  botellas: number; // siempre positivo, el signo lo da "signo"
  producto: string;
  detalle: string;
  href: string | null;
};

/** Junta entradas de pedidos, salidas y ajustes de stock en una sola línea de tiempo. */
export async function calcularMovimientosStock(limite?: number): Promise<MovimientoStock[]> {
  const [entradas, salidas, ajustes] = await Promise.all([
    prisma.entradaLinea.findMany({
      where: { recibida: true },
      include: { producto: true, pedido: true, ubicacion: true },
    }),
    prisma.salida.findMany({ include: { producto: true, ubicacion: true } }),
    prisma.ajusteStock.findMany({ include: { producto: true, socio: true, ubicacion: true } }),
  ]);

  const movimientos: MovimientoStock[] = [];

  for (const e of entradas) {
    movimientos.push({
      id: `entrada-${e.id}`,
      fecha: e.fecha,
      tipo: "entrada",
      signo: 1,
      botellas: Math.round(e.cajasRecibidas * e.piezasPorCaja + e.botellasExtra),
      producto: e.producto.nombre,
      detalle: `Pedido ${e.pedido.folio}${e.ubicacion ? ` · ${e.ubicacion.nombre}` : ""}`,
      href: `/pedidos/${e.pedidoId}`,
    });
  }

  for (const s of salidas) {
    movimientos.push({
      id: `salida-${s.id}`,
      fecha: s.fecha,
      tipo: "salida",
      signo: -1,
      botellas: s.botellas,
      producto: s.producto.nombre,
      detalle: `${s.motivo}${s.ubicacion ? ` · ${s.ubicacion.nombre}` : ""}`,
      href: s.ordenId ? `/ordenes/${s.ordenId}` : null,
    });
  }

  for (const a of ajustes) {
    movimientos.push({
      id: `ajuste-${a.id}`,
      fecha: a.fecha,
      tipo: "ajuste",
      signo: a.botellas >= 0 ? 1 : -1,
      botellas: Math.abs(a.botellas),
      producto: a.producto.nombre,
      detalle: `${a.motivo || (a.socio ? `Se las llevó ${a.socio.nombre}` : "Ajuste de inventario")}${a.ubicacion ? ` · ${a.ubicacion.nombre}` : ""}`,
      href: `/stock/${a.productoId}/ajustar`,
    });
  }

  movimientos.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  return limite ? movimientos.slice(0, limite) : movimientos;
}

export type MovimientoStockProducto = {
  id: string;
  fecha: Date;
  tipo: "entrada" | "salida" | "ajuste";
  signo: 1 | -1;
  botellas: number;
  detalle: string;
  ubicacion: string | null;
  href: string | null;
};

/**
 * Historial de movimientos de UN producto, con más detalle que
 * calcularMovimientosStock: en una venta dice a qué cliente, en una
 * consignación a qué distribuidor/evento. Para la ficha del producto.
 */
export async function calcularMovimientosStockProducto(
  productoId: string,
): Promise<MovimientoStockProducto[]> {
  const [entradas, salidas, ajustes] = await Promise.all([
    prisma.entradaLinea.findMany({
      where: { productoId, recibida: true },
      include: { pedido: true, ubicacion: true },
    }),
    prisma.salida.findMany({ where: { productoId }, include: { ubicacion: true, socio: true } }),
    prisma.ajusteStock.findMany({ where: { productoId }, include: { ubicacion: true, socio: true } }),
  ]);

  const ordenIds = [...new Set(salidas.map((s) => s.ordenId).filter((id): id is string => Boolean(id)))];
  const notaIds = [
    ...new Set(salidas.map((s) => s.notaConsignacionId).filter((id): id is string => Boolean(id))),
  ];

  const [ordenes, notas] = await Promise.all([
    ordenIds.length
      ? prisma.orden.findMany({ where: { id: { in: ordenIds } }, include: { cliente: true } })
      : Promise.resolve([]),
    notaIds.length
      ? prisma.notaConsignacion.findMany({ where: { id: { in: notaIds } }, include: { distribuidor: true } })
      : Promise.resolve([]),
  ]);
  const ordenPorId = new Map(ordenes.map((o) => [o.id, o]));
  const notaPorId = new Map(notas.map((n) => [n.id, n]));

  const movimientos: MovimientoStockProducto[] = [];

  for (const e of entradas) {
    movimientos.push({
      id: `entrada-${e.id}`,
      fecha: e.fecha,
      tipo: "entrada",
      signo: 1,
      botellas: Math.round(e.cajasRecibidas * e.piezasPorCaja + e.botellasExtra),
      detalle: `Pedido ${e.pedido.folio}`,
      ubicacion: e.ubicacion?.nombre ?? null,
      href: `/pedidos/${e.pedidoId}`,
    });
  }

  for (const s of salidas) {
    let detalle = s.motivo;
    let href: string | null = null;
    if (s.motivo === "Venta" && s.ordenId) {
      const orden = ordenPorId.get(s.ordenId);
      detalle = orden
        ? `Vendido a ${orden.cliente.nombre.replace("Cliente Especial - ", "")} (${orden.folio})`
        : "Venta";
      href = `/ordenes/${s.ordenId}`;
    } else if (s.motivo === "Consignación" && s.notaConsignacionId) {
      const nota = notaPorId.get(s.notaConsignacionId);
      detalle = nota ? `Consignación — ${nota.distribuidor.nombre} (${nota.folio})` : "Consignación";
      href = `/notas-consignacion/${s.notaConsignacionId}`;
    } else if (s.motivo === "Consumo personal") {
      detalle = s.socio
        ? `Consumo personal — ${s.socio.nombre}`
        : s.dividido
          ? "Consumo personal — Isaac y Beto"
          : "Consumo personal";
    }
    movimientos.push({
      id: `salida-${s.id}`,
      fecha: s.fecha,
      tipo: "salida",
      signo: -1,
      botellas: s.botellas,
      detalle,
      ubicacion: s.ubicacion?.nombre ?? null,
      href,
    });
  }

  for (const a of ajustes) {
    movimientos.push({
      id: `ajuste-${a.id}`,
      fecha: a.fecha,
      tipo: "ajuste",
      signo: a.botellas >= 0 ? 1 : -1,
      botellas: Math.abs(a.botellas),
      detalle: a.motivo || (a.socio ? `Se las llevó ${a.socio.nombre}` : "Ajuste de inventario"),
      ubicacion: a.ubicacion?.nombre ?? null,
      href: null,
    });
  }

  movimientos.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  return movimientos;
}

export type MovimientoEstadoCuenta = {
  id: string;
  fecha: Date;
  concepto: string;
  cargo: number; // > 0 si es una orden (aumenta lo que debe)
  abono: number; // > 0 si es un pago (disminuye lo que debe)
  saldo: number; // acumulado hasta este movimiento
  ordenId?: string;
};

/**
 * Estado de cuenta de un cliente: junta todas sus órdenes (cargo), los
 * cobros de cada una y los abonos a cuenta general (abono) en orden
 * cronológico, con saldo acumulado. Se calcula siempre en vivo a partir de
 * Orden/Cobro/AbonoCliente — si Isaac edita una orden ya pagada, el estado
 * de cuenta refleja el cambio automáticamente, no hay nada que "actualizar"
 * a mano.
 */
export async function calcularEstadoCuentaCliente(clienteId: string) {
  const [ordenes, abonos] = await Promise.all([
    prisma.orden.findMany({
      where: { clienteId },
      include: { lineas: true, cobros: true },
      orderBy: { fecha: "asc" },
    }),
    prisma.abonoCliente.findMany({ where: { clienteId }, orderBy: { fecha: "asc" } }),
  ]);

  const crudos: Omit<MovimientoEstadoCuenta, "saldo">[] = [];

  for (const o of ordenes) {
    const cancelada = o.estatus === "Cancelada";
    const total = cancelada ? 0 : totalOrden(o);
    crudos.push({
      id: `orden-${o.id}`,
      fecha: o.fecha,
      concepto: `Orden ${o.folio}${cancelada ? " (Cancelada)" : ""}`,
      cargo: total,
      abono: 0,
      ordenId: o.id,
    });
    for (const c of o.cobros) {
      const cuentaTexto = c.cuenta === "EFECTIVO" ? "Efectivo" : "Transferencia";
      crudos.push({
        id: `cobro-${c.id}`,
        fecha: c.fecha,
        concepto: `Pago — ${cuentaTexto}${c.metodoPago ? ` (${c.metodoPago})` : ""}`,
        cargo: 0,
        abono: c.monto,
        ordenId: o.id,
      });
    }
  }

  for (const a of abonos) {
    const cuentaTexto = a.cuenta === "EFECTIVO" ? "Efectivo" : "Transferencia";
    crudos.push({
      id: `abono-${a.id}`,
      fecha: a.fecha,
      concepto: `Abono a cuenta — ${cuentaTexto}${a.metodoPago ? ` (${a.metodoPago})` : ""}`,
      cargo: 0,
      abono: a.monto,
    });
  }

  crudos.sort((a, b) => a.fecha.getTime() - b.fecha.getTime());

  let saldo = 0;
  const movimientos: MovimientoEstadoCuenta[] = crudos.map((m) => {
    saldo += m.cargo - m.abono;
    return { ...m, saldo };
  });

  const totalFacturado = movimientos.reduce((acc, m) => acc + m.cargo, 0);
  const totalCobrado = movimientos.reduce((acc, m) => acc + m.abono, 0);

  return {
    movimientos,
    totalFacturado,
    totalCobrado,
    totalPendiente: totalFacturado - totalCobrado,
  };
}

export type SaldoOrden = {
  pendiente: number; // lo que falta de pagar de ESTA orden, ya restando abonos generales
  abonoAplicado: number; // cuánto de los abonos generales del cliente le tocó a esta orden
};

/**
 * Lo que falta de pagar de cada orden, aplicando los abonos a cuenta general
 * del cliente (AbonoCliente) a sus órdenes más viejas primero, hasta donde
 * alcance — así Isaac no tiene que decidir a mano a qué orden amarrar un
 * abono que le mandaron "a cuenta". Si un cliente paga de más, lo que sobra
 * no se le quita a ninguna orden (se queda como saldo a favor del cliente,
 * ver calcularEstadoCuentaCliente). Se calcula siempre en vivo, igual que el
 * resto de Finanzas — si agregas o editas una orden o un abono, se ajusta
 * solo la próxima vez que se muestre.
 *
 * Si se pasa clienteId, solo trae las órdenes de ese cliente (más rápido
 * para una pantalla de un solo cliente); sin clienteId trae todas.
 */
export async function calcularSaldosOrdenes(clienteId?: string): Promise<Map<string, SaldoOrden>> {
  const [ordenes, abonos] = await Promise.all([
    prisma.orden.findMany({
      where: clienteId ? { clienteId } : undefined,
      include: { lineas: true, cobros: true },
      orderBy: { fecha: "asc" },
    }),
    prisma.abonoCliente.findMany({ where: clienteId ? { clienteId } : undefined }),
  ]);

  const poolPorCliente = new Map<string, number>();
  for (const a of abonos) {
    poolPorCliente.set(a.clienteId, (poolPorCliente.get(a.clienteId) ?? 0) + a.monto);
  }

  const saldos = new Map<string, SaldoOrden>();
  for (const o of ordenes) {
    const total = o.estatus === "Cancelada" ? 0 : totalOrden(o);
    const cobradoDirecto = o.cobros.reduce((acc, c) => acc + c.monto, 0);
    const debeDespuesDeCobros = Math.max(0, total - cobradoDirecto);
    const poolDisponible = poolPorCliente.get(o.clienteId) ?? 0;
    const abonoAplicado = Math.min(poolDisponible, debeDespuesDeCobros);
    poolPorCliente.set(o.clienteId, poolDisponible - abonoAplicado);
    saldos.set(o.id, { pendiente: debeDespuesDeCobros - abonoAplicado, abonoAplicado });
  }
  return saldos;
}

/**
 * Activa/desactiva un producto solo, según si tiene botellas en stock ahora
 * mismo. Se llama después de cualquier cambio que mueva su inventario
 * (entradas o salidas) para que "activo" siempre refleje si hay existencia,
 * sin que Isaac tenga que acordarse de tocarlo a mano. Si lo pausó a mano,
 * no lo toca -- el stock ya no lo reactiva mientras siga pausado.
 */
export async function sincronizarActivoPorStock(productoId: string) {
  const producto = await prisma.producto.findUnique({ where: { id: productoId }, select: { pausado: true } });
  if (producto?.pausado) return;
  const resumen = await calcularResumenInventario();
  const stockActual = resumen.get(productoId)?.stockActual ?? 0;
  await prisma.producto.update({
    where: { id: productoId },
    data: { activo: stockActual > 0 },
  });
}

export async function sincronizarActivoPorStockVarios(productoIds: string[]) {
  const unicos = [...new Set(productoIds)];
  for (const id of unicos) {
    await sincronizarActivoPorStock(id);
  }
}

export function formatearCajasYBotellas(botellas: number, piezasPorCaja: number) {
  if (piezasPorCaja <= 0) return `${botellas} botellas`;
  const cajas = Math.floor(botellas / piezasPorCaja);
  const resto = botellas % piezasPorCaja;
  return `${cajas} caja${cajas === 1 ? "" : "s"} y ${resto} botella${resto === 1 ? "" : "s"}`;
}

export function formatoMXN(valor: number) {
  return valor.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  });
}
