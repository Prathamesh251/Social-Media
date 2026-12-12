#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4d883ec2d2a20be776f8493d842b59cdf472296dc902d5d4da97ffd8761ff2a0/contract';
import endContract from '../../snapshots/4d883ec2d2a20be776f8493d842b59cdf472296dc902d5d4da97ffd8761ff2a0/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c85168dcc23fc265306515a9e828605c02a086273586bb9aeeb2a9e87171d62f/contract';
import startContract from '../../snapshots/c85168dcc23fc265306515a9e828605c02a086273586bb9aeeb2a9e87171d62f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Post',
        column: col('mediaUrls', 'text[]', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/text@1', many: true },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Post',
        constraint: 'Post_mediaUrls_elem_not_null_b444c885',
        expression: sql`array_position("mediaUrls", NULL) IS NULL`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
