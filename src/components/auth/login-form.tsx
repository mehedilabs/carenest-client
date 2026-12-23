"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { GoogleIcon } from "@/components/auth/google-icon";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import {
  GOOGLE_AUTH_ERROR_URL,
  GOOGLE_AUTH_SUCCESS_URL,
} from "@/lib/auth-toast";
import { getDashboardPathForRole } from "@/lib/role-routes";
import { cn } from "@/lib/utils";
import {
  validateLoginInput,
  type LoginFieldErrors,
  type LoginFormValues,
} from "@/lib/login-rules";

const initialValues: LoginFormValues = {
  email: "",
  password: "",
  rememberMe: true,
};

const inputBaseClass =
  "h-11 w-full rounded-xl border bg-background pl-11 text-base text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

const labelClass = "block text-sm font-medium text-primary";

const errorClass =
  "mt-1.5 flex items-start gap-1.5 text-xs leading-5 font-medium text-destructive";

const CREDENTIALS_ERROR_MESSAGE =
  "Please check your email and password and try again.";
const GENERIC_LOGIN_ERROR_MESSAGE =
  "We couldn't sign you in right now. Please try again.";
const GOOGLE_START_ERROR_MESSAGE =
  "We couldn't connect to Google. Please try again.";
const GOOGLE_UNAVAILABLE_MESSAGE =
  "Google sign-in is not available right now. Please use email and password.";

const DEMO_ACCOUNTS = [
  {
    label: "Patient Demo",
    email: "demopatient@gmail.com",
    password: "Patient12",
    icon: UserRound,
  },
  {
    label: "Doctor Demo",
    email: "demodoctor@gmail.com",
    password: "Doctor12",
    icon: Stethoscope,
  },
  {
    label: "Admin Demo",
    email: "demoadmin@gmail.com",
    password: "Admin12",
    icon: ShieldCheck,
  },
] as const;

type AuthErrorLike = {
  code?: string;
  status?: number;
};

function getLoginErrorMessage(error: AuthErrorLike | null | undefined): string {
  switch (error?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_EMAIL":
    case "INVALID_PASSWORD":
    case "USER_NOT_FOUND":
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
    case "INVALID_USER":
      return CREDENTIALS_ERROR_MESSAGE;
    case "EMAIL_NOT_VERIFIED":
      return "Please verify your email address before logging in.";
    case "FAILED_TO_CREATE_SESSION":
      return "We couldn't start your session. Please try again.";
    case "FORBIDDEN":
      return "Your account has been suspended. Please contact CareNest support.";
    default:
      return GENERIC_LOGIN_ERROR_MESSAGE;
  }
}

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

