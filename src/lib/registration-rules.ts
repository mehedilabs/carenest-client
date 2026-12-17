import {
  PASSWORD_POLICY_MESSAGE,
  meetsPasswordPolicy,
} from "@/lib/auth-rules";

export const ACCOUNT_TYPES = ["patient", "doctor"] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const OPERATOR_APPLICATIONS_COLLECTION = "operatorApplications";
export const OPERATOR_APPLICATION_STATUS_PENDING = "PENDING";

export const REGISTRATION_LIMITS = {
  fullNameMax: 100,
  emailMax: 254,
  phoneMax: 24,
  profileImageUrlMax: 2048,
  departmentMax: 100,
  specialtyTitleMax: 120,
  bmdcLicenseNumberMax: 60,
  clinicAffiliationMax: 150,
  cityMax: 100,
  licenseDocumentUrlMax: 2048,
  consultationFeeMax: 1_000_000,
} as const;

export type RegistrationFormValues = {
  accountType: AccountType;
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  profileImageUrl: string;
  department: string;
  specialtyTitle: string;
  bmdcLicenseNumber: string;
  consultationFee: string;
  clinicAffiliation: string;
  city: string;
  licenseDocumentUrl: string;
};

export type RegistrationPayload = Omit<
  RegistrationFormValues,
  "confirmPassword" | "consultationFee"
> & {
  consultationFee: number;
};

export type RegistrationFieldErrors = Partial<
  Record<keyof RegistrationFormValues, string>
>;

export type RegistrationResult =
  | {
      success: true;
      accountType: AccountType;
    }
  | {
      success: false;
      fieldErrors: RegistrationFieldErrors;
      formError?: string;
    };

type ValidationResult =
  | {
      success: true;
      data: RegistrationPayload;
    }
  | {
      success: false;
      fieldErrors: RegistrationFieldErrors;
    };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LICENSE_NUMBER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ./()-]*$/;
const PHONE_PATTERN = /^\+?[0-9().\s-]+$/;
const CONSULTATION_FEE_PATTERN = /^\d+(?:\.\d{1,2})?$/;
const CONTROL_CHARACTERS_PATTERN = /[\u0000-\u001F\u007F]/g;
const WHITESPACE_PATTERN = /\s+/g;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeSingleLine(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(CONTROL_CHARACTERS_PATTERN, " ")
    .replace(WHITESPACE_PATTERN, " ")
    .trim();
}

function sanitizeEmail(value: unknown): string {
  return sanitizeSingleLine(value).toLowerCase();
}

function sanitizeUrl(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.replace(CONTROL_CHARACTERS_PATTERN, "").trim();
}

