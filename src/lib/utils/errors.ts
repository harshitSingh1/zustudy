import type { TranslationKey } from '@/i18n';
import { RepositoryError, type RepositoryErrorCode } from '@/services/repositories/errors';

const messageKeyByCode: Record<RepositoryErrorCode, TranslationKey> = {
  not_found: 'errors.notFound',
  validation: 'errors.validation',
  conflict: 'errors.conflict',
  storage: 'errors.storage',
  unauthorized: 'errors.unauthorized',
  unknown: 'errors.unknown',
};

export function getErrorMessageKey(error: unknown): TranslationKey {
  if (error instanceof RepositoryError) {
    return messageKeyByCode[error.code];
  }
  return 'errors.unknown';
}
