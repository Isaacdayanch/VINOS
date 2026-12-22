"use client";

import { SubmitButton } from "@/components/SubmitButton";

export function BotellaMalaForm({
  action,
  proveedorInicial,
  proveedoresConocidos,
  ubicacionIdInicial,
}: {
  action: (formData: FormData) => void;
  proveedorInicial: string;
  proveedoresConocidos: string[];
  ubicacionIdInicial: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="ubicacionId" value={ubicacionIdInicial} />
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">¿Cuántas botellas malas salieron?</span>
        <input
          name="cantidad"
          type="number"
          min="1"
          defaultValue={1}
          required
          className="rounded-md border border-border bg-surface px-3 py-2 text-lg"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">¿De qué proveedor es?</span>
        <input
          name="proveedor"
          defaultValue={proveedorInicial}
          list="proveedores-botella-mala"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <datalist id="proveedores-botella-mala">
          {proveedoresConocidos.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <span className="text-xs text-muted">
          Para poder descontarla después en tu siguiente pedido con él.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Notas (opcional)</span>
        <input
          name="notas"
          placeholder="Ej. Corcho roto, botella trasbocada"
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </label>

      <SubmitButton
        className="rounded-md bg-wine text-white px-4 py-2 font-medium hover:bg-wine-dark transition-colors"
        pendingText="Guardando..."
      >
        Marcar botella mala
      </SubmitButton>
    </form>
  );
}
