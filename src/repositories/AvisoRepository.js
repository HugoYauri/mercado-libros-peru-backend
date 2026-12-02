import { prisma } from '../prisma.js'
import { RepositoryBase } from './RepositoryBase.js'

const CON_TILDE = 'áàäâéèëêíìïîóòöôúùüûñ'
const SIN_TILDE = 'aaaaeeeeiiiioooouuuun'
class AvisoRepository extends RepositoryBase {
 constructor(){super(prisma.aviso)}
 count(o){return this.modelo.count(o)}
 findUnique(o){return this.modelo.findUnique(o)}
 insert(o){return this.modelo.create(o)}
 modify(o){return this.modelo.update(o)}
 categoria(o){return prisma.categoria.findUnique(o)}
 condicion(o){return prisma.condicion.findUnique(o)}
 async guardarConCierre(id,data,cerrar){
  return prisma.$transaction(async tx=>{
   const aviso=await tx.aviso.update({where:{id},data});
   if(cerrar) await tx.oferta.updateMany({where:{avisoId:id,estado:'Pendiente'},data:{estado:'Cerrada'}});
   return aviso;
  });
 }
 cerrarOfertas(o){return prisma.oferta.updateMany(o)}

 // HU3: búsqueda que ignora mayúsculas y tildes ("calculo" encuentra "Cálculo").
 // translate() es nativo de PostgreSQL; el texto va como parámetro, sin riesgo de inyección SQL.
 async idsPorTexto(texto) {
  const limpio = String(texto)
   .normalize('NFD')
   .replace(/[\u0300-\u036f]/g, '')
   .toLowerCase()
   .replace(/[\\%_]/g, '\\$&')
  const patron = `%${limpio}%`
  const filas = await prisma.$queryRaw`
   SELECT id FROM aviso
   WHERE translate(lower(titulo), ${CON_TILDE}, ${SIN_TILDE}) LIKE ${patron}
      OR translate(lower(descripcion), ${CON_TILDE}, ${SIN_TILDE}) LIKE ${patron}
      OR translate(lower(curso), ${CON_TILDE}, ${SIN_TILDE}) LIKE ${patron}`
  return filas.map(f => f.id)
 }
}
export const avisoRepository=new AvisoRepository()
