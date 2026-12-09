import { crearTransferencia } from "@/app/(app)/finanzas/actions";
import { DateField } from "@/components/DateField";
import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function TransferirPage() {
  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-6 max-w-lg">
      <div>
        <Link href="/finanzas/cuentas" className="text-sm text-wine underline">
          ← Volver a Cuentas
        </Link>
        <h1 className="text-2xl font-bold text-wine mt-2">Transferir entre cuentas</h1>
        <p className="text-muted text-sm">
          Mueve dinero entre Efectivo y Transferencia (ej. depositar o retirar del banco). No
          cuenta como venta, gasto ni inversión.
        </p>
      </div>

      <form action={crearTransferencia} className="flex flex-col gap-4">
        <DateField name="fecha" label="Fecha" defaultValue={hoy} />

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">¿De dónde sale el dinero?</span>
          <select name="origen" defaultValue="EFECTIVO" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="EFECTIVO">Efectivo</option>
            <option value="CUENTA">Transferencia</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Monto</span>
          <input
            name="monto"
            type="number"
            step="0.01"
            min="0"
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Comisión % (0 si no hay)</span>
          <input
            name="comisionPct"
            type="number"
            step="0.1"
            min="0"
            defaultValue={0}
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <span className="text-xs text-muted">
            Si el banco te cobra por depositar o retirar, pon el %. A la cuenta destino le llega
            el monto menos esa comisión.
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Notas (opcional)</span>
          <input name="notas" className="rounded-md border border-border bg-surface px-3 py-2" />
        </label>

        <SubmitButton className="rounded-md bg-wine text-white px-4 py-2 font-medium" pendingText="Guardando...">
          Transferir
        </SubmitButton>
      </form>
    </div>
  );
}
