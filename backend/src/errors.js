class AppError extends Error {
  constructor(message, status) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
  }
}

class ValidationError extends AppError {
  constructor(errors) {
    super('Validation failed', 400);
    this.errors = errors;
  }
}

class ConflictError extends AppError {
  constructor(message, current) {
    super(message, 409);
    if (current !== undefined) this.current = current;
  }
}

class InvalidCredentialsError extends AppError {
  constructor() {
    super('Invalid email or password', 401);
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Not found') {
    super(message, 404);
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403);
  }
}

module.exports = {
  AppError,
  ValidationError,
  ConflictError,
  InvalidCredentialsError,
  NotFoundError,
  ForbiddenError
};
