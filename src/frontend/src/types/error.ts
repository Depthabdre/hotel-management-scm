// frontend/src/types/error.ts

export class HmsError extends Error {
  code: string;
  status: number;
  isNetworkError: boolean;

  constructor(message: string, code: string, status: number, isNetworkError = false) {
    super(message);
    this.name = 'HmsError';
    this.code = code;
    this.status = status;
    this.isNetworkError = isNetworkError;

    // Direct fix for native JS Error prototype chain matching
    Object.setPrototypeOf(this, HmsError.prototype);
  }
}