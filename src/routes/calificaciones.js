import { Router } from 'express'
import { prisma } from '../prisma.js'
import { verificarToken } from '../middlewares/auth.js'

export const calificacionesRouter = Router()

// Mis calificaciones (HU6)
calificacionesRouter.get('/', verificarToken, async (req, res) => {
  const [recibidas, enviadas, acuerdosCerrados] = await Promise.all([
    prisma.calificacion.findMany({
      where: { destinatarioId: req.usuario.id },
      include: { autor: true, acuerdo: { include: { aviso: true } } },
      orderBy: { fecha: 'desc' }
    }),
    prisma.calificacion.findMany({
      where: { autorId: req.usuario.id },
      include: { destinatario: true, acuerdo: { include: { aviso: true } } },
      orderBy: { fecha: 'desc' }
    }),
    prisma.acuerdo.findMany({
      where: {
        estado: 'Cerrado',
        OR: [
          { compradorId: req.usuario.id },
          { vendedorId: req.usuario.id }
        ]
      },
      include: {
        aviso: true,
        comprador: true,
        vendedor: true,
        calificaciones: true
      }
    })
  ])

  // Pendientes de calificar
  const pendientes = acuerdosCerrados.filter(a => {
    return !a.calificaciones.some(c => c.autorId === req.usuario.id)
  }).map(a => ({
    acuerdoId: a.id,
    titulo: a.aviso.titulo,
    contraparte: a.compradorId === req.usuario.id ? a.vendedor.correo : a.comprador.correo,
    monto: Number(a.monto)
  }))

  res.json({
    pendientes,
    recibidas: recibidas.map(c => ({
      id: c.id,
      acuerdoId: c.acuerdoId,
      autor: c.autor.correo,
      puntaje: c.puntaje,
      comentario: c.comentario,
      fecha: c.fecha.toISOString()
    })),
    enviadas: enviadas.map(c => ({
      id: c.id,
      acuerdoId: c.acuerdoId,
      destinatario: c.destinatario.correo,
      puntaje: c.puntaje,
      comentario: c.comentario,
      fecha: c.fecha.toISOString()
    }))
  })
})

// Enviar calificación (HU6)
calificacionesRouter.post('/', verificarToken, async (req, res) => {
  const { acuerdoId, puntaje, comentario } = req.body
  const idAcuerdo = Number(acuerdoId)
  const p = Number(puntaje)

  if (!Number.isInteger(p) || p < 1 || p > 5) {
    return res.status(400).json({ msg: 'Selecciona entre 1 y 5 estrellas.' })
  }

  const acuerdo = await prisma.acuerdo.findUnique({
    where: { id: idAcuerdo },
    include: { calificaciones: true }
  })

  if (!acuerdo || acuerdo.estado !== 'Cerrado') {
    return res.status(400).json({ msg: 'Solo puedes calificar un acuerdo cerrado.' })
  }

  const esComprador = acuerdo.compradorId === req.usuario.id
  const esVendedor = acuerdo.vendedorId === req.usuario.id
  if (!esComprador && !esVendedor) {
    return res.status(403).json({ msg: 'No eres parte de este acuerdo.' })
  }

  const yaCalifico = acuerdo.calificaciones.some(c => c.autorId === req.usuario.id)
  if (yaCalifico) {
    return res.status(400).json({ msg: 'Ya calificaste este acuerdo.' })
  }

  const destinatarioId = esComprador ? acuerdo.vendedorId : acuerdo.compradorId

  await prisma.calificacion.create({
    data: {
      acuerdoId: idAcuerdo,
      autorId: req.usuario.id,
      destinatarioId,
      puntaje: p,
      comentario: (comentario || '').trim()
    }
  })

  res.status(201).json({ msg: '' })
})
