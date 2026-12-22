-- Botellas malas del proveedor: marcar cuál producto y de qué proveedor,
-- para poder descontarlas después en un pedido futuro de ese mismo proveedor.
ALTER TABLE "AjusteStock" ADD COLUMN IF NOT EXISTS "proveedor" TEXT;
ALTER TABLE "AjusteStock" ADD COLUMN IF NOT EXISTS "pedidoAplicadoId" TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'AjusteStock_pedidoAplicadoId_fkey'
    ) THEN
        ALTER TABLE "AjusteStock"
            ADD CONSTRAINT "AjusteStock_pedidoAplicadoId_fkey"
            FOREIGN KEY ("pedidoAplicadoId") REFERENCES "Pedido"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- Lo que el proveedor te descontó en este pedido por botellas malas de antes.
ALTER TABLE "Pedido" ADD COLUMN IF NOT EXISTS "creditoProveedorMXN" DOUBLE PRECISION;
