<<<<<<< HEAD
export { prisma } from './database.js'
=======
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import 'dotenv/config'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
export const prisma = new PrismaClient({ adapter })
>>>>>>> 7294f5a4a642f8a7e64cc6d105e791ca33fc5541
