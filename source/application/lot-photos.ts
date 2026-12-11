import type { Person, PhotoFile, Ports } from '#source/application/ports';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { requireOpportunity } from '#source/application/access';
import { lotPhotos } from '#source/domain/lot-photo';

export async function lotPhoto(
  ports: Ports,
  actor: Person,
  opportunityId: string,
  index: number,
): Promise<PhotoFile> {
  const opportunity = await requireOpportunity(ports, actor.id, opportunityId);
  const photo = lotPhotos(opportunity.lot, opportunity.createdAt)[index];
  if (photo == null) {
    throw new AbsentResourceError(`photo ${String(index)} of ${opportunityId}`);
  }
  const file = await ports.photos.download(photo.link);
  if (file == null) {
    throw new AbsentResourceError(`photo ${String(index)} of ${opportunityId}`);
  }
  return file;
}
