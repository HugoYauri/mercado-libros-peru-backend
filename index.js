import express from 'express'
import bodyParser from 'body-parser'
import cors from 'cors'
import 'dotenv/config'
import { corsOptions } from './cors.js'

import { authRouter } from './src/routes/auth.js'
import { catalogosRouter } from './src/routes/catalogos.js'
import { avisosRouter } from './src/routes/avisos.js'
import { ofertasRouter } from './src/routes/ofertas.js'
import { acuerdosRouter } from './src/routes/acuerdos.js'
import { calificacionesRouter } from './src/routes/calificaciones.js'
import { adminRouter } from './src/routes/admin.js'

const PORT = process.env.PORT || 3000
const app = express()

// Middlewares
app.use(bodyParser.urlencoded({ extended: true }))
app.use(bodyParser.json())
app.use(cors(corsOptions))

// Health check (igual que en el taller del profesor)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', fecha: new Date() })
})

// Rutas API
app.use('/api/auth', authRouter)
app.use('/api/catalogos', catalogosRouter)
app.use('/api/avisos', avisosRouter)
app.use('/api/ofertas', ofertasRouter)
app.use('/api/acuerdos', acuerdosRouter)
app.use('/api/calificaciones', calificacionesRouter)
app.use('/api/admin', adminRouter)

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`MercadoLibros API funcionando en puerto ${PORT}`)
})
