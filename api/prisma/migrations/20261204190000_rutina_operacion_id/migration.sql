-- AlterTable
ALTER TABLE "rutinas" ADD COLUMN     "operacion_id" VARCHAR(100);

-- CreateIndex
CREATE UNIQUE INDEX "rutinas_entrenador_id_operacion_id_key" ON "rutinas"("entrenador_id", "operacion_id");
