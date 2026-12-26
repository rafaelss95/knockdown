import type { Database, Row } from '#source/adapters/database/database';
import type { ImportFile, ImportFileRepository } from '#source/application/ports';
import { textColumn } from '#source/adapters/database/rows';

const BYTES_PER_CHUNK = 32_768;

export function importFileRepository(database: Database): ImportFileRepository {
  return {
    find: async (groupId, fileId, since): Promise<ImportFile | null> => {
      const row = await database
        .prepare(
          'SELECT content, file_name FROM import_files WHERE group_id = ? AND id = ? AND created_at >= ? AND is_deleted = 0',
        )
        .bind(groupId, fileId, since)
        .first();
      return row == null ? null : importFileFrom(row);
    },
    idsFor: async (groupId, since): Promise<ReadonlyArray<string>> => {
      const { results } = await database
        .prepare(
          'SELECT id FROM import_files WHERE group_id = ? AND created_at >= ? AND is_deleted = 0',
        )
        .bind(groupId, since)
        .all();
      return results.map((row) => textColumn(row, 'id'));
    },
    removeBefore: async (cutoff, stamp): Promise<void> => {
      await database
        .prepare(
          "UPDATE import_files SET is_deleted = 1, content = '', updated_at = ?, updated_by = ? WHERE created_at < ? AND is_deleted = 0",
        )
        .bind(stamp.at, stamp.by, cutoff)
        .run();
    },
    save: async (groupId, fileId, file, stamp): Promise<void> => {
      await database
        .prepare(
          'INSERT INTO import_files (id, group_id, file_name, content, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          fileId,
          groupId,
          file.fileName,
          base64Of(file.content),
          stamp.at,
          stamp.by,
          stamp.at,
          stamp.by,
        )
        .run();
    },
  };
}

function base64Of(bytes: Uint8Array): string {
  const pieces: string[] = [];
  for (let start = 0; start < bytes.length; start += BYTES_PER_CHUNK) {
    pieces.push(String.fromCodePoint(...bytes.subarray(start, start + BYTES_PER_CHUNK)));
  }
  return btoa(pieces.join(''));
}

function bytesOf(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (character) => character.codePointAt(0) ?? 0);
}

function importFileFrom(row: Row): ImportFile {
  return { content: bytesOf(textColumn(row, 'content')), fileName: textColumn(row, 'file_name') };
}
