import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EcosystemAsset, ForumPost, ResourceItem } from '../shared/types';
import { seedAssets, seedForumPosts, seedResources } from './data';

export interface EcosystemDatabase {
  assets: EcosystemAsset[];
  forumPosts: ForumPost[];
  resources: ResourceItem[];
}

const moduleDir = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(moduleDir, '../../data/ecosystem.db.json');

export function loadDatabase(): EcosystemDatabase {
  if (!existsSync(dbPath)) {
    const initial: EcosystemDatabase = {
      assets: seedAssets,
      forumPosts: seedForumPosts,
      resources: seedResources
    };
    persistDatabase(initial);
    return initial;
  }

  return JSON.parse(readFileSync(dbPath, 'utf-8')) as EcosystemDatabase;
}

export function persistDatabase(database: EcosystemDatabase) {
  mkdirSync(dirname(dbPath), { recursive: true });
  writeFileSync(dbPath, `${JSON.stringify(database, null, 2)}\n`, 'utf-8');
}

export function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