function isValidHttpUrl(value: string, maxLength: number): boolean {
  if (!value || value.length > maxLength) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function validateRequiredText(
  value: string,
  min: number,
  max: number,
  emptyMessage: string,
  label: string,
): string | undefined {
  if (!value) {
    return emptyMessage;
  }

  if (value.length < min || value.length > max) {
    return `${label} must be between ${min} and ${max} characters.`;
  }

  return undefined;
}

export function validateRegistrationInput(input: unknown): ValidationResult {
  const raw = isRecord(input) ? input : {};
  const errors: RegistrationFieldErrors = {};

  const accountType =
    raw.accountType === "patient" || raw.accountType === "doctor"
      ? raw.accountType
      : null;

  if (!accountType) {
    errors.accountType = "Choose Patient or Doctor / Specialist.";
  }

  const fullName = sanitizeSingleLine(raw.fullName);
  const email = sanitizeEmail(raw.email);
  const password = typeof raw.password === "string" ? raw.password : "";
  const confirmPassword =
    typeof raw.confirmPassword === "string" ? raw.confirmPassword : "";
  const phone = sanitizeSingleLine(raw.phone);
  const profileImageUrl = sanitizeUrl(raw.profileImageUrl);

  if (!fullName) {
    errors.fullName = "Enter your full name.";
  } else if (
    fullName.length < 2 ||
    fullName.length > REGISTRATION_LIMITS.fullNameMax
  ) {
    errors.fullName = `Full name must be between 2 and ${REGISTRATION_LIMITS.fullNameMax} characters.`;
  }

  if (!email) {
    errors.email = "Enter your email address.";
  } else if (
    email.length > REGISTRATION_LIMITS.emailMax ||
    !EMAIL_PATTERN.test(email)
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Create a password.";
  } else if (!meetsPasswordPolicy(password)) {
    errors.password = PASSWORD_POLICY_MESSAGE;
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!phone) {
    errors.phone = "Enter your phone number.";
  } else if (phone.length > REGISTRATION_LIMITS.phoneMax) {
    errors.phone = "Phone number is too long.";
  } else {
    const phoneDigits = phone.replace(/\D/g, "");

    if (
      !PHONE_PATTERN.test(phone) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15
    ) {
      errors.phone = "Enter a valid phone number with 7–15 digits.";
    }
  }

  if (profileImageUrl) {
    if (profileImageUrl.length > REGISTRATION_LIMITS.profileImageUrlMax) {
      errors.profileImageUrl = "Profile image URL is too long.";
    } else if (
      !isValidHttpUrl(
        profileImageUrl,
        REGISTRATION_LIMITS.profileImageUrlMax,
      )
    ) {
      errors.profileImageUrl =
        "Enter a valid image URL starting with http:// or https://.";
    }
  }

  const isDoctor = accountType === "doctor";

  const department = isDoctor ? sanitizeSingleLine(raw.department) : "";
  const specialtyTitle = isDoctor
    ? sanitizeSingleLine(raw.specialtyTitle)
    : "";
  const bmdcLicenseNumber = isDoctor
    ? sanitizeSingleLine(raw.bmdcLicenseNumber)
    : "";
  const clinicAffiliation = isDoctor
    ? sanitizeSingleLine(raw.clinicAffiliation)
    : "";
  const city = isDoctor ? sanitizeSingleLine(raw.city) : "";
  const licenseDocumentUrl = isDoctor
    ? sanitizeUrl(raw.licenseDocumentUrl)
    : "";

  let consultationFee = 0;

  if (isDoctor) {
    const departmentError = validateRequiredText(
      department,
      2,
      REGISTRATION_LIMITS.departmentMax,
      "Enter your department.",
      "Department",
    );

    if (departmentError) {
      errors.department = departmentError;
    }

    const specialtyTitleError = validateRequiredText(
      specialtyTitle,
      2,
      REGISTRATION_LIMITS.specialtyTitleMax,
      "Enter your specialty title.",
      "Specialty title",
    );

    if (specialtyTitleError) {
      errors.specialtyTitle = specialtyTitleError;
    }

    if (!bmdcLicenseNumber) {
      errors.bmdcLicenseNumber = "Enter your BMDC / license number.";
    } else if (
      bmdcLicenseNumber.length < 2 ||
      bmdcLicenseNumber.length > REGISTRATION_LIMITS.bmdcLicenseNumberMax
    ) {
      errors.bmdcLicenseNumber = `BMDC / license number must be between 2 and ${REGISTRATION_LIMITS.bmdcLicenseNumberMax} characters.`;
    } else if (!LICENSE_NUMBER_PATTERN.test(bmdcLicenseNumber)) {
      errors.bmdcLicenseNumber =
        "BMDC / license number can contain letters, numbers, spaces, periods, hyphens, slashes, and parentheses.";
    }

    const consultationFeeText = sanitizeSingleLine(
      raw.consultationFee,
    ).replace(/,/g, "");

    if (!consultationFeeText) {
      errors.consultationFee = "Enter your consultation fee in BDT.";
    } else if (!CONSULTATION_FEE_PATTERN.test(consultationFeeText)) {
      errors.consultationFee =
        "Enter a valid consultation fee in BDT (numbers only, up to 2 decimals).";
    } else {
      const parsedFee = Number(consultationFeeText);

      if (
        !Number.isFinite(parsedFee) ||
        parsedFee < 0 ||
        parsedFee > REGISTRATION_LIMITS.consultationFeeMax
      ) {
        errors.consultationFee = `Consultation fee must be between 0 and ${REGISTRATION_LIMITS.consultationFeeMax.toLocaleString("en-US")} BDT.`;
      } else {
        consultationFee = Math.round(parsedFee * 100) / 100;
      }
    }

    const clinicAffiliationError = validateRequiredText(
      clinicAffiliation,
      2,
      REGISTRATION_LIMITS.clinicAffiliationMax,
      "Enter your clinic or hospital affiliation.",
      "Clinic affiliation",
    );

    if (clinicAffiliationError) {
      errors.clinicAffiliation = clinicAffiliationError;
    }

    const cityError = validateRequiredText(
      city,
      2,
      REGISTRATION_LIMITS.cityMax,
      "Enter your city.",
      "City",
    );

    if (cityError) {
      errors.city = cityError;
    }

    if (!licenseDocumentUrl) {
      errors.licenseDocumentUrl =
        "Enter a URL for your license or certificate document.";
    } else if (
      licenseDocumentUrl.length > REGISTRATION_LIMITS.licenseDocumentUrlMax
    ) {
      errors.licenseDocumentUrl = "Document URL is too long.";
    } else if (
      !isValidHttpUrl(
        licenseDocumentUrl,
        REGISTRATION_LIMITS.licenseDocumentUrlMax,
      )
    ) {
      errors.licenseDocumentUrl =
        "Enter a valid document URL starting with http:// or https://.";
    }
  }

  if (!accountType || Object.keys(errors).length > 0) {
    return { success: false, fieldErrors: errors };
  }

  return {
    success: true,
    data: {
      accountType,
      fullName,
      email,
      password,
      phone,
      profileImageUrl,
      department,
      specialtyTitle,
      bmdcLicenseNumber,
      consultationFee,
      clinicAffiliation,
      city,
      licenseDocumentUrl,
    },
  };
}
