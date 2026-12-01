import { prisma } from '../database.js'
import { RepositoryBase } from './RepositoryBase.js'

const incluirDetalleOferta = {
  aviso: {
    include: {
      categoria: true,
      condicion: true,
      fotos: { orderBy: { orden: 'asc' } },
      usuario: {
        select: {
          correo: true,
          nombres: true,
          apellidos: true
        }
      }
    }
  },
  comprador: true,
  vendedor: true,
  turnoDe: true,
  movimientos: { orderBy: { fecha: 'asc' } }
}

class OfertaRepository extends RepositoryBase {
  constructor() {
    super(prisma.oferta)
  }

  listarRecibidas(vendedorId) {
    return this.findAll({
      where: { vendedorId },
      orderBy: { creadoEn: 'desc' },
      include: incluirDetalleOferta
    })
  }

  listarEnviadas(compradorId) {
    return this.findAll({
      where: { compradorId },
      orderBy: { creadoEn: 'desc' },
      include: incluirDetalleOferta
    })
  }

  buscarConAviso(id) {
    return this.findOne(id, { include: { aviso: true } })
  }

  buscarActiva(avisoId, compradorId) {
    return this.modelo.findFirst({
      where: { avisoId, compradorId, estado: 'Pendiente' }
    })
  }

  crearConMovimiento(datosOferta, textoMovimiento) {
    return this.create({
      ...datosOferta,
      movimientos: {
        create: {
          autorId: datosOferta.compradorId,
          texto: textoMovimiento,
          monto: datosOferta.monto
        }
      }
    })
  }

  registrarRespuesta(id, datosActualizados, movimiento) {
    return this.update(id, {
      ...datosActualizados,
      movimientos: { create: movimiento }
    })
  }

  aceptarTransaccion(oferta, autorId) {
    return prisma.$transaction(async (tx) => {
      await tx.oferta.update({
        where: { id: oferta.id },
        data: {
          estado: 'Aceptada',
          movimientos: {
            create: {
              autorId,
              texto: 'Propuesta aceptada',
              monto: oferta.monto
            }
          }
        }
      })

      const acuerdo = await tx.acuerdo.create({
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

      await tx.oferta.updateMany({
        where: {
          avisoId: oferta.avisoId,
          id: { not: oferta.id },
          estado: 'Pendiente'
        },
        data: { estado: 'Cerrada' }
      })

      return acuerdo
    })
  }
}

export const ofertaRepository = new OfertaRepository()
