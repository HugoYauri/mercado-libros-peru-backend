import { Router } from 'express'
import { verificarToken } from '../middlewares/auth.js'
import {
  listarOfertas,
  crearOferta,
  responderOferta
} from '../controllers/ofertasController.js'

export const ofertasRouter = Router()

ofertasRouter.get('/', verificarToken, listarOfertas)
ofertasRouter.post('/', verificarToken, crearOferta)
ofertasRouter.post('/:id/responder', verificarToken, responderOferta)
ofertasRouter.patch('/:id/responder', verificarToken, responderOferta)
