import dotenv from 'dotenv'

dotenv.config()

const DEV_FALLBACK_JWT_SECRET = 'segredo_muitodificil'

/**
 * Returns the JWT signing/verification secret.
 * In production, requires JWT_SECRET to be explicitly configured to avoid insecure defaults.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim()
  if (secret) return secret

  if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
    throw new Error('JWT_SECRET environment variable must be configured in production.')
  }

  return DEV_FALLBACK_JWT_SECRET
}

export interface DatabaseEnvConfig {
  url?: string
  host: string
  port: number
  username: string
  password: string
  database: string
  ssl: boolean | { rejectUnauthorized: boolean }
  synchronize: boolean
  poolMax: number
}

/**
 * Resolves PostgreSQL connection parameters with support for Supabase DATABASE_URL,
 * TLS/SSL, and lean Serverless connection pooling.
 */
export function getDatabaseConfig(): DatabaseEnvConfig {
  const url = process.env.DATABASE_URL?.trim() || process.env.DATABASE_APP_POSTGRESQL_URI?.trim() || undefined
  const isProdOrVercel = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'

  const sslEnabled =
    process.env.DB_SSL === 'true' ||
    (process.env.DB_SSL !== 'false' && (Boolean(url?.includes('supabase')) || isProdOrVercel))

  const synchronize = process.env.DB_SYNCHRONIZE
    ? process.env.DB_SYNCHRONIZE === 'true'
    : !isProdOrVercel

  const defaultPoolMax = isProdOrVercel ? 2 : 10
  const parsedPoolMax = Number(process.env.DB_POOL_MAX)

  return {
    url,
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'D17m09@1992@',
    database: process.env.DB_DATABASE || 'messaging_app',
    ssl: sslEnabled ? { rejectUnauthorized: false } : false,
    synchronize,
    poolMax: Number.isFinite(parsedPoolMax) && parsedPoolMax > 0 ? parsedPoolMax : defaultPoolMax,
  }
}
