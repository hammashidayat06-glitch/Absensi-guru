export type UserRole =
  | "ADMIN"
  | "GURU"
  | "WALI_KELAS"
  | "PETUGAS_PIKET"
  | "KEPALA_SEKOLAH";

export interface AuthUser {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  passwordChangedAt: string | null;
  lastLoginAt: string | null;
  roles: UserRole[];
}
