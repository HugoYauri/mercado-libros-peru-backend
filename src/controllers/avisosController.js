import { avisoRepository as repo } from '../repositories/AvisoRepository.js'
import { perfilPublico } from '../perfil.js'

export async function listar(req, res) {
  const { q, categoria, condicion, minPrecio, maxPrecio, orden, vendedor, pagina = 1, limite = 6 } = req.query

  const where = {
    estado: vendedor ? { in: ['Publicado', 'Vendido'] } : 'Publicado',
    usuario: {
      bloqueado: false,
      ...(vendedor ? { correo: String(vendedor).toLowerCase() } : {})
    }
  }

  if (q) {
    // Busca en título, descripción y curso sin importar mayúsculas ni tildes
    where.id = { in: await repo.idsPorTexto(q) }
  }

  if (categoria) {
    where.categoria = { nombre: String(categoria) }
  }

  if (condicion) {
    where.condicion = { nombre: String(condicion) }
  }

  if (minPrecio || maxPrecio) {
    where.precio = {}
    if (minPrecio) where.precio.gte = Number(minPrecio)
    if (maxPrecio) where.precio.lte = Number(maxPrecio)
  }

  let orderBy = { publicadoEn: 'desc' }
  if (orden === 'precio_asc') orderBy = { precio: 'asc' }
  if (orden === 'precio_desc') orderBy = { precio: 'desc' }

  const skip = (Number(pagina) - 1) * Number(limite)
  const take = Number(limite)

  const [total, avisos] = await Promise.all([
    repo.count({ where }),
    repo.findAll({
      where,
      orderBy,
      skip,
      take,
      include: {
        categoria: true,
        condicion: true,
        // El listado solo necesita la portada; la galería completa sale de GET /api/avisos/:id
        fotos: { orderBy: { orden: 'asc' }, take: 1 },
        usuario: {
          select: {
            id: true,
            correo: true,
            nombres: true,
            apellidos: true,
            carrera: true,
            ciclo: true
          }
        }
      }
    })
  ])

  res.json({
    total,
    pagina: Number(pagina),
    totalPaginas: Math.ceil(total / take),
    avisos: avisos.map(a => ({
      id: a.id,
      owner: a.usuario.correo,
      vendedor: `${a.usuario.nombres} ${a.usuario.apellidos}`,
      vendedorPerfil: perfilPublico(a.usuario),
      title: a.titulo,
      description: a.descripcion,
      category: a.categoria.nombre,
      course: a.curso,
      condition: a.condicion.nombre,
      price: Number(a.precio),
      minimum: Number(a.minimo),
      acceptsOffers: a.aceptaOfertas,
      status: a.estado,
      published: a.publicadoEn ? a.publicadoEn.toLocaleDateString('es-PE') : '',
      fotos: a.fotos.map(f => f.url),
      imagen: a.fotos[0]?.url || '/imagenes/libro.svg'
    }))
  })
}

export async function mis(req, res) {
  const avisos = await repo.findAll({
    where: {
      usuarioId: req.usuario.id,
      estado: { not: 'Eliminado' }
    },
    orderBy: { creadoEn: 'desc' },
    include: {
      categoria: true,
      condicion: true,
      fotos: { orderBy: { orden: 'asc' } }
    }
  })

  res.json(avisos.map(a => ({
    id: a.id,
    owner: req.usuario.correo,
    title: a.titulo,
    description: a.descripcion,
    category: a.categoria.nombre,
    course: a.curso,
    condition: a.condicion.nombre,
    price: Number(a.precio),
    minimum: Number(a.minimo),
    acceptsOffers: a.aceptaOfertas,
    status: a.estado,
    published: a.publicadoEn ? a.publicadoEn.toLocaleDateString('es-PE') : '',
    fotos: a.fotos.map(f => f.url),
    imagen: a.fotos[0]?.url || '/imagenes/libro.svg'
  })))
}

