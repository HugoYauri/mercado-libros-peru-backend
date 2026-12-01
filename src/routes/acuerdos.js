import { Router } from 'express'
<<<<<<< HEAD
import { verificarToken } from '../middlewares/auth.js'
import {
  listarAcuerdos,
  ejecutarAccionAcuerdo
} from '../controllers/acuerdosController.js'

export const acuerdosRouter = Router()

acuerdosRouter.get('/', verificarToken, listarAcuerdos)
acuerdosRouter.post('/:id/accion', verificarToken, ejecutarAccionAcuerdo)
acuerdosRouter.patch('/:id/accion', verificarToken, ejecutarAccionAcuerdo)
=======
import { prisma } from '../prisma.js'
import { verificarToken } from '../middlewares/auth.js'

export const acuerdosRouter = Router()

// Listar mis acuerdos (HU5)
acuerdosRouter.get('/', verificarToken, async (req, res) => {
  const acuerdos = await prisma.acuerdo.findMany({
    where: {
      OR: [
        { compradorId: req.usuario.id },
        { vendedorId: req.usuario.id }
      ]
    },
    orderBy: { creadoEn: 'desc' },
    include: {
      aviso: true,
      comprador: true,
      vendedor: true,
      puntoEncuentro: true,
      aprobaciones: { include: { usuario: true } },
      confirmaciones: { include: { usuario: true } }
    }
  })

  res.json(acuerdos.map(a => ({
    id: a.id,
    ofertaId: a.ofertaId,
    avisoId: a.avisoId,
    titulo: a.aviso.titulo,
    comprador: a.comprador.correo,
    vendedor: a.vendedor.correo,
    monto: Number(a.monto),
    estado: a.estado,
    punto: a.puntoEncuentro?.nombre || '',
    fecha: a.fechaEncuentro ? a.fechaEncuentro.toISOString() : '',
    aprobaciones: a.aprobaciones.map(ap => ap.usuario.correo),
    confirmaciones: a.confirmaciones.map(c => c.usuario.correo),
    motivo: a.motivoCancelacion || ''
  })))
})

// Acciones sobre un acuerdo: coordinar, aprobar, entregar, cancelar (HU5)
acuerdosRouter.post('/:id/accion', verificarToken, async (req, res) => {
  const id = Number(req.params.id)
  const { accion, punto, fecha, motivo } = req.body

  const acuerdo = await prisma.acuerdo.findUnique({
    where: { id },
    include: {
      aprobaciones: true,
      confirmaciones: true
    }
  })

  if (!acuerdo) return res.status(404).json({ msg: 'Acuerdo no encontrado' })

  const esParticipante = acuerdo.compradorId === req.usuario.id || acuerdo.vendedorId === req.usuario.id
  if (!esParticipante) return res.status(403).json({ msg: 'No tienes acceso a este acuerdo' })

  if (['Cancelado', 'Cerrado'].includes(acuerdo.estado)) {
    return res.status(400).json({ msg: 'El acuerdo ya terminó.' })
  }

  if (accion === 'coordinar') {
    if (acuerdo.confirmaciones.length > 0) {
      return res.status(400).json({ msg: 'La entrega ya comenzó; no puedes cambiar el horario.' })
    }

    const puntoDb = await prisma.puntoEncuentro.findUnique({ where: { nombre: punto } })
    if (!puntoDb) return res.status(400).json({ msg: 'Selecciona un punto dentro del campus.' })

    const f = new Date(fecha)
    if (isNaN(f.getTime()) || f.getTime() <= Date.now()) {
      return res.status(400).json({ msg: 'Elige una fecha y hora futuras.' })
    }

    await prisma.$transaction(async (tx) => {
      // Reiniciar aprobaciones y setear la de quien propone
      await tx.aprobacionHorario.deleteMany({ where: { acuerdoId: id } })
      await tx.aprobacionHorario.create({
        data: { acuerdoId: id, usuarioId: req.usuario.id }
      })
      await tx.acuerdo.update({
        where: { id },
        data: {
          puntoId: puntoDb.id,
          fechaEncuentro: f,
          propuestoPorId: req.usuario.id,
          estado: 'Por confirmar horario'
        }
      })
    })

    return res.json({ msg: '' })
  }

  if (accion === 'aprobar') {
    const yaAprobo = acuerdo.aprobaciones.some(a => a.usuarioId === req.usuario.id)
    if (yaAprobo) {
      return res.status(400).json({ msg: 'Ya aprobaste este horario. Falta la otra persona.' })
    }

    await prisma.$transaction(async (tx) => {
      await tx.aprobacionHorario.create({
        data: { acuerdoId: id, usuarioId: req.usuario.id }
      })
      await tx.acuerdo.update({
        where: { id },
        data: { estado: 'Coordinado' }
      })
    })

    return res.json({ msg: '' })
  }

  if (accion === 'entregar') {
    if (acuerdo.aprobaciones.length < 2) {
      return res.status(400).json({ msg: 'Ambas partes deben aprobar el punto y horario.' })
    }

    const yaConfirmo = acuerdo.confirmaciones.some(c => c.usuarioId === req.usuario.id)
    if (yaConfirmo) {
      return res.status(400).json({ msg: 'Ya confirmaste tu parte de la entrega.' })
    }

    await prisma.$transaction(async (tx) => {
      await tx.confirmacionEntrega.create({
        data: { acuerdoId: id, usuarioId: req.usuario.id }
      })

      const totalConfirmaciones = acuerdo.confirmaciones.length + 1
      const nuevoEstado = totalConfirmaciones === 2 ? 'Cerrado' : 'Entrega parcial'

      await tx.acuerdo.update({
        where: { id },
        data: { estado: nuevoEstado }
      })

      if (nuevoEstado === 'Cerrado') {
        await tx.aviso.update({
          where: { id: acuerdo.avisoId },
          data: { estado: 'Vendido' }
        })
      }
    })

    return res.json({ msg: '' })
  }

  if (accion === 'cancelar') {
    if (acuerdo.confirmaciones.length > 0) {
      return res.status(400).json({ msg: 'No puedes cancelar una entrega que una de las partes ya confirmó.' })
    }

    const motivoLimpio = (motivo || '').trim()
    if (motivoLimpio.length < 10 || motivoLimpio.length > 300) {
      return res.status(400).json({ msg: 'Escribe un motivo de entre 10 y 300 caracteres.' })
    }

    await prisma.$transaction(async (tx) => {
      await tx.acuerdo.update({
        where: { id },
        data: {
          estado: 'Cancelado',
          motivoCancelacion: motivoLimpio
        }
      })

      await tx.aviso.update({
        where: { id: acuerdo.avisoId },
        data: { estado: 'Publicado' }
      })
    })

    return res.json({ msg: '' })
  }

  res.status(400).json({ msg: 'Acción no válida' })
})
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
