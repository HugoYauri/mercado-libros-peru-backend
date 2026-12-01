import { Router } from 'express'
<<<<<<< HEAD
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
=======
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma } from '../prisma.js'
import { verificarToken } from '../middlewares/auth.js'

export const authRouter = Router()

// Registro
authRouter.post('/registro', async (req, res) => {
  const { correo, clave, nombres, apellidos, carrera, ciclo } = req.body

  if (!correo || !clave || !nombres || !apellidos || !carrera || !ciclo) {
    return res.status(400).json({ msg: 'Completa todos los datos requeridos' })
  }

  const normalizado = correo.trim().toLowerCase()
  if (!/^[^\s@]+@aloe\.ulima\.edu\.pe$/.test(normalizado)) {
    return res.status(400).json({ msg: 'Usa tu correo institucional @aloe.ulima.edu.pe.' })
  }

  if (clave.length < 8 || !/[A-Z]/.test(clave) || !/[0-9]/.test(clave)) {
    return res.status(400).json({ msg: 'La contraseña requiere 8 caracteres, una mayúscula y un número.' })
  }

  const existente = await prisma.usuario.findUnique({ where: { correo: normalizado } })
  if (existente) {
    return res.status(400).json({ msg: 'Ya existe una cuenta con ese correo.' })
  }

  const claveHash = await bcrypt.hash(clave, 10)
  const nuevo = await prisma.usuario.create({
    data: {
      correo: normalizado,
      claveHash,
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      carrera,
      ciclo,
      rol: 'usuario'
    }
  })

  res.status(201).json({ msg: '', id: nuevo.id })
})

// Login
authRouter.post('/ingresar', async (req, res) => {
  const { correo, clave } = req.body
  if (!correo || !clave) {
    return res.status(400).json({ msg: 'Ingresa correo y contraseña' })
  }

  const normalizado = correo.trim().toLowerCase()
  const usuario = await prisma.usuario.findUnique({ where: { correo: normalizado } })
  if (!usuario) {
    return res.status(401).json({ msg: 'Correo o contraseña incorrectos.' })
  }

  if (usuario.bloqueado) {
    return res.status(403).json({ msg: 'Esta cuenta está bloqueada. Contacta a la administración.' })
  }

  const match = await bcrypt.compare(clave, usuario.claveHash)
  if (!match) {
    return res.status(401).json({ msg: 'Correo o contraseña incorrectos.' })
  }

  const token = jwt.sign(
    { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
    process.env.JWT_SECRET || 'clave_secreta_super_segura_ulima_2026',
    { expiresIn: '8h' }
  )

  const { claveHash: _, ...perfil } = usuario
  res.json({
    msg: '',
    token,
    usuario: perfil
  })
})

// Perfil de la cuenta activa
authRouter.get('/perfil', verificarToken, async (req, res) => {
  const { claveHash: _, ...perfil } = req.usuario
  res.json({ msg: '', usuario: perfil })
})

// Actualizar perfil
authRouter.put('/perfil', verificarToken, async (req, res) => {
  const { nombres, apellidos, telefono, carrera, ciclo } = req.body
  if (!nombres || !apellidos) {
    return res.status(400).json({ msg: 'Nombres y apellidos son obligatorios' })
  }

  if (telefono && !/^\d{9}$/.test(telefono)) {
    return res.status(400).json({ msg: 'El teléfono debe contener 9 dígitos.' })
  }

  const actualizado = await prisma.usuario.update({
    where: { id: req.usuario.id },
    data: {
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      telefono: telefono ?? '',
      carrera: carrera ?? req.usuario.carrera,
      ciclo: ciclo ?? req.usuario.ciclo
    }
  })

  const { claveHash: _, ...perfil } = actualizado
  res.json({ msg: '', usuario: perfil })
})

// Cambiar clave
authRouter.put('/clave', verificarToken, async (req, res) => {
  const { actual, nueva } = req.body
  if (!actual || !nueva) {
    return res.status(400).json({ msg: 'Ingresa contraseña actual y nueva' })
  }

  const match = await bcrypt.compare(actual, req.usuario.claveHash)
  if (!match) {
    return res.status(400).json({ msg: 'La contraseña actual no coincide.' })
  }

  if (nueva.length < 8 || !/[A-Z]/.test(nueva) || !/[0-9]/.test(nueva)) {
    return res.status(400).json({ msg: 'La nueva contraseña requiere 8 caracteres, una mayúscula y un número.' })
  }

  const claveHash = await bcrypt.hash(nueva, 10)
  await prisma.usuario.update({
    where: { id: req.usuario.id },
    data: { claveHash }
  })

  res.json({ msg: 'Contraseña actualizada correctamente' })
})
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
