import { getPool } from './mysql.js';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';

export type MemberSite = {
  url: string;
  title?: string;
  updatedAtIso: string;
  updatedByUserId: string;
};

type SiteIdRow = RowDataPacket & { id: number };
type MemberSiteRow = RowDataPacket & {
  url: string;
  title: string | null;
  updated_at: Date;
  updated_by_user_id: string;
};
type MemberSiteAllRow = RowDataPacket & {
  user_id: string;
  url: string;
  title: string | null;
  updated_at: Date;
  updated_by_user_id: string;
};

export class SitesService {
  async upsertSite(input: {
    guildId: string;
    userId: string;
    url: string;
    title?: string;
    updatedByUserId: string;
  }): Promise<{ site: MemberSite; created: boolean }> {
    const pool = getPool();
    const site: MemberSite = {
      url: input.url,
      title: input.title,
      updatedAtIso: new Date().toISOString(),
      updatedByUserId: input.updatedByUserId
    };

    // Check existence (created vs updated)
    const [rows] = await pool.execute<SiteIdRow[]>(
      `
        SELECT id
        FROM member_sites
        WHERE guild_id = ? AND user_id = ? AND url = ?
        LIMIT 1
      `,
      [input.guildId, input.userId, input.url]
    );
    const exists = rows.length > 0;
    const created = !exists;

    if (!exists) {
      await pool.execute(
        `
          INSERT INTO member_sites (
            guild_id, user_id, url, title, updated_at, updated_by_user_id
          ) VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
          input.guildId,
          input.userId,
          input.url,
          input.title ?? null,
          new Date(),
          input.updatedByUserId
        ]
      );
    } else {
      await pool.execute(
        `
          UPDATE member_sites
          SET title = ?, updated_at = ?, updated_by_user_id = ?
          WHERE guild_id = ? AND user_id = ? AND url = ?
        `,
        [
          input.title ?? null,
          new Date(),
          input.updatedByUserId,
          input.guildId,
          input.userId,
          input.url
        ]
      );
    }

    return { site, created };
  }

  async removeSite(input: {
    guildId: string;
    userId: string;
    url?: string;
  }): Promise<{ removedCount: number }> {
    const pool = getPool();
    if (!input.url) {
      const [res] = await pool.execute<ResultSetHeader>(
        `DELETE FROM member_sites WHERE guild_id = ? AND user_id = ?`,
        [input.guildId, input.userId]
      );
      const removedCount = res.affectedRows ?? 0;
      return { removedCount };
    }

    const [res] = await pool.execute<ResultSetHeader>(
      `DELETE FROM member_sites WHERE guild_id = ? AND user_id = ? AND url = ?`,
      [input.guildId, input.userId, input.url]
    );
    const removedCount = res.affectedRows ?? 0;
    return { removedCount };
  }

  async getSites(input: { guildId: string; userId: string }): Promise<MemberSite[]> {
    const pool = getPool();
    const [rows] = await pool.execute<MemberSiteRow[]>(
      `
        SELECT url, title, updated_at, updated_by_user_id
        FROM member_sites
        WHERE guild_id = ? AND user_id = ?
        ORDER BY updated_at DESC
      `,
      [input.guildId, input.userId]
    );

    return rows.map((r) => ({
      url: r.url,
      title: r.title ?? undefined,
      updatedAtIso: r.updated_at.toISOString(),
      updatedByUserId: r.updated_by_user_id
    }));
  }

  async listAll(input: { guildId: string }): Promise<Array<{ userId: string; sites: MemberSite[] }>> {
    const pool = getPool();
    const [rows] = await pool.execute<MemberSiteAllRow[]>(
      `
        SELECT user_id, url, title, updated_at, updated_by_user_id
        FROM member_sites
        WHERE guild_id = ?
        ORDER BY user_id ASC, updated_at DESC
      `,
      [input.guildId]
    );

    const byUser = new Map<string, MemberSite[]>();
    for (const r of rows) {
      const list = byUser.get(r.user_id) ?? [];
      list.push({
        url: r.url,
        title: r.title ?? undefined,
        updatedAtIso: r.updated_at.toISOString(),
        updatedByUserId: r.updated_by_user_id
      });
      byUser.set(r.user_id, list);
    }

    return [...byUser.entries()].map(([userId, sites]) => ({ userId, sites }));
  }
}

