import { PASSWORD_MAX_LENGTH } from "@/lib/auth-rules";

export type LoginFormValues = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export type LoginFieldErrors = Partial<
  Record<"email" | "password", string>
>;

export type LoginValidationResult =
  | {
      success: true;
      data: LoginFormValues;
    }
  | {
      success: false;
      fieldErrors: LoginFieldErrors;
    };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMAIL_MAX_LENGTH = 254;
const CONTROL_CHARACTERS_PATTERN = /[\u0000-\u001F\u007F]/g;
const WHITESPACE_PATTERN = /\s+/g;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeEmail(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(CONTROL_CHARACTERS_PATTERN, " ")
    .replace(WHITESPACE_PATTERN, " ")
    .trim()
    .toLowerCase();
}

export function validateLoginInput(input: unknown): LoginValidationResult {
  const raw = isRecord(input) ? input : {};
  const errors: LoginFieldErrors = {};

  const email = sanitizeEmail(raw.email);
  const password = typeof raw.password === "string" ? raw.password : "";
  const rememberMe = raw.rememberMe !== false;

  if (!email) {
    errors.email = "Enter your email address.";
  } else if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Enter your password.";
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    errors.password = "Password is too long.";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, fieldErrors: errors };
  }

  return {
    success: true,
    data: {
      email,
      password,
      rememberMe,
    },
  };
}
