import { prisma } from '../database.js'
import { RepositoryBase } from './RepositoryBase.js'

const incluirDetalleAcuerdo = {
  aviso: {
    include: {
      categoria: true,
      condicion: true,
      fotos: { orderBy: { orden: 'asc' } },
      usuario: { select: { correo: true } }
    }
  },
  comprador: true,
  vendedor: true,
  puntoEncuentro: true,
  aprobaciones: { include: { usuario: true } },
  confirmaciones: { include: { usuario: true } }
}

class AcuerdoRepository extends RepositoryBase {
  constructor() {
    super(prisma.acuerdo)
  }

  listarPorUsuario(usuarioId) {
    return this.findAll({
      where: {
        OR: [{ compradorId: usuarioId }, { vendedorId: usuarioId }]
      },
      orderBy: { creadoEn: 'desc' },
      include: incluirDetalleAcuerdo
    })
  }

  buscarConParticipacion(id) {
    return this.findOne(id, {
      include: {
        aprobaciones: true,
        confirmaciones: true
      }
    })
  }

  contarCerradosPorUsuario(usuarioId) {
    return this.modelo.count({
      where: {
        estado: 'Cerrado',
        OR: [{ compradorId: usuarioId }, { vendedorId: usuarioId }]
      }
    })
  }

  coordinarHorario(id, puntoId, fechaEncuentro, usuarioId) {
    return prisma.$transaction(async (tx) => {
      await tx.aprobacionHorario.deleteMany({ where: { acuerdoId: id } })
      await tx.aprobacionHorario.create({
        data: { acuerdoId: id, usuarioId }
      })
      return tx.acuerdo.update({
        where: { id },
        data: {
          puntoId,
          fechaEncuentro,
          propuestoPorId: usuarioId,
          estado: 'Por confirmar horario'
        }
      })
    })
  }

  aprobarHorario(id, usuarioId) {
    return prisma.$transaction(async (tx) => {
      await tx.aprobacionHorario.create({
        data: { acuerdoId: id, usuarioId }
      })
      return tx.acuerdo.update({
        where: { id },
        data: { estado: 'Coordinado' }
      })
    })
  }

  confirmarEntrega(acuerdo, usuarioId) {
    return prisma.$transaction(async (tx) => {
      await tx.confirmacionEntrega.create({
        data: { acuerdoId: acuerdo.id, usuarioId }
      })

      const total = acuerdo.confirmaciones.length + 1
      const nuevoEstado = total === 2 ? 'Cerrado' : 'Entrega parcial'

      await tx.acuerdo.update({
        where: { id: acuerdo.id },
        data: { estado: nuevoEstado }
      })

      if (nuevoEstado === 'Cerrado') {
        await tx.aviso.update({
          where: { id: acuerdo.avisoId },
          data: { estado: 'Vendido' }
        })
      }
    })
  }

  cancelarAcuerdo(acuerdo, motivoLimpio) {
    return prisma.$transaction(async (tx) => {
      await tx.acuerdo.update({
        where: { id: acuerdo.id },
        data: {
          estado: 'Cancelado',
          motivoCancelacion: motivoLimpio
        }
      })

      await tx.aviso.update({
        where: { id: acuerdo.avisoId },
        data: { estado: 'Publicado' }
      })
    })
  }
}

export const acuerdoRepository = new AcuerdoRepository()
