import { prisma } from '../prisma.js'
import { RepositoryBase } from './RepositoryBase.js'

// HU1 — Acceso a datos de la tabla "token_recuperacion".
class TokenRecuperacionRepository extends RepositoryBase {
  constructor() {
    super(prisma.tokenRecuperacion)
  }

  // Crea un token nuevo e invalida los anteriores que sigan pendientes,
  // así solo el último enlace solicitado funciona.
  crearParaUsuario(usuarioId, tokenHash, expiraEn) {
    return prisma.$transaction([
      this.modelo.updateMany({
        where: { usuarioId, usadoEn: null },
        data: { usadoEn: new Date() }
      }),
      this.modelo.create({ data: { usuarioId, tokenHash, expiraEn } })
    ])
  }

  findByHash(tokenHash) {
    return this.modelo.findUnique({ where: { tokenHash }, include: { usuario: true } })
  }

  // Cambia la clave y marca el token como usado en una sola transacción:
  // o pasan las dos cosas, o no pasa ninguna.
  consumir(tokenId, usuarioId, claveHash) {
    return prisma.$transaction([
      prisma.usuario.update({ where: { id: usuarioId }, data: { claveHash } }),
      this.modelo.update({ where: { id: tokenId }, data: { usadoEn: new Date() } })
    ])
  }
}

export const tokenRecuperacionRepository = new TokenRecuperacionRepository()
