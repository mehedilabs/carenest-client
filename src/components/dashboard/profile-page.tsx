"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  LoaderCircle,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { uploadAuthenticatedProfileImage } from "@/app/register/upload-profile-image";
import {
  notifyDemoAdminReadOnly,
  useIsDemoAdmin,
} from "@/components/dashboard/admin/admin-shell";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  getMyProfile,
  updateMyProfile,
  type Profile,
  type UpdateProfileInput,
  type UserRole,
} from "@/lib/api-client";
import { PROFILE_IMAGE_ACCEPT } from "@/lib/profile-image-rules";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<UserRole, string> = {
  USER: "Patient",
  OPERATOR: "Doctor",
  ADMIN: "Administrator",
};

const CARD_CLASS =
  "border-border bg-card rounded-2xl border p-4 shadow-xs sm:rounded-3xl sm:p-8";

const CONTROL_CLASS =
  "border-border bg-background text-foreground placeholder:text-muted-foreground w-full rounded-lg border px-3 text-sm sm:rounded-xl sm:px-4 outline-none transition focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/15 sm:text-sm";

interface ProfileFormState {
  name: string;
  phone: string;
  bio: string;
  image: string;
  department: string;
  specialtyTitle: string;
  bmdcLicenseNumber: string;
  consultationFee: string;
  clinicAffiliation: string;
  city: string;
}

