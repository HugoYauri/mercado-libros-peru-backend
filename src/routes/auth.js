import { Router } from 'express'
import { verificarToken } from '../middlewares/auth.js'
import {
  registrar,
  ingresar,
  obtenerPerfil,
  actualizarPerfil,
  cambiarClave,
  solicitarRecuperacion,
  validarRecuperacion,
  restablecerClave
} from '../controllers/authController.js'

// HU1 — Rutas de cuenta y acceso (/api/auth).
// La ruta solo conecta el verbo HTTP + URL con su controlador.
export const authRouter = Router()

// Públicas
authRouter.post('/registro', registrar)
authRouter.post('/ingresar', ingresar)
authRouter.post('/recuperaciones', solicitarRecuperacion)
authRouter.get('/recuperaciones/:token', validarRecuperacion)
authRouter.put('/recuperaciones/:token', restablecerClave)

// Privadas (requieren "Authorization: Bearer <token>")
authRouter.get('/perfil', verificarToken, obtenerPerfil)
authRouter.put('/perfil', verificarToken, actualizarPerfil)
authRouter.put('/clave', verificarToken, cambiarClave)
