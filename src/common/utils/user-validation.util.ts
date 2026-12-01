import { BadRequestException } from '@nestjs/common';

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Phone rules matching Flutter UserValidationUtil.
 * Android: required. iOS: may be empty string.
 */
export function validatePhoneNumber(
  phoneNumber: string | undefined | null,
  nationality: string,
  options: { required: boolean },
): string {
  const raw = phoneNumber ?? '';
  if (!raw.trim()) {
    if (options.required) {
      throw new BadRequestException('phoneNumber is required');
    }
    return '';
  }

  const digits = digitsOnly(raw);

  if (nationality === 'Malaysian') {
    if (!digits.startsWith('0')) {
      throw new BadRequestException('Malaysian phoneNumber must start with 0');
    }
    if (digits.length < 8 || digits.length > 11) {
      throw new BadRequestException(
        'Malaysian phoneNumber must be 8–11 digits',
      );
    }

    if (digits.startsWith('01')) {
      if (digits.startsWith('011') || digits.startsWith('015')) {
        if (digits.length !== 11) {
          throw new BadRequestException(
            'Malaysian mobile 011/015 numbers must be 11 digits',
          );
        }
      } else if (digits.length !== 10) {
        throw new BadRequestException(
          'Malaysian mobile numbers must be 10 digits',
        );
      }
    } else if (/^0[3-9]/.test(digits)) {
      if (digits.length < 8 || digits.length > 10) {
        throw new BadRequestException(
          'Malaysian landline numbers must be 8–10 digits',
        );
      }
    }
  } else if (digits.length < 8 || digits.length > 15) {
    throw new BadRequestException('phoneNumber must be 8–15 digits');
  }

  return digits;
}

/**
 * Malaysian IC: 12 digits or YYMMDD-XX-ZZZZ.
 * Required when nationality is Malaysian and required=true.
 */
export function validateIdentificationNumber(
  identificationNumber: string | undefined | null,
  nationality: string,
  options: { required: boolean },
): string | null {
  const raw = identificationNumber?.trim() ?? '';
  if (!raw) {
    if (options.required && nationality === 'Malaysian') {
      throw new BadRequestException(
        'identificationNumber is required for Malaysian users',
      );
    }
    return null;
  }

  if (nationality !== 'Malaysian') {
    return raw;
  }

  const digits = digitsOnly(raw);
  if (digits.length !== 12) {
    throw new BadRequestException(
      'Malaysian identificationNumber must be 12 digits',
    );
  }

  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  const placeCode = Number(digits.slice(6, 8));

  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    throw new BadRequestException(
      'identificationNumber birth date (YYMMDD) is invalid',
    );
  }

  const now = new Date();
  const currentYear2 = now.getFullYear() % 100;
  const century = yy > currentYear2 ? 1900 : 2000;
  const birthYear = century + yy;
  const birthDate = new Date(birthYear, mm - 1, dd);

  if (
    birthDate.getFullYear() !== birthYear ||
    birthDate.getMonth() !== mm - 1 ||
    birthDate.getDate() !== dd
  ) {
    throw new BadRequestException(
      'identificationNumber birth date (YYMMDD) is invalid',
    );
  }

  if (birthYear > now.getFullYear()) {
    throw new BadRequestException(
      'identificationNumber birth year cannot be in the future',
    );
  }

  if (placeCode < 1 || placeCode > 99) {
    throw new BadRequestException(
      'identificationNumber place code must be between 01 and 99',
    );
  }

  return digits;
}

export function toEpochMs(value: Date | null | undefined): number | null {
  if (!value) return null;
  return value.getTime();
}
