import { prisma } from '../database.js'

// Consultas de lectura y validación sobre las tablas de catálogo
export const catalogoCuentaRepository = {
  carreraExiste(nombre) {
    return prisma.carrera.findUnique({ where: { nombre } })
  },

  buscarPunto(nombre) {
    return prisma.puntoEncuentro.findUnique({ where: { nombre } })
  },

  listarCategorias() {
    return prisma.categoria.findMany({ orderBy: { id: 'asc' } })
  },

  listarCondiciones() {
    return prisma.condicion.findMany({ orderBy: { id: 'asc' } })
  },

  listarPuntos() {
    return prisma.puntoEncuentro.findMany({ orderBy: { id: 'asc' } })
  },

  listarCarreras() {
    return prisma.carrera.findMany({ orderBy: { nombre: 'asc' } })
  }
}
