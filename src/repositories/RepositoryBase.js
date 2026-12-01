// Repositorio genérico (patrón visto en clase).
// Recibe un modelo de Prisma (por ejemplo prisma.usuario) y expone las
// operaciones CRUD básicas. Los repositorios de cada entidad heredan de esta
// clase y agregan solo las consultas propias de su entidad.
export class RepositoryBase {
  constructor(modelo) {
    this.modelo = modelo
  }

  findAll(opciones = {}) {
    return this.modelo.findMany(opciones)
  }

  findOne(id, opciones = {}) {
    return this.modelo.findUnique({ where: { id: Number(id) }, ...opciones })
  }

  create(data, opciones = {}) {
    return this.modelo.create({ data, ...opciones })
  }

  update(id, data, opciones = {}) {
    return this.modelo.update({ where: { id: Number(id) }, data, ...opciones })
  }

  remove(id) {
    return this.modelo.delete({ where: { id: Number(id) } })
  }
}
