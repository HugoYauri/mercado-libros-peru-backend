// HU1 — Validaciones de la cuenta en el servidor.
// Repiten las del frontend porque el servidor no debe confiar en el cliente.

export const DOMINIO_CORREO = /^[^\s@]+@aloe\.ulima\.edu\.pe$/
const NOMBRE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,60}$/

// Convierte cualquier valor en texto sin espacios a los extremos.
// Evita que un número, null u objeto en el JSON rompa el servidor con .trim().
export function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : ''
}

export function normalizarCorreo(correo) {
  return texto(correo).toLowerCase()
}

export function correoValido(correo) {
  return DOMINIO_CORREO.test(correo)
}

export function nombreValido(valor) {
  return NOMBRE.test(valor)
}

// 8 a 72 caracteres (bcrypt solo usa los primeros 72), una mayúscula y un número.
export function claveValida(clave) {
  return (
    typeof clave === 'string' &&
    clave.length >= 8 &&
    clave.length <= 72 &&
    /[A-Z]/.test(clave) &&
    /[0-9]/.test(clave)
  )
}

export const MENSAJE_CLAVE = 'La contraseña requiere de 8 a 72 caracteres, una mayúscula y un número.'

// Devuelve el ciclo como texto ("1" a "12") o null si no es válido.
export function cicloValido(ciclo) {
  const numero = Number(ciclo)
  return Number.isInteger(numero) && numero >= 1 && numero <= 12 ? String(numero) : null
}

export function telefonoValido(telefono) {
  return telefono === '' || /^9\d{8}$/.test(telefono)
}
