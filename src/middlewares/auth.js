import jwt from 'jsonwebtoken'
import { prisma } from '../prisma.js'

export async function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ msg: 'No autorizado: falta token' })
  }

  const token = authHeader.split(' ')[1]
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'clave_secreta_super_segura_ulima_2026')
    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.id }
    })

    if (!usuario) {
      return res.status(401).json({ msg: 'Usuario no encontrado' })
    }

    if (usuario.bloqueado) {
      return res.status(403).json({ msg: 'Esta cuenta está bloqueada. Contacta a la administración.' })
    }

    req.usuario = usuario
    next()
  } catch (error) {
    return res.status(401).json({ msg: 'Token inválido o expirado' })
  }
}

export function verificarAdmin(req, res, next) {
  if (req.usuario?.rol !== 'administrador') {
    return res.status(403).json({ msg: 'Acceso denegado: se requieren permisos de administrador' })
  }
  next()
}
