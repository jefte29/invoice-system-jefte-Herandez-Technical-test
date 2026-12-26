export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusHint: number = 422,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationDomainError extends DomainError {
  constructor(message: string, code = 'VALIDATION_ERROR') {
    super(code, message, 400);
  }
}

export class ResourceInUseError extends DomainError {
  constructor(message: string, code = 'RESOURCE_IN_USE') {
    super(code, message, 409);
  }
}
