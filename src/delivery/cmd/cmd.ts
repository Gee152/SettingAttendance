import express from 'express'
import http from 'http'
import cors from 'cors'
import bodyParser from 'body-parser'
import swaggerUi from 'swagger-ui-express'
import { swaggerDocument } from '../swagger'
import { Router } from '../router'
import { AppDataSource, ensureDataSourceInitialized } from '../../data-source'

class CmdRest {
  private app: express.Application

  constructor() {
    this.app = express()
    this.middleware()
    this.health()
    this.swagger()
    this.router()
  }

  private health() {
    this.app.get('/health', async (_req, res) => {
      try {
        await ensureDataSourceInitialized()
        await AppDataSource.query('SELECT 1')
        res.status(200).json({
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Database connection failed'
        res.status(503).json({
          status: 'error',
          database: 'disconnected',
          message,
          timestamp: new Date().toISOString(),
        })
      }
    })
  }

  private swagger() {
    this.app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument))
    this.app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerDocument))
  }

  private router() {
    new Router(this.app)
  }

  private middleware() {
    const allowedOrigins = [
      'http://localhost:3000',
      process.env.FRONTEND_URL,
    ].filter(Boolean) as string[]

    this.app.use(cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true)
        if (
          allowedOrigins.includes(origin) ||
          origin.endsWith('.vercel.app') ||
          origin.includes('localhost')
        ) {
          return callback(null, true)
        }
        return callback(new Error(`Origem não permitida por CORS: ${origin}`))
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }))

    const bodyLimit = process.env.VERCEL === '1' ? '4mb' : '100mb'
    this.app.use(bodyParser.json({ limit: bodyLimit }))
    this.app.use(bodyParser.urlencoded({ extended: false }))

    // Ensure TypeORM DataSource is initialized on every cold start in Serverless runtimes
    this.app.use(async (req, res, next) => {
      if (req.path === '/health' || req.path.startsWith('/docs') || req.path.startsWith('/swagger')) {
        return next()
      }
      try {
        await ensureDataSourceInitialized()
        return next()
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Erro ao conectar no banco de dados'
        return res.status(503).json({ error: 'Database unavailable', message })
      }
    })
  }

  public getApp(): express.Application {
    return this.app
  }

  public server(): void {
    const server = http.createServer(this.app)
    const port = Number(process.env.PORT) || 3333

    server.listen(port, () => {
      console.log(`app is running... at port ${port}`)
      console.log(`Swagger documentation available at http://localhost:${port}/docs`)
    })
  }
}

export {
  CmdRest
}
