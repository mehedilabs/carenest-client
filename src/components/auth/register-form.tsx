"use client";

import type { ChangeEvent, FormEvent, HTMLAttributes } from "react";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  CircleAlert,
  CloudUpload,
  Eye,
  EyeOff,
  FileText,
  Hospital,
  Image as ImageIcon,
  Info,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { registerAccount } from "@/app/register/actions";
import { uploadProfileImage } from "@/app/register/upload-profile-image";
import { GoogleIcon } from "@/components/auth/google-icon";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  GOOGLE_AUTH_REGISTER_ERROR_URL,
  GOOGLE_AUTH_SUCCESS_URL,
} from "@/lib/auth-toast";
import {
  PROFILE_IMAGE_ACCEPT,
  PROFILE_IMAGE_MAX_BYTES,
  PROFILE_IMAGE_MAX_MB,
} from "@/lib/profile-image-rules";
import { cn } from "@/lib/utils";
import {
  validateRegistrationInput,
  type AccountType,
  type RegistrationFieldErrors,
  type RegistrationFormValues,
} from "@/lib/registration-rules";

const initialValues: RegistrationFormValues = {
  accountType: "patient",
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  profileImageUrl: "",
  department: "",
  specialtyTitle: "",
  bmdcLicenseNumber: "",
  consultationFee: "",
  clinicAffiliation: "",
  city: "",
  licenseDocumentUrl: "",
};

const accountTypeOptions: {
  value: AccountType;
  title: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "patient",
    title: "Patient",
    description: "Book and manage care.",
    icon: UserRound,
  },
  {
    value: "doctor",
    title: "Doctor / Specialist",
    description: "Register practice for review.",
    icon: Stethoscope,
  },
];

const doctorFieldKeys = [
  "department",
  "specialtyTitle",
  "bmdcLicenseNumber",
  "consultationFee",
  "clinicAffiliation",
  "city",
  "licenseDocumentUrl",
] as const satisfies readonly (keyof RegistrationFormValues)[];

const inputBaseClass =
  "h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm text-foreground shadow-xs outline-none transition-all placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "block text-xs font-medium text-primary sm:text-sm";

const hintClass = "mt-1 text-[11px] leading-4 text-muted-foreground";

const errorClass =
  "mt-1 flex items-start gap-1 text-[11px] leading-4 font-medium text-destructive";

const GOOGLE_START_ERROR_MESSAGE =
  "We couldn't connect to Google. Please try again.";
const GOOGLE_UNAVAILABLE_MESSAGE =
  "Google sign-in is not available right now. Please use email and password.";

type AuthErrorLike = {
  code?: string;
  status?: number;
};

function getGoogleStartErrorMessage(
  error: AuthErrorLike | null | undefined,
): string {
  switch (error?.code) {
    case "PROVIDER_NOT_FOUND":
    case "SOCIAL_PROVIDER_NOT_FOUND":
      return GOOGLE_UNAVAILABLE_MESSAGE;
    default:
      return GOOGLE_START_ERROR_MESSAGE;
  }
}

type TextFieldProps = {
  id: keyof RegistrationFormValues;
  label: string;
  type?: "text" | "email" | "password" | "url" | "tel";
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  icon: LucideIcon;
  optional?: boolean;
  hint?: string;
  autoComplete?: string;
  placeholder?: string;
  disabled?: boolean;
};

