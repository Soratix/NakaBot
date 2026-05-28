import { createPool, type Pool } from 'mysql2/promise';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variable d'environnement manquante : ${name}`);
  return v;
}

function normalizeMysqlUrl(raw: string): string {
  const v = raw.trim();
  if (v.startsWith('jdbc:mysql://')) return `mysql://${v.slice('jdbc:mysql://'.length)}`;
  if (v.startsWith('mysql://')) return v;
  if (v.startsWith('mysql:')) return v.replace(/^mysql:/, 'mysql:');
  throw new Error("MYSQL_URL invalide. Format attendu : mysql://... ou jdbc:mysql://...");
}

let pool: Pool | null = null;

export function getPool(): Pool {
  if (pool) return pool;
  const url = normalizeMysqlUrl(required('MYSQL_URL'));
  pool = createPool({
    uri: url,
    connectionLimit: 10,
    timezone: 'Z',
    decimalNumbers: true
  });
  return pool;
}

export async function ensureSchema(): Promise<void> {
  const p = getPool();

  await p.execute(`
    CREATE TABLE IF NOT EXISTS member_sites (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      guild_id VARCHAR(32) NOT NULL,
      user_id VARCHAR(32) NOT NULL,
      url TEXT NOT NULL,
      title VARCHAR(255) NULL,
      updated_at DATETIME(3) NOT NULL,
      updated_by_user_id VARCHAR(32) NOT NULL,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_guild_user_url (guild_id, user_id, url(255)),
      KEY idx_guild_user (guild_id, user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
}

