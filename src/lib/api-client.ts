"use client";

import { authClient } from "@/lib/auth-client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ||
  "http://localhost:5000";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data?: T;
}

export type DoctorApplicationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface DoctorApplicant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: string;
  operatorVerified: boolean;
}

export interface DoctorApplication {
  id: string;
  userId: string;
  status: DoctorApplicationStatus;
  department: string;
  specialtyTitle: string;
  bmdcLicenseNumber: string;
  consultationFee: number;
  clinicAffiliation: string;
  city: string;
  licenseDocumentUrl: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  applicant: DoctorApplicant | null;
}

export interface PublicDoctor {
  id: string;
  name: string;
  image: string | null;
  department: string;
  specialtyTitle: string;
  clinicAffiliation: string;
  city: string;
  consultationFee: number;
  verified: boolean;
}

export interface DoctorsPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DoctorsListQuery {
  search?: string;
  department?: string;
  city?: string;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface PaginatedDoctorsResponse {
  doctors: PublicDoctor[];
  pagination: DoctorsPaginationMeta;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message || `Request failed with status ${response.status}`,
    );
  }

  return payload.data as T;
}

async function fetchPublicApi<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, init);
  return parseApiResponse<T>(response);
}

async function getAccessToken(): Promise<string> {
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error("Unable to obtain authentication token. Please log in again.");
  }

  return data.token;
}

async function fetchExpressApi<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...init,
    headers,
  });

  return parseApiResponse<T>(response);
}

export async function listApprovedDoctors(
  query: DoctorsListQuery = {},
): Promise<PaginatedDoctorsResponse> {
  const params = new URLSearchParams();

  if (query.search?.trim()) {
    params.set("search", query.search.trim());
  }
  if (query.department?.trim()) {
    params.set("department", query.department.trim());
  }
  if (query.city?.trim()) {
    params.set("city", query.city.trim());
  }
  if (query.page && query.page >= 1) {
    params.set("page", String(query.page));
  }
  if (query.limit && query.limit >= 1) {
    params.set("limit", String(query.limit));
  }

  const queryString = params.toString();
  const path = queryString ? `/doctors?${queryString}` : "/doctors";
  const data = await fetchPublicApi<PaginatedDoctorsResponse>(path, {
    ...(query.signal ? { signal: query.signal } : {}),
  });

  return {
    doctors: data.doctors,
    pagination: data.pagination,
  };
}

export async function listDoctorApplications(
  status?: DoctorApplicationStatus,
): Promise<DoctorApplication[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await fetchExpressApi<{ applications: DoctorApplication[] }>(
    `/admin/doctor-applications${query}`,
  );
  return data.applications;
}

export async function approveDoctorApplication(
  applicationId: string,
): Promise<DoctorApplication> {
  const data = await fetchExpressApi<{ application: DoctorApplication }>(
    `/admin/doctor-applications/${encodeURIComponent(applicationId)}/approve`,
    { method: "PATCH" },
  );
  return data.application;
}

export async function rejectDoctorApplication(
  applicationId: string,
  reason?: string,
): Promise<DoctorApplication> {
  const trimmed = reason?.trim();
  const data = await fetchExpressApi<{ application: DoctorApplication }>(
    `/admin/doctor-applications/${encodeURIComponent(applicationId)}/reject`,
    {
      method: "PATCH",
      body: JSON.stringify(trimmed ? { reason: trimmed } : {}),
    },
  );
  return data.application;
}
