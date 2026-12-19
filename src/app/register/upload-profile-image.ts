"use server";

import {
  PROFILE_IMAGE_ACCEPTED_TYPES,
  PROFILE_IMAGE_MAX_BYTES,
  PROFILE_IMAGE_MAX_MB,
} from "@/lib/profile-image-rules";
import { getServerSession } from "@/lib/server-auth";

export type ProfileImageUploadResult =
  | {
      success: true;
      url: string;
    }
  | {
      success: false;
      error: string;
    };

const UPLOAD_UNAVAILABLE_MESSAGE =
  "Image upload is not available right now. Please paste an image URL instead.";
const UPLOAD_FAILED_MESSAGE =
  "We couldn't upload your image right now. Please try again or paste an image URL.";
const INVALID_FILE_MESSAGE = `Choose a JPG, PNG, WebP, or GIF image up to ${PROFILE_IMAGE_MAX_MB} MB.`;

type ImgbbResponse = {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
    image?: {
      url?: string;
    };
  };
  error?: {
    message?: string;
  };
};

function isAcceptableImageType(type: string): boolean {
  return (PROFILE_IMAGE_ACCEPTED_TYPES as readonly string[]).includes(type);
}

function readImgbbUrl(payload: ImgbbResponse): string | null {
  const candidate =
    payload.data?.url ??
    payload.data?.display_url ??
    payload.data?.image?.url ??
    null;

  if (!candidate || typeof candidate !== "string") {
    return null;
  }

  try {
    const url = new URL(candidate);

    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname)
    ) {
      return url.toString();
    }
  } catch {
    // Fall through to the generic upload error.
  }

  return null;
}

export async function uploadProfileImage(
  formData: FormData,
): Promise<ProfileImageUploadResult> {
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, error: INVALID_FILE_MESSAGE };
  }

  if (
    file.size > PROFILE_IMAGE_MAX_BYTES ||
    !isAcceptableImageType(file.type)
  ) {
    return { success: false, error: INVALID_FILE_MESSAGE };
  }

  const apiKey = process.env.IMGBB_API_KEY?.trim();

  if (!apiKey) {
    return { success: false, error: UPLOAD_UNAVAILABLE_MESSAGE };
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const body = new URLSearchParams();
    body.set("image", bytes.toString("base64"));

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      },
    );

    let payload: ImgbbResponse | null = null;

    try {
      payload = (await response.json()) as ImgbbResponse;
    } catch {
      payload = null;
    }

    const uploadedUrl = payload ? readImgbbUrl(payload) : null;

    if (!response.ok || !payload?.success || !uploadedUrl) {
      console.error("[profile-image] ImgBB upload failed", {
  status: response.status,
  success: payload?.success,
  error: payload?.error?.message,
});

      return { success: false, error: UPLOAD_FAILED_MESSAGE };
    }

    return { success: true, url: uploadedUrl };
  } catch (error) {
    console.error("[profile-image] ImgBB upload request failed", {
      errorName: error instanceof Error ? error.name : typeof error,
    });

    return { success: false, error: UPLOAD_FAILED_MESSAGE };
  }
}

export async function uploadAuthenticatedProfileImage(
  formData: FormData,
): Promise<ProfileImageUploadResult> {
  const session = await getServerSession();

  if (!session?.user) {
    return {
      success: false,
      error: "Please log in again before uploading an avatar.",
    };
  }

  return uploadProfileImage(formData);
}
