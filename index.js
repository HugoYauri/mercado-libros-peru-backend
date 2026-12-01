import express from 'express'
import bodyParser from 'body-parser'
import cors from 'cors'
import 'dotenv/config'
import { corsOptions } from './cors.js'

import { authRouter } from './src/routes/auth.js'
import { catalogosRouter } from './src/routes/catalogos.js'
import { avisosRouter } from './src/routes/avisos.js'
import { favoritosRouter } from './src/routes/favoritos.js'
import { vendedoresRouter } from './src/routes/vendedores.js'
import { ofertasRouter } from './src/routes/ofertas.js'
import { acuerdosRouter } from './src/routes/acuerdos.js'

const PORT = process.env.PORT || 3000
const app = express()

// Middlewares
app.use(bodyParser.urlencoded({ extended: true }))
app.use(bodyParser.json({ limit: '45mb' }))
app.use(cors(corsOptions))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', fecha: new Date() })
})

// Rutas API (HU1 a HU5)
app.use('/api/auth', authRouter)
app.use('/api/catalogos', catalogosRouter)
app.use('/api/avisos', avisosRouter)
app.use('/api/favoritos', favoritosRouter)
app.use('/api/vendedores', vendedoresRouter)
app.use('/api/ofertas', ofertasRouter)
app.use('/api/acuerdos', acuerdosRouter)

// Ruta de API inexistente -> 404 en JSON
app.use('/api', (req, res) => {
  res.status(404).json({ msg: 'Recurso no encontrado' })
})

// Manejador global de errores en JSON
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ msg: 'El cuerpo de la petición no es JSON válido.' })
  }
  console.error(err)
  res.status(500).json({ msg: 'Error interno del servidor' })
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MercadoLibros API funcionando en puerto ${PORT}`)
})
