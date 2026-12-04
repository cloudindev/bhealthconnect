-- Nombres de los aparatos de cada conexión (p. ej. "iPhone de Ana"), tal como los envía ROOK
ALTER TABLE "connections" ADD COLUMN "deviceNames" TEXT[] DEFAULT ARRAY[]::TEXT[];
