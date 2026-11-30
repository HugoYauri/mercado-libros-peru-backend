-- CreateTable
CREATE TABLE "usuario" (
    "id" SERIAL NOT NULL,
    "correo" TEXT NOT NULL,
    "clave_hash" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "carrera" TEXT NOT NULL,
    "ciclo" TEXT NOT NULL,
    "telefono" TEXT NOT NULL DEFAULT '',
    "rol" TEXT NOT NULL DEFAULT 'usuario',
    "bloqueado" BOOLEAN NOT NULL DEFAULT false,
    "motivo_moderacion" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categoria" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "condicion" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "condicion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "punto_encuentro" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "punto_encuentro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aviso" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL DEFAULT '',
    "categoria_id" INTEGER NOT NULL,
    "curso" TEXT NOT NULL,
    "condicion_id" INTEGER NOT NULL,
    "precio" DECIMAL(10,2) NOT NULL,
    "minimo" DECIMAL(10,2) NOT NULL,
    "acepta_ofertas" BOOLEAN NOT NULL DEFAULT true,
    "estado" TEXT NOT NULL DEFAULT 'Borrador',
    "motivo_moderacion" TEXT,
    "publicado_en" TIMESTAMP(3),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "aviso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fotografia" (
    "id" SERIAL NOT NULL,
    "aviso_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fotografia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorito" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "aviso_id" INTEGER NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorito_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oferta" (
    "id" SERIAL NOT NULL,
    "aviso_id" INTEGER NOT NULL,
    "comprador_id" INTEGER NOT NULL,
    "vendedor_id" INTEGER NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Pendiente',
    "turno_id" INTEGER NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "oferta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimiento_oferta" (
    "id" SERIAL NOT NULL,
    "oferta_id" INTEGER NOT NULL,
    "autor_id" INTEGER NOT NULL,
    "texto" TEXT NOT NULL,
    "monto" DECIMAL(10,2),
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimiento_oferta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acuerdo" (
    "id" SERIAL NOT NULL,
    "oferta_id" INTEGER NOT NULL,
    "aviso_id" INTEGER NOT NULL,
    "comprador_id" INTEGER NOT NULL,
    "vendedor_id" INTEGER NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Por coordinar',
    "punto_id" INTEGER,
    "fecha_encuentro" TIMESTAMP(3),
    "propuesto_por_id" INTEGER,
    "motivo_cancelacion" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "acuerdo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aprobacion_horario" (
    "id" SERIAL NOT NULL,
    "acuerdo_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "aprobacion_horario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "confirmacion_entrega" (
    "id" SERIAL NOT NULL,
    "acuerdo_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "confirmacion_entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calificacion" (
    "id" SERIAL NOT NULL,
    "acuerdo_id" INTEGER NOT NULL,
    "autor_id" INTEGER NOT NULL,
    "destinatario_id" INTEGER NOT NULL,
    "puntaje" INTEGER NOT NULL,
    "comentario" TEXT NOT NULL DEFAULT '',
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "calificacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reporte" (
    "id" SERIAL NOT NULL,
    "autor_id" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "objetivo_aviso_id" INTEGER,
    "objetivo_usuario_id" INTEGER,
    "motivo" TEXT NOT NULL,
    "detalle" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Pendiente',
    "resolucion" TEXT,
    "accion" TEXT,
    "resuelto_por_id" INTEGER,
    "resuelto_en" TIMESTAMP(3),
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reporte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuario_correo_key" ON "usuario"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "categoria_nombre_key" ON "categoria"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "condicion_nombre_key" ON "condicion"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "punto_encuentro_nombre_key" ON "punto_encuentro"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "favorito_usuario_id_aviso_id_key" ON "favorito"("usuario_id", "aviso_id");

-- CreateIndex
CREATE UNIQUE INDEX "acuerdo_oferta_id_key" ON "acuerdo"("oferta_id");

-- CreateIndex
CREATE UNIQUE INDEX "aprobacion_horario_acuerdo_id_usuario_id_key" ON "aprobacion_horario"("acuerdo_id", "usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "confirmacion_entrega_acuerdo_id_usuario_id_key" ON "confirmacion_entrega"("acuerdo_id", "usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "calificacion_acuerdo_id_autor_id_key" ON "calificacion"("acuerdo_id", "autor_id");

-- AddForeignKey
ALTER TABLE "aviso" ADD CONSTRAINT "aviso_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aviso" ADD CONSTRAINT "aviso_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aviso" ADD CONSTRAINT "aviso_condicion_id_fkey" FOREIGN KEY ("condicion_id") REFERENCES "condicion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fotografia" ADD CONSTRAINT "fotografia_aviso_id_fkey" FOREIGN KEY ("aviso_id") REFERENCES "aviso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorito" ADD CONSTRAINT "favorito_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorito" ADD CONSTRAINT "favorito_aviso_id_fkey" FOREIGN KEY ("aviso_id") REFERENCES "aviso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_aviso_id_fkey" FOREIGN KEY ("aviso_id") REFERENCES "aviso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_comprador_id_fkey" FOREIGN KEY ("comprador_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta" ADD CONSTRAINT "oferta_turno_id_fkey" FOREIGN KEY ("turno_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimiento_oferta" ADD CONSTRAINT "movimiento_oferta_oferta_id_fkey" FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimiento_oferta" ADD CONSTRAINT "movimiento_oferta_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acuerdo" ADD CONSTRAINT "acuerdo_oferta_id_fkey" FOREIGN KEY ("oferta_id") REFERENCES "oferta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acuerdo" ADD CONSTRAINT "acuerdo_aviso_id_fkey" FOREIGN KEY ("aviso_id") REFERENCES "aviso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acuerdo" ADD CONSTRAINT "acuerdo_comprador_id_fkey" FOREIGN KEY ("comprador_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acuerdo" ADD CONSTRAINT "acuerdo_vendedor_id_fkey" FOREIGN KEY ("vendedor_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acuerdo" ADD CONSTRAINT "acuerdo_punto_id_fkey" FOREIGN KEY ("punto_id") REFERENCES "punto_encuentro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acuerdo" ADD CONSTRAINT "acuerdo_propuesto_por_id_fkey" FOREIGN KEY ("propuesto_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aprobacion_horario" ADD CONSTRAINT "aprobacion_horario_acuerdo_id_fkey" FOREIGN KEY ("acuerdo_id") REFERENCES "acuerdo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aprobacion_horario" ADD CONSTRAINT "aprobacion_horario_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacion_entrega" ADD CONSTRAINT "confirmacion_entrega_acuerdo_id_fkey" FOREIGN KEY ("acuerdo_id") REFERENCES "acuerdo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacion_entrega" ADD CONSTRAINT "confirmacion_entrega_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calificacion" ADD CONSTRAINT "calificacion_acuerdo_id_fkey" FOREIGN KEY ("acuerdo_id") REFERENCES "acuerdo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calificacion" ADD CONSTRAINT "calificacion_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calificacion" ADD CONSTRAINT "calificacion_destinatario_id_fkey" FOREIGN KEY ("destinatario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte" ADD CONSTRAINT "reporte_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte" ADD CONSTRAINT "reporte_resuelto_por_id_fkey" FOREIGN KEY ("resuelto_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte" ADD CONSTRAINT "reporte_objetivo_aviso_id_fkey" FOREIGN KEY ("objetivo_aviso_id") REFERENCES "aviso"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reporte" ADD CONSTRAINT "reporte_objetivo_usuario_id_fkey" FOREIGN KEY ("objetivo_usuario_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
