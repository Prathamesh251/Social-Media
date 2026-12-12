#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/59b4b5b8dcfd4423d080c43f753573de1f72b28ad486f37fb35d2313e1133d3c/contract';
import startContract from '../../snapshots/59b4b5b8dcfd4423d080c43f753573de1f72b28ad486f37fb35d2313e1133d3c/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7956162b34e00ad04c51d52f706b8f70e192d120571d85a50a21ef0621426fa1/contract';
import endContract from '../../snapshots/7956162b34e00ad04c51d52f706b8f70e192d120571d85a50a21ef0621426fa1/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Report',
        columns: [
          col('commentId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('communityId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('postId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('reason', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reporterId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Report',
        index: 'Report_commentId_idx_b5a4f615',
        columns: ['commentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Report',
        index: 'Report_communityId_idx_e2c72225',
        columns: ['communityId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Report',
        index: 'Report_communityId_status_idx_20f06713',
        columns: ['communityId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Report',
        index: 'Report_postId_idx_a7a72715',
        columns: ['postId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Report',
        index: 'Report_reporterId_idx_aa245831',
        columns: ['reporterId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Report',
        foreignKey: {
          name: 'Report_commentId_fkey',
          columns: ['commentId'],
          references: { schema: 'public', table: 'Comment', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Report',
        foreignKey: {
          name: 'Report_communityId_fkey',
          columns: ['communityId'],
          references: { schema: 'public', table: 'Community', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Report',
        foreignKey: {
          name: 'Report_postId_fkey',
          columns: ['postId'],
          references: { schema: 'public', table: 'Post', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Report',
        foreignKey: {
          name: 'Report_reporterId_fkey',
          columns: ['reporterId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
