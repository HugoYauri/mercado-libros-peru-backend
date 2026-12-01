import jwt from 'jsonwebtoken'
<<<<<<< HEAD
import { usuarioRepository } from '../repositories/UsuarioRepository.js'
import { secretoJwt } from '../config/jwt.js'

// Verifica el JWT del header "Authorization: Bearer <token>" y deja en
// req.usuario la cuenta actual (leída de la BD para respetar bloqueos recientes).
=======
import { prisma } from '../prisma.js'

>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
export async function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ msg: 'No autorizado: falta token' })
  }

<<<<<<< HEAD
  let payload
  try {
    payload = jwt.verify(authHeader.split(' ')[1], secretoJwt())
  } catch {
    return res.status(401).json({ msg: 'Tu sesión venció. Vuelve a iniciar sesión.' })
  }

  const usuario = await usuarioRepository.findOne(payload.id)
  if (!usuario) {
    return res.status(401).json({ msg: 'Usuario no encontrado' })
  }
  if (usuario.bloqueado) {
    return res.status(403).json({
      msg: 'Esta cuenta está bloqueada. Contacta a la administración.',
      codigo: 'CUENTA_BLOQUEADA'
    })
  }

  req.usuario = usuario
  next()
=======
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
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
}

export function verificarAdmin(req, res, next) {
  if (req.usuario?.rol !== 'administrador') {
    return res.status(403).json({ msg: 'Acceso denegado: se requieren permisos de administrador' })
  }
  next()
}
