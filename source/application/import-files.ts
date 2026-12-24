import type { ImportFile, Person, Ports } from '#source/application/ports';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireGroup } from '#source/application/access';
import { ValidationError } from '#source/application/validation-error';
import { DAY_IN_MILLISECONDS } from '#source/domain/calendar';
import { IMPORT_FILE_RETENTION_DAY_COUNT } from '#source/domain/import-file';

const MAXIMUM_COMPRESSED_BYTE_COUNT = 1_400_000;
const MAXIMUM_FILE_NAME_LENGTH = 255;
const GZIP_FIRST_BYTE = 31;
const GZIP_SECOND_BYTE = 139;
const FILE_PROBLEM = 'import-file';

export async function keepImportFile(
  ports: Ports,
  actor: Person,
  groupId: string,
  upload: ImportUpload,
): Promise<string> {
  await requireGroup(ports, actor.id, groupId);
  const fileName = upload.fileName.trim();
  if (
    fileName.length === 0 ||
    fileName.length > MAXIMUM_FILE_NAME_LENGTH ||
    upload.content.length > MAXIMUM_COMPRESSED_BYTE_COUNT ||
    upload.content[0] !== GZIP_FIRST_BYTE ||
    upload.content[1] !== GZIP_SECOND_BYTE
  ) {
    throw new ValidationError([FILE_PROBLEM]);
  }
  const now = ports.clock();
  await ports.importFiles.removeBefore(retentionStart(now), { at: now, by: actor.id });
  const id = ports.identifiers();
  await ports.importFiles.save({
    content: upload.content,
    createdAt: now,
    createdBy: actor.id,
    fileName,
    groupId,
    id,
  });
  return id;
}

export async function importFile(
  ports: Ports,
  actor: Person,
  groupId: string,
  fileId: string,
): Promise<ImportFile> {
  await requireGroup(ports, actor.id, groupId);
  const file = await ports.importFiles.find(groupId, fileId, retentionStart(ports.clock()));
  if (file == null) {
    throw new AbsentResourceError(`import file ${fileId}`);
  }
  return file;
}

export async function keptImportFileIds(ports: Ports, groupId: string): Promise<readonly string[]> {
  return ports.importFiles.idsFor(groupId, retentionStart(ports.clock()));
}

export function retentionStart(now: string): string {
  return new Date(
    Date.parse(now) - IMPORT_FILE_RETENTION_DAY_COUNT * DAY_IN_MILLISECONDS,
  ).toISOString();
}

export type ImportUpload = { content: Uint8Array<ArrayBuffer>; fileName: string };
