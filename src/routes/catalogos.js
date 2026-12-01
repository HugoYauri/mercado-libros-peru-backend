import { Router } from 'express'
import { listarCatalogos } from '../controllers/catalogosController.js'

export const catalogosRouter = Router()

catalogosRouter.get('/', listarCatalogos)
