import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import type { ImportFile, Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireGroup } from '#source/application/access';
import { auditStamp } from '#source/application/audit';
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
  upload: ImportFile,
): Promise<string> {
  await requireGroup(ports, actor.id, groupId);
  const fileName = upload.fileName.trim();
  const isNamed = fileName.length > 0 && fileName.length <= MAXIMUM_FILE_NAME_LENGTH;
  if (!isNamed || !isGzip(upload.content)) {
    throw new ValidationError([FILE_PROBLEM]);
  }
  const stamp = auditStamp(ports, actor);
  await ports.importFiles.removeBefore(retentionStart(stamp.at), stamp);
  const id = ports.identifiers();
  await ports.importFiles.save(groupId, id, { content: upload.content, fileName }, stamp);
  return id;
}

function isGzip(content: Uint8Array): boolean {
  const [firstByte, secondByte] = content;
  return (
    content.length <= MAXIMUM_COMPRESSED_BYTE_COUNT &&
    firstByte === GZIP_FIRST_BYTE &&
    secondByte === GZIP_SECOND_BYTE
  );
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

export function keptImportFileIds(ports: Ports, groupId: string): Promise<ReadonlyArray<string>> {
  return ports.importFiles.idsFor(groupId, retentionStart(ports.clock()));
}

export function retentionStart(now: string): string {
  return new Date(
    instantFrom(now).getTime() - IMPORT_FILE_RETENTION_DAY_COUNT * DAY_IN_MILLISECONDS,
  ).toISOString();
}
