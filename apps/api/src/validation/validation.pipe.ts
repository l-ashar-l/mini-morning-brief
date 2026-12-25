import { BadRequestException, ValidationPipe } from '@nestjs/common';

/** Rejects bad input with a single readable message, matching the API's other errors. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    // A misspelled ?date= must fail, not quietly return the latest brief.
    forbidNonWhitelisted: true,
    exceptionFactory: (errors) =>
      new BadRequestException(
        errors.flatMap((error) => Object.values(error.constraints ?? {})).join('; ') || 'Invalid request',
      ),
  });
}
