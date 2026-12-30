export class StorageError extends Error {
  readonly causeValue: unknown;

  constructor(message: string, causeValue?: unknown) {
    super(message);
    this.name = 'StorageError';
    this.causeValue = causeValue;
  }
}

export function toStorageError(error: unknown, fallback: string): StorageError {
  if (error instanceof StorageError) return error;
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return new StorageError(
      'Local storage is full. Export a backup, then remove unused items.',
      error,
    );
  }
  if (error instanceof Error) return new StorageError(error.message || fallback, error);
  return new StorageError(fallback, error);
}