export async function detalle(req, res) {
  const id = Number(req.params.id)
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({msg:'ID inválido'})
  const aviso = await repo.findUnique({
    where: { id },
    include: {
      categoria: true,
      condicion: true,
      fotos: { orderBy: { orden: 'asc' } },
      usuario: {
        select: {
          id: true,
          correo: true,
          nombres: true,
          apellidos: true,
          carrera: true,
          ciclo: true,
          bloqueado: true
        }
      }
    }
  })

  if (!aviso || !['Publicado', 'Vendido', 'Reservado'].includes(aviso.estado) || aviso.usuario.bloqueado) {
    return res.status(404).json({ msg: 'Aviso no encontrado o no disponible' })
  }

  res.json({
    id: aviso.id,
    owner: aviso.usuario.correo,
    vendedor: `${aviso.usuario.nombres} ${aviso.usuario.apellidos}`,
    vendedorPerfil: perfilPublico(aviso.usuario),
    title: aviso.titulo,
    description: aviso.descripcion,
    category: aviso.categoria.nombre,
    course: aviso.curso,
    condition: aviso.condicion.nombre,
    price: Number(aviso.precio),
    minimum: Number(aviso.minimo),
    acceptsOffers: aviso.aceptaOfertas,
    status: aviso.estado,
    published: aviso.publicadoEn ? aviso.publicadoEn.toLocaleDateString('es-PE') : '',
    fotos: aviso.fotos.map(f => f.url),
    imagen: aviso.fotos[0]?.url || '/imagenes/libro.svg'
  })
}

export async function crear(req, res) {
  const { title, description, category, course, condition, price, minimum, acceptsOffers, status = 'Publicado', fotos = [] } = req.body

  const error = validar({...req.body,status})
  if (status !== 'Borrador' && status !== 'Publicado') return res.status(400).json({msg:'Estado inicial inválido'})
  if (error) return res.status(400).json({ msg: error })
  const cat = await repo.categoria({ where: { nombre: category } })
  const cond = await repo.condicion({ where: { nombre: condition } })

  if (!cat || !cond) {
    return res.status(400).json({ msg: 'Categoría o condición no válida' })
  }

  const p = Number(price)
  const min = acceptsOffers ? Number(minimum) : p

  const nuevo = await repo.insert({
    data: {
      usuarioId: req.usuario.id,
      titulo: title.trim(),
      descripcion: (description || '').trim(),
      categoriaId: cat.id,
      curso: (course || '').trim(),
      condicionId: cond.id,
      precio: p,
      minimo: min,
      aceptaOfertas: Boolean(acceptsOffers),
      estado: status === 'Borrador' ? 'Borrador' : 'Publicado',
      publicadoEn: status === 'Borrador' ? null : new Date(),
      fotos: {
        create: fotos.map((url, index) => ({ url, orden: index }))
      }
    }
  })

  res.status(201).json({ msg: '', id: nuevo.id })
}

export async function estado(req, res) {
  const id = Number(req.params.id)
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({msg:'ID inválido'})
  const { estado } = req.body
  if (!['Publicado','Pausado','Eliminado'].includes(estado)) return res.status(400).json({msg:'Estado inválido'})

  const aviso = await repo.findUnique({ where: { id } })
  if (!aviso || aviso.usuarioId !== req.usuario.id) {
    return res.status(403).json({ msg: 'No puedes modificar esta publicación' })
  }

  if (['Reservado', 'Vendido', 'Retirado', 'Eliminado'].includes(aviso.estado)) {
    return res.status(400).json({ msg: 'El estado actual no permite esta acción' })
  }

  if (estado === 'Publicado') {
    const completo = await repo.findOne(id, {include:{categoria:true,condicion:true,fotos:true}})
    const error = validar({title:completo.titulo,description:completo.descripcion,course:completo.curso,category:completo.categoria.nombre,condition:completo.condicion.nombre,price:Number(completo.precio),minimum:Number(completo.minimo),acceptsOffers:completo.aceptaOfertas,status:estado,fotos:completo.fotos.map(f=>f.url)})
    if(error) return res.status(400).json({msg:error})
  }
  const actualizado = await repo.guardarConCierre(id, { estado, ...(estado === 'Publicado' && !aviso.publicadoEn ? { publicadoEn: new Date() } : {}) }, estado !== 'Publicado')

  res.json({ msg: '', aviso: actualizado })
}

