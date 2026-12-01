import { Router } from 'express'
import { verificarToken } from '../middlewares/auth.js'
import {
  listarAcuerdos,
  ejecutarAccionAcuerdo
} from '../controllers/acuerdosController.js'

export const acuerdosRouter = Router()

acuerdosRouter.get('/', verificarToken, listarAcuerdos)
acuerdosRouter.post('/:id/accion', verificarToken, ejecutarAccionAcuerdo)
acuerdosRouter.patch('/:id/accion', verificarToken, ejecutarAccionAcuerdo)
