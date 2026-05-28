import { JsonStore } from './json-store.js';

export type MemberSite = {
  url: string;
  title?: string;
  updatedAtIso: string;
  updatedByUserId: string;
};

type SitesDbV1 = {
  sitesByUserId: Record<string, (MemberSite & { userId: string })>;
};

type SitesDb = {
  sitesByUserId: Record<string, MemberSite[]>;
};

export class SitesService {
  private store = new JsonStore<SitesDb>('data/sites.json', { sitesByUserId: {} });

  private async readDbMigrated(): Promise<SitesDb> {
    const raw = (await this.store.read()) as unknown;

    if (
      raw &&
      typeof raw === 'object' &&
      'sitesByUserId' in raw &&
      raw.sitesByUserId &&
      typeof raw.sitesByUserId === 'object' &&
      !Array.isArray(raw.sitesByUserId)
    ) {
      const v = raw as SitesDb | SitesDbV1;
      const firstVal = Object.values((v as any).sitesByUserId)[0];
      // v2: arrays per user
      if (Array.isArray(firstVal) || firstVal === undefined) return v as SitesDb;

      // v1: single site object per user -> migrate to array per user
      const v1 = v as SitesDbV1;
      const migrated: SitesDb = {
        sitesByUserId: Object.fromEntries(
          Object.entries(v1.sitesByUserId).map(([userId, site]) => {
            const { userId: _ignored, ...rest } = site;
            return [userId, [rest]];
          })
        )
      };
      await this.store.write(migrated);
      return migrated;
    }

    return { sitesByUserId: {} };
  }

  async upsertSite(input: {
    userId: string;
    url: string;
    title?: string;
    updatedByUserId: string;
  }): Promise<{ site: MemberSite; created: boolean }> {
    const db = await this.readDbMigrated();
    const list = db.sitesByUserId[input.userId] ?? [];

    const site: MemberSite = {
      url: input.url,
      title: input.title,
      updatedAtIso: new Date().toISOString(),
      updatedByUserId: input.updatedByUserId
    };

    const existingIdx = list.findIndex((s) => s.url === input.url);
    const created = existingIdx === -1;
    if (created) {
      list.push(site);
    } else {
      list[existingIdx] = site;
    }

    db.sitesByUserId[input.userId] = list;
    await this.store.write(db);
    return { site, created };
  }

  async removeSite(userId: string, url?: string): Promise<{ removedCount: number }> {
    const db = await this.readDbMigrated();
    const list = db.sitesByUserId[userId] ?? [];

    if (!url) {
      const removedCount = list.length;
      if (removedCount === 0) return { removedCount: 0 };
      delete db.sitesByUserId[userId];
      await this.store.write(db);
      return { removedCount };
    }

    const next = list.filter((s) => s.url !== url);
    const removedCount = list.length - next.length;
    if (removedCount === 0) return { removedCount: 0 };

    if (next.length === 0) delete db.sitesByUserId[userId];
    else db.sitesByUserId[userId] = next;
    await this.store.write(db);
    return { removedCount };
  }

  async getSites(userId: string): Promise<MemberSite[]> {
    const db = await this.readDbMigrated();
    return db.sitesByUserId[userId] ?? [];
  }

  async listAll(): Promise<Array<{ userId: string; sites: MemberSite[] }>> {
    const db = await this.readDbMigrated();
    return Object.entries(db.sitesByUserId).map(([userId, sites]) => ({ userId, sites }));
  }
}

