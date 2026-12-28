import type { InferOutput } from 'valibot';
import { boolean, nullable, object, string } from 'valibot';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { AbsentResourceError } from '#source/application/absent-resource-error';
import { auditStamp } from '#source/application/audit';
import { checkedEmail } from '#source/application/people';
import { ValidationError } from '#source/application/validation-error';
import { AccessProblem } from '#source/domain/access';
import { listSchema } from '#source/domain/list-schema';

export function isAccessAdministrator(ports: Ports, email: string): boolean {
  return ports.accessAdministrators.includes(checkedEmail(email));
}

export async function isAllowedIn(ports: Ports, email: string): Promise<boolean> {
  return (
    isAccessAdministrator(ports, email) || (await ports.accessEmails.isListed(checkedEmail(email)))
  );
}

export async function accessEmails(ports: Ports, actor: Person): Promise<AccessEmailList> {
  requireAccessAdministrator(ports, actor);
  const listed = await ports.accessEmails.all();
  const administrators = ports.accessAdministrators.map((email) => ({
    addedAt: null,
    addedByName: null,
    email,
    isAdministrator: true,
  }));
  const others = listed.flatMap(({ addedAt, addedByName, email }) =>
    isAccessAdministrator(ports, email)
      ? []
      : [{ addedAt, addedByName, email, isAdministrator: false }],
  );
  return { emails: [administrators, others].flat() };
}

export async function allowEmail(
  ports: Ports,
  actor: Person,
  email: string,
): Promise<AccessEmailList> {
  requireAccessAdministrator(ports, actor);
  const allowed = checkedEmail(email);
  if (await isAllowedIn(ports, allowed)) {
    throw new ValidationError([AccessProblem.ALREADY_ALLOWED]);
  }
  await ports.accessEmails.add(allowed, auditStamp(ports, actor));
  return accessEmails(ports, actor);
}

export async function blockEmail(
  ports: Ports,
  actor: Person,
  email: string,
): Promise<AccessEmailList> {
  requireAccessAdministrator(ports, actor);
  const blocked = checkedEmail(email);
  if (isAccessAdministrator(ports, blocked)) {
    throw new ValidationError([AccessProblem.ADMINISTRATOR]);
  }
  await ports.accessEmails.remove(blocked, auditStamp(ports, actor));
  return accessEmails(ports, actor);
}

function requireAccessAdministrator(ports: Ports, actor: Person): void {
  if (!isAccessAdministrator(ports, actor.email)) {
    throw new AbsentResourceError('access e-mails');
  }
}

const allowedEmailSchema = object({
  addedAt: nullable(string()),
  addedByName: nullable(string()),
  email: string(),
  isAdministrator: boolean(),
});
export const accessEmailListSchema = object({ emails: listSchema(allowedEmailSchema) });

export type AccessEmailList = InferOutput<typeof accessEmailListSchema>;
