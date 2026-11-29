-- CreateEnum
CREATE TYPE "rol" AS ENUM ('entrenador', 'cliente');

-- CreateEnum
CREATE TYPE "estado_vinculo" AS ENUM ('activo', 'desvinculado');

-- CreateEnum
CREATE TYPE "estado_rutina" AS ENUM ('activa', 'finalizada', 'archivada');

-- CreateEnum
CREATE TYPE "estado_sesion" AS ENUM ('pendiente', 'completada', 'incompleta');

-- CreateEnum
CREATE TYPE "plan" AS ENUM ('FREE', 'PRO');

-- CreateEnum
CREATE TYPE "estado_suscripcion" AS ENUM ('activa', 'vencida');

-- CreateEnum
CREATE TYPE "tipo_notificacion" AS ENUM ('solicitud_cambio_ejercicio', 'solicitud_nueva_rutina', 'consulta', 'sesion_completada', 'nuevo_cliente', 'plan_por_vencer', 'plan_vencido');

-- CreateEnum
CREATE TYPE "estado_atencion" AS ENUM ('pendiente', 'atendida', 'rechazada');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "correo" VARCHAR(150) NOT NULL,
    "contrasena_hash" TEXT NOT NULL,
    "rol" "rol" NOT NULL,
    "telefono" VARCHAR(20),
    "foto_url" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entrenadores" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "codigo_vinculacion" VARCHAR(12),

    CONSTRAINT "entrenadores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clientes" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "fecha_nacimiento" DATE,
    "sexo" VARCHAR(20),
    "estatura_cm" INTEGER,
    "peso_kg" DECIMAL(5,2),

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cuestionarios" (
    "id" SERIAL NOT NULL,
    "cliente_id" INTEGER NOT NULL,
    "objetivo" TEXT NOT NULL,
    "experiencia" VARCHAR(50) NOT NULL,
    "disponibilidad" TEXT NOT NULL,
    "equipo" TEXT,
    "lesiones" TEXT,
    "limitaciones" TEXT,
    "observaciones" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cuestionarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vinculos" (
    "id" SERIAL NOT NULL,
    "entrenador_id" INTEGER NOT NULL,
    "cliente_id" INTEGER NOT NULL,
    "estado" "estado_vinculo" NOT NULL DEFAULT 'activo',
    "vinculado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "desvinculado_en" TIMESTAMP(3),

    CONSTRAINT "vinculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ejercicios" (
    "id" SERIAL NOT NULL,
    "entrenador_id" INTEGER,
    "nombre" VARCHAR(100) NOT NULL,
    "grupo_muscular" VARCHAR(50) NOT NULL,
    "instrucciones" TEXT,
    "imagen_url" TEXT,
    "archivado" BOOLEAN NOT NULL DEFAULT false,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ejercicios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rutinas" (
    "id" SERIAL NOT NULL,
    "entrenador_id" INTEGER NOT NULL,
    "cliente_id" INTEGER NOT NULL,
    "plantilla_id" INTEGER,
    "nombre" VARCHAR(100) NOT NULL,
    "descripcion" TEXT,
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE,
    "estado" "estado_rutina" NOT NULL DEFAULT 'activa',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rutinas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rutina_dias" (
    "id" SERIAL NOT NULL,
    "rutina_id" INTEGER NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "orden" INTEGER NOT NULL,

    CONSTRAINT "rutina_dias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rutina_ejercicios" (
    "id" SERIAL NOT NULL,
    "rutina_dia_id" INTEGER NOT NULL,
    "ejercicio_id" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "series" INTEGER NOT NULL,
    "repeticiones" INTEGER NOT NULL,
    "peso_objetivo_kg" DECIMAL(6,2),
    "descanso_segundos" INTEGER,
    "indicaciones" TEXT,

    CONSTRAINT "rutina_ejercicios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plantillas_rutina" (
    "id" SERIAL NOT NULL,
    "entrenador_id" INTEGER NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "descripcion" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plantillas_rutina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plantilla_dias" (
    "id" SERIAL NOT NULL,
    "plantilla_id" INTEGER NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "orden" INTEGER NOT NULL,

    CONSTRAINT "plantilla_dias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plantilla_ejercicios" (
    "id" SERIAL NOT NULL,
    "plantilla_dia_id" INTEGER NOT NULL,
    "ejercicio_id" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "series" INTEGER NOT NULL,
    "repeticiones" INTEGER NOT NULL,
    "peso_objetivo_kg" DECIMAL(6,2),
    "descanso_segundos" INTEGER,
    "indicaciones" TEXT,

    CONSTRAINT "plantilla_ejercicios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones" (
    "id" SERIAL NOT NULL,
    "cliente_id" INTEGER NOT NULL,
    "rutina_id" INTEGER NOT NULL,
    "rutina_dia_id" INTEGER,
    "fecha" DATE NOT NULL,
    "estado" "estado_sesion" NOT NULL DEFAULT 'pendiente',
    "inicio" TIMESTAMP(3),
    "fin" TIMESTAMP(3),
    "notas" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sesiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_series" (
    "id" SERIAL NOT NULL,
    "sesion_id" INTEGER NOT NULL,
    "ejercicio_id" INTEGER NOT NULL,
    "rutina_ejercicio_id" INTEGER,
    "numero_serie" INTEGER NOT NULL,
    "peso_kg" DECIMAL(6,2),
    "repeticiones" INTEGER NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registros_series_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suscripciones" (
    "id" SERIAL NOT NULL,
    "entrenador_id" INTEGER NOT NULL,
    "plan" "plan" NOT NULL DEFAULT 'FREE',
    "estado" "estado_suscripcion" NOT NULL DEFAULT 'activa',
    "fecha_inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_vencimiento" TIMESTAMP(3),
    "prueba_utilizada" BOOLEAN NOT NULL DEFAULT false,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suscripciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id" SERIAL NOT NULL,
    "entrenador_id" INTEGER NOT NULL,
    "cliente_id" INTEGER,
    "suscripcion_id" INTEGER,
    "tipo" "tipo_notificacion" NOT NULL,
    "mensaje" TEXT NOT NULL,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "estado_atencion" "estado_atencion" NOT NULL DEFAULT 'pendiente',
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "entrenadores_usuario_id_key" ON "entrenadores"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "entrenadores_codigo_vinculacion_key" ON "entrenadores"("codigo_vinculacion");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_usuario_id_key" ON "clientes"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "cuestionarios_cliente_id_key" ON "cuestionarios"("cliente_id");

-- CreateIndex
CREATE INDEX "vinculos_entrenador_id_estado_idx" ON "vinculos"("entrenador_id", "estado");

-- CreateIndex
CREATE INDEX "vinculos_cliente_id_estado_idx" ON "vinculos"("cliente_id", "estado");

-- CreateIndex
CREATE INDEX "ejercicios_entrenador_id_idx" ON "ejercicios"("entrenador_id");

-- CreateIndex
CREATE INDEX "rutinas_cliente_id_estado_idx" ON "rutinas"("cliente_id", "estado");

-- CreateIndex
CREATE INDEX "rutinas_entrenador_id_idx" ON "rutinas"("entrenador_id");

-- CreateIndex
CREATE INDEX "rutina_dias_rutina_id_idx" ON "rutina_dias"("rutina_id");

-- CreateIndex
CREATE INDEX "rutina_ejercicios_rutina_dia_id_idx" ON "rutina_ejercicios"("rutina_dia_id");

-- CreateIndex
CREATE INDEX "plantillas_rutina_entrenador_id_idx" ON "plantillas_rutina"("entrenador_id");

-- CreateIndex
CREATE INDEX "plantilla_dias_plantilla_id_idx" ON "plantilla_dias"("plantilla_id");

-- CreateIndex
CREATE INDEX "plantilla_ejercicios_plantilla_dia_id_idx" ON "plantilla_ejercicios"("plantilla_dia_id");

-- CreateIndex
CREATE INDEX "sesiones_cliente_id_fecha_idx" ON "sesiones"("cliente_id", "fecha");

-- CreateIndex
CREATE INDEX "sesiones_rutina_id_idx" ON "sesiones"("rutina_id");

-- CreateIndex
CREATE INDEX "registros_series_sesion_id_idx" ON "registros_series"("sesion_id");

-- CreateIndex
CREATE INDEX "registros_series_ejercicio_id_idx" ON "registros_series"("ejercicio_id");

-- CreateIndex
CREATE UNIQUE INDEX "suscripciones_entrenador_id_key" ON "suscripciones"("entrenador_id");

-- CreateIndex
CREATE INDEX "notificaciones_entrenador_id_leida_idx" ON "notificaciones"("entrenador_id", "leida");

-- AddForeignKey
ALTER TABLE "entrenadores" ADD CONSTRAINT "entrenadores_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cuestionarios" ADD CONSTRAINT "cuestionarios_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_entrenador_id_fkey" FOREIGN KEY ("entrenador_id") REFERENCES "entrenadores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vinculos" ADD CONSTRAINT "vinculos_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ejercicios" ADD CONSTRAINT "ejercicios_entrenador_id_fkey" FOREIGN KEY ("entrenador_id") REFERENCES "entrenadores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutinas" ADD CONSTRAINT "rutinas_entrenador_id_fkey" FOREIGN KEY ("entrenador_id") REFERENCES "entrenadores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutinas" ADD CONSTRAINT "rutinas_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutinas" ADD CONSTRAINT "rutinas_plantilla_id_fkey" FOREIGN KEY ("plantilla_id") REFERENCES "plantillas_rutina"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutina_dias" ADD CONSTRAINT "rutina_dias_rutina_id_fkey" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutina_ejercicios" ADD CONSTRAINT "rutina_ejercicios_rutina_dia_id_fkey" FOREIGN KEY ("rutina_dia_id") REFERENCES "rutina_dias"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rutina_ejercicios" ADD CONSTRAINT "rutina_ejercicios_ejercicio_id_fkey" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plantillas_rutina" ADD CONSTRAINT "plantillas_rutina_entrenador_id_fkey" FOREIGN KEY ("entrenador_id") REFERENCES "entrenadores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plantilla_dias" ADD CONSTRAINT "plantilla_dias_plantilla_id_fkey" FOREIGN KEY ("plantilla_id") REFERENCES "plantillas_rutina"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plantilla_ejercicios" ADD CONSTRAINT "plantilla_ejercicios_plantilla_dia_id_fkey" FOREIGN KEY ("plantilla_dia_id") REFERENCES "plantilla_dias"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plantilla_ejercicios" ADD CONSTRAINT "plantilla_ejercicios_ejercicio_id_fkey" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_rutina_id_fkey" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_rutina_dia_id_fkey" FOREIGN KEY ("rutina_dia_id") REFERENCES "rutina_dias"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_series" ADD CONSTRAINT "registros_series_sesion_id_fkey" FOREIGN KEY ("sesion_id") REFERENCES "sesiones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_series" ADD CONSTRAINT "registros_series_ejercicio_id_fkey" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_series" ADD CONSTRAINT "registros_series_rutina_ejercicio_id_fkey" FOREIGN KEY ("rutina_ejercicio_id") REFERENCES "rutina_ejercicios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_entrenador_id_fkey" FOREIGN KEY ("entrenador_id") REFERENCES "entrenadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_entrenador_id_fkey" FOREIGN KEY ("entrenador_id") REFERENCES "entrenadores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_suscripcion_id_fkey" FOREIGN KEY ("suscripcion_id") REFERENCES "suscripciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;
