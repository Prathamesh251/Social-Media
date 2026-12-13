#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7956162b34e00ad04c51d52f706b8f70e192d120571d85a50a21ef0621426fa1/contract';
import startContract from '../../snapshots/7956162b34e00ad04c51d52f706b8f70e192d120571d85a50a21ef0621426fa1/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/cb3da5383c8774fd315a96a480bb503778283bbba1018cc6b25a139d1960f84f/contract';
import endContract from '../../snapshots/cb3da5383c8774fd315a96a480bb503778283bbba1018cc6b25a139d1960f84f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Community',
        column: col('avatarUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
