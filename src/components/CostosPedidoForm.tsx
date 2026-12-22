"use client";

import { useState } from "react";
import { DateField } from "@/components/DateField";
import { SubmitButton } from "@/components/SubmitButton";

export function CostosPedidoForm({
  action,
  proveedor,
  proveedoresConocidos,
  tipoCambio,
  logisticaUSD,
  logisticaMXN,
  descuentoPct,
  creditoProveedorMXN,
  fechaVencimientoCredito,
  costoMercanciaBrutoUSD,
}: {
  action: (formData: FormData) => void;
  proveedor?: string;
  proveedoresConocidos?: string[];
  tipoCambio?: number | null;
  logisticaUSD?: number | null;
  logisticaMXN?: number | null;
  descuentoPct?: number | null;
  creditoProveedorMXN?: number | null;
  fechaVencimientoCredito?: string | null;
  costoMercanciaBrutoUSD: number;
}) {
  const [descuento, setDescuento] = useState<number | "">(descuentoPct ?? "");
  const [envioUSD, setEnvioUSD] = useState<number | "">(logisticaUSD ?? "");

  const descuentoNum = descuento === "" ? 0 : descuento;
  const envioNum = envioUSD === "" ? 0 : envioUSD;
  const costoMercanciaConDescuento = costoMercanciaBrutoUSD * (1 - descuentoNum / 100);
  const totalUSD = costoMercanciaConDescuento + envioNum;
  // tipoCambio=1 significa que este pedido ya se capturó en pesos.
  const moneda = tipoCambio === 1 ? "MXN" : "USD";

  return (
    <form action={action} className="p-4 pt-0 flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Proveedor</span>
        <input
          name="proveedor"
          defaultValue={proveedor}
          list="proveedores-conocidos"
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <datalist id="proveedores-conocidos">
          {proveedoresConocidos?.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Tipo de cambio (pesos por dólar)</span>
        <input
          name="tipoCambio"
          type="number"
          step="0.01"
          defaultValue={tipoCambio?.toString()}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <span className="text-xs text-muted">
          Si este pedido ya lo capturaste en pesos (no en dólares), pon 1 aquí — así el costo por
          botella y el total se ven y se suman en pesos, en vez de en dólares.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Costo de envío del proveedor en EE.UU. (USD)</span>
        <input
          name="logisticaUSD"
          type="number"
          step="0.01"
          value={envioUSD}
          onChange={(e) => setEnvioUSD(e.target.value === "" ? "" : Number(e.target.value))}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Envío y aduana en México (MXN)</span>
        <input
          name="logisticaMXN"
          type="number"
          step="0.01"
          defaultValue={logisticaMXN?.toString()}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Crédito del proveedor por botellas malas (MXN)</span>
        <input
          name="creditoProveedorMXN"
          type="number"
          step="0.01"
          min="0"
          defaultValue={creditoProveedorMXN?.toString()}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <span className="text-xs text-muted">
          Lo que te descontó por botellas malas de un pedido anterior. Normalmente no hace falta
          tocarlo aquí: se llena solo cuando aplicas una &quot;Botella mala pendiente&quot; arriba.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Descuento del proveedor (%)</span>
        <input
          name="descuentoPct"
          type="number"
          step="0.1"
          min="0"
          max="100"
          placeholder="Ej. 10"
          value={descuento}
          onChange={(e) => setDescuento(e.target.value === "" ? "" : Number(e.target.value))}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </label>

      <DateField
        name="fechaVencimientoCredito"
        label="¿Tienes crédito? Fecha límite para acabar de pagarle (opcional)"
        defaultValue={fechaVencimientoCredito ?? undefined}
      />

      {costoMercanciaBrutoUSD > 0 && (
        <div className="rounded-md border border-border bg-wine-light/30 p-3 flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Mercancía con descuento</span>
            <span className="font-medium">
              ${costoMercanciaConDescuento.toLocaleString("es-MX", { maximumFractionDigits: 2 })}{" "}
              {moneda}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Total (mercancía + envío EE.UU.)</span>
            <span className="font-bold text-wine">
              ${totalUSD.toLocaleString("es-MX", { maximumFractionDigits: 2 })} {moneda}
            </span>
          </div>
        </div>
      )}

      <SubmitButton className="rounded-md bg-wine text-white px-4 py-2 font-medium text-sm" pendingText="Guardando...">
        Guardar cambios
      </SubmitButton>
    </form>
  );
}
