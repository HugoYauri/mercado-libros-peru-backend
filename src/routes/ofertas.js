import { Router } from 'express'
<<<<<<< HEAD
import { verificarToken } from '../middlewares/auth.js'
import {
  listarOfertas,
  crearOferta,
  responderOferta
} from '../controllers/ofertasController.js'

export const ofertasRouter = Router()

ofertasRouter.get('/', verificarToken, listarOfertas)
ofertasRouter.post('/', verificarToken, crearOferta)
ofertasRouter.post('/:id/responder', verificarToken, responderOferta)
ofertasRouter.patch('/:id/responder', verificarToken, responderOferta)
=======
import { prisma } from '../prisma.js'
import { verificarToken } from '../middlewares/auth.js'

export const ofertasRouter = Router()

// Listar ofertas recibidas y enviadas (HU4)
ofertasRouter.get('/', verificarToken, async (req, res) => {
  const [recibidas, enviadas] = await Promise.all([
    prisma.oferta.findMany({
      where: { vendedorId: req.usuario.id },
      orderBy: { creadoEn: 'desc' },
      include: {
        aviso: true,
        comprador: true,
        vendedor: true,
        turnoDe: true,
        movimientos: { orderBy: { fecha: 'asc' } }
      }
    }),
    prisma.oferta.findMany({
      where: { compradorId: req.usuario.id },
      orderBy: { creadoEn: 'desc' },
      include: {
        aviso: true,
        comprador: true,
        vendedor: true,
        turnoDe: true,
        movimientos: { orderBy: { fecha: 'asc' } }
      }
    })
  ])

  const mapear = (o) => ({
    id: o.id,
    avisoId: o.avisoId,
    titulo: o.aviso.titulo,
    comprador: o.comprador.correo,
    vendedor: o.vendedor.correo,
    monto: Number(o.monto),
    estado: o.estado,
    turno: o.turnoDe.correo,
    historial: o.movimientos.map(m => ({
      id: m.id,
      autor: m.autorId === o.compradorId ? o.comprador.correo : o.vendedor.correo,
      texto: m.texto,
      monto: m.monto ? Number(m.monto) : null,
      fecha: m.fecha.toISOString()
    }))
  })

  res.json({
    recibidas: recibidas.map(mapear),
    enviadas: enviadas.map(mapear)
  })
})

// Enviar oferta (HU4)
ofertasRouter.post('/', verificarToken, async (req, res) => {
  const { avisoId, valor, mensaje } = req.body
  const idAviso = Number(avisoId)
  const monto = Number(valor)

  const aviso = await prisma.aviso.findUnique({
    where: { id: idAviso },
    include: { usuario: true }
  })

  if (!aviso || aviso.estado !== 'Publicado' || aviso.usuario.bloqueado) {
    return res.status(400).json({ msg: 'Este aviso ya no está disponible para negociar.' })
  }

  if (aviso.usuarioId === req.usuario.id) {
    return res.status(400).json({ msg: 'No puedes ofertar por tu propio aviso.' })
  }

  const min = aviso.aceptaOfertas ? Number(aviso.minimo) : Number(aviso.precio)
  if (monto < min || monto > Number(aviso.precio)) {
    return res.status(400).json({ msg: `El monto debe estar entre S/ ${min} y S/ ${aviso.precio}.` })
  }

  const ofertaActiva = await prisma.oferta.findFirst({
    where: {
      avisoId: idAviso,
      compradorId: req.usuario.id,
      estado: 'Pendiente'
    }
  })

  if (ofertaActiva) {
    return res.status(400).json({ msg: 'Ya tienes una oferta activa para este aviso.' })
  }

  const oferta = await prisma.oferta.create({
    data: {
      avisoId: idAviso,
      compradorId: req.usuario.id,
      vendedorId: aviso.usuarioId,
      monto,
      estado: 'Pendiente',
      turnoId: aviso.usuarioId,
      movimientos: {
        create: {
          autorId: req.usuario.id,
          texto: (mensaje || 'Oferta enviada').trim(),
          monto
        }
      }
    }
  })

  res.status(201).json({ msg: '', id: oferta.id })
})

