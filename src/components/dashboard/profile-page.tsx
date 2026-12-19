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
    consultationFee:
      profile.professional?.consultationFee?.toString() ?? "",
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
    <label className="block">
      <span className="text-primary mb-1.5 block text-sm font-semibold">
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
          "border-border bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring/40 h-10 w-full rounded-xl border px-3 text-sm outline-none transition-shadow focus-visible:ring-3",
          readOnly &&
            "bg-muted text-muted-foreground cursor-not-allowed select-text",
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
    setForm((current) =>
      current ? { ...current, [name]: value } : current,
    );
    setSaveError(null);
    setSuccessMessage(null);
  }

  async function handleAvatarUpload(file: File | null) {
    if (!file) return;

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
      <div className="border-border bg-background flex min-h-64 items-center justify-center rounded-2xl border">
        <LoaderCircle
          aria-hidden="true"
          className="text-primary size-6 animate-spin motion-reduce:animate-none"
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
    <div className="space-y-6">
      <section className="dash-hero-soft border-border rounded-2xl border p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="bg-secondary text-primary relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl">
            {showAvatar ? (
              <Image
                src={avatarSrc}
                alt={`${form.name || ROLE_LABELS[role]} profile`}
                width={192}
                height={192}
                unoptimized
                onError={() => setFailedImage(avatarSrc)}
                className="size-full object-cover"
              />
            ) : (
              <UserRound aria-hidden="true" className="size-10" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-muted-foreground text-xs font-semibold tracking-[0.14em] uppercase">
              {ROLE_LABELS[role]} profile
            </p>
            <h1 className="font-heading text-primary mt-1 text-2xl font-semibold sm:text-3xl">
              {form.name || "Your profile"}
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm">
              Keep your personal and professional information current. Email
              address is managed by your CareNest account and cannot be changed
              here.
            </p>
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="border-border bg-background rounded-2xl border p-5 shadow-xs sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <UserRound aria-hidden="true" className="text-accent size-5" />
            <h2 className="font-heading text-primary text-lg font-semibold">
              Personal information
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Full Name"
              name="name"
              value={form.name}
              onChange={(value) => updateField("name", value)}
              placeholder="Your full name"
            />
            <Field
              label="Email address"
              name="email"
              value={profile.email}
              readOnly
              hint="Read-only — managed by your CareNest account."
            />
            <Field
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={(value) => updateField("phone", value)}
              placeholder="+880..."
              type="tel"
            />
            <div>
              <span className="text-primary mb-1.5 block text-sm font-semibold">
                Profile Avatar
              </span>
              <label className="border-border hover:bg-secondary/50 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors">
                {isUploading ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <Camera aria-hidden="true" className="size-4" />
                )}
                {isUploading ? "Uploading..." : "Upload new avatar"}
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
            <label className="block sm:col-span-2">
              <span className="text-primary mb-1.5 block text-sm font-semibold">
                Bio
              </span>
              <textarea
                name="bio"
                value={form.bio}
                onChange={(event) => updateField("bio", event.target.value)}
                placeholder="Tell patients a little about yourself..."
                rows={4}
                maxLength={1000}
                className="border-border bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring/40 w-full resize-y rounded-xl border px-3 py-2 text-sm outline-none transition-shadow focus-visible:ring-3"
              />
            </label>
          </div>
        </section>

        {role === "OPERATOR" ? (
          <section className="border-border bg-background rounded-2xl border p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="text-accent size-5" />
              <h2 className="font-heading text-primary text-lg font-semibold">
                Professional information
              </h2>
            </div>
            {profile.professional ? (
              <div className="grid gap-5 sm:grid-cols-2">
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
                  onChange={(value) =>
                    updateField("bmdcLicenseNumber", value)
                  }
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
                  onChange={(value) =>
                    updateField("clinicAffiliation", value)
                  }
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

        <section className="border-border bg-background rounded-2xl border p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="text-accent size-5" />
            <div>
              <p className="text-primary text-sm font-semibold">
                Account status
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Role and verification status are protected by CareNest.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="bg-secondary text-primary rounded-full px-3 py-1 text-xs font-semibold">
              {ROLE_LABELS[profile.role]}
            </span>
            {profile.role === "OPERATOR" ? (
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold",
                  profile.operatorVerified
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800",
                )}
              >
                {profile.operatorVerified ? "Verified Doctor" : "Pending Approval"}
              </span>
            ) : null}
          </div>
        </section>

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
            className="border-emerald-200 bg-emerald-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm text-emerald-800"
          >
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            {successMessage}
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving || isUploading}>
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
