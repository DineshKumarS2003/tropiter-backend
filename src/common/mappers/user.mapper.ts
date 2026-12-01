import { User } from '../../../generated/prisma/client';
import { toEpochMs } from '../utils/user-validation.util';

/** Flutter-compatible user JSON (camelCase, epoch ms timestamps, uid). */
export type PublicUser = {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  nationality: string;
  country: string;
  identificationNumber: string | null;
  isEmailVerified: boolean;
  role: string;
  createdAt: number;
  updatedAt: number | null;
  institution: string;
  programme: string;
  occupation: string;
  experienceLevel: string;
  areasOfInterest: string[];
  professionalMembership: string;
  deviceType: string | null;
  courseIds: string[];
  lastLoginAt: number | null;
  lastActiveAt: number | null;
};

export function toPublicUser(user: User): PublicUser {
  const nationality = user.nationality ?? user.country ?? 'Malaysian';
  return {
    uid: user.id,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber ?? '',
    nationality,
    country: user.country ?? nationality,
    identificationNumber: user.identificationNumber,
    isEmailVerified: user.isEmailVerified,
    role: user.role,
    createdAt: toEpochMs(user.createdAt)!,
    updatedAt: toEpochMs(user.updatedAt),
    institution: user.institution,
    programme: user.programme,
    occupation: user.occupation,
    experienceLevel: user.experienceLevel,
    areasOfInterest: user.areasOfInterest,
    professionalMembership: user.professionalMembership,
    deviceType: user.deviceType,
    courseIds: user.courseIds,
    lastLoginAt: toEpochMs(user.lastLoginAt),
    lastActiveAt: toEpochMs(user.lastActiveAt),
  };
}
