import { Router } from 'express'
import { verificarToken } from '../middlewares/auth.js'
import {
  listarFavoritos,
  agregarFavorito,
  quitarFavorito
} from '../controllers/favoritosController.js'

export const favoritosRouter = Router()

favoritosRouter.get('/', verificarToken, listarFavoritos)
favoritosRouter.post('/:avisoId', verificarToken, agregarFavorito)
favoritosRouter.delete('/:avisoId', verificarToken, quitarFavorito)
