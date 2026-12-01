// Datos públicos de un usuario que el frontend necesita para mostrar nombres.
// Nunca se envía la clave ni el rol.
export function perfilPublico(usuario, { conTelefono = false } = {}) {
  if (!usuario) return null
  return {
    correo: usuario.correo,
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    carrera: usuario.carrera,
    ciclo: usuario.ciclo,
    ...(conTelefono ? { telefono: usuario.telefono } : {})
  }
}
