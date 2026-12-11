#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/bbda9a62cf7604199aef7aeec2ba94549dbab975b41a5c6c0eff7c2055549801/contract';
import startContract from '../../snapshots/bbda9a62cf7604199aef7aeec2ba94549dbab975b41a5c6c0eff7c2055549801/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c525c9ad0c4a764851a450e91cb74c0e20fc13363e49d896632eae8da47815f3/contract';
import endContract from '../../snapshots/c525c9ad0c4a764851a450e91cb74c0e20fc13363e49d896632eae8da47815f3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Notification',
        column: col('commentId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notification',
        index: 'Notification_commentId_idx_b5a4f615',
        columns: ['commentId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Notification',
        foreignKey: {
          name: 'Notification_commentId_fkey',
          columns: ['commentId'],
          references: { schema: 'public', table: 'Comment', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
