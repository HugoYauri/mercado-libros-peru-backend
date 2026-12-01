import jwt from 'jsonwebtoken'
import { usuarioRepository } from '../repositories/UsuarioRepository.js'
import { secretoJwt } from '../config/jwt.js'

// Verifica el JWT del header "Authorization: Bearer <token>" y deja en
// req.usuario la cuenta actual (leída de la BD para respetar bloqueos recientes).
export async function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ msg: 'No autorizado: falta token' })
  }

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
}

export function verificarAdmin(req, res, next) {
  if (req.usuario?.rol !== 'administrador') {
    return res.status(403).json({ msg: 'Acceso denegado: se requieren permisos de administrador' })
  }
  next()
}
