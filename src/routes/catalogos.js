import { Router } from 'express'
<<<<<<< HEAD
import { listarCatalogos } from '../controllers/catalogosController.js'

export const catalogosRouter = Router()

catalogosRouter.get('/', listarCatalogos)
=======
import { prisma } from '../prisma.js'

export const catalogosRouter = Router()

catalogosRouter.get('/', async (req, res) => {
  const [categorias, condiciones, puntosEncuentro] = await Promise.all([
    prisma.categoria.findMany({ orderBy: { id: 'asc' } }),
    prisma.condicion.findMany({ orderBy: { id: 'asc' } }),
    prisma.puntoEncuentro.findMany({ orderBy: { id: 'asc' } })
  ])

  res.json({
    categorias: categorias.map(c => c.nombre),
    condiciones: condiciones.map(c => c.nombre),
    puntosEncuentro: puntosEncuentro.map(p => p.nombre)
  })
})
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
