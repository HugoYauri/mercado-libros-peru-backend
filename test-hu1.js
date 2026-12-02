// Prueba de integración de la HU1 (Cuenta y acceso) contra la API real.
// Requisitos: BD migrada y con seed, API corriendo (npm start) y
// RECUPERACION_DEMO="true" en el .env.
// Uso: node test-hu1.js
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const API_URL = process.env.API_URL || `http://localhost:${process.env.PORT || 3000}`
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
})

let fallos = 0
function revisar(condicion, descripcion) {
  console.log(`  ${condicion ? '✔' : '✘'} ${descripcion}`)
  if (!condicion) fallos++
}

async function req(endpoint, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  })
  return { status: res.status, data: await res.json().catch(() => null) }
}

async function main() {
  const correo = `prueba.hu1.${Date.now()}@aloe.ulima.edu.pe`
  const base = {
    correo,
    clave: 'Prueba2026',
    nombres: 'Ana Lucía',
    apellidos: 'Pérez Gómez',
    carrera: 'Ingeniería de Sistemas',
    ciclo: '6'
  }

  console.log('▶ Registro')
  let r = await req('/api/auth/registro', 'POST', { ...base, correo: 'ana@gmail.com' })
  revisar(r.status === 400, 'rechaza correo no institucional (400)')
  r = await req('/api/auth/registro', 'POST', { ...base, clave: 'corta' })
  revisar(r.status === 400, 'rechaza contraseña débil (400)')
  r = await req('/api/auth/registro', 'POST', { ...base, carrera: 'Astronomía' })
  revisar(r.status === 400, 'rechaza carrera que no está en el catálogo (400)')
  r = await req('/api/auth/registro', 'POST', { ...base, ciclo: '15' })
  revisar(r.status === 400, 'rechaza ciclo fuera de 1-12 (400)')
  r = await req('/api/auth/registro', 'POST', { ...base, nombres: 12345 })
  revisar(r.status === 400, 'rechaza tipos inválidos sin caerse (400)')
  r = await req('/api/auth/registro', 'POST', { ...base, rol: 'administrador' })
  revisar(r.status === 201, 'crea la cuenta (201)')
  r = await req('/api/auth/registro', 'POST', base)
  revisar(r.status === 409, 'no permite correo duplicado (409)')

  console.log('▶ Inicio de sesión')
  r = await req('/api/auth/ingresar', 'POST', { correo, clave: 'Incorrecta1' })
  revisar(r.status === 401, 'clave incorrecta (401)')
  r = await req('/api/auth/ingresar', 'POST', { correo: 'nadie@aloe.ulima.edu.pe', clave: 'Prueba2026' })
  revisar(r.status === 401, 'correo inexistente da el mismo 401')
  r = await req('/api/auth/ingresar', 'POST', { correo: correo.toUpperCase(), clave: base.clave })
  revisar(r.status === 200 && !!r.data.token, 'ingresa (ignora mayúsculas en el correo) y recibe JWT')
  revisar(r.data.usuario.rol === 'usuario', 'el registro no permite escalar a administrador')
  revisar(r.data.usuario.claveHash === undefined, 'la respuesta no expone la clave')
  let token = r.data.token

  console.log('▶ Perfil')
  r = await req('/api/auth/perfil')
  revisar(r.status === 401, 'sin token no se puede ver el perfil (401)')
  r = await req('/api/auth/perfil', 'GET', null, 'token-falso')
  revisar(r.status === 401, 'token inválido (401)')
  r = await req('/api/auth/perfil', 'GET', null, token)
  revisar(r.status === 200 && r.data.usuario.correo === correo, 'GET /perfil devuelve la cuenta')

  const perfil = { nombres: 'Ana Lucía', apellidos: 'Pérez Gómez' }
  r = await req('/api/auth/perfil', 'PUT', { ...perfil, telefono: '12345' }, token)
  revisar(r.status === 400, 'rechaza teléfono inválido (400)')
  r = await req('/api/auth/perfil', 'PUT', { ...perfil, puntoPreferido: 'Luna' }, token)
  revisar(r.status === 400, 'rechaza punto de encuentro inexistente (400)')
  r = await req(
    '/api/auth/perfil',
    'PUT',
    { ...perfil, telefono: '987111222', ciclo: '7', puntoPreferido: 'Cafetería central' },
    token
  )
  revisar(
    r.status === 200 &&
      r.data.usuario.telefono === '987111222' &&
      r.data.usuario.ciclo === '7' &&
      r.data.usuario.puntoPreferido === 'Cafetería central',
    'guarda teléfono, ciclo y punto preferido'
  )
  r = await req('/api/auth/perfil', 'GET', null, token)
  revisar(r.data.usuario.puntoPreferido === 'Cafetería central', 'el punto preferido persiste en la BD')
  r = await req('/api/auth/perfil', 'PUT', { ...perfil, puntoPreferido: '' }, token)
  revisar(r.data.usuario.puntoPreferido === '', 'se puede quitar el punto preferido')

  console.log('▶ Cambio de contraseña')
  r = await req('/api/auth/clave', 'PUT', { actual: 'Otra2026x', nueva: 'Nueva2026' }, token)
  revisar(r.status === 400, 'rechaza si la actual no coincide (400)')
  r = await req('/api/auth/clave', 'PUT', { actual: base.clave, nueva: base.clave }, token)
  revisar(r.status === 400, 'rechaza si la nueva es igual a la actual (400)')
  r = await req('/api/auth/clave', 'PUT', { actual: base.clave, nueva: 'Nueva2026' }, token)
  revisar(r.status === 200, 'cambia la contraseña (200)')
  r = await req('/api/auth/ingresar', 'POST', { correo, clave: 'Nueva2026' })
  revisar(r.status === 200, 'ingresa con la nueva contraseña')

  console.log('▶ Recuperación de contraseña')
  r = await req('/api/auth/recuperaciones', 'POST', { correo: 'nadie@aloe.ulima.edu.pe' })
  revisar(r.status === 200 && !r.data.tokenDemo, 'correo inexistente: respuesta genérica sin token')
  r = await req('/api/auth/recuperaciones', 'POST', { correo })
  revisar(r.status === 200 && /^[a-f0-9]{64}$/.test(r.data.tokenDemo || ''), 'genera un token (modo demo)')
  const tokenViejo = r.data.tokenDemo
  r = await req('/api/auth/recuperaciones', 'POST', { correo })
  const tokenRec = r.data.tokenDemo
  r = await req(`/api/auth/recuperaciones/${tokenViejo}`)
  revisar(r.status === 410, 'pedir un enlace nuevo invalida el anterior (410)')
  r = await req(`/api/auth/recuperaciones/${'a'.repeat(64)}`)
  revisar(r.status === 404, 'token inexistente (404)')
  r = await req(`/api/auth/recuperaciones/${tokenRec}`)
  revisar(r.status === 200 && r.data.valido, 'token vigente es válido')
  r = await req(`/api/auth/recuperaciones/${tokenRec}`, 'PUT', { clave: 'debil' })
  revisar(r.status === 400, 'rechaza contraseña débil al restablecer (400)')
  r = await req(`/api/auth/recuperaciones/${tokenRec}`, 'PUT', { clave: 'Recupera2026' })
  revisar(r.status === 200, 'restablece la contraseña (200)')
  r = await req(`/api/auth/recuperaciones/${tokenRec}`, 'PUT', { clave: 'OtraVez2026' })
  revisar(r.status === 410, 'el enlace es de un solo uso (410)')
  r = await req('/api/auth/ingresar', 'POST', { correo, clave: 'Recupera2026' })
  revisar(r.status === 200, 'ingresa con la contraseña recuperada')
  token = r.data.token

  r = await req('/api/auth/recuperaciones', 'POST', { correo })
  const tokenVencido = r.data.tokenDemo
  await prisma.tokenRecuperacion.updateMany({
    where: { usuario: { correo }, usadoEn: null },
    data: { expiraEn: new Date(Date.now() - 1000) }
  })
  r = await req(`/api/auth/recuperaciones/${tokenVencido}`)
  revisar(r.status === 410, 'un enlace vencido se rechaza (410)')

  console.log('▶ Cuenta bloqueada')
  await prisma.usuario.update({ where: { correo }, data: { bloqueado: true } })
  r = await req('/api/auth/perfil', 'GET', null, token)
  revisar(r.status === 403 && r.data.codigo === 'CUENTA_BLOQUEADA', 'un token vigente deja de servir al bloquear (403)')
  r = await req('/api/auth/ingresar', 'POST', { correo, clave: 'Recupera2026' })
  revisar(r.status === 403, 'la cuenta bloqueada no puede iniciar sesión (403)')
  r = await req('/api/auth/ingresar', 'POST', { correo, clave: 'Incorrecta1' })
  revisar(r.status === 401, 'con clave incorrecta no se revela el bloqueo (401)')

  console.log('▶ Límite de intentos')
  const correoIntentos = `intentos.${Date.now()}@aloe.ulima.edu.pe`
  for (let i = 0; i < 4; i++) {
    await req('/api/auth/ingresar', 'POST', { correo: correoIntentos, clave: 'Mala2026x' })
  }
  r = await req('/api/auth/ingresar', 'POST', { correo: correoIntentos, clave: 'Mala2026x' })
  revisar(r.status === 429, 'tras 4 intentos fallidos responde 429 por un minuto')
  r = await req('/api/auth/ingresar', 'POST', { correo: 'demo@aloe.ulima.edu.pe', clave: 'Demo2026!' })
  revisar(r.status === 200, 'el bloqueo es por correo: otras cuentas siguen entrando')

  console.log('▶ Catálogo de carreras')
  r = await req('/api/catalogos')
  revisar(Array.isArray(r.data.carreras) && r.data.carreras.length > 0, 'GET /api/catalogos incluye carreras')

  // Limpieza: borra la cuenta de prueba (sus tokens se borran en cascada)
  await prisma.usuario.delete({ where: { correo } })

  console.log(fallos ? `\n✘ ${fallos} prueba(s) fallaron` : '\n✔ Todas las pruebas de HU1 pasaron')
  await prisma.$disconnect()
  process.exit(fallos ? 1 : 0)
}

main().catch(async (error) => {
  console.error(error)
  await prisma.$disconnect()
  process.exit(1)
})