function profileToForm(profile: Profile): ProfileFormState {
  return {
    name: profile.name,
    phone: profile.phone ?? "",
    bio: profile.bio ?? "",
    image: profile.image ?? "",
    department: profile.professional?.department ?? "",
    specialtyTitle: profile.professional?.specialtyTitle ?? "",
    bmdcLicenseNumber: profile.professional?.bmdcLicenseNumber ?? "",
    consultationFee: profile.professional?.consultationFee?.toString() ?? "",
    clinicAffiliation: profile.professional?.clinicAffiliation ?? "",
    city: profile.professional?.city ?? "",
  };
}

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  readOnly = false,
  hint,
}: {
  label: string;
  name: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: "text" | "tel" | "number";
  readOnly?: boolean;
  hint?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="text-foreground mb-1.5 block text-xs font-medium sm:mb-2 sm:text-sm">
        {label}
      </span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        readOnly={readOnly}
        aria-readonly={readOnly || undefined}
        className={cn(
          CONTROL_CLASS,
          "h-10 sm:h-12",
          readOnly && "bg-muted text-muted-foreground cursor-not-allowed",
        )}
      />
      {hint ? (
        <span className="text-muted-foreground mt-1.5 block text-xs">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function ProfilePage({ role }: { role: UserRole }) {
  const isDemoAdmin = useIsDemoAdmin();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [failedImage, setFailedImage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await getMyProfile();
        if (cancelled) return;
        setProfile(result);
        setForm(profileToForm(result));
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "We couldn't load your profile.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(name: keyof ProfileFormState, value: string) {
    setForm((current) => (current ? { ...current, [name]: value } : current));
    setSaveError(null);
    setSuccessMessage(null);
  }

  async function handleAvatarUpload(file: File | null) {
    if (!file) return;
    if (role === "ADMIN" && isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }

    setIsUploading(true);
    setSaveError(null);
    setSuccessMessage(null);

    try {
      const formData = new FormData();
      formData.set("file", file);
      const result = await uploadAuthenticatedProfileImage(formData);

      if (!result.success) {
        setSaveError(result.error);
        return;
      }

      updateField("image", result.url);
      setSuccessMessage("Avatar uploaded. Save your profile to apply it.");
    } catch {
      setSaveError("We couldn't upload your avatar. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || isSaving) return;
    if (role === "ADMIN" && isDemoAdmin) {
      notifyDemoAdminReadOnly();
      return;
    }

    const consultationFee = form.consultationFee.trim()
      ? Number(form.consultationFee)
      : undefined;

    if (
      consultationFee !== undefined &&
      (!Number.isFinite(consultationFee) || consultationFee < 0)
    ) {
      setSaveError("Consultation fee must be a valid non-negative number.");
      return;
    }

    const input: UpdateProfileInput = {
      name: form.name.trim(),
      phone: form.phone.trim() || null,
      bio: form.bio.trim() || null,
      image: form.image.trim() || null,
    };

    if (role === "OPERATOR") {
      input.professional = {
        department: form.department.trim(),
        specialtyTitle: form.specialtyTitle.trim(),
        bmdcLicenseNumber: form.bmdcLicenseNumber.trim(),
        consultationFee,
        clinicAffiliation: form.clinicAffiliation.trim(),
        city: form.city.trim(),
      };
    }

    setIsSaving(true);
    setSaveError(null);
    setSuccessMessage(null);

    try {
      const updated = await updateMyProfile(input);
      setProfile(updated);
      setForm(profileToForm(updated));
      setSuccessMessage("Your profile has been updated.");
      router.refresh();
    } catch (error) {
      setSaveError(
        error instanceof ApiError
          ? error.message
          : "We couldn't save your profile. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="border-border bg-card flex min-h-80 items-center justify-center rounded-3xl border">
        <LoaderCircle
          aria-hidden="true"
          className="size-7 animate-spin text-accent motion-reduce:animate-none"
        />
        <span className="sr-only">Loading profile</span>
      </div>
    );
  }

  if (loadError || !profile || !form) {
    return (
      <div
        role="alert"
        className="border-destructive/30 bg-destructive/5 text-destructive flex items-center gap-3 rounded-2xl border p-5"
      >
        <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
        <p className="text-sm font-medium">
          {loadError || "Your profile is unavailable."}
        </p>
      </div>
    );
  }

  const avatarSrc = form.image.trim();
  const showAvatar = avatarSrc && failedImage !== avatarSrc;

  return (
    <div className="mx-auto grid w-full max-w-6xl items-start gap-4 sm:gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
      {/* Profile summary: top on mobile/tablet, side column on PC */}
      <aside className="border-border bg-card overflow-hidden rounded-3xl border shadow-xs xl:sticky xl:top-6">
        <div className="h-20 sm:h-28 bg-primary" />
        <div className="flex flex-col items-center px-4 pb-4 sm:pb-6 text-center sm:flex-row sm:items-end sm:gap-6 sm:px-8 sm:text-left xl:flex-col xl:items-center xl:gap-0 xl:px-6 xl:text-center">
          <div className="relative -mt-12 shrink-0 sm:-mt-16">
            <div className="border-card bg-secondary text-primary flex size-24 sm:size-32 items-center justify-center overflow-hidden rounded-full border-4">
              {showAvatar ? (
                <Image
                  src={avatarSrc}
                  alt={`${form.name || ROLE_LABELS[role]} profile`}
                  width={256}
                  height={256}
                  unoptimized
                  onError={() => setFailedImage(avatarSrc)}
                  className="size-full object-cover"
                />
              ) : (
                <UserRound aria-hidden="true" className="size-12" />
              )}
            </div>
            <label className="border-card absolute bottom-1 right-1 flex size-8 sm:size-10 cursor-pointer items-center justify-center rounded-full border-2 bg-accent text-primary-foreground transition-colors focus-within:ring-4 focus-within:ring-accent/30 hover:bg-primary">
              {isUploading ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Camera aria-hidden="true" className="size-4" />
              )}
              <span className="sr-only">
                {isUploading ? "Uploading..." : "Upload new avatar"}
              </span>
              <input
                type="file"
                accept={PROFILE_IMAGE_ACCEPT}
                disabled={isUploading}
                onChange={(event) =>
                  void handleAvatarUpload(event.target.files?.[0] ?? null)
                }
                className="sr-only"
              />
            </label>
          </div>

          <div className="mt-3 w-full min-w-0 sm:mt-4">
            <h1 className="font-heading text-foreground break-words text-lg font-semibold tracking-tight sm:text-2xl">
              {form.name || "Your profile"}
            </h1>
            <p className="text-muted-foreground mt-1 break-all text-xs sm:text-sm">
              {profile.email}
            </p>
            <div className="mt-3 flex flex-wrap sm:mt-4 justify-center gap-2 sm:justify-start xl:justify-center">
              <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-semibold">
                {ROLE_LABELS[profile.role]}
              </span>
              {profile.role === "OPERATOR" ? (
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold",
                    profile.operatorVerified
                      ? "bg-secondary text-primary"
                      : "bg-amber-50 text-amber-800",
                  )}
                >
                  {profile.operatorVerified
                    ? "Verified Doctor"
                    : "Pending Approval"}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <p className="border-border text-muted-foreground flex items-start gap-2 border-t px-4 py-3 text-[11px] sm:py-4 sm:text-xs leading-5 sm:px-8 xl:px-6">
          <ShieldCheck
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-accent"
          />
          Email, role and verification status are protected by CareNest.
        </p>
      </aside>

      <form onSubmit={handleSubmit} className="min-w-0 space-y-4 sm:space-y-6">
        <section className={CARD_CLASS}>
          <h2 className="font-heading text-foreground text-base font-semibold sm:text-xl">
            Personal information
          </h2>
          <p className="text-muted-foreground mb-4 mt-1 text-xs sm:mb-6 sm:text-sm">
            Keep your basic details up to date.
          </p>

          <div className="grid gap-3.5 sm:gap-5 md:grid-cols-2">
            <Field
              label="Full Name"
              name="name"
              value={form.name}
              onChange={(value) => updateField("name", value)}
              placeholder="Your full name"
            />
            <Field
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={(value) => updateField("phone", value)}
              placeholder="+880..."
              type="tel"
            />
            <div className="md:col-span-2">
              <Field
                label="Email address"
                name="email"
                value={profile.email}
                readOnly
                hint="Read-only — managed by your CareNest account."
              />
            </div>
            <label className="block md:col-span-2">
              <span className="text-foreground mb-1.5 block text-xs font-medium sm:mb-2 sm:text-sm">
                Bio
              </span>
              <textarea
                name="bio"
                value={form.bio}
                onChange={(event) => updateField("bio", event.target.value)}
                placeholder="Tell us a little about yourself..."
                rows={3}
                maxLength={1000}
                className={cn(CONTROL_CLASS, "resize-y py-3")}
              />
              <span className="text-muted-foreground mt-1.5 block text-right text-xs">
                {form.bio.length}/1000
              </span>
            </label>
          </div>
        </section>

        {role === "OPERATOR" ? (
          <section className={CARD_CLASS}>
            <h2 className="font-heading text-foreground text-base font-semibold sm:text-xl">
              Professional information
            </h2>
            <p className="text-muted-foreground mb-4 mt-1 text-xs sm:mb-6 sm:text-sm">
              Your practice details as a doctor.
            </p>
            {profile.professional ? (
              <div className="grid gap-3.5 sm:gap-5 md:grid-cols-2">
                <Field
                  label="Department"
                  name="department"
                  value={form.department}
                  onChange={(value) => updateField("department", value)}
                />
                <Field
                  label="Specialty"
                  name="specialtyTitle"
                  value={form.specialtyTitle}
                  onChange={(value) => updateField("specialtyTitle", value)}
                />
                <Field
                  label="BMDC License Number"
                  name="bmdcLicenseNumber"
                  value={form.bmdcLicenseNumber}
                  onChange={(value) => updateField("bmdcLicenseNumber", value)}
                />
                <Field
                  label="Consultation Fee (BDT)"
                  name="consultationFee"
                  value={form.consultationFee}
                  onChange={(value) => updateField("consultationFee", value)}
                  type="number"
                />
                <Field
                  label="Clinic Affiliation"
                  name="clinicAffiliation"
                  value={form.clinicAffiliation}
                  onChange={(value) => updateField("clinicAffiliation", value)}
                />
                <Field
                  label="City"
                  name="city"
                  value={form.city}
                  onChange={(value) => updateField("city", value)}
                />
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                Professional details are not available for this account yet.
              </p>
            )}
          </section>
        ) : null}

        {saveError ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive flex items-center gap-2 rounded-xl border px-4 py-3 text-sm"
          >
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
            {saveError}
          </div>
        ) : null}
        {successMessage ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-accent/30 bg-secondary px-4 py-3 text-sm text-primary"
          >
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            {successMessage}
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSaving || isUploading}
            className="h-10 w-full rounded-full text-sm sm:h-12 bg-primary px-8 text-primary-foreground hover:bg-primary/90 sm:w-auto"
          >
            {isSaving ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <Save aria-hidden="true" className="size-4" />
            )}
            {isSaving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>
    </div>
  );
}
