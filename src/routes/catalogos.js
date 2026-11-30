import { Router } from 'express'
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
