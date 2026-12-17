export const AUTH_TOAST_QUERY_KEY = "auth";

export const GOOGLE_AUTH_SUCCESS_VALUE = "google-success";
export const GOOGLE_AUTH_ERROR_VALUE = "google-error";

export const GOOGLE_AUTH_SUCCESS_URL = `/dashboard?${AUTH_TOAST_QUERY_KEY}=${GOOGLE_AUTH_SUCCESS_VALUE}`;
export const GOOGLE_AUTH_ERROR_URL = `/login?${AUTH_TOAST_QUERY_KEY}=${GOOGLE_AUTH_ERROR_VALUE}`;
export const GOOGLE_AUTH_REGISTER_ERROR_URL = `/register?${AUTH_TOAST_QUERY_KEY}=${GOOGLE_AUTH_ERROR_VALUE}`;
