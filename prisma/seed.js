import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import 'dotenv/config'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('--- Iniciando Seed de MercadoLibros ---')

  // 1. Catálogos
  const categorias = [
    'Libros de texto',
    'Calculadoras',
    'Instrumentos de dibujo',
    'Apuntes y guías',
    'Laptops y accesorios',
    'Uniformes y mandiles',
    'Material de laboratorio'
  ]
  for (const nombre of categorias) {
    await prisma.categoria.upsert({
      where: { nombre },
      update: {},
      create: { nombre }
    })
  }

  const condiciones = [
    'Como nuevo',
    'Muy buen estado',
    'Buen estado',
    'Con marcas de uso'
  ]
  for (const nombre of condiciones) {
    await prisma.condicion.upsert({
      where: { nombre },
      update: {},
      create: { nombre }
    })
  }

  const puntos = [
    'Biblioteca, ingreso principal',
    'Pabellón W, primer piso',
    'Cafetería central',
    'Ingreso principal del campus'
  ]
  for (const nombre of puntos) {
    await prisma.puntoEncuentro.upsert({
      where: { nombre },
      update: {},
      create: { nombre }
    })
  }

  // HU1: carreras disponibles en el registro y en "Mi cuenta"
  const carreras = [
    'Administración',
    'Arquitectura',
    'Comunicación',
    'Contabilidad',
    'Derecho',
    'Economía',
    'Ingeniería de Sistemas',
    'Ingeniería Industrial',
    'Psicología'
  ]
  for (const nombre of carreras) {
    await prisma.carrera.upsert({
      where: { nombre },
      update: {},
      create: { nombre }
    })
  }

  // 2. Usuarios Demo
  const usuariosSeed = [
    {
      correo: 'rosa.quispe@aloe.ulima.edu.pe',
      clave: 'Rosa2026!',
      nombres: 'Rosa María',
      apellidos: 'Quispe Ríos',
      carrera: 'Administración',
      ciclo: '4',
      telefono: '987654321',
      rol: 'usuario',
      puntoPreferido: 'Biblioteca, ingreso principal'
    },
    {
      correo: 'diego.salazar@aloe.ulima.edu.pe',
      clave: 'Diego2026!',
      nombres: 'Diego',
      apellidos: 'Salazar Torres',
      carrera: 'Ingeniería de Sistemas',
      ciclo: '5',
      telefono: '987123456',
      rol: 'usuario'
    },
    {
      correo: 'admin@aloe.ulima.edu.pe',
      clave: 'Admin2026!',
      nombres: 'Andrea',
      apellidos: 'Mendoza',
      carrera: 'Ingeniería de Sistemas',
      ciclo: '8',
      telefono: '',
      rol: 'administrador'
    },
    {
      correo: 'demo@aloe.ulima.edu.pe',
      clave: 'Demo2026!',
      nombres: 'Luis',
      apellidos: 'Paredes',
      carrera: 'Contabilidad',
      ciclo: '3',
      telefono: '',
      rol: 'usuario'
    }
  ]

  const puntosDb = Object.fromEntries(
    (await prisma.puntoEncuentro.findMany()).map((p) => [p.nombre, p.id])
  )

  const usuariosCreados = {}
  for (const u of usuariosSeed) {
    const claveHash = await bcrypt.hash(u.clave, 10)
    const puntoPreferidoId = u.puntoPreferido ? puntosDb[u.puntoPreferido] : null
    const usuario = await prisma.usuario.upsert({
      where: { correo: u.correo },
      update: {
        nombres: u.nombres,
        apellidos: u.apellidos,
        carrera: u.carrera,
        ciclo: u.ciclo,
        telefono: u.telefono,
        rol: u.rol,
        puntoPreferidoId
      },
      create: {
        correo: u.correo,
        claveHash,
        nombres: u.nombres,
        apellidos: u.apellidos,
        carrera: u.carrera,
        ciclo: u.ciclo,
        telefono: u.telefono,
        rol: u.rol,
        puntoPreferidoId
      }
    })
    usuariosCreados[u.correo] = usuario
  }

  // 3. Avisos iniciales
  const categoriasDb = Object.fromEntries(
    (await prisma.categoria.findMany()).map(categoria => [categoria.nombre, categoria])
  )
  const condicionesDb = Object.fromEntries(
    (await prisma.condicion.findMany()).map(condicion => [condicion.nombre, condicion])
  )
  const correoRosa = 'rosa.quispe@aloe.ulima.edu.pe'
  const correoDiego = 'diego.salazar@aloe.ulima.edu.pe'
  const correoDemo = 'demo@aloe.ulima.edu.pe'
  const avisosSeed = [
    {
      titulo: 'Cálculo de una variable — Stewart, 8.ª ed.',
      owner: correoRosa,
      descripcion: 'Usado un ciclo en Cálculo I. Tapa firme, sin hojas sueltas y algunas anotaciones a lápiz.',
      categoria: 'Libros de texto',
      curso: 'Cálculo I',
      condicion: 'Buen estado',
      precio: 95,
      minimo: 70,
      estado: 'Publicado',
      dias: 1,
      foto: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600'
    },
    {
      titulo: 'Calculadora científica ClassWiz fx-991',
      owner: correoDiego,
      descripcion: 'Pantalla sin rayones. Incluye tapa y manual en perfecto funcionamiento.',
      categoria: 'Calculadoras',
      curso: 'Física II',
      condicion: 'Como nuevo',
      precio: 120,
      minimo: 95,
      estado: 'Publicado',
      dias: 2,
      foto: 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=600'
    },
    {
      titulo: 'Álgebra lineal y sus aplicaciones',
      owner: correoRosa,
      descripcion: 'Material de ejemplo en buen estado, con anotaciones útiles para repasar los temas del curso.',
      categoria: 'Libros de texto',
      curso: 'Matemática',
      condicion: 'Buen estado',
      precio: 40,
      minimo: 30,
      estado: 'Publicado',
      dias: 3
    },
    {
      titulo: 'Programación con Java para principiantes',
      owner: correoDiego,
      descripcion: 'Libro de introducción con ejercicios resueltos y algunas notas a lápiz.',
      categoria: 'Libros de texto',
      curso: 'Programación',
      condicion: 'Muy buen estado',
      precio: 45,
      minimo: 35,
      estado: 'Publicado',
      dias: 4
    },
    {
      titulo: 'Estadística aplicada a los negocios',
      owner: correoRosa,
      descripcion: 'Edición vigente, sin páginas sueltas y con ejercicios marcados para repaso.',
      categoria: 'Libros de texto',
      curso: 'Estadística',
      condicion: 'Buen estado',
      precio: 50,
      minimo: 40,
      estado: 'Publicado',
      dias: 5
    },
    {
      titulo: 'Guía de ejercicios de Física I',
      owner: correoDiego,
      descripcion: 'Apuntes ordenados con problemas resueltos para preparar los controles.',
      categoria: 'Apuntes y guías',
      curso: 'Física I',
      condicion: 'Muy buen estado',
      precio: 35,
      minimo: 25,
      estado: 'Publicado',
      dias: 6
    },
    {
      titulo: 'Manual de fundamentos de economía',
      owner: correoRosa,
      descripcion: 'Texto de economía con cubierta cuidada y resúmenes al final de cada capítulo.',
      categoria: 'Libros de texto',
      curso: 'Economía',
      condicion: 'Buen estado',
      precio: 60,
      minimo: 50,
      estado: 'Publicado',
      dias: 7
    },
    {
      titulo: 'Introducción a bases de datos',
      owner: correoDiego,
      descripcion: 'Incluye ejercicios de SQL y diseño relacional. Tiene pocas marcas de uso.',
      categoria: 'Libros de texto',
      curso: 'Base de Datos',
      condicion: 'Buen estado',
      precio: 70,
      minimo: 55,
      estado: 'Publicado',
      dias: 8
    },
    {
      titulo: 'Cuaderno de problemas de Cálculo II',
      owner: correoRosa,
      descripcion: 'Colección de ejercicios de integrales y series, con anotaciones propias.',
      categoria: 'Apuntes y guías',
      curso: 'Cálculo II',
      condicion: 'Con marcas de uso',
      precio: 70,
      minimo: 60,
      estado: 'Publicado',
      dias: 9
    },
    {
      titulo: 'Libro de marketing y casos prácticos',
      owner: correoDiego,
      descripcion: 'Casos de marketing y lecturas para el curso, en muy buen estado.',
      categoria: 'Libros de texto',
      curso: 'Marketing',
      condicion: 'Muy buen estado',
      precio: 75,
      minimo: 60,
      estado: 'Publicado',
      dias: 10
    },
    {
      titulo: 'Reglas y escuadras para dibujo técnico',
      owner: correoRosa,
      descripcion: 'Juego de reglas completo, limpio y listo para usar en clase.',
      categoria: 'Instrumentos de dibujo',
      curso: 'Dibujo Técnico',
      condicion: 'Como nuevo',
      precio: 30,
      minimo: 20,
      estado: 'Publicado',
      dias: 11
    },
    {
      titulo: 'Fundamentos de gestión empresarial',
      owner: correoDiego,
      descripcion: 'Texto de gestión con ejercicios trabajados y cubierta en buen estado.',
      categoria: 'Libros de texto',
      curso: 'Gestión Empresarial',
      condicion: 'Buen estado',
      precio: 85,
      minimo: 65,
      estado: 'Vendido',
      dias: 12
    },
    {
      titulo: 'Guía de algoritmos y estructuras',
      owner: correoRosa,
      descripcion: 'Resumen de algoritmos con ejemplos en pseudocódigo y Java.',
      categoria: 'Apuntes y guías',
      curso: 'Estructuras de Datos',
      condicion: 'Muy buen estado',
      precio: 80,
      minimo: 60,
      estado: 'Reservado',
      dias: 13
    },
    {
      titulo: 'Cuaderno de apuntes de Química',
      owner: correoDiego,
      descripcion: 'Apuntes completos de laboratorio y teoría, ordenados por semana.',
      categoria: 'Material de laboratorio',
      curso: 'Química',
      condicion: 'Buen estado',
      precio: 55,
      minimo: 40,
      estado: 'Vendido',
      dias: 14
    },
    {
      titulo: 'Laptop Lenovo para clases',
      owner: correoDemo,
      descripcion: 'Laptop funcional para clases y trabajos. Se entrega con cargador.',
      categoria: 'Laptops y accesorios',
      curso: 'Herramientas digitales',
      condicion: 'Muy buen estado',
      precio: 650,
      minimo: 580,
      estado: 'Publicado',
      dias: 15
    },
    {
      titulo: 'Mandil de laboratorio talla M',
      owner: correoDiego,
      descripcion: 'Mandil limpio, sin manchas y en buen estado.',
      categoria: 'Uniformes y mandiles',
      curso: 'Laboratorio',
      condicion: 'Buen estado',
      precio: 45,
      minimo: 35,
      estado: 'Publicado',
      dias: 16
    }
  ]

  // Portadas de los avisos de ejemplo que no tenían foto propia
  const FOTOS_SEED = {
    'Álgebra lineal y sus aplicaciones': 'https://images.cdn2.buscalibre.com/fit-in/360x360/b1/ad/b1ad7d01d403094e9740fb278faa529f.jpg',
    'Programación con Java para principiantes': 'https://hablamosdelibros.es/wp-content/uploads/2023/09/MU00508401.jpg',
    'Estadística aplicada a los negocios': 'https://images.cdn2.buscalibre.com/fit-in/360x360/71/97/7197a13fc0c6266db7f0128516c441de.jpg',
    'Guía de ejercicios de Física I': 'https://dojiw2m9tvv09.cloudfront.net/40745/product/M_cch-fisica-i-nueva-publicacion-14717.png?184&t=1794514016',
    'Manual de fundamentos de economía': 'https://images.cdn1.buscalibre.com/fit-in/660x660/80/35/8035a088f4d74b0b4438a0fde73848a9.jpg',
    'Introducción a bases de datos': 'https://images.cdn1.buscalibre.com/fit-in/520x520/ca/07/ca07fff16c1a78c9eed5a7d5a42e650f.jpg',
    'Cuaderno de problemas de Cálculo II': 'https://images.cdn2.buscalibre.com/fit-in/360x360/b6/09/b609c33ed8365e65873c978657a5881d.jpg',
    'Libro de marketing y casos prácticos': 'https://images.cdn1.buscalibre.com/fit-in/360x360/ac/3a/ac3ae24993603e99caa9f74df46183c0.jpg',
    'Reglas y escuadras para dibujo técnico': 'https://www.jerrysartarama.com/media/catalog/product/cache/5fa63e2320d58c2ad3bf0384e9ef5545/a/c/acurit-drafting-architect-set-ls-90512_1.jpg',
    'Fundamentos de gestión empresarial': 'https://images.cdn3.buscalibre.com/fit-in/360x360/52/ef/52efbfef0a6f5b80b9c4904ee955620d.jpg',
    'Guía de algoritmos y estructuras': 'https://m.media-amazon.com/images/I/81MO4pnOV+L._UF1000,1000_QL80_.jpg',
    'Cuaderno de apuntes de Química': 'https://i.pinimg.com/originals/36/fc/73/36fc73706426104fe584b6b78decf8ea.jpg',
    'Laptop Lenovo para clases': 'https://p1-ofp.static.pub//fes/cms/2025/11/03/u55jxyp383ba6k6ubzbd4hvwhsi7gc761205.png',
    'Mandil de laboratorio talla M': 'https://abugattasuniformes.com/wp-content/uploads/2020/12/6444.jpg'
  }

  // Portadas que se usaron antes y deben cambiarse si siguen en la base de datos
  const FOTOS_REEMPLAZADAS = [
    '/imagenes/libro.svg',
    'https://website-assets.studocu.com/img/document_thumbnails/b80085985fcfd6d2ea339ca756100413/thumb_1200_1553.png',
    'https://thumbs.dreamstime.com/b/colecci%C3%B3n-de-herramientas-esenciales-dibujo-t%C3%A9cnico-para-medici%C3%B3n-precisi%C3%B3n-430217105.jpg'
  ]

  const avisosCreados = {}
  for (const datos of avisosSeed) {
    const usuario = usuariosCreados[datos.owner]
    const foto = datos.foto || FOTOS_SEED[datos.titulo] || '/imagenes/libro.svg'
    let aviso = await prisma.aviso.findFirst({
      where: { usuarioId: usuario.id, titulo: datos.titulo }
    })
    if (!aviso) {
      aviso = await prisma.aviso.create({
        data: {
          usuarioId: usuario.id,
          titulo: datos.titulo,
          descripcion: datos.descripcion,
          categoriaId: categoriasDb[datos.categoria].id,
          curso: datos.curso,
          condicionId: condicionesDb[datos.condicion].id,
          precio: datos.precio,
          minimo: datos.minimo,
          aceptaOfertas: true,
          estado: datos.estado,
          publicadoEn: new Date(Date.now() - datos.dias * 86400000),
          fotos: {
            create: [{ url: foto, orden: 0 }]
          }
        }
      })
    } else {
      // Si el aviso ya existía con la imagen genérica o una portada anterior, se pone la actual.
      // Las fotos que un usuario haya subido no se tocan.
      await prisma.fotografia.updateMany({
        where: { avisoId: aviso.id, url: { in: FOTOS_REEMPLAZADAS } },
        data: { url: foto }
      })
    }
    avisosCreados[datos.titulo] = aviso
  }

  // 4. Ofertas y acuerdos para probar pendientes, aceptaciones y entregas cerradas.
  const ofertasSeed = [
    {
      aviso: 'Álgebra lineal y sus aplicaciones',
      comprador: correoDiego,
      monto: 35,
      texto: '¿Podemos encontrarnos en la biblioteca?'
    },
    {
      aviso: 'Programación con Java para principiantes',
      comprador: correoRosa,
      monto: 40,
      texto: '¿Aceptarías esta oferta? Puedo recogerlo esta semana.'
    },
    {
      aviso: 'Estadística aplicada a los negocios',
      comprador: correoDiego,
      monto: 45,
      texto: 'Lo necesito para el parcial. ¿Te parece este monto?'
    },
    {
      aviso: 'Manual de fundamentos de economía',
      comprador: correoDemo,
      monto: 55,
      texto: 'Puedo recogerlo hoy en la biblioteca.'
    },
    {
      aviso: 'Cuaderno de problemas de Cálculo II',
      comprador: correoDiego,
      monto: 65,
      texto: 'Te ofrezco S/ 65, ¿nos vemos en la biblioteca?'
    },
    {
      aviso: 'Fundamentos de gestión empresarial',
      comprador: correoRosa,
      monto: 75,
      texto: 'Acepto el precio acordado y puedo coordinar la entrega.',
      estado: 'Aceptada',
      acuerdo: 'Cerrado'
    },
    {
      aviso: 'Guía de algoritmos y estructuras',
      comprador: correoDiego,
      monto: 70,
      texto: 'Me interesa. ¿Podemos coordinar el encuentro?',
      estado: 'Aceptada',
      acuerdo: 'Por coordinar'
    },
    {
      aviso: 'Cuaderno de apuntes de Química',
      comprador: correoRosa,
      monto: 45,
      texto: 'Gracias, confirmo la compra.',
      estado: 'Aceptada',
      acuerdo: 'Cerrado'
    }
  ]

  for (const datos of ofertasSeed) {
    const aviso = avisosCreados[datos.aviso]
    const comprador = usuariosCreados[datos.comprador]
    const datosAviso = avisosSeed.find(item => item.titulo === datos.aviso)
    const vendedor = usuariosCreados[datosAviso.owner]
    let oferta = await prisma.oferta.findFirst({
      where: { avisoId: aviso.id, compradorId: comprador.id }
    })
    if (!oferta) {
      const aceptada = datos.estado === 'Aceptada'
      oferta = await prisma.oferta.create({
        data: {
          avisoId: aviso.id,
          compradorId: comprador.id,
          vendedorId: vendedor.id,
          monto: datos.monto,
          estado: datos.estado || 'Pendiente',
          turnoId: vendedor.id,
          movimientos: {
            create: [
              {
                autorId: comprador.id,
                texto: datos.texto,
                monto: datos.monto
              },
              ...(aceptada
                ? [{
                    autorId: vendedor.id,
                    texto: 'Propuesta aceptada',
                    monto: datos.monto
                  }]
                : [])
            ]
          }
        }
      })
    }
    if (datos.acuerdo && oferta.estado === 'Aceptada') {
      const existente = await prisma.acuerdo.findUnique({
        where: { ofertaId: oferta.id }
      })
      if (!existente) {
        const cerrado = datos.acuerdo === 'Cerrado'
        const acuerdoData = {
          ofertaId: oferta.id,
          avisoId: aviso.id,
          compradorId: comprador.id,
          vendedorId: vendedor.id,
          monto: oferta.monto,
          estado: datos.acuerdo
        }
        if (cerrado) {
          const punto = await prisma.puntoEncuentro.findUnique({
            where: { nombre: 'Biblioteca, ingreso principal' }
          })
          Object.assign(acuerdoData, {
            puntoId: punto.id,
            fechaEncuentro: new Date(Date.now() - 86400000),
            propuestoPorId: vendedor.id,
            aprobaciones: {
              create: [{ usuarioId: comprador.id }, { usuarioId: vendedor.id }]
            },
            confirmaciones: {
              create: [{ usuarioId: comprador.id }, { usuarioId: vendedor.id }]
            }
          })
        }
        const acuerdo = await prisma.acuerdo.create({ data: acuerdoData })

        if (cerrado) {
          await prisma.calificacion.createMany({
            data: [
              {
                acuerdoId: acuerdo.id,
                autorId: comprador.id,
                destinatarioId: vendedor.id,
                puntaje: 5,
                comentario: 'El material estaba en buen estado y la entrega fue puntual.'
              },
              {
                acuerdoId: acuerdo.id,
                autorId: vendedor.id,
                destinatarioId: comprador.id,
                puntaje: 5,
                comentario: 'Coordinación sencilla y trato amable.'
              }
            ],
            skipDuplicates: true
          })
        }
      }
    }
  }

  // 5. Favoritos iniciales para demostración de HU3.
  const avisoFav1 = avisosCreados['Calculadora científica ClassWiz fx-991']
  const avisoFav2 = avisosCreados['Cálculo de una variable — Stewart, 8.ª ed.']
  if (avisoFav1) {
    await prisma.favorito.upsert({
      where: {
        usuarioId_avisoId: {
          usuarioId: usuariosCreados[correoRosa].id,
          avisoId: avisoFav1.id
        }
      },
      update: {},
      create: {
        usuarioId: usuariosCreados[correoRosa].id,
        avisoId: avisoFav1.id
      }
    })
  }
  if (avisoFav2) {
    await prisma.favorito.upsert({
      where: {
        usuarioId_avisoId: {
          usuarioId: usuariosCreados[correoDiego].id,
          avisoId: avisoFav2.id
        }
      },
      update: {},
      create: {
        usuarioId: usuariosCreados[correoDiego].id,
        avisoId: avisoFav2.id
      }
    })
  }

  console.log('Seed completado con éxito.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