function TextField({
  id,
  label,
  type = "text",
  inputMode,
  value,
  onChange,
  error,
  icon: Icon,
  optional = false,
  hint,
  autoComplete,
  placeholder,
  disabled = false,
}: TextFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>
        {label}
        {optional ? (
          <span className="text-muted-foreground font-normal"> (optional)</span>
        ) : null}
      </label>
      <div className="relative mt-1.5">
        <Icon
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 transition-colors",
            error ? "text-destructive" : "text-muted-foreground",
          )}
        />
        <input
          id={id}
          name={id}
          type={isPassword && showPassword ? "text" : type}
          inputMode={inputMode}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            inputBaseClass,
            isPassword && "pr-10",
            error
              ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
              : "border-input hover:border-accent/50",
          )}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            disabled={disabled}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            tabIndex={-1}
            className="text-muted-foreground hover:text-primary focus-visible:ring-ring/50 absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="size-3.5" />
            ) : (
              <Eye aria-hidden="true" className="size-3.5" />
            )}
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className={errorClass}>
          <CircleAlert aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className={hintClass}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ProfileImagePreview({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  const isHttpUrl = /^https?:\/\//i.test(src.trim());

  return (
    <span className="bg-secondary text-accent border-border relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border shadow-xs">
      {isHttpUrl && !failed ? (
        <Image
          src={src}
          alt="Profile image preview"
          width={48}
          height={48}
          unoptimized
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <ImageIcon aria-hidden="true" className="size-4" />
      )}
    </span>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const { refetch } = authClient.useSession();
  const [values, setValues] = useState<RegistrationFormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingMethod, setPendingMethod] = useState<"email" | "google" | null>(
    null,
  );
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const submittingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDoctor = values.accountType === "doctor";
  const isSubmitting = pendingMethod !== null;
  const isBusy = isSubmitting || isUploadingImage;

  function clearFieldError(field: keyof RegistrationFormValues) {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateField<K extends keyof RegistrationFormValues>(
    field: K,
    value: RegistrationFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    clearFieldError(field);

    if (formError) {
      setFormError(null);
    }
  }

  function handleAccountTypeChange(accountType: AccountType) {
    setValues((current) => ({ ...current, accountType }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.accountType;

      if (accountType === "patient") {
        for (const field of doctorFieldKeys) {
          delete next[field];
        }
      }

      return next;
    });

    if (formError) {
      setFormError(null);
    }
  }

  function resetSubmitting() {
    submittingRef.current = false;
    setPendingMethod(null);
  }

  async function handleProfileImageUpload(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || isUploadingImage || isSubmitting) {
      return;
    }

    if (
      !(
        ["image/jpeg", "image/png", "image/webp", "image/gif"] as string[]
      ).includes(file.type) ||
      file.size > PROFILE_IMAGE_MAX_BYTES
    ) {
      toast.error("Image upload failed!", {
        description: `Choose a JPG, PNG, WebP, or GIF image up to ${PROFILE_IMAGE_MAX_MB} MB.`,
      });
      return;
    }

    setIsUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await uploadProfileImage(formData);

      if (result.success) {
        updateField("profileImageUrl", result.url);
        toast.success("Image uploaded!", {
          description: "Your profile image has been uploaded to ImgBB.",
        });
        return;
      }

      toast.error("Image upload failed!", { description: result.error });
    } catch {
      toast.error("Image upload failed!", {
        description:
          "We couldn't upload your image right now. Please try again or paste an image URL.",
      });
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function handleGoogleAuth() {
    if (submittingRef.current) {
      return;
    }

    setFormError(null);
    setFieldErrors({});
    submittingRef.current = true;
    setPendingMethod("google");

    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: GOOGLE_AUTH_SUCCESS_URL,
        errorCallbackURL: GOOGLE_AUTH_REGISTER_ERROR_URL,
      });

      if (error) {
        const message = getGoogleStartErrorMessage(error);
        setFormError(message);
        toast.error("Google sign-up failed!", { description: message });
        resetSubmitting();
      }
    } catch {
      const message = GOOGLE_START_ERROR_MESSAGE;
      setFormError(message);
      toast.error("Google sign-up failed!", { description: message });
      resetSubmitting();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current || isUploadingImage) {
      return;
    }

    setFormError(null);

    const validation = validateRegistrationInput(values);

    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      toast.error("Registration failed!", {
        description: "Please review the highlighted fields and try again.",
      });
      return;
    }

    submittingRef.current = true;
    setPendingMethod("email");
    setFieldErrors({});

    try {
      const result = await registerAccount(values);

      if (result.success) {
        toast.success("Registration successful!", {
          description:
            result.accountType === "doctor"
              ? "Your Doctor / Specialist account is ready and you're now signed in. Verification is pending."
              : "Your patient account is ready and you're now signed in.",
        });

        try {
          await refetch();
        } catch {
          // The cookie is already set; the next session request will refresh.
        }

        router.push(
          result.accountType === "doctor"
            ? "/dashboard/operator"
            : "/dashboard/patient",
        );
        router.refresh();
        return;
      }

      const hasFieldErrors = Object.keys(result.fieldErrors ?? {}).length > 0;
      const message =
        result.formError ??
        (hasFieldErrors
          ? "Please review the highlighted fields and try again."
          : "We couldn't create your account right now. Please try again.");

      setFieldErrors(result.fieldErrors ?? {});
      setFormError(hasFieldErrors && !result.formError ? null : message);
      toast.error("Registration failed!", { description: message });
      resetSubmitting();
    } catch {
      const message =
        "Something went wrong while creating your account. Please try again.";
      setFormError(message);
      toast.error("Registration failed!", { description: message });
      resetSubmitting();
    }
  }

  return (
    <div className="border-border bg-card shadow-primary/5 mx-auto w-full max-w-5xl rounded-2xl border p-4 shadow-lg sm:p-6">
      {/* Header */}
      <div className="border-border flex flex-col gap-1 border-b pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <h2 className="font-heading text-primary text-lg font-bold tracking-tight sm:text-xl">
            Create your account
          </h2>
          <p className="text-muted-foreground mt-0.5 text-xs leading-5 sm:text-sm">
            Choose how you&apos;ll use CareNest and fill in your details.
          </p>
        </div>
        <p className="text-muted-foreground hidden text-xs sm:block">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-primary hover:text-accent rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Log in
          </Link>
        </p>
      </div>

      {/* Google + divider */}
      <div className="mt-3 space-y-2">
        {formError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-5"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0"
            />
            <p>{formError}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleGoogleAuth}
            disabled={isBusy}
            className="border-input hover:bg-muted h-10 w-full gap-2 rounded-lg bg-background px-3 text-sm shadow-xs transition-all sm:w-auto sm:min-w-56"
          >
            {pendingMethod === "google" ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <GoogleIcon />
            )}
            {pendingMethod === "google"
              ? "Connecting..."
              : "Continue with Google"}
          </Button>
          <p className="text-muted-foreground text-center text-[11px] leading-4 sm:flex-1 sm:text-left">
            Google accounts start as Patient. You can apply as a Doctor later.
          </p>
        </div>

        <div className="flex items-center gap-2" aria-hidden="true">
          <span className="bg-border h-px flex-1" />
          <span className="text-muted-foreground text-[11px] font-medium">
            or register with email
          </span>
          <span className="bg-border h-px flex-1" />
        </div>
      </div>

      {/* Form */}
      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        className="mt-4 space-y-4"
      >
        {/* Account type — compact pills */}
        <fieldset>
          <legend className={labelClass}>Account type</legend>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
            {accountTypeOptions.map((option) => {
              const selected = values.accountType === option.value;
              const Icon = option.icon;

              return (
                <label
                  key={option.value}
                  className={cn(
                    "relative flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 transition-all focus-within:ring-2 focus-within:ring-ring/40",
                    selected
                      ? "border-accent bg-secondary/70 shadow-xs"
                      : "border-border bg-background hover:border-accent/50 hover:bg-muted/50",
                    isSubmitting && "cursor-not-allowed opacity-70",
                  )}
                >
                  <input
                    type="radio"
                    name="accountType"
                    value={option.value}
                    checked={selected}
                    onChange={() => handleAccountTypeChange(option.value)}
                    disabled={isSubmitting}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-md",
                      selected
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted text-primary",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-primary block truncate text-xs font-semibold sm:text-sm">
                      {option.title}
                    </span>
                    <span className="text-muted-foreground block truncate text-[11px] leading-4">
                      {option.description}
                    </span>
                  </span>
                  {selected ? (
                    <span className="bg-accent text-accent-foreground flex size-4 shrink-0 items-center justify-center rounded-full">
                      <Check aria-hidden="true" className="size-3" />
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
          {fieldErrors.accountType ? (
            <p className={errorClass}>
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-3 shrink-0"
              />
              <span>{fieldErrors.accountType}</span>
            </p>
          ) : null}
        </fieldset>

        {/* Core fields — 2 col on sm, tighter */}
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            id="fullName"
            label="Full Name"
            value={values.fullName}
            onChange={(value) => updateField("fullName", value)}
            error={fieldErrors.fullName}
            icon={UserRound}
            autoComplete="name"
            placeholder="Jordan Taylor"
            disabled={isSubmitting}
          />

          <TextField
            id="email"
            label="Email"
            type="email"
            value={values.email}
            onChange={(value) => updateField("email", value)}
            error={fieldErrors.email}
            icon={Mail}
            autoComplete="email"
            placeholder="you@example.com"
            disabled={isSubmitting}
          />

          <TextField
            id="password"
            label="Password"
            type="password"
            value={values.password}
            onChange={(value) => updateField("password", value)}
            error={fieldErrors.password}
            icon={LockKeyhole}
            autoComplete="new-password"
            placeholder="Create a password"
            hint="6+ chars, upper & lowercase."
            disabled={isSubmitting}
          />

          <TextField
            id="confirmPassword"
            label="Confirm Password"
            type="password"
            value={values.confirmPassword}
            onChange={(value) => updateField("confirmPassword", value)}
            error={fieldErrors.confirmPassword}
            icon={LockKeyhole}
            autoComplete="new-password"
            placeholder="Re-enter password"
            disabled={isSubmitting}
          />

          <div className="sm:col-span-2">
            <TextField
              id="phone"
              label="Phone Number"
              type="tel"
              inputMode="tel"
              value={values.phone}
              onChange={(value) => updateField("phone", value)}
              error={fieldErrors.phone}
              icon={Phone}
              autoComplete="tel"
              placeholder="+880 1XXX XXXXXX"
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* Profile image — compact horizontal row */}
        <div className="min-w-0">
          <label htmlFor="profileImageUrl" className={labelClass}>
            Profile Image
            <span className="text-muted-foreground font-normal">
              {" "}
              (optional)
            </span>
          </label>
          <div className="mt-1.5 flex items-center gap-3">
            <ProfileImagePreview
              key={values.profileImageUrl}
              src={values.profileImageUrl}
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="relative">
                <ImageIcon
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2",
                    fieldErrors.profileImageUrl
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                />
                <input
                  id="profileImageUrl"
                  name="profileImageUrl"
                  type="url"
                  value={values.profileImageUrl}
                  onChange={(event) =>
                    updateField("profileImageUrl", event.target.value)
                  }
                  disabled={isSubmitting}
                  placeholder="https://example.com/avatar.jpg"
                  aria-invalid={fieldErrors.profileImageUrl ? true : undefined}
                  aria-describedby={
                    fieldErrors.profileImageUrl
                      ? "profileImageUrl-error"
                      : "profileImageUrl-hint"
                  }
                  className={cn(
                    inputBaseClass,
                    fieldErrors.profileImageUrl
                      ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
                      : "border-input hover:border-accent/50",
                  )}
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  id="profileImageFile"
                  type="file"
                  accept={PROFILE_IMAGE_ACCEPT}
                  onChange={handleProfileImageUpload}
                  className="sr-only"
                  disabled={isBusy}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isBusy}
                  className="h-8 rounded-md px-2.5 text-[11px]"
                >
                  {isUploadingImage ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-3.5 animate-spin motion-reduce:animate-none"
                    />
                  ) : (
                    <CloudUpload aria-hidden="true" className="size-3.5" />
                  )}
                  {isUploadingImage ? "Uploading..." : "Upload to ImgBB"}
                </Button>
                {values.profileImageUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => updateField("profileImageUrl", "")}
                    disabled={isBusy}
                    className="text-muted-foreground hover:text-primary h-8 rounded-md px-2.5 text-[11px]"
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
          {fieldErrors.profileImageUrl ? (
            <p id="profileImageUrl-error" className={errorClass}>
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-3 shrink-0"
              />
              <span>{fieldErrors.profileImageUrl}</span>
            </p>
          ) : (
            <p id="profileImageUrl-hint" className={hintClass}>
              Paste a direct image link or upload up to {PROFILE_IMAGE_MAX_MB}{" "}
              MB.
            </p>
          )}
        </div>

        {/* Doctor section */}
        {isDoctor ? (
          <section
            aria-labelledby="professional-details-heading"
            className="border-border bg-muted/50 rounded-xl border p-3 sm:p-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="bg-card text-accent border-border flex size-8 shrink-0 items-center justify-center rounded-md border">
                <Stethoscope aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0">
                <h3
                  id="professional-details-heading"
                  className="text-primary text-xs font-semibold sm:text-sm"
                >
                  Professional details
                </h3>
                <p className="text-muted-foreground text-[11px] leading-4">
                  Reviewed before your account is verified.
                </p>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <TextField
                id="department"
                label="Department"
                value={values.department}
                onChange={(value) => updateField("department", value)}
                error={fieldErrors.department}
                icon={Hospital}
                placeholder="e.g. Cardiology"
                disabled={isSubmitting}
              />

              <TextField
                id="specialtyTitle"
                label="Specialty Title"
                value={values.specialtyTitle}
                onChange={(value) => updateField("specialtyTitle", value)}
                error={fieldErrors.specialtyTitle}
                icon={Stethoscope}
                placeholder="e.g. Consultant Cardiologist"
                disabled={isSubmitting}
              />

              <TextField
                id="bmdcLicenseNumber"
                label="BMDC / License Number"
                value={values.bmdcLicenseNumber}
                onChange={(value) => updateField("bmdcLicenseNumber", value)}
                error={fieldErrors.bmdcLicenseNumber}
                icon={BadgeCheck}
                placeholder="e.g. BMDC A12345"
                disabled={isSubmitting}
              />

              <TextField
                id="consultationFee"
                label="Consultation Fee (BDT)"
                inputMode="decimal"
                value={values.consultationFee}
                onChange={(value) => updateField("consultationFee", value)}
                error={fieldErrors.consultationFee}
                icon={Banknote}
                placeholder="e.g. 800"
                disabled={isSubmitting}
              />

              <TextField
                id="clinicAffiliation"
                label="Clinic Affiliation"
                value={values.clinicAffiliation}
                onChange={(value) => updateField("clinicAffiliation", value)}
                error={fieldErrors.clinicAffiliation}
                icon={Hospital}
                placeholder="e.g. CareNest Medical Center"
                disabled={isSubmitting}
              />

              <TextField
                id="city"
                label="City"
                value={values.city}
                onChange={(value) => updateField("city", value)}
                error={fieldErrors.city}
                icon={MapPin}
                placeholder="e.g. Dhaka"
                disabled={isSubmitting}
              />

              <div className="sm:col-span-2">
                <TextField
                  id="licenseDocumentUrl"
                  label="License / Certificate Document URL"
                  type="url"
                  value={values.licenseDocumentUrl}
                  onChange={(value) => updateField("licenseDocumentUrl", value)}
                  error={fieldErrors.licenseDocumentUrl}
                  icon={FileText}
                  placeholder="https://example.com/license.pdf"
                  hint="Paste a direct link to your license document."
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="bg-secondary/70 text-secondary-foreground mt-3 flex items-start gap-2 rounded-md px-2.5 py-2 text-[11px] leading-4">
              <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <p>
                Your account starts with verification pending. An admin will
                review before it&apos;s marked verified.
              </p>
            </div>
          </section>
        ) : null}

        {/* Submit */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="submit"
            size="lg"
            disabled={isBusy}
            className="h-10 w-full rounded-lg text-sm shadow-sm transition-all hover:shadow-md sm:w-auto sm:min-w-64"
          >
            {pendingMethod === "email" ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Creating account...
              </>
            ) : (
              <>
                Create {isDoctor ? "Doctor / Specialist" : "patient"} account
                <ArrowRight aria-hidden="true" className="size-4" />
              </>
            )}
          </Button>

          <p className="text-muted-foreground text-center text-xs sm:hidden">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-primary hover:text-accent font-semibold underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
