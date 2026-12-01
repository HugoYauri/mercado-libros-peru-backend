import { prisma } from '../database.js'
import { RepositoryBase } from './RepositoryBase.js'

class FavoritoRepository extends RepositoryBase {
  constructor() {
    super(prisma.favorito)
  }

  listarPorUsuario(usuarioId) {
    return this.findAll({
      where: {
        usuarioId,
        aviso: {
          estado: { in: ['Publicado', 'Vendido', 'Reservado'] },
          usuario: { bloqueado: false }
        }
      },
      orderBy: { creadoEn: 'desc' },
      include: {
        aviso: {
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
        }
      }
    })
  }

  buscar(usuarioId, avisoId) {
    return this.modelo.findUnique({
      where: {
        usuarioId_avisoId: { usuarioId, avisoId }
      }
    })
  }

  agregar(usuarioId, avisoId) {
    return this.modelo.upsert({
      where: {
        usuarioId_avisoId: { usuarioId, avisoId }
      },
      update: {},
      create: { usuarioId, avisoId }
    })
  }

  quitar(usuarioId, avisoId) {
    return this.modelo.deleteMany({
      where: { usuarioId, avisoId }
    })
  }
}

export const favoritoRepository = new FavoritoRepository()
