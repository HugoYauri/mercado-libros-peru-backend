import { prisma } from '../prisma.js'
import { RepositoryBase } from './RepositoryBase.js'

// HU1 — Acceso a datos de la tabla "usuario".
// Toda consulta a usuarios de la historia de cuenta pasa por aquí;
// el controlador nunca llama a Prisma directamente.
const conPunto = { include: { puntoPreferido: true } }

class UsuarioRepository extends RepositoryBase {
  constructor() {
    super(prisma.usuario)
  }

  findOne(id) {
    return super.findOne(id, conPunto)
  }

  findByCorreo(correo) {
    return this.modelo.findUnique({ where: { correo }, ...conPunto })
  }

  create(data) {
    return super.create({ ...data, rol: 'usuario' }, conPunto)
  }

  actualizarPerfil(id, data) {
    return super.update(id, data, conPunto)
  }

  actualizarClave(id, claveHash) {
    return super.update(id, { claveHash })
  }
}

export const usuarioRepository = new UsuarioRepository()
