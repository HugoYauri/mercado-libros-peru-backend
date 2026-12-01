import { catalogoCuentaRepository } from '../repositories/CatalogoCuentaRepository.js'

export async function listarCatalogos(req, res) {
  const [categorias, condiciones, puntosEncuentro, carreras] = await Promise.all([
    catalogoCuentaRepository.listarCategorias(),
    catalogoCuentaRepository.listarCondiciones(),
    catalogoCuentaRepository.listarPuntos(),
    catalogoCuentaRepository.listarCarreras()
  ])

  res.json({
    categorias: categorias.map((c) => c.nombre),
    condiciones: condiciones.map((c) => c.nombre),
    puntosEncuentro: puntosEncuentro.map((p) => p.nombre),
    carreras: carreras.map((c) => c.nombre)
  })
}
