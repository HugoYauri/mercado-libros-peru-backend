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
      rol: 'usuario'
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

  const usuariosCreados = {}
  for (const u of usuariosSeed) {
    const claveHash = await bcrypt.hash(u.clave, 10)
    const usuario = await prisma.usuario.upsert({
      where: { correo: u.correo },
      update: {
        nombres: u.nombres,
        apellidos: u.apellidos,
        carrera: u.carrera,
        ciclo: u.ciclo,
        telefono: u.telefono,
        rol: u.rol
      },
      create: {
        correo: u.correo,
        claveHash,
        nombres: u.nombres,
        apellidos: u.apellidos,
        carrera: u.carrera,
        ciclo: u.ciclo,
        telefono: u.telefono,
        rol: u.rol
      }
    })
    usuariosCreados[u.correo] = usuario
  }

  // 3. Avisos iniciales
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