export function validar(d) {
  const borrador = d.status === 'Borrador';
  if (![undefined,'Borrador','Publicado','Pausado'].includes(d.status)) return 'Estado inválido';
  if (typeof d.title !== 'string' || (d.title.trim().length < (borrador ? 3 : 15) || d.title.trim().length > 120)) return 'Título inválido';
  if (typeof (d.description ?? '') !== 'string' || (d.description || '').length > 2000 || (!borrador && (d.description || '').trim().length < 20)) return 'Descripción inválida';
  if (typeof d.course !== 'string' || !d.course.trim() || d.course.trim().length > 80) return 'Indica el curso';
  if (typeof d.acceptsOffers !== 'boolean') return 'Acepta ofertas debe ser booleano';
  if (typeof d.category !== 'string' || typeof d.condition !== 'string') return 'Categoría o condición inválida';
  const p=Number(d.price), m=d.acceptsOffers?Number(d.minimum):p;
  if (![p,m].every(x=>Number.isFinite(x)&&x>0&&x<100000000&&Math.abs(x*100-Math.round(x*100))<0.00001)||m>p) return 'Importes inválidos';
  const fotos=d.fotos??[];
  if (!Array.isArray(fotos)||fotos.length>6||(!borrador&&d.status!=='Pausado'&&!fotos.length)||fotos.some(x=>typeof x!=='string'||!(/^(https?:\/\/|data:image\/(jpeg|png);base64,|\/imagenes\/)/.test(x))||x.length>7000000)) return 'Fotografías inválidas';
}
export async function editar(req,res) {
 const id=Number(req.params.id), d=req.body;
 if (!Number.isInteger(id)||id<1) return res.status(400).json({msg:'ID inválido'});
 const a=await repo.findOne(id);
 if (!a||a.usuarioId!==req.usuario.id) return res.status(403).json({msg:'No puedes modificar esta publicación'});
 if (['Reservado','Vendido','Retirado','Eliminado'].includes(a.estado)) return res.status(400).json({msg:'Estado no editable'});
 const error=validar({...d,status:d.status||a.estado}); if(error) return res.status(400).json({msg:error});
 const [cat,cond]=await Promise.all([repo.categoria({where:{nombre:d.category}}),repo.condicion({where:{nombre:d.condition}})]);
 if(!cat||!cond) return res.status(400).json({msg:'Categoría o condición inválida'});
 const estado=d.status||a.estado;
 await repo.guardarConCierre(id,{titulo:d.title.trim(),descripcion:(d.description||'').trim(),curso:d.course.trim(),categoriaId:cat.id,condicionId:cond.id,precio:Number(d.price),minimo:d.acceptsOffers?Number(d.minimum):Number(d.price),aceptaOfertas:Boolean(d.acceptsOffers),estado,publicadoEn:estado==='Publicado'?(a.publicadoEn||new Date()):a.publicadoEn,fotos:{deleteMany:{},create:(d.fotos||[]).map((url,orden)=>({url,orden}))}}, estado!=='Publicado');
 res.json({id,msg:''});
}

// HU2: crea un nuevo borrador, sin copiar ofertas, acuerdos ni favoritos.
export async function duplicar(req,res) {
 const id=Number(req.params.id);
 if(!Number.isSafeInteger(id)||id<1) return res.status(400).json({msg:'ID inválido'});
 const a=await repo.findOne(id,{include:{fotos:{orderBy:{orden:'asc'}}}});
 if(!a||a.usuarioId!==req.usuario.id) return res.status(403).json({msg:'No puedes duplicar esta publicación'});
 if(['Eliminado','Retirado'].includes(a.estado)) return res.status(400).json({msg:'Estado no permite duplicar'});
 const nuevo=await repo.create({usuarioId:a.usuarioId,titulo:a.titulo,descripcion:a.descripcion,categoriaId:a.categoriaId,curso:a.curso,condicionId:a.condicionId,precio:a.precio,minimo:a.minimo,aceptaOfertas:a.aceptaOfertas,estado:'Borrador',fotos:{create:a.fotos.map(({url,orden})=>({url,orden}))}});
 res.status(201).json({id:nuevo.id,msg:''});
}
