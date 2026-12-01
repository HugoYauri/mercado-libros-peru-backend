import { Router } from 'express'
import { prisma } from '../prisma.js'
import { verificarToken, verificarAdmin } from '../middlewares/auth.js'

export const adminRouter = Router()

adminRouter.use(verificarToken)
adminRouter.use(verificarAdmin)

// Tablero de métricas (HU7)
adminRouter.get('/metricas', async (req, res) => {
  const [
    publicacionesActivas,
    acuerdosCerrados,
    ofertasPendientes,
    reportesPendientes,
    cuentasBloqueadas,
    acuerdosCompletados
  ] = await Promise.all([
    prisma.aviso.count({ where: { estado: 'Publicado' } }),
    prisma.acuerdo.count({ where: { estado: 'Cerrado' } }),
    prisma.oferta.count({ where: { estado: 'Pendiente' } }),
    prisma.reporte.count({ where: { estado: 'Pendiente' } }),
    prisma.usuario.count({ where: { bloqueado: true } }),
    prisma.acuerdo.findMany({ where: { estado: 'Cerrado' }, select: { monto: true } })
  ])

  const totalVentas = acuerdosCompletados.reduce((sum, a) => sum + Number(a.monto), 0)

  res.json({
    publicacionesActivas,
    acuerdosCerrados,
    totalVentas,
    ofertasPendientes,
    reportesPendientes,
    cuentasBloqueadas
  })
})

// Listar usuarios (HU7)
adminRouter.get('/usuarios', async (req, res) => {
  const usuarios = await prisma.usuario.findMany({
    orderBy: { creadoEn: 'desc' },
    select: {
      id: true,
      correo: true,
      nombres: true,
      apellidos: true,
      carrera: true,
      ciclo: true,
      telefono: true,
      rol: true,
      bloqueado: true,
      motivoModeracion: true
    }
  })
  res.json(usuarios)
})

// Bloquear / desbloquear usuario (HU7)
adminRouter.post('/usuarios/:id/bloquear', async (req, res) => {
  const id = Number(req.params.id)
  const { bloqueado, motivo } = req.body

  const usuario = await prisma.usuario.findUnique({ where: { id } })
  if (!usuario || usuario.rol === 'administrador') {
    return res.status(400).json({ msg: 'No se puede modificar esta cuenta.' })
  }

  await prisma.$transaction(async (tx) => {
    await tx.usuario.update({
      where: { id },
      data: {
        bloqueado: Boolean(bloqueado),
        motivoModeracion: motivo ? String(motivo).trim() : null
      }
    })

    if (bloqueado) {
      // Pausar avisos del usuario
      await tx.aviso.updateMany({
        where: { usuarioId: id, estado: { in: ['Publicado', 'Reservado'] } },
        data: { estado: 'Pausado' }
      })
      // Cerrar ofertas pendientes
      await tx.oferta.updateMany({
        where: {
          OR: [{ compradorId: id }, { vendedorId: id }],
          estado: 'Pendiente'
        },
        data: { estado: 'Cerrada' }
      })
    }
  })

  res.json({ msg: '' })
})

// Listar reportes (HU7)
adminRouter.get('/reportes', async (req, res) => {
  const reportes = await prisma.reporte.findMany({
    orderBy: { creadoEn: 'desc' },
    include: {
      autor: true,
      avisoObjetivo: true,
      usuarioObjetivo: true
    }
  })

  res.json(reportes.map(r => ({
    id: r.id,
    tipo: r.tipo,
    objetivo: r.tipo === 'Aviso' ? r.avisoObjetivo?.titulo : r.usuarioObjetivo?.correo,
    autor: r.autor.correo,
    motivo: r.motivo,
    detalle: r.detalle,
    estado: r.estado,
    fecha: r.creadoEn.toISOString(),
    resolucion: r.resolucion || ''
  })))
})

// Resolver reporte (HU7)
adminRouter.post('/reportes/:id/resolver', async (req, res) => {
  const id = Number(req.params.id)
  const { accion, resolucion } = req.body

  if (!resolucion || resolucion.trim().length < 10) {
    return res.status(400).json({ msg: 'Escribe una resolución de al menos 10 caracteres.' })
  }

  const reporte = await prisma.reporte.findUnique({ where: { id } })
  if (!reporte || reporte.estado !== 'Pendiente') {
    return res.status(400).json({ msg: 'El reporte ya fue atendido o no existe.' })
  }

  await prisma.reporte.update({
    where: { id },
    data: {
      estado: accion === 'descartar' ? 'Descartado' : 'Atendido',
      accion,
      resolucion: resolucion.trim(),
      resueltoPorId: req.usuario.id,
      resueltoEn: new Date()
    }
  })

  res.json({ msg: '' })
})
