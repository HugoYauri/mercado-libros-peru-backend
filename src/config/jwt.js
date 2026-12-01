// Configuración del JWT. El secreto vive solo en el .env (JWT_SECRET):
// el repositorio no debe contener credenciales.
export const DURACION_TOKEN = '8h'

export function secretoJwt() {
  const secreto = process.env.JWT_SECRET
  if (!secreto) {
    throw new Error('Falta la variable de entorno JWT_SECRET')
  }
  return secreto
}
