import { actualizarTransferencia, eliminarTransferencia } from "@/app/(app)/finanzas/actions";
import { BotonEliminarConfirmado } from "@/components/BotonEliminarConfirmado";
import { DateField } from "@/components/DateField";
import { SubmitButton } from "@/components/SubmitButton";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function EditarTransferenciaPage({
  params,
}: PageProps<"/finanzas/cuentas/transferir/[id]/editar">) {
  const { id } = await params;
  const transferencia = await prisma.transferenciaCuenta.findUnique({ where: { id } });
  if (!transferencia) notFound();

  const guardar = actualizarTransferencia.bind(null, transferencia.id);
  const eliminar = eliminarTransferencia.bind(null, transferencia.id);

  return (
    <div className="flex flex-col gap-6 max-w-lg">
      <div>
        <Link href="/finanzas/cuentas" className="text-sm text-wine underline">
          ← Volver a Cuentas
        </Link>
        <h1 className="text-2xl font-bold text-wine mt-2">Editar transferencia</h1>
      </div>

      <form action={guardar} className="flex flex-col gap-4">
        <DateField name="fecha" label="Fecha" defaultValue={transferencia.fecha.toISOString().slice(0, 10)} />

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">¿De dónde sale el dinero?</span>
          <select
            name="origen"
            defaultValue={transferencia.origen}
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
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
            defaultValue={transferencia.monto}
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
            defaultValue={transferencia.comisionPct}
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Notas (opcional)</span>
          <input
            name="notas"
            defaultValue={transferencia.notas ?? undefined}
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>

        <SubmitButton className="rounded-md bg-wine text-white px-4 py-2 font-medium" pendingText="Guardando...">
          Guardar cambios
        </SubmitButton>
      </form>

      <BotonEliminarConfirmado
        action={eliminar}
        mensaje="¿Eliminar esta transferencia? Se quita de los dos saldos."
      >
        Eliminar transferencia
      </BotonEliminarConfirmado>
    </div>
  );
}
