-- AlterTable
ALTER TABLE "notificaciones" ADD COLUMN     "atendida_en" TIMESTAMP(3),
ADD COLUMN     "respuesta" TEXT;

-- CreateIndex
CREATE INDEX "notificaciones_cliente_id_tipo_idx" ON "notificaciones"("cliente_id", "tipo");
