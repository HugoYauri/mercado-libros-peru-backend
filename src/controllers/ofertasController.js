import { ofertaRepository } from '../repositories/OfertaRepository.js'
import { avisoRepository } from '../repositories/AvisoRepository.js'
import { perfilPublico } from '../perfil.js'

function mapearOferta(o) {
  return {
    id: o.id,
    avisoId: o.avisoId,
    titulo: o.aviso.titulo,
    comprador: o.comprador.correo,
    vendedor: o.vendedor.correo,
    monto: Number(o.monto),
    estado: o.estado,
    turno: o.turnoDe.correo,
    perfiles: [perfilPublico(o.comprador), perfilPublico(o.vendedor)],
    aviso: {
      id: o.aviso.id,
      owner: o.aviso.usuario.correo,
      title: o.aviso.titulo,
      description: o.aviso.descripcion,
      category: o.aviso.categoria.nombre,
      course: o.aviso.curso,
      condition: o.aviso.condicion.nombre,
      price: Number(o.aviso.precio),
      minimum: Number(o.aviso.minimo),
      acceptsOffers: o.aviso.aceptaOfertas,
      status: o.aviso.estado,
      published: o.aviso.publicadoEn ? o.aviso.publicadoEn.toLocaleDateString('es-PE') : '',
      fotos: o.aviso.fotos.map((f) => f.url),
      imagen: o.aviso.fotos[0]?.url || '/imagenes/libro.svg'
    },
    historial: o.movimientos.map((m) => ({
      id: m.id,
      autor: m.autorId === o.compradorId ? o.comprador.correo : o.vendedor.correo,
      texto: m.texto,
      monto: m.monto ? Number(m.monto) : null,
      fecha: m.fecha.toISOString()
    }))
  }
}

// GET /api/ofertas
export async function listarOfertas(req, res) {
  const [recibidas, enviadas] = await Promise.all([
    ofertaRepository.listarRecibidas(req.usuario.id),
    ofertaRepository.listarEnviadas(req.usuario.id)
  ])

  res.json({
    recibidas: recibidas.map(mapearOferta),
    enviadas: enviadas.map(mapearOferta)
  })
}

// POST /api/ofertas
export async function crearOferta(req, res) {
  const { avisoId, valor, mensaje } = req.body ?? {}
  const idAviso = Number(avisoId)
  const monto = Number(valor)

  if (!Number.isInteger(idAviso) || idAviso < 1 || !Number.isFinite(monto) || monto <= 0) {
    return res.status(400).json({ msg: 'Datos de oferta inválidos.' })
  }

  const aviso = await avisoRepository.findUnique({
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

  const ofertaActiva = await ofertaRepository.buscarActiva(idAviso, req.usuario.id)
  if (ofertaActiva) {
    return res.status(400).json({ msg: 'Ya tienes una oferta activa para este aviso.' })
  }

  const oferta = await ofertaRepository.crearConMovimiento(
    {
      avisoId: idAviso,
      compradorId: req.usuario.id,
      vendedorId: aviso.usuarioId,
      monto,
      estado: 'Pendiente',
      turnoId: aviso.usuarioId
    },
    (mensaje || 'Oferta enviada').trim()
  )

  res.status(201).json({ msg: '', id: oferta.id })
}

// POST o PATCH /api/ofertas/:id/responder
export async function responderOferta(req, res) {
  const id = Number(req.params.id)
  const { accion, valor, mensaje } = req.body ?? {}

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ msg: 'ID de oferta inválido' })
  }

  const oferta = await ofertaRepository.buscarConAviso(id)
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
    if (!esComprador) {
      return res.status(403).json({ msg: 'Solo el comprador puede retirar su oferta.' })
    }
    await ofertaRepository.registrarRespuesta(
      id,
      { estado: 'Retirada' },
      { autorId: req.usuario.id, texto: 'Oferta retirada' }
    )
    return res.json({ msg: '' })
  }

  if (oferta.turnoId !== req.usuario.id) {
    return res.status(400).json({ msg: 'Espera la respuesta de la otra persona.' })
  }

  if (accion === 'contraofertar') {
    const nuevoMonto = Number(valor)
    const min = oferta.aviso.aceptaOfertas ? Number(oferta.aviso.minimo) : Number(oferta.aviso.precio)
    if (!Number.isFinite(nuevoMonto) || nuevoMonto < min || nuevoMonto > Number(oferta.aviso.precio)) {
      return res.status(400).json({ msg: `El monto debe estar entre S/ ${min} y S/ ${oferta.aviso.precio}.` })
    }
    if (nuevoMonto === Number(oferta.monto)) {
      return res.status(400).json({ msg: 'La contraoferta debe proponer un monto distinto.' })
    }

    const nuevoTurno = esComprador ? oferta.vendedorId : oferta.compradorId
    await ofertaRepository.registrarRespuesta(
      id,
      { monto: nuevoMonto, turnoId: nuevoTurno },
      {
        autorId: req.usuario.id,
        texto: (mensaje || 'Contraoferta enviada').trim(),
        monto: nuevoMonto
      }
    )
    return res.json({ msg: '' })
  }

  if (accion === 'rechazar') {
    await ofertaRepository.registrarRespuesta(
      id,
      { estado: 'Rechazada' },
      { autorId: req.usuario.id, texto: 'Propuesta rechazada' }
    )
    return res.json({ msg: '' })
  }

  if (accion === 'aceptar') {
    await ofertaRepository.aceptarTransaccion(oferta, req.usuario.id)
    return res.json({ msg: '' })
  }

  res.status(400).json({ msg: 'Acción no válida' })
}
