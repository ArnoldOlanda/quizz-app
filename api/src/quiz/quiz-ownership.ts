import { ForbiddenException } from '@nestjs/common';
import { Role } from '../auth/enums/validRoles.enum';

/** The authenticated user as far as ownership checks are concerned. */
export interface OwnershipActor {
  id: string;
  roles?: { name: string }[];
}

export function isAdmin(actor: OwnershipActor): boolean {
  return (
    Array.isArray(actor.roles) &&
    actor.roles.some((role) => role.name === Role.ADMIN)
  );
}

/**
 * A quiz is writable by its owner. A quiz with no owner (user = null) is
 * writable by admins only. Admins are NOT superusers over owned quizzes.
 */
export function assertCanModifyQuiz(
  quiz: { user?: { id: string } | null },
  actor: OwnershipActor,
): void {
  const owner = quiz.user ?? null;
  const allowed = owner ? owner.id === actor.id : isAdmin(actor);
  if (!allowed) {
    throw new ForbiddenException('You are not allowed to modify this quiz');
  }
}
