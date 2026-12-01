import { prisma } from '../prisma.js'
import { RepositoryBase } from './RepositoryBase.js'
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
}
export const avisoRepository=new AvisoRepository()
