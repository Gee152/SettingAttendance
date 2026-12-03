-- ============================================================================
-- Schema & Índices Otimizados para Supabase PostgreSQL (Free Tier)
-- Execute este script no SQL Editor do Supabase antes do primeiro deploy
-- com DB_SYNCHRONIZE=false na Vercel.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Enums
DO $$ BEGIN
  CREATE TYPE public.proposal_status_enum AS ENUM ('PENDENTE', 'EM_ANALISE', 'APROVADO', 'REJEITADO', 'CANCELADO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.campaigns_status_enum AS ENUM ('draft', 'scheduled', 'sent', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.messages_status_enum AS ENUM ('created', 'sent', 'delivered', 'read', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Tabelas
CREATE TABLE IF NOT EXISTS public.users (
  user_id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar NOT NULL,
  email varchar NOT NULL UNIQUE,
  "passwordHash" varchar NOT NULL,
  role varchar NOT NULL DEFAULT 'VENDEDOR',
  supervisor_id varchar(255),
  "isActive" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  permission_id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id varchar(255),
  module varchar(100) NOT NULL DEFAULT 'all',
  can_read boolean NOT NULL DEFAULT true,
  can_write boolean NOT NULL DEFAULT true,
  can_delete boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.proposal (
  proposal_id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  address varchar(255) NOT NULL,
  cod_operator varchar(100) NOT NULL,
  holder varchar(255) NOT NULL,
  dependents boolean NOT NULL DEFAULT false,
  dependents_list jsonb,
  date_of_birth date NOT NULL,
  cpf varchar(15) NOT NULL,
  identity varchar(20),
  proposal_number varchar(100) NOT NULL,
  whatsapp varchar(15) NOT NULL,
  zip_code varchar(15) NOT NULL,
  number_resident varchar(1000) NOT NULL,
  uf varchar(2) NOT NULL,
  contact varchar(255) NOT NULL,
  email varchar(255) NOT NULL,
  contract_readjustment date NOT NULL,
  contract_implementation date NOT NULL,
  bill_expiration date NOT NULL,
  contract_price numeric(10, 2) NOT NULL,
  lead varchar(255) NOT NULL,
  plan varchar(255) NOT NULL,
  type_of_contract varchar(100) NOT NULL,
  office varchar(255) NOT NULL,
  broker varchar(255) NOT NULL,
  adm_fee numeric(10, 2) NOT NULL,
  supervisor varchar(255) NOT NULL,
  status public.proposal_status_enum NOT NULL DEFAULT 'PENDENTE',
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.contact (
  contact_id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id varchar NOT NULL,
  phone_number varchar(15) NOT NULL,
  name varchar(120) NOT NULL,
  tags varchar(120),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.campaigns (
  campaign_id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_name varchar(100),
  messages varchar(500) NOT NULL,
  scheduled_at timestamp,
  status public.campaigns_status_enum NOT NULL DEFAULT 'draft',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
  message_id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  content text NOT NULL,
  status public.messages_status_enum NOT NULL DEFAULT 'created',
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kanban_steps (
  step_id varchar(100) PRIMARY KEY,
  label varchar(255) NOT NULL,
  color varchar(50) NOT NULL,
  badge_bg varchar(100) NOT NULL DEFAULT 'bg-primary/15',
  badge_text varchar(100) NOT NULL DEFAULT 'text-primary',
  badge_border varchar(100) NOT NULL DEFAULT 'border-primary/30',
  step_order integer NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."stepsPropscto" (
  uuid uuid PRIMARY KEY,
  proposal_id varchar(120) NOT NULL,
  from_step varchar(120),
  to_step varchar(120) NOT NULL,
  description text NOT NULL,
  history jsonb,
  user_id varchar(120),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

-- 3. Índices de Performance (reduz CPU/latência na instância Nano do Supabase)
CREATE INDEX IF NOT EXISTS idx_proposal_is_active_created_at ON public.proposal (is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_proposal_status ON public.proposal (status);
CREATE INDEX IF NOT EXISTS idx_proposal_broker_lower ON public.proposal (LOWER(broker));
CREATE INDEX IF NOT EXISTS idx_proposal_supervisor_lower ON public.proposal (LOWER(supervisor));
CREATE INDEX IF NOT EXISTS idx_permissions_user_id ON public.permissions (user_id);
CREATE INDEX IF NOT EXISTS idx_users_supervisor_id ON public.users (supervisor_id);
CREATE INDEX IF NOT EXISTS idx_steps_prospecto_proposal_id ON public."stepsPropscto" (proposal_id);

-- 4. Segurança (Row Level Security): bloqueia acesso via chaves anon/authenticated do Data API,
-- mantendo acesso exclusivo para o backend Express/TypeORM (role postgres).
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kanban_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."stepsPropscto" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
