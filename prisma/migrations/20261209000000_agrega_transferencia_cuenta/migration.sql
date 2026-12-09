-- Transferir dinero entre Efectivo y Transferencia (ej. depositar o retirar
-- del banco), con comisión opcional (0% = sin comisión).
CREATE TABLE IF NOT EXISTS "TransferenciaCuenta" (
    "id" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "origen" "Cuenta" NOT NULL,
    "destino" "Cuenta" NOT NULL,
    "monto" DOUBLE PRECISION NOT NULL,
    "comisionPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransferenciaCuenta_pkey" PRIMARY KEY ("id")
);
