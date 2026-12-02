import bcrypt from 'bcrypt'
import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { usuarioRepository } from '../repositories/UsuarioRepository.js'
import { tokenRecuperacionRepository } from '../repositories/TokenRecuperacionRepository.js'
import { catalogoCuentaRepository } from '../repositories/CatalogoCuentaRepository.js'
import { DURACION_TOKEN, secretoJwt } from '../config/jwt.js'
import { segundosDeEspera, registrarFallo, limpiarIntentos } from '../seguridad/intentosLogin.js'
import {
  texto,
  normalizarCorreo,
  correoValido,
  nombreValido,
  claveValida,
  cicloValido,
  telefonoValido,
  MENSAJE_CLAVE
} from '../validaciones/cuenta.js'

// HU1 — Cuenta y acceso.
// El controlador valida la petición, aplica la regla de negocio y responde
// con el código HTTP correcto. Los datos se leen y guardan mediante repositorios.

const RONDAS_BCRYPT = 10
const MINUTOS_RECUPERACION = 15
const MENSAJE_BLOQUEADA = 'Esta cuenta está bloqueada. Contacta a la administración.'

// Datos de la cuenta que se envían al dueño de la cuenta. Nunca incluye la clave.
export function perfilCuenta(usuario) {
  return {
    id: usuario.id,
    correo: usuario.correo,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    carrera: usuario.carrera,
    ciclo: usuario.ciclo,
    telefono: usuario.telefono,
    rol: usuario.rol,
    bloqueado: usuario.bloqueado,
    puntoPreferido: usuario.puntoPreferido?.nombre ?? '',
    creadoEn: usuario.creadoEn
  }
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// POST /api/auth/registro
export async function registrar(req, res) {
  const correo = normalizarCorreo(req.body?.correo)
  const nombres = texto(req.body?.nombres)
  const apellidos = texto(req.body?.apellidos)
  const carrera = texto(req.body?.carrera)
  const ciclo = cicloValido(req.body?.ciclo)
  const clave = req.body?.clave

  if (!correo || !clave || !nombres || !apellidos || !carrera || !ciclo) {
    return res.status(400).json({ msg: 'Completa todos los datos requeridos.' })
  }
  if (!correoValido(correo)) {
    return res.status(400).json({ msg: 'Usa tu correo institucional @aloe.ulima.edu.pe.' })
  }
  if (!nombreValido(nombres) || !nombreValido(apellidos)) {
    return res.status(400).json({ msg: 'Nombres y apellidos deben tener entre 2 y 60 letras.' })
  }
  if (!claveValida(clave)) {
    return res.status(400).json({ msg: MENSAJE_CLAVE })
  }
  if (!(await catalogoCuentaRepository.carreraExiste(carrera))) {
    return res.status(400).json({ msg: 'Selecciona una carrera válida.' })
  }
  if (await usuarioRepository.findByCorreo(correo)) {
    return res.status(409).json({ msg: 'Ya existe una cuenta con ese correo.' })
  }

  try {
    // El rol siempre es "usuario": aunque el cliente envíe rol, se ignora.
    const nuevo = await usuarioRepository.create({
      correo,
      claveHash: await bcrypt.hash(clave, RONDAS_BCRYPT),
      nombres,
      apellidos,
      carrera,
      ciclo
    })
    return res.status(201).json({ msg: 'Cuenta creada.', id: nuevo.id })
  } catch (error) {
    // P2002: dos registros simultáneos con el mismo correo (restricción UNIQUE).
    if (error.code === 'P2002') {
      return res.status(409).json({ msg: 'Ya existe una cuenta con ese correo.' })
    }
    throw error
  }
}

// POST /api/auth/ingresar
export async function ingresar(req, res) {
  const correo = normalizarCorreo(req.body?.correo)
  const clave = req.body?.clave
  if (!correo || typeof clave !== 'string' || !clave) {
    return res.status(400).json({ msg: 'Ingresa correo y contraseña.' })
  }

  // 429 Too Many Requests: demasiados intentos fallidos seguidos con este correo.
  const espera = segundosDeEspera(correo)
  if (espera > 0) {
    return res.status(429).json({
      msg: `Demasiados intentos fallidos. Espera un minuto (${espera} s) e inténtalo de nuevo.`
    })
  }

  const usuario = await usuarioRepository.findByCorreo(correo)
  // Mismo mensaje si el correo no existe o la clave falla: no revela qué cuentas existen.
  const coincide = usuario ? await bcrypt.compare(clave, usuario.claveHash) : false
  if (!coincide) {
    registrarFallo(correo)
    return res.status(401).json({ msg: 'Correo o contraseña incorrectos.' })
  }
  limpiarIntentos(correo)
  // El bloqueo se informa solo a quien ya demostró conocer la contraseña.
  if (usuario.bloqueado) {
    return res.status(403).json({ msg: MENSAJE_BLOQUEADA, codigo: 'CUENTA_BLOQUEADA' })
  }

  const token = jwt.sign(
    { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
    secretoJwt(),
    { expiresIn: DURACION_TOKEN }
  )
  return res.json({ msg: '', token, usuario: perfilCuenta(usuario) })
}

// GET /api/auth/perfil  (requiere token)
export async function obtenerPerfil(req, res) {
  return res.json({ msg: '', usuario: perfilCuenta(req.usuario) })
}

// PUT /api/auth/perfil  (requiere token)
export async function actualizarPerfil(req, res) {
  const nombres = texto(req.body?.nombres)
  const apellidos = texto(req.body?.apellidos)
  const telefono = texto(req.body?.telefono)

  if (!nombres || !apellidos) {
    return res.status(400).json({ msg: 'Nombres y apellidos son obligatorios.' })
  }
  if (!nombreValido(nombres) || !nombreValido(apellidos)) {
    return res.status(400).json({ msg: 'Nombres y apellidos deben tener entre 2 y 60 letras.' })
  }
  if (!telefonoValido(telefono)) {
    return res.status(400).json({ msg: 'El teléfono debe tener 9 dígitos y empezar con 9.' })
  }

  const datos = { nombres, apellidos, telefono }

  if (req.body?.carrera !== undefined) {
    const carrera = texto(req.body.carrera)
    if (!(await catalogoCuentaRepository.carreraExiste(carrera))) {
      return res.status(400).json({ msg: 'Selecciona una carrera válida.' })
    }
    datos.carrera = carrera
  }

  if (req.body?.ciclo !== undefined) {
    const ciclo = cicloValido(req.body.ciclo)
    if (!ciclo) {
      return res.status(400).json({ msg: 'El ciclo debe estar entre 1 y 12.' })
    }
    datos.ciclo = ciclo
  }

  // Punto de encuentro preferido: se envía el nombre; "" lo quita.
  if (req.body?.puntoPreferido !== undefined) {
    const nombrePunto = texto(req.body.puntoPreferido)
    if (!nombrePunto) {
      datos.puntoPreferidoId = null
    } else {
      const punto = await catalogoCuentaRepository.buscarPunto(nombrePunto)
      if (!punto) {
        return res.status(400).json({ msg: 'El punto de encuentro no existe.' })
      }
      datos.puntoPreferidoId = punto.id
    }
  }

  const actualizado = await usuarioRepository.actualizarPerfil(req.usuario.id, datos)
  return res.json({ msg: 'Datos guardados.', usuario: perfilCuenta(actualizado) })
}

// PUT /api/auth/clave  (requiere token)
export async function cambiarClave(req, res) {
  const { actual, nueva } = req.body ?? {}
  if (typeof actual !== 'string' || typeof nueva !== 'string' || !actual || !nueva) {
    return res.status(400).json({ msg: 'Ingresa la contraseña actual y la nueva.' })
  }
  if (!(await bcrypt.compare(actual, req.usuario.claveHash))) {
    return res.status(400).json({ msg: 'La contraseña actual no coincide.' })
  }
  if (!claveValida(nueva)) {
    return res.status(400).json({ msg: MENSAJE_CLAVE })
  }
  if (actual === nueva) {
    return res.status(400).json({ msg: 'La nueva contraseña debe ser distinta a la actual.' })
  }

  await usuarioRepository.actualizarClave(req.usuario.id, await bcrypt.hash(nueva, RONDAS_BCRYPT))
  return res.json({ msg: 'Contraseña actualizada correctamente.' })
}

// POST /api/auth/recuperaciones
// Genera un enlace de recuperación de un solo uso que vence en 15 minutos.
// El proyecto no envía correos (fuera de alcance), así que:
//  - con RECUPERACION_DEMO="true" el token se devuelve para mostrarlo en pantalla;
//  - si no, solo se registra en el log del servidor, simulando el correo.
export async function solicitarRecuperacion(req, res) {
  const correo = normalizarCorreo(req.body?.correo)
  if (!correoValido(correo)) {
    return res.status(400).json({ msg: 'Usa tu correo institucional @aloe.ulima.edu.pe.' })
  }

  // Respuesta igual exista o no la cuenta, para no revelar qué correos están registrados.
  const respuesta = {
    msg: 'Si el correo está registrado, se generó un enlace de recuperación.',
    minutos: MINUTOS_RECUPERACION
  }

  const usuario = await usuarioRepository.findByCorreo(correo)
  if (usuario && !usuario.bloqueado) {
    const token = crypto.randomBytes(32).toString('hex')
    const expiraEn = new Date(Date.now() + MINUTOS_RECUPERACION * 60 * 1000)
    await tokenRecuperacionRepository.crearParaUsuario(usuario.id, hashToken(token), expiraEn)

    if (process.env.RECUPERACION_DEMO === 'true') {
      respuesta.tokenDemo = token
    } else {
      console.log(`[recuperación] Enlace para ${correo}: /recuperar-contrasena?token=${token}`)
    }
  }

  return res.json(respuesta)
}

// Busca el token y devuelve { registro } o { estado, msg } si no sirve.
async function revisarToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return { estado: 404, msg: 'El enlace de recuperación no es válido.' }
  }
  const registro = await tokenRecuperacionRepository.findByHash(hashToken(token))
  if (!registro) {
    return { estado: 404, msg: 'El enlace de recuperación no es válido.' }
  }
  if (registro.usadoEn) {
    return { estado: 410, msg: 'Este enlace ya fue usado. Solicita uno nuevo.' }
  }
  if (registro.expiraEn < new Date()) {
    return { estado: 410, msg: 'El enlace venció. Solicita uno nuevo.' }
  }
  if (registro.usuario.bloqueado) {
    return { estado: 403, msg: MENSAJE_BLOQUEADA }
  }
  return { registro }
}

// GET /api/auth/recuperaciones/:token
export async function validarRecuperacion(req, res) {
  const { registro, estado, msg } = await revisarToken(req.params.token)
  if (!registro) return res.status(estado).json({ msg })
  return res.json({ msg: '', valido: true, expiraEn: registro.expiraEn })
}

// PUT /api/auth/recuperaciones/:token
export async function restablecerClave(req, res) {
  const { registro, estado, msg } = await revisarToken(req.params.token)
  if (!registro) return res.status(estado).json({ msg })

  const clave = req.body?.clave
  if (!claveValida(clave)) {
    return res.status(400).json({ msg: MENSAJE_CLAVE })
  }

  const claveHash = await bcrypt.hash(clave, RONDAS_BCRYPT)
  await tokenRecuperacionRepository.consumir(registro.id, registro.usuarioId, claveHash)
  return res.json({ msg: 'Contraseña actualizada. Ya puedes iniciar sesión.' })
}
