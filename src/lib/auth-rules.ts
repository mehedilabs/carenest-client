export const USER_ROLES = ["USER", "OPERATOR", "ADMIN"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_POLICY_MESSAGE =
  "Password must be 6–128 characters and include at least one uppercase and one lowercase letter.";

export function meetsPasswordPolicy(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN_LENGTH &&
    password.length <= PASSWORD_MAX_LENGTH &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password)
  );
}
