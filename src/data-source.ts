import { DataSource } from 'typeorm'
import { UserEntity } from './infra/database/entity/user.entity'
import { ContactEntity } from './infra/database/entity/contact.entity'
import { CampaignEntity } from './infra/database/entity/campaign.entity'
import { MessageEntity } from './infra/database/entity/message.entity'
import { ProposalModel } from './infra/database/entity/proposal.entity'
import { PermissionEntity } from './infra/database/entity/permission.entity'
import { KanbanStepModel } from './infra/database/entity/kanbanStep.entity'
import { StepProspectoEntity } from './infra/database/entity/stepProspecto.entity'
import { getDatabaseConfig } from './config/env'

const dbConfig = getDatabaseConfig()

export const AppDataSource = new DataSource({
  type: 'postgres',
  ...(dbConfig.url
    ? { url: dbConfig.url }
    : {
        host: dbConfig.host,
        port: dbConfig.port,
        username: dbConfig.username,
        password: dbConfig.password,
        database: dbConfig.database,
      }),
  ssl: dbConfig.ssl,
  entities: [
    UserEntity,
    ContactEntity,
    MessageEntity,
    CampaignEntity,
    ProposalModel,
    PermissionEntity,
    KanbanStepModel,
    StepProspectoEntity,
  ],
  migrations: ['src/migration/*.ts'],
  synchronize: dbConfig.synchronize,
  dropSchema: false,
  logging: false,
  extra: {
    max: dbConfig.poolMax,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000,
  },
})

let initPromise: Promise<DataSource> | null = null

/**
 * Ensures TypeORM DataSource is initialized once per runtime instance.
 * Prevents cold-start race conditions in Serverless environments.
 */
export async function ensureDataSourceInitialized(): Promise<DataSource> {
  if (AppDataSource.isInitialized) {
    return AppDataSource
  }

  if (!initPromise) {
    initPromise = AppDataSource.initialize()
      .then((ds) => {
        console.log('DB conectado!')
        return ds
      })
      .catch((err) => {
        initPromise = null
        console.error('Erro ao conectar no DB', err)
        throw err
      })
  }

  return initPromise
}

// Eager initialization for local dev / persistent server; serverless awaits ensureDataSourceInitialized()
if (process.env.VERCEL !== '1' && process.env.NODE_ENV !== 'test') {
  ensureDataSourceInitialized().catch(() => {
    // Error already logged in ensureDataSourceInitialized
  })
}
