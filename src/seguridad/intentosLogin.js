// HU1 — Límite de intentos de inicio de sesión.
// Después de 4 intentos fallidos con el mismo correo, se bloquea el ingreso
// por 1 minuto (protege contra quien prueba contraseñas una tras otra).
// Se guarda en memoria: basta para una sola instancia del API.
const MAX_INTENTOS = 4
const BLOQUEO_MS = 60 * 1000

const intentos = new Map() // correo → { fallos, bloqueadoHasta }

// Devuelve los segundos que faltan si el correo está bloqueado; 0 si puede intentar.
export function segundosDeEspera(correo) {
  const registro = intentos.get(correo)
  if (!registro?.bloqueadoHasta) return 0
  const restante = registro.bloqueadoHasta - Date.now()
  if (restante <= 0) {
    intentos.delete(correo)
    return 0
  }
  return Math.ceil(restante / 1000)
}

export function registrarFallo(correo) {
  const registro = intentos.get(correo) ?? { fallos: 0, bloqueadoHasta: 0 }
  registro.fallos += 1
  if (registro.fallos >= MAX_INTENTOS) {
    registro.bloqueadoHasta = Date.now() + BLOQUEO_MS
  }
  intentos.set(correo, registro)
}

export function limpiarIntentos(correo) {
  intentos.delete(correo)
}
