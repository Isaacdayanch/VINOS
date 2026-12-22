import { prisma } from "@/lib/prisma";
import { marcarBotellaMala } from "@/app/(app)/stock/actions";
import { proveedorPorProducto, proveedoresConocidos } from "@/lib/proveedores";
import { BotellaMalaForm } from "@/components/BotellaMalaForm";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BotellaMalaPage({
  params,
  searchParams,
}: PageProps<"/stock/[productoId]/botella-mala">) {
  const { productoId } = await params;
  const sp = await searchParams;
  const ubicacionQuery = typeof sp.ubicacion === "string" ? sp.ubicacion : null;

  const [producto, ubicaciones, proveedorPorProductoMap, proveedores] = await Promise.all([
    prisma.producto.findUnique({ where: { id: productoId } }),
    prisma.ubicacion.findMany({ orderBy: { createdAt: "asc" } }),
    proveedorPorProducto(),
    proveedoresConocidos(),
  ]);
  if (!producto) notFound();

  if (ubicaciones.length === 0) {
    return (
      <div className="flex flex-col gap-6 max-w-sm">
        <Link href="/stock" className="text-sm text-wine underline">
          ← Volver a Stock
        </Link>
        <p className="text-sm text-warn">
          Primero necesitas crear al menos una ubicación.{" "}
          <Link href="/stock/ubicaciones" className="underline">
            Créala aquí
          </Link>
          .
        </p>
      </div>
    );
  }

  const ubicacionActual = ubicaciones.find((u) => u.id === ubicacionQuery) ?? ubicaciones[0];
  const guardar = marcarBotellaMala.bind(null, productoId);

  return (
    <div className="flex flex-col gap-6 max-w-sm">
      <div>
        <Link href="/stock" className="text-sm text-wine underline">
          ← Volver a Stock
        </Link>
        <h1 className="text-2xl font-bold text-wine mt-2">Botella mala</h1>
        <p className="text-muted text-sm">{producto.nombre}</p>
      </div>

      {ubicaciones.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {ubicaciones.map((u) => (
            <Link
              key={u.id}
              href={`/stock/${productoId}/botella-mala?ubicacion=${u.id}`}
              className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
                u.id === ubicacionActual.id ? "bg-wine text-white" : "bg-surface border border-border text-muted"
              }`}
            >
              {u.nombre}
            </Link>
          ))}
        </div>
      )}

      <BotellaMalaForm
        action={guardar}
        proveedorInicial={proveedorPorProductoMap.get(productoId) ?? ""}
        proveedoresConocidos={proveedores}
        ubicacionIdInicial={ubicacionActual.id}
      />
    </div>
  );
}