// Responder oferta: Aceptar, Rechazar, Contraofertar, Retirar (HU4)
ofertasRouter.post('/:id/responder', verificarToken, async (req, res) => {
  const id = Number(req.params.id)
  const { accion, valor, mensaje } = req.body

  const oferta = await prisma.oferta.findUnique({
    where: { id },
    include: { aviso: true }
  })

  if (!oferta) {
    return res.status(404).json({ msg: 'Oferta no encontrada' })
  }

  const esComprador = oferta.compradorId === req.usuario.id
  const esVendedor = oferta.vendedorId === req.usuario.id

  if (!esComprador && !esVendedor) {
    return res.status(403).json({ msg: 'No tienes acceso a esta oferta' })
  }

  if (oferta.estado !== 'Pendiente') {
    return res.status(400).json({ msg: 'Esta negociación ya terminó.' })
  }

  if (accion === 'retirar') {
    if (!esComprador) return res.status(403).json({ msg: 'Solo el comprador puede retirar su oferta.' })
    await prisma.oferta.update({
      where: { id },
      data: {
        estado: 'Retirada',
        movimientos: { create: { autorId: req.usuario.id, texto: 'Oferta retirada' } }
      }
    })
    return res.json({ msg: '' })
  }

  if (oferta.turnoId !== req.usuario.id) {
    return res.status(400).json({ msg: 'Espera la respuesta de la otra persona.' })
  }

  if (accion === 'contraofertar') {
    const nuevoMonto = Number(valor)
    const min = oferta.aviso.aceptaOfertas ? Number(oferta.aviso.minimo) : Number(oferta.aviso.precio)
    if (nuevoMonto < min || nuevoMonto > Number(oferta.aviso.precio)) {
      return res.status(400).json({ msg: `El monto debe estar entre S/ ${min} y S/ ${oferta.aviso.precio}.` })
    }

    const nuevoTurno = esComprador ? oferta.vendedorId : oferta.compradorId
    await prisma.oferta.update({
      where: { id },
      data: {
        monto: nuevoMonto,
        turnoId: nuevoTurno,
        movimientos: {
          create: {
            autorId: req.usuario.id,
            texto: (mensaje || 'Contraoferta enviada').trim(),
            monto: nuevoMonto
          }
        }
      }
    })
    return res.json({ msg: '' })
  }

  if (accion === 'rechazar') {
    await prisma.oferta.update({
      where: { id },
      data: {
        estado: 'Rechazada',
        movimientos: { create: { autorId: req.usuario.id, texto: 'Propuesta rechazada' } }
      }
    })
    return res.json({ msg: '' })
  }

  if (accion === 'aceptar') {
    // Transacción atómica: aceptar oferta, crear acuerdo, reservar aviso y cerrar otras ofertas
    await prisma.$transaction(async (tx) => {
      await tx.oferta.update({
        where: { id },
        data: {
          estado: 'Aceptada',
          movimientos: {
            create: { autorId: req.usuario.id, texto: 'Propuesta aceptada', monto: oferta.monto }
          }
        }
      })

      await tx.acuerdo.create({
        data: {
          ofertaId: oferta.id,
          avisoId: oferta.avisoId,
          compradorId: oferta.compradorId,
          vendedorId: oferta.vendedorId,
          monto: oferta.monto,
          estado: 'Por coordinar'
        }
      })

      await tx.aviso.update({
        where: { id: oferta.avisoId },
        data: { estado: 'Reservado' }
      })

      // Cerrar las demás ofertas pendientes para este aviso
      await tx.oferta.updateMany({
        where: {
          avisoId: oferta.avisoId,
          id: { not: id },
          estado: 'Pendiente'
        },
        data: { estado: 'Cerrada' }
      })
    })

    return res.json({ msg: '' })
  }

  res.status(400).json({ msg: 'Acción no válida' })
})
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
