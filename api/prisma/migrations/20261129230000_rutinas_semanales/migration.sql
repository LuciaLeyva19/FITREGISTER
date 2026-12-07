-- CreateEnum
CREATE TYPE "dia_semana" AS ENUM ('lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo');

-- DropIndex
DROP INDEX "plantilla_dias_plantilla_id_idx";

-- DropIndex
DROP INDEX "rutina_dias_rutina_id_idx";

-- AlterTable
ALTER TABLE "plantilla_dias" ADD COLUMN     "dia_semana" "dia_semana" NOT NULL;

-- AlterTable
ALTER TABLE "rutina_dias" ADD COLUMN     "dia_semana" "dia_semana" NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "plantilla_dias_plantilla_id_dia_semana_key" ON "plantilla_dias"("plantilla_id", "dia_semana");

-- CreateIndex
CREATE UNIQUE INDEX "rutina_dias_rutina_id_dia_semana_key" ON "rutina_dias"("rutina_id", "dia_semana");
