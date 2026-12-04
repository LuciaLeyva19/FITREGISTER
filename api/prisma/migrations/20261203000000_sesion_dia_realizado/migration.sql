-- AlterTable
ALTER TABLE "sesiones" ADD COLUMN     "dia_nombre" VARCHAR(100),
ADD COLUMN     "dia_semana" "dia_semana";

-- Rellenar las sesiones que ya existen con el día que todavía tienen enlazado
UPDATE "sesiones" AS s
SET "dia_semana" = d."dia_semana", "dia_nombre" = d."nombre"
FROM "rutina_dias" AS d
WHERE s."rutina_dia_id" = d."id";
