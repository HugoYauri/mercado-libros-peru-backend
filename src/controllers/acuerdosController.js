import { acuerdoRepository } from '../repositories/AcuerdoRepository.js'
import { catalogoCuentaRepository } from '../repositories/CatalogoCuentaRepository.js'
import { perfilPublico } from '../perfil.js'

function mapearAcuerdo(a) {
  return {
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
    aprobaciones: a.aprobaciones.map((ap) => ap.usuario.correo),
    confirmaciones: a.confirmaciones.map((c) => c.usuario.correo),
    motivo: a.motivoCancelacion || '',
    perfiles: [
      perfilPublico(a.comprador, { conTelefono: true }),
      perfilPublico(a.vendedor, { conTelefono: true })
    ],
    aviso: {
      id: a.aviso.id,
      owner: a.aviso.usuario.correo,
      title: a.aviso.titulo,
      description: a.aviso.descripcion,
      category: a.aviso.categoria.nombre,
      course: a.aviso.curso,
      condition: a.aviso.condicion.nombre,
      price: Number(a.aviso.precio),
      minimum: Number(a.aviso.minimo),
      acceptsOffers: a.aviso.aceptaOfertas,
      status: a.aviso.estado,
      published: a.aviso.publicadoEn ? a.aviso.publicadoEn.toLocaleDateString('es-PE') : '',
      fotos: a.aviso.fotos.map((f) => f.url),
      imagen: a.aviso.fotos[0]?.url || '/imagenes/libro.svg'
    }
  }
}

// GET /api/acuerdos
export async function listarAcuerdos(req, res) {
  const acuerdos = await acuerdoRepository.listarPorUsuario(req.usuario.id)
  res.json(acuerdos.map(mapearAcuerdo))
}

// POST o PATCH /api/acuerdos/:id/accion
export async function ejecutarAccionAcuerdo(req, res) {
  const id = Number(req.params.id)
  const { accion, punto, fecha, motivo } = req.body ?? {}

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ msg: 'ID de acuerdo inválido' })
  }

  const acuerdo = await acuerdoRepository.buscarConParticipacion(id)
  if (!acuerdo) return res.status(404).json({ msg: 'Acuerdo no encontrado' })

  const esParticipante =
    acuerdo.compradorId === req.usuario.id || acuerdo.vendedorId === req.usuario.id
  if (!esParticipante) {
    return res.status(403).json({ msg: 'No tienes acceso a este acuerdo' })
  }

  if (['Cancelado', 'Cerrado'].includes(acuerdo.estado)) {
    return res.status(400).json({ msg: 'El acuerdo ya terminó.' })
  }

  if (accion === 'coordinar') {
    if (acuerdo.confirmaciones.length > 0) {
      return res.status(400).json({ msg: 'La entrega ya comenzó; no puedes cambiar el horario.' })
    }

    const puntoDb = await catalogoCuentaRepository.buscarPunto(String(punto || '').trim())
    if (!puntoDb) {
      return res.status(400).json({ msg: 'Selecciona un punto dentro del campus.' })
    }

    const fechaEncuentro = new Date(fecha)
    if (Number.isNaN(fechaEncuentro.getTime()) || fechaEncuentro.getTime() <= Date.now()) {
      return res.status(400).json({ msg: 'Elige una fecha y hora futuras.' })
    }

    await acuerdoRepository.coordinarHorario(id, puntoDb.id, fechaEncuentro, req.usuario.id)
    return res.json({ msg: '' })
  }

  if (accion === 'aprobar') {
    if (!acuerdo.fechaEncuentro || acuerdo.fechaEncuentro.getTime() <= Date.now()) {
      return res.status(400).json({ msg: 'Primero coordinen un horario futuro.' })
    }

    const yaAprobo = acuerdo.aprobaciones.some((a) => a.usuarioId === req.usuario.id)
    if (yaAprobo) {
      return res.status(400).json({ msg: 'Ya aprobaste este horario. Falta la otra persona.' })
    }

    await acuerdoRepository.aprobarHorario(id, req.usuario.id)
    return res.json({ msg: '' })
  }

  if (accion === 'entregar') {
    if (acuerdo.aprobaciones.length < 2) {
      return res.status(400).json({ msg: 'Ambas partes deben aprobar el punto y horario.' })
    }

    const yaConfirmo = acuerdo.confirmaciones.some((c) => c.usuarioId === req.usuario.id)
    if (yaConfirmo) {
      return res.status(400).json({ msg: 'Ya confirmaste tu parte de la entrega.' })
    }

    await acuerdoRepository.confirmarEntrega(acuerdo, req.usuario.id)
    return res.json({ msg: '' })
  }

  if (accion === 'cancelar') {
    if (acuerdo.confirmaciones.length > 0) {
      return res.status(400).json({
        msg: 'No puedes cancelar una entrega que una de las partes ya confirmó.'
      })
    }

    const motivoLimpio = String(motivo || '').trim()
    if (motivoLimpio.length < 10 || motivoLimpio.length > 300) {
      return res.status(400).json({ msg: 'Escribe un motivo de entre 10 y 300 caracteres.' })
    }

    await acuerdoRepository.cancelarAcuerdo(acuerdo, motivoLimpio)
    return res.json({ msg: '' })
  }

  res.status(400).json({ msg: 'Acción no válida' })
}
