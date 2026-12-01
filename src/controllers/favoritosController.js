import { favoritoRepository } from '../repositories/FavoritoRepository.js'
import { avisoRepository } from '../repositories/AvisoRepository.js'
import { perfilPublico } from '../perfil.js'

function mapearAvisoFavorito(a) {
  return {
    id: a.id,
    owner: a.usuario.correo,
    vendedor: `${a.usuario.nombres} ${a.usuario.apellidos}`,
    vendedorPerfil: perfilPublico(a.usuario),
    title: a.titulo,
    description: a.descripcion,
    category: a.categoria.nombre,
    course: a.curso,
    condition: a.condicion.nombre,
    price: Number(a.precio),
    minimum: Number(a.minimo),
    acceptsOffers: a.aceptaOfertas,
    status: a.estado,
    published: a.publicadoEn ? a.publicadoEn.toLocaleDateString('es-PE') : '',
    fotos: a.fotos.map((f) => f.url),
    imagen: a.fotos[0]?.url || '/imagenes/libro.svg'
  }
}

// GET /api/favoritos
export async function listarFavoritos(req, res) {
  const lista = await favoritoRepository.listarPorUsuario(req.usuario.id)
  const avisos = lista.map((item) => mapearAvisoFavorito(item.aviso))
  res.json({
    ids: avisos.map((a) => a.id),
    avisos
  })
}

// POST /api/favoritos/:avisoId
export async function agregarFavorito(req, res) {
  const avisoId = Number(req.params.avisoId)
  if (!Number.isInteger(avisoId) || avisoId < 1) {
    return res.status(400).json({ msg: 'ID de aviso inválido' })
  }

  const aviso = await avisoRepository.findUnique({
    where: { id: avisoId },
    include: { usuario: true }
  })

  if (!aviso || !['Publicado', 'Vendido', 'Reservado'].includes(aviso.estado) || aviso.usuario.bloqueado) {
    return res.status(404).json({ msg: 'Aviso no disponible' })
  }

  await favoritoRepository.agregar(req.usuario.id, avisoId)
  res.status(201).json({ msg: '', guardado: true })
}

// DELETE /api/favoritos/:avisoId
export async function quitarFavorito(req, res) {
  const avisoId = Number(req.params.avisoId)
  if (!Number.isInteger(avisoId) || avisoId < 1) {
    return res.status(400).json({ msg: 'ID de aviso inválido' })
  }

  await favoritoRepository.quitar(req.usuario.id, avisoId)
  res.json({ msg: '', guardado: false })
}
