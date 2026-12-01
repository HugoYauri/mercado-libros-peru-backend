import { Router } from 'express'
import { obtenerPerfilVendedor } from '../controllers/vendedoresController.js'

export const vendedoresRouter = Router()

vendedoresRouter.get('/:correo', obtenerPerfilVendedor)
