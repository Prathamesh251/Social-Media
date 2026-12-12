#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/59b4b5b8dcfd4423d080c43f753573de1f72b28ad486f37fb35d2313e1133d3c/contract';
import endContract from '../../snapshots/59b4b5b8dcfd4423d080c43f753573de1f72b28ad486f37fb35d2313e1133d3c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ae7aaf0185743471c7ae2a200c5aac56755d592c11d142442260924e9ad254cf/contract';
import startContract from '../../snapshots/ae7aaf0185743471c7ae2a200c5aac56755d592c11d142442260924e9ad254cf/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('communityId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('isPinned', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'Post',
        index: 'Post_communityId_createdAt_idx_d562a0ed',
        columns: ['communityId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Post',
        index: 'Post_communityId_idx_e2c72225',
        columns: ['communityId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Post',
        foreignKey: {
          name: 'Post_communityId_fkey',
          columns: ['communityId'],
          references: { schema: 'public', table: 'Community', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
