import type { Database, Row } from '#source/adapters/database/database';
import type { ImportFile, ImportFileRepository } from '#source/application/ports';
import { textColumn } from '#source/adapters/database/rows';

const BYTES_PER_CHUNK = 32_768;

export function importFileRepository(database: Database): ImportFileRepository {
  return {
    find: async (groupId, fileId, since) => {
      const row = await database
        .prepare(
          'SELECT * FROM import_files WHERE group_id = ? AND id = ? AND created_at >= ? AND is_deleted = 0',
        )
        .bind(groupId, fileId, since)
        .first();
      return row == null ? null : importFileFrom(row);
    },
    idsFor: async (groupId, since) => {
      const { results } = await database
        .prepare(
          'SELECT id FROM import_files WHERE group_id = ? AND created_at >= ? AND is_deleted = 0',
        )
        .bind(groupId, since)
        .all();
      return results.map((row) => textColumn(row, 'id'));
    },
    removeBefore: async (cutoff, stamp) => {
      await database
        .prepare(
          "UPDATE import_files SET is_deleted = 1, content = '', updated_at = ?, updated_by = ? WHERE created_at < ? AND is_deleted = 0",
        )
        .bind(stamp.at, stamp.by, cutoff)
        .run();
    },
    save: async (file) => {
      await database
        .prepare(
          'INSERT INTO import_files (id, group_id, file_name, content, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          file.id,
          file.groupId,
          file.fileName,
          base64Of(file.content),
          file.createdAt,
          file.createdBy,
          file.createdAt,
          file.createdBy,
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
  return {
    content: bytesOf(textColumn(row, 'content')),
    createdAt: textColumn(row, 'created_at'),
    createdBy: textColumn(row, 'created_by'),
    fileName: textColumn(row, 'file_name'),
    groupId: textColumn(row, 'group_id'),
    id: textColumn(row, 'id'),
  };
}
