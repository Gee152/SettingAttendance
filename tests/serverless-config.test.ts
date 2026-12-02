import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getDatabaseConfig, getJwtSecret } from "../src/config/env";
import app from "../api/index";

describe("Backend Serverless & Supabase Configuration", () => {
  it("getDatabaseConfig deve habilitar SSL e pool enxuto quando VERCEL=1 e DATABASE_URL apontar para Supabase", () => {
    const prevEnv = { ...process.env };
    try {
      process.env.VERCEL = "1";
      process.env.NODE_ENV = "production";
      process.env.DATABASE_URL = "postgresql://postgres.ref:pass@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true";
      delete process.env.DB_SSL;
      delete process.env.DB_SYNCHRONIZE;
      delete process.env.DB_POOL_MAX;

      const cfg = getDatabaseConfig();
      assert.equal(cfg.url, process.env.DATABASE_URL);
      assert.deepEqual(cfg.ssl, { rejectUnauthorized: false });
      assert.equal(cfg.synchronize, false);
      assert.equal(cfg.poolMax, 2);
    } finally {
      process.env = prevEnv;
    }
  });

  it("getJwtSecret deve exigir variável JWT_SECRET configurada em produção/Vercel", () => {
    const prevEnv = { ...process.env };
    try {
      process.env.NODE_ENV = "production";
      process.env.VERCEL = "1";
      delete process.env.JWT_SECRET;

      assert.throws(() => getJwtSecret(), /JWT_SECRET/);

      process.env.JWT_SECRET = "super-secret-prod-key";
      assert.equal(getJwtSecret(), "super-secret-prod-key");
    } finally {
      process.env = prevEnv;
    }
  });

  it("api/index.ts deve exportar uma aplicação Express válida pronta para Vercel Serverless", () => {
    assert.equal(typeof app, "function");
    assert.equal(typeof app.use, "function");
  });
});
