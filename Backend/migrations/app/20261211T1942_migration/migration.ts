#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/c525c9ad0c4a764851a450e91cb74c0e20fc13363e49d896632eae8da47815f3/contract';
import startContract from '../../snapshots/c525c9ad0c4a764851a450e91cb74c0e20fc13363e49d896632eae8da47815f3/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c85168dcc23fc265306515a9e828605c02a086273586bb9aeeb2a9e87171d62f/contract';
import endContract from '../../snapshots/c85168dcc23fc265306515a9e828605c02a086273586bb9aeeb2a9e87171d62f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('imageUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('avatarUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
