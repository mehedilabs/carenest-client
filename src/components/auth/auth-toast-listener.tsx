"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import {
  AUTH_TOAST_QUERY_KEY,
  GOOGLE_AUTH_ERROR_VALUE,
  GOOGLE_AUTH_SUCCESS_VALUE,
} from "@/lib/auth-toast";

export function AuthToastListener() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const handledKeyRef = useRef<string | null>(null);
  const authResult = searchParams.get(AUTH_TOAST_QUERY_KEY);
  const oauthError = searchParams.get("error");
  const searchString = searchParams.toString();

  useEffect(() => {
    if (
      authResult !== GOOGLE_AUTH_SUCCESS_VALUE &&
      authResult !== GOOGLE_AUTH_ERROR_VALUE
    ) {
      handledKeyRef.current = null;
      return;
    }

    const markerKey = `${authResult}:${oauthError ?? ""}`;

    if (handledKeyRef.current === markerKey) {
      return;
    }

    handledKeyRef.current = markerKey;

    if (authResult === GOOGLE_AUTH_SUCCESS_VALUE) {
      toast.success("Login successful!", {
        description: "Welcome to CareNest.",
      });
    } else if (oauthError === "access_denied") {
      toast.error("Google sign-in failed!", {
        description:
          "Google sign-in was cancelled. Please try again when you're ready.",
      });
    } else {
      toast.error("Google sign-in failed!", {
        description:
          "We couldn't sign you in with Google. Please try again or use your email and password.",
      });
    }

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete(AUTH_TOAST_QUERY_KEY);

    if (authResult === GOOGLE_AUTH_ERROR_VALUE) {
      nextParams.delete("error");
      nextParams.delete("error_description");
    }

    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
      scroll: false,
    });
  }, [authResult, oauthError, pathname, router, searchParams, searchString]);

  return null;
}
