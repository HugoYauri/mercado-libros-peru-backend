import { Router } from 'express'
import { verificarToken } from '../middlewares/auth.js'
import { listar, mis, detalle, crear, estado, editar, duplicar } from '../controllers/avisosController.js'
export const avisosRouter = Router()
avisosRouter.get('/', listar)
avisosRouter.get('/mis', verificarToken, mis)
avisosRouter.get('/:id', detalle)
avisosRouter.post('/', verificarToken, crear)
avisosRouter.patch('/:id/estado', verificarToken, estado)
avisosRouter.put('/:id', verificarToken, editar)

avisosRouter.post('/:id/duplicar', verificarToken, duplicar)
