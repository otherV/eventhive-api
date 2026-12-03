export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: Array<{ field: string; message: string }>;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, errors?: Array<{ field: string; message: string }>, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = isOperational;
    
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, errors?: Array<{ field: string; message: string }>) {
    return new AppError(message, 400, errors);
  }

  static unauthorized(message: string = 'Unauthorized') {
    return new AppError(message, 401);
  }

  static forbidden(message: string = 'Forbidden') {
    return new AppError(message, 403);
  }

  static notFound(message: string = 'Resource not found') {
    return new AppError(message, 404);
  }

  static conflict(message: string = 'Conflict') {
    return new AppError(message, 409);
  }

  static internal(message: string = 'Internal server error') {
    return new AppError(message, 500, undefined, false);
  }
}