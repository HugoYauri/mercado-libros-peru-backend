import { usuarioRepository } from '../repositories/UsuarioRepository.js'
import { acuerdoRepository } from '../repositories/AcuerdoRepository.js'
import { perfilPublico } from '../perfil.js'

// GET /api/vendedores/:correo
export async function obtenerPerfilVendedor(req, res) {
  const correo = String(req.params.correo || '').trim().toLowerCase()
  if (!correo) {
    return res.status(400).json({ msg: 'Correo inválido' })
  }

  const usuario = await usuarioRepository.findByCorreo(correo)
  if (!usuario || usuario.bloqueado) {
    return res.status(404).json({ msg: 'Perfil no disponible' })
  }

  const acuerdosCerrados = await acuerdoRepository.contarCerradosPorUsuario(usuario.id)

  res.json({
    msg: '',
    vendedor: perfilPublico(usuario),
    acuerdosCerrados
  })
}
