import 'server-only';

import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let database: DatabaseSync | undefined;
let databasePath: string | undefined;

export function getSqliteClient(path: string) {
  if (database) {
    if (databasePath !== path) {
      throw new Error('The sanitiser database client is already connected to another file.');
    }
    return database;
  }

  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const connection = new DatabaseSync(path);
  connection.exec(
    'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;',
  );
  database = connection;
  databasePath = path;
  return connection;
}
