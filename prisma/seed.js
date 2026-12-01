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

<<<<<<< HEAD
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

=======
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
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
<<<<<<< HEAD
      rol: 'usuario',
      puntoPreferido: 'Biblioteca, ingreso principal'
=======
      rol: 'usuario'
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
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

<<<<<<< HEAD
  const puntosDb = Object.fromEntries(
    (await prisma.puntoEncuentro.findMany()).map((p) => [p.nombre, p.id])
  )

  const usuariosCreados = {}
  for (const u of usuariosSeed) {
    const claveHash = await bcrypt.hash(u.clave, 10)
    const puntoPreferidoId = u.puntoPreferido ? puntosDb[u.puntoPreferido] : null
=======
  const usuariosCreados = {}
  for (const u of usuariosSeed) {
    const claveHash = await bcrypt.hash(u.clave, 10)
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
    const usuario = await prisma.usuario.upsert({
      where: { correo: u.correo },
      update: {
        nombres: u.nombres,
        apellidos: u.apellidos,
        carrera: u.carrera,
        ciclo: u.ciclo,
        telefono: u.telefono,
<<<<<<< HEAD
        rol: u.rol,
        puntoPreferidoId
=======
        rol: u.rol
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
      },
      create: {
        correo: u.correo,
        claveHash,
        nombres: u.nombres,
        apellidos: u.apellidos,
        carrera: u.carrera,
        ciclo: u.ciclo,
        telefono: u.telefono,
<<<<<<< HEAD
        rol: u.rol,
        puntoPreferidoId
=======
        rol: u.rol
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
      }
    })
    usuariosCreados[u.correo] = usuario
  }

  // 3. Avisos iniciales
<<<<<<< HEAD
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

  const avisosCreados = {}
  for (const datos of avisosSeed) {
    const usuario = usuariosCreados[datos.owner]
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
            create: [{ url: datos.foto || '/imagenes/libro.svg', orden: 0 }]
          }
        }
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
=======
  const catLibros = await prisma.categoria.findUnique({ where: { nombre: 'Libros de texto' } })
  const catCalc = await prisma.categoria.findUnique({ where: { nombre: 'Calculadoras' } })
  const condBuen = await prisma.condicion.findUnique({ where: { nombre: 'Buen estado' } })
  const condNuevo = await prisma.condicion.findUnique({ where: { nombre: 'Como nuevo' } })

  const avisoRosa = await prisma.aviso.create({
    data: {
      usuarioId: usuariosCreados['rosa.quispe@aloe.ulima.edu.pe'].id,
      titulo: 'Cálculo de una variable — Stewart, 8.ª ed.',
      descripcion: 'Usado un ciclo en Cálculo I. Tapa firme, sin hojas sueltas y algunas anotaciones a lápiz.',
      categoriaId: catLibros.id,
      curso: 'Cálculo I',
      condicionId: condBuen.id,
      precio: 95.0,
      minimo: 70.0,
      aceptaOfertas: true,
      estado: 'Publicado',
      publicadoEn: new Date(),
      fotos: {
        create: [
          { url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600', orden: 0 }
        ]
      }
    }
  })

  const avisoDiego = await prisma.aviso.create({
    data: {
      usuarioId: usuariosCreados['diego.salazar@aloe.ulima.edu.pe'].id,
      titulo: 'Calculadora científica ClassWiz fx-991',
      descripcion: 'Pantalla sin rayones. Incluye tapa y manual en perfecto funcionamiento.',
      categoriaId: catCalc.id,
      curso: 'Física II',
      condicionId: condNuevo.id,
      precio: 120.0,
      minimo: 95.0,
      aceptaOfertas: true,
      estado: 'Publicado',
      publicadoEn: new Date(),
      fotos: {
        create: [
          { url: 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=600', orden: 0 }
        ]
      }
    }
  })
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541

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
