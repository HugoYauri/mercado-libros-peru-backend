import { Router } from 'express'
<<<<<<< HEAD
import { verificarToken } from '../middlewares/auth.js'
import { listar, mis, detalle, crear, estado, editar, duplicar } from '../controllers/avisosController.js'
export const avisosRouter = Router()
avisosRouter.get('/', listar)
avisosRouter.get('/mis', verificarToken, mis)
avisosRouter.get('/:id', detalle)
avisosRouter.post('/', verificarToken, crear)
avisosRouter.patch('/:id/estado', verificarToken, estado)
avisosRouter.put('/:id', verificarToken, editar)

avisosRouter.post('/:id/duplicar', verificarToken, duplicar)
=======
import { prisma } from '../prisma.js'
import { verificarToken } from '../middlewares/auth.js'

export const avisosRouter = Router()

// Listar catálogo público (HU3)
avisosRouter.get('/', async (req, res) => {
  const { q, categoria, condicion, minPrecio, maxPrecio, orden, pagina = 1, limite = 6 } = req.query

  const where = {
    estado: 'Publicado',
    usuario: { bloqueado: false }
  }

  if (q) {
    where.OR = [
      { titulo: { contains: String(q), mode: 'insensitive' } },
      { descripcion: { contains: String(q), mode: 'insensitive' } },
      { curso: { contains: String(q), mode: 'insensitive' } }
    ]
  }

  if (categoria) {
    where.categoria = { nombre: String(categoria) }
  }

  if (condicion) {
    where.condicion = { nombre: String(condicion) }
  }

  if (minPrecio || maxPrecio) {
    where.precio = {}
    if (minPrecio) where.precio.gte = Number(minPrecio)
    if (maxPrecio) where.precio.lte = Number(maxPrecio)
  }

  let orderBy = { publicadoEn: 'desc' }
  if (orden === 'precio_asc') orderBy = { precio: 'asc' }
  if (orden === 'precio_desc') orderBy = { precio: 'desc' }

  const skip = (Number(pagina) - 1) * Number(limite)
  const take = Number(limite)

  const [total, avisos] = await Promise.all([
    prisma.aviso.count({ where }),
    prisma.aviso.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        categoria: true,
        condicion: true,
        fotos: { orderBy: { orden: 'asc' } },
        usuario: {
          select: {
            id: true,
            correo: true,
            nombres: true,
            apellidos: true,
            carrera: true,
            ciclo: true
          }
        }
      }
    })
  ])

  res.json({
    total,
    pagina: Number(pagina),
    totalPaginas: Math.ceil(total / take),
    avisos: avisos.map(a => ({
      id: a.id,
      owner: a.usuario.correo,
      vendedor: `${a.usuario.nombres} ${a.usuario.apellidos}`,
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
      fotos: a.fotos.map(f => f.url),
      imagen: a.fotos[0]?.url || '/imagenes/libro.svg'
    }))
  })
})

// Mis publicaciones (HU2)
avisosRouter.get('/mis', verificarToken, async (req, res) => {
  const avisos = await prisma.aviso.findMany({
    where: {
      usuarioId: req.usuario.id,
      estado: { not: 'Eliminado' }
    },
    orderBy: { creadoEn: 'desc' },
    include: {
      categoria: true,
      condicion: true,
      fotos: { orderBy: { orden: 'asc' } }
    }
  })

  res.json(avisos.map(a => ({
    id: a.id,
    owner: req.usuario.correo,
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
    fotos: a.fotos.map(f => f.url),
    imagen: a.fotos[0]?.url || '/imagenes/libro.svg'
  })))
})

// Detalle de un aviso (HU3)
avisosRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  const aviso = await prisma.aviso.findUnique({
    where: { id },
    include: {
      categoria: true,
      condicion: true,
      fotos: { orderBy: { orden: 'asc' } },
      usuario: {
        select: {
          id: true,
          correo: true,
          nombres: true,
          apellidos: true,
          carrera: true,
          ciclo: true,
          bloqueado: true
        }
      }
    }
  })

  if (!aviso || aviso.estado === 'Eliminado' || aviso.usuario.bloqueado) {
    return res.status(404).json({ msg: 'Aviso no encontrado o no disponible' })
  }

  res.json({
    id: aviso.id,
    owner: aviso.usuario.correo,
    vendedor: `${aviso.usuario.nombres} ${aviso.usuario.apellidos}`,
    title: aviso.titulo,
    description: aviso.descripcion,
    category: aviso.categoria.nombre,
    course: aviso.curso,
    condition: aviso.condicion.nombre,
    price: Number(aviso.precio),
    minimum: Number(aviso.minimo),
    acceptsOffers: aviso.aceptaOfertas,
    status: aviso.estado,
    published: aviso.publicadoEn ? aviso.publicadoEn.toLocaleDateString('es-PE') : '',
    fotos: aviso.fotos.map(f => f.url),
    imagen: aviso.fotos[0]?.url || '/imagenes/libro.svg'
  })
})

// Crear aviso (HU2)
avisosRouter.post('/', verificarToken, async (req, res) => {
  const { title, description, category, course, condition, price, minimum, acceptsOffers, status = 'Publicado', fotos = [] } = req.body

  const cat = await prisma.categoria.findUnique({ where: { nombre: category } })
  const cond = await prisma.condicion.findUnique({ where: { nombre: condition } })

  if (!cat || !cond) {
    return res.status(400).json({ msg: 'Categoría o condición no válida' })
  }

  const p = Number(price)
  const min = acceptsOffers ? Number(minimum) : p

  const nuevo = await prisma.aviso.create({
    data: {
      usuarioId: req.usuario.id,
      titulo: title.trim(),
      descripcion: (description || '').trim(),
      categoriaId: cat.id,
      curso: (course || '').trim(),
      condicionId: cond.id,
      precio: p,
      minimo: min,
      aceptaOfertas: Boolean(acceptsOffers),
      estado: status === 'Borrador' ? 'Borrador' : 'Publicado',
      publicadoEn: status === 'Borrador' ? null : new Date(),
      fotos: {
        create: fotos.map((url, index) => ({ url, orden: index }))
      }
    }
  })

  res.status(201).json({ msg: '', id: nuevo.id })
})

// Cambiar estado de publicación (Pausar, Republicar, Eliminar)
avisosRouter.patch('/:id/estado', verificarToken, async (req, res) => {
  const id = Number(req.params.id)
  const { estado } = req.body

  const aviso = await prisma.aviso.findUnique({ where: { id } })
  if (!aviso || aviso.usuarioId !== req.usuario.id) {
    return res.status(403).json({ msg: 'No puedes modificar esta publicación' })
  }

  if (['Reservado', 'Vendido', 'Retirado', 'Eliminado'].includes(aviso.estado)) {
    return res.status(400).json({ msg: 'El estado actual no permite esta acción' })
  }

  const actualizado = await prisma.aviso.update({
    where: { id },
    data: { estado }
  })

  // Si se pausa o elimina, cerrar ofertas pendientes
  if (estado !== 'Publicado') {
    await prisma.oferta.updateMany({
      where: { avisoId: id, estado: 'Pendiente' },
      data: { estado: 'Cerrada' }
    })
  }

  res.json({ msg: '', aviso: actualizado })
})
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