export function LoginForm({
  redirectTo = null,
}: {
  redirectTo?: string | null;
}) {
  const router = useRouter();
  const [values, setValues] = useState<LoginFormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingMethod, setPendingMethod] = useState<"email" | "google" | null>(
    null,
  );
  const [showPassword, setShowPassword] = useState(false);
  const submittingRef = useRef(false);

  const isSubmitting = pendingMethod !== null;

  function clearFieldError(field: "email" | "password") {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateField<K extends "email" | "password">(
    field: K,
    value: LoginFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    clearFieldError(field);

    if (formError) {
      setFormError(null);
    }
  }

  function updateRememberMe(rememberMe: boolean) {
    setValues((current) => ({ ...current, rememberMe }));
  }

  function fillDemoCredentials(email: string, password: string) {
    setValues((current) => ({ ...current, email, password }));
    setFieldErrors({});
    setFormError(null);
  }

  function resetSubmitting() {
    submittingRef.current = false;
    setPendingMethod(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    setFormError(null);

    const validation = validateLoginInput(values);

    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      toast.error("Login failed!", {
        description: "Please check the highlighted fields and try again.",
      });
      return;
    }

    submittingRef.current = true;
    setPendingMethod("email");
    setFieldErrors({});

    try {
      const { data, error } = await authClient.signIn.email({
        email: validation.data.email,
        password: validation.data.password,
        rememberMe: validation.data.rememberMe,
      });

      if (error || !data) {
        const message = getLoginErrorMessage(error);
        setFormError(message);
        toast.error("Login failed!", { description: message });
        resetSubmitting();
        return;
      }

      const sessionUser = data.user as { role?: string | null } | undefined;
      let userRole = sessionUser?.role;

      if (!userRole) {
        const sessionResult = await authClient.getSession();
        userRole = sessionResult.data?.user?.role;
      }

      toast.success("Login successful!", {
        description: "Welcome back to CareNest.",
      });
      router.push(redirectTo ?? getDashboardPathForRole(userRole));
      router.refresh();
    } catch {
      const message = GENERIC_LOGIN_ERROR_MESSAGE;
      setFormError(message);
      toast.error("Login failed!", { description: message });
      resetSubmitting();
    }
  }

  async function handleGoogleLogin() {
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
        callbackURL: redirectTo ?? GOOGLE_AUTH_SUCCESS_URL,
        errorCallbackURL: GOOGLE_AUTH_ERROR_URL,
      });

      if (error) {
        const message = getGoogleStartErrorMessage(error);
        setFormError(message);
        toast.error("Google sign-in failed!", { description: message });
        resetSubmitting();
      }
    } catch {
      const message = GOOGLE_START_ERROR_MESSAGE;
      setFormError(message);
      toast.error("Google sign-in failed!", { description: message });
      resetSubmitting();
    }
  }

  return (
    <div className="border-border bg-card shadow-primary/5 rounded-2xl border p-5 shadow-xl sm:p-6">
      <div className="border-border border-b pb-4">
        <h2 className="font-heading text-primary text-xl font-bold tracking-tight sm:text-2xl">
          Welcome back
        </h2>
        <p className="text-muted-foreground mt-1 text-sm leading-5">
          Log in to continue to your CareNest account.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        {formError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-2.5 rounded-xl border px-4 py-2.5 text-sm leading-5"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <p>{formError}</p>
          </div>
        ) : null}

        <div className="border-border bg-muted/35 rounded-xl border p-2.5">
          <p className="text-muted-foreground mb-1.5 text-[11px] font-semibold tracking-wide uppercase">
            Quick Demo Login (Autofill)
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {DEMO_ACCOUNTS.map((demo) => {
              const Icon = demo.icon;
              const shortLabel = demo.label.replace(" Demo", "");
              return (
                <Button
                  key={demo.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => fillDemoCredentials(demo.email, demo.password)}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 h-8 justify-center gap-1 px-1.5 text-[10px] font-semibold sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <Icon
                    aria-hidden="true"
                    className="text-primary-foreground size-3.5"
                  />
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{demo.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          aria-busy={isSubmitting}
          className="space-y-4"
        >
          <div className="min-w-0">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <div className="relative mt-1.5">
              <Mail
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2",
                  fieldErrors.email
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              />
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                value={values.email}
                onChange={(event) => updateField("email", event.target.value)}
                disabled={isSubmitting}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className={cn(
                  inputBaseClass,
                  "pr-4",
                  fieldErrors.email
                    ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
                    : "border-input hover:border-accent/50",
                )}
              />
            </div>
            {fieldErrors.email ? (
              <p id="email-error" className={errorClass}>
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0"
                />
                <span>{fieldErrors.email}</span>
              </p>
            ) : null}
          </div>

          <div className="min-w-0">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="relative mt-1.5">
              <LockKeyhole
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2",
                  fieldErrors.password
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={values.password}
                onChange={(event) =>
                  updateField("password", event.target.value)
                }
                disabled={isSubmitting}
                placeholder="Enter your password"
                autoComplete="current-password"
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={
                  fieldErrors.password ? "password-error" : undefined
                }
                className={cn(
                  inputBaseClass,
                  "pr-12",
                  fieldErrors.password
                    ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
                    : "border-input hover:border-accent/50",
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                disabled={isSubmitting}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                aria-controls="password"
                className="text-muted-foreground hover:bg-muted hover:text-primary focus-visible:ring-ring/50 absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p id="password-error" className={errorClass}>
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0"
                />
                <span>{fieldErrors.password}</span>
              </p>
            ) : null}
          </div>

          <div className="flex items-start gap-3">
            <input
              id="rememberMe"
              name="rememberMe"
              type="checkbox"
              checked={values.rememberMe}
              onChange={(event) => updateRememberMe(event.target.checked)}
              disabled={isSubmitting}
              aria-describedby="remember-me-hint"
              className="accent-accent border-input focus-visible:ring-ring/50 mt-0.5 size-4 shrink-0 rounded border outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <label htmlFor="rememberMe" className="min-w-0 cursor-pointer">
              <span className="text-primary block text-sm font-medium">
                Remember me
              </span>
              <span
                id="remember-me-hint"
                className="text-muted-foreground block text-xs leading-4"
              >
                Stay signed in on this device for up to 7 days.
              </span>
            </label>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="h-11 w-full rounded-xl text-base shadow-sm"
          >
            {pendingMethod === "email" ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
                Signing in...
              </>
            ) : (
              <>
                Login
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </form>

        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="bg-border h-px flex-1" />
          <span className="text-muted-foreground text-xs font-medium">
            or continue with
          </span>
          <span className="bg-border h-px flex-1" />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={handleGoogleLogin}
          disabled={isSubmitting}
          className="border-input hover:bg-muted h-11 w-full gap-2.5 rounded-xl bg-background px-4 text-base shadow-xs"
        >
          {pendingMethod === "google" ? (
            <LoaderCircle
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          ) : (
            <GoogleIcon />
          )}
          {pendingMethod === "google"
            ? "Connecting to Google..."
            : "Continue with Google"}
        </Button>

        <div className="border-border flex items-center gap-2 border-t pt-4 text-xs leading-5 text-muted-foreground">
          <ShieldCheck
            aria-hidden="true"
            className="text-accent size-4 shrink-0"
          />
          <p>
            Your session is protected with secure, HTTP-only cookies and
            role-aware access.
          </p>
        </div>

        <p className="text-muted-foreground text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="text-primary hover:text-accent rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
