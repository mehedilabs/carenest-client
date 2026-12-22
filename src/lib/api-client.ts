"use client";

import { authClient } from "@/lib/auth-client";

export function getApiBaseUrl(
  configuredUrl = process.env.NEXT_PUBLIC_API_URL,
  nodeEnv = process.env.NODE_ENV,
): string {
  const normalizedUrl = configuredUrl?.trim().replace(/\/+$/, "");

  if (normalizedUrl) {
    return normalizedUrl;
  }

  if (nodeEnv === "production") {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not configured. Set it to the CareNest API base URL.",
    );
  }

  return "http://localhost:5000";
}

const API_BASE_URL = getApiBaseUrl();

interface ApiErrorDetail {
  field: string;
  message: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: ApiErrorDetail[];
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly errors?: ApiErrorDetail[];

  constructor(message: string, status: number, errors?: ApiErrorDetail[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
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

export type UserRole = "USER" | "OPERATOR" | "ADMIN";

export interface ProfileProfessional {
  department: string;
  specialtyTitle: string;
  bmdcLicenseNumber: string;
  consultationFee: number;
  clinicAffiliation: string;
  city: string;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  bio: string | null;
  role: UserRole;
  operatorVerified: boolean;
  suspended: boolean;
  professional: ProfileProfessional | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfileInput {
  name?: string;
  phone?: string | null;
  image?: string | null;
  bio?: string | null;
  professional?: Partial<ProfileProfessional>;
}

export interface AiAssistantMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiAssistantSpecialist {
  id: string;
  name: string;
  image: string | null;
  department: string;
  specialtyTitle: string;
  clinicAffiliation: string;
  city: string;
  consultationFee: number;
  verified: true;
  profileHref: string;
}

export interface AiAssistantResponse {
  message: string;
  recommendedDepartments: string[];
  guidance: string[];
  safetyNotice: string;
  emergency: boolean;
  specialists: AiAssistantSpecialist[];
}

export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED";

export interface SupportTicketMessage {
  senderId: string;
  senderRole: "USER" | "OPERATOR" | "ADMIN";
  content: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  creatorRole: "USER" | "OPERATOR";
  creatorName: string;
  creatorEmail: string;
  subject: string;
  status: SupportTicketStatus;
  messages: SupportTicketMessage[];
  creatorUnreadCount: number;
  adminUnreadCount: number;
  conversationDeleted: boolean;
  deletedAt: string | null;
  deletedByAdminId: string | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  canCreatorReply: boolean;
  canAdminReply: boolean;
}

export interface SupportTicketListResult {
  tickets: SupportTicket[];
  unreadCount: number;
}

export interface SupportTicketSummary {
  id: string;
  ticketNumber: string;
  creatorRole: "USER" | "OPERATOR";
  creatorName: string;
  subject: string;
  status: SupportTicketStatus;
  unreadCount: number;
  conversationDeleted: boolean;
  deletedAt: string | null;
  lastActivityAt: string;
  canReply: boolean;
}

export interface SupportTicketSummaryResult {
  tickets: SupportTicketSummary[];
  unreadCount: number;
}

export type AdminAccountStatus = "ACTIVE" | "SUSPENDED";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: UserRole;
  operatorVerified: boolean;
  suspended: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTopSpecialty {
  department: string;
  appointmentCount: number;
  doctorCount: number;
}

export interface AdminOverviewAppointment {
  id: string;
  patientName: string;
  doctorName: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: string;
  status: AppointmentStatus;
  consultationFee: number;
  createdAt: string;
}

export interface AdminOverview {
  totalUsers: number;
  totalPatients: number;
  totalDoctors: number;
  verifiedDoctors: number;
  suspendedUsers: number;
  totalAppointments: number;
  activeAppointments: number;
  completedAppointments: number;
  pendingApplications: number;
  totalRevenue: number;
  paidTransactions: number;
  currency: string;
  topSpecialties: AdminTopSpecialty[];
  recentAppointments: AdminOverviewAppointment[];
}

export interface AdminAppointmentPayment {
  id: string;
  amount: number;
  currency: string;
  status: PaymentRecord["status"];
  refundStatus: "NONE" | "PENDING" | "SUCCEEDED" | "FAILED";
  transactionRef: string | null;
  stripePaymentIntentId: string | null;
  stripeCheckoutSessionId: string;
  paidAt: string | null;
  refundedAt: string | null;
  paymentMethod: string;
}

export interface AdminAppointment {
  id: string;
  patientId: string;
  doctorId: string;
  patientName: string;
  doctorName: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "IN_PERSON";
  status: AppointmentStatus;
  attendanceStatus: AttendanceStatus;
  consultationFee: number;
  payment: AdminAppointmentPayment | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDoctor {
  id: string;
  name: string;
  image: string | null;
  bio?: string | null;
  department: string;
  specialtyTitle: string;
  clinicAffiliation: string;
  city: string;
  consultationFee: number;
  verified: boolean;
  averageRating?: number | null;
  reviewCount?: number;
  createdAt?: string | null;
}

export interface DoctorsPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type DoctorSortBy = "newest" | "fee" | "rating";
export type DoctorSortOrder = "asc" | "desc";

export interface DoctorsListQuery {
  search?: string;
  department?: string;
  city?: string;
  minFee?: number;
  maxFee?: number;
  sortBy?: DoctorSortBy;
  sortOrder?: DoctorSortOrder;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface PaginatedDoctorsResponse {
  doctors: PublicDoctor[];
  pagination: DoctorsPaginationMeta;
}

export type SlotMode = "IN_PERSON" | "ONLINE";

export interface DoctorSlot {
  id: string;
  doctorId: string;
  doctorName: string;
  clinicAffiliation: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
  isBooked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDoctorSlotInput {
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
}

export type UpdateDoctorSlotInput = Partial<CreateDoctorSlotInput>;

export interface PublicDoctorSlot {
  id: string;
  doctorId: string;
  doctorName: string;
  clinicAffiliation: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
  isBooked: boolean;
}

export type AppointmentStatus =
  | "PENDING_PAYMENT"
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export type AttendanceStatus = "NOT_MARKED" | "PRESENT" | "ABSENT";

export interface MedicalReportFile {
  fileId: string;
  storagePath?: string;
  originalName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  sizeBytes: number;
  uploadedAt: string;
}

export interface AppointmentMedicalReports {
  notes: string | null;
  reportUrl: string | null;
  files: MedicalReportFile[];
}

export interface AppointmentMedicalDetails {
  patientPhone: string | null;
  reasonForVisit: string;
  symptomsDescription: string;
  symptomDuration: string | null;
  medicalHistory: string | null;
  currentMedications: string | null;
  allergies: string | null;
  medicalReports: AppointmentMedicalReports | null;
}

export interface CreateMedicalDetailsInput {
  patientPhone?: string | null;
  reasonForVisit: string;
  symptomsDescription: string;
  symptomDuration?: string | null;
  medicalHistory?: string | null;
  currentMedications?: string | null;
  allergies?: string | null;
  medicalReports?: {
    notes?: string | null;
    reportUrl?: string | null;
    files?: MedicalReportFile[];
  } | null;
}

export interface PatientAppointment {
  id: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  doctorName: string;
  doctorImage?: string | null;
  doctorSpecialty?: string | null;
  doctorDepartment?: string | null;
  patientName: string;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
  status: AppointmentStatus;
  slotAvailable?: boolean | null;
  expiresAt: string | null;
  cancelledAt: string | null;
  dismissedAt?: string | null;
  patientRating?: number | null;
  patientReview?: string | null;
  reviewedAt?: string | null;
  medicalDetails?: AppointmentMedicalDetails | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  amount: number;
  currency: string;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId: string | null;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED" | "REFUNDED";
  refundStatus: "NONE" | "PENDING" | "SUCCEEDED" | "FAILED";
  stripeRefundId: string | null;
  refundReason: string | null;
  transactionRef: string | null;
  paidAt: string | null;
  refundedAt: string | null;
  dismissedAt?: string | null;
  doctorName?: string | null;
  patientName?: string | null;
  appointmentDate?: string | null;
  appointmentStartTime?: string | null;
  appointmentEndTime?: string | null;
  appointmentMode?: string | null;
  paymentMethod?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutSessionResult {
  checkoutUrl: string;
  payment: PaymentRecord;
  appointment: PatientAppointment;
}

export interface PaymentResult {
  appointment: PatientAppointment;
  payment: PaymentRecord | null;
  patientName: string;
  retryEligible: boolean;
  retryReason: string | null;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors,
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

  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...init,
    headers,
  });

  return parseApiResponse<T>(response);
}

export async function getMyProfile(): Promise<Profile> {
  const data = await fetchExpressApi<{ profile: Profile }>("/profile");
  return data.profile;
}

export async function chatWithAiAssistant(
  input: { message: string; history?: AiAssistantMessage[] },
): Promise<AiAssistantResponse> {
  return fetchExpressApi<AiAssistantResponse>("/ai-assistant/chat", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function createSupportTicket(input: {
  subject: string;
  message: string;
  requestId: string;
}): Promise<SupportTicket> {
  const data = await fetchExpressApi<{ ticket: SupportTicket }>(
    "/support-tickets",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return data.ticket;
}

export async function listSupportTickets(query?: {
  search?: string;
  status?: SupportTicketStatus;
  role?: "USER" | "OPERATOR";
}): Promise<SupportTicketListResult> {
  const params = new URLSearchParams();
  if (query?.search?.trim()) params.set("search", query.search.trim());
  if (query?.status) params.set("status", query.status);
  if (query?.role) params.set("role", query.role);
  const suffix = params.toString();
  return fetchExpressApi<SupportTicketListResult>(
    `/support-tickets${suffix ? `?${suffix}` : ""}`,
  );
}

export async function getSupportTicketSummary(query?: {
  search?: string;
  status?: SupportTicketStatus;
  role?: "USER" | "OPERATOR";
}): Promise<SupportTicketSummaryResult> {
  const params = new URLSearchParams();
  if (query?.search?.trim()) params.set("search", query.search.trim());
  if (query?.status) params.set("status", query.status);
  if (query?.role) params.set("role", query.role);
  const suffix = params.toString();
  return fetchExpressApi<SupportTicketSummaryResult>(
    `/support-tickets/summary${suffix ? `?${suffix}` : ""}`,
  );
}

export async function getSupportTicket(ticketId: string): Promise<SupportTicket> {
  const data = await fetchExpressApi<{ ticket: SupportTicket }>(
    `/support-tickets/${encodeURIComponent(ticketId)}`,
  );
  return data.ticket;
}

export async function replyToSupportTicket(
  ticketId: string,
  message: string,
): Promise<SupportTicket> {
  const data = await fetchExpressApi<{ ticket: SupportTicket }>(
    `/support-tickets/${encodeURIComponent(ticketId)}/reply`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
    },
  );
  return data.ticket;
}

export async function markSupportTicketRead(
  ticketId: string,
  observedAt: string,
): Promise<SupportTicket> {
  const data = await fetchExpressApi<{ ticket: SupportTicket }>(
    `/support-tickets/${encodeURIComponent(ticketId)}/read`,
    {
      method: "POST",
      body: JSON.stringify({ observedAt }),
    },
  );
  return data.ticket;
}

export async function updateSupportTicketStatus(
  ticketId: string,
  status: SupportTicketStatus,
): Promise<SupportTicket> {
  const data = await fetchExpressApi<{ ticket: SupportTicket }>(
    `/support-tickets/${encodeURIComponent(ticketId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
  return data.ticket;
}

export async function deleteSupportTicketConversation(
  ticketId: string,
): Promise<SupportTicket> {
  const data = await fetchExpressApi<{ ticket: SupportTicket }>(
    `/support-tickets/${encodeURIComponent(ticketId)}/conversation`,
    { method: "DELETE" },
  );
  return data.ticket;
}

export async function updateMyProfile(
  input: UpdateProfileInput,
): Promise<Profile> {
  const data = await fetchExpressApi<{ profile: Profile }>("/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return data.profile;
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
  if (
    typeof query.minFee === "number" &&
    Number.isFinite(query.minFee) &&
    query.minFee >= 0
  ) {
    params.set("minFee", String(query.minFee));
  }
  if (
    typeof query.maxFee === "number" &&
    Number.isFinite(query.maxFee) &&
    query.maxFee >= 0
  ) {
    params.set("maxFee", String(query.maxFee));
  }
  if (query.sortBy) {
    params.set("sortBy", query.sortBy);
  }
  if (query.sortOrder) {
    params.set("sortOrder", query.sortOrder);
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

export async function getAdminOverview(): Promise<AdminOverview> {
  const data = await fetchExpressApi<{ overview: AdminOverview }>(
    "/admin/overview",
  );
  return data.overview;
}

export async function listAdminUsers(query: {
  search?: string;
  role?: UserRole | "";
  accountStatus?: AdminAccountStatus | "";
  page?: number;
  limit?: number;
} = {}): Promise<{
  users: AdminUser[];
  pagination: DoctorsPaginationMeta;
}> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.role) params.set("role", query.role);
  if (query.accountStatus) params.set("accountStatus", query.accountStatus);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return fetchExpressApi<{
    users: AdminUser[];
    pagination: DoctorsPaginationMeta;
  }>(qs ? `/admin/users?${qs}` : "/admin/users");
}

export async function updateAdminUserRole(
  userId: string,
  role: UserRole,
): Promise<AdminUser> {
  const data = await fetchExpressApi<{ user: AdminUser }>(
    `/admin/users/${encodeURIComponent(userId)}/role`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    },
  );
  return data.user;
}

export async function setAdminDoctorVerification(
  userId: string,
  operatorVerified: boolean,
): Promise<AdminUser> {
  const data = await fetchExpressApi<{ user: AdminUser }>(
    `/admin/users/${encodeURIComponent(userId)}/verification`,
    {
      method: "PATCH",
      body: JSON.stringify({ operatorVerified }),
    },
  );
  return data.user;
}

export async function setAdminUserSuspension(
  userId: string,
  suspended: boolean,
): Promise<AdminUser> {
  const data = await fetchExpressApi<{ user: AdminUser }>(
    `/admin/users/${encodeURIComponent(userId)}/suspension`,
    {
      method: "PATCH",
      body: JSON.stringify({ suspended }),
    },
  );
  return data.user;
}

export async function listAdminTransactions(query: {
  search?: string;
  status?: PaymentRecord["status"] | "";
  page?: number;
  limit?: number;
} = {}): Promise<{
  transactions: PaymentRecord[];
  pagination: DoctorsPaginationMeta;
}> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.status) params.set("status", query.status);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return fetchExpressApi<{
    transactions: PaymentRecord[];
    pagination: DoctorsPaginationMeta;
  }>(qs ? `/admin/transactions?${qs}` : "/admin/transactions");
}

export async function listAdminAppointments(query: {
  search?: string;
  status?: AppointmentStatus | "";
  page?: number;
  limit?: number;
} = {}): Promise<{
  appointments: AdminAppointment[];
  pagination: DoctorsPaginationMeta;
}> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.status) params.set("status", query.status);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return fetchExpressApi<{
    appointments: AdminAppointment[];
    pagination: DoctorsPaginationMeta;
  }>(qs ? `/admin/appointments?${qs}` : "/admin/appointments");
}

export async function listMySlots(): Promise<DoctorSlot[]> {
  const data = await fetchExpressApi<{ slots: DoctorSlot[] }>("/slots/my");
  return data.slots;
}

export async function createDoctorSlot(
  input: CreateDoctorSlotInput,
): Promise<DoctorSlot> {
  const data = await fetchExpressApi<{ slot: DoctorSlot }>("/slots", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.slot;
}

export async function updateDoctorSlot(
  slotId: string,
  input: UpdateDoctorSlotInput,
): Promise<DoctorSlot> {
  const data = await fetchExpressApi<{ slot: DoctorSlot }>(
    `/slots/${encodeURIComponent(slotId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
  return data.slot;
}

export async function deleteDoctorSlot(
  slotId: string,
): Promise<{ id: string }> {
  return fetchExpressApi<{ id: string }>(
    `/slots/${encodeURIComponent(slotId)}`,
    { method: "DELETE" },
  );
}

export async function listDoctorAvailableSlots(
  doctorId: string,
  signal?: AbortSignal,
): Promise<PublicDoctorSlot[]> {
  const data = await fetchPublicApi<{ slots: PublicDoctorSlot[] }>(
    `/doctors/${encodeURIComponent(doctorId)}/slots`,
    signal ? { signal } : {},
  );
  return data.slots;
}

export async function uploadMedicalReportFile(
  file: File,
): Promise<MedicalReportFile> {
  const formData = new FormData();
  formData.append("file", file);

  const data = await fetchExpressApi<{ file: MedicalReportFile }>(
    "/appointments/medical-reports",
    {
      method: "POST",
      body: formData,
    },
  );
  return data.file;
}

export async function bookAppointment(
  slotId: string,
  medicalDetails: CreateMedicalDetailsInput,
): Promise<PatientAppointment> {
  const data = await fetchExpressApi<{ appointment: PatientAppointment }>(
    "/appointments",
    {
      method: "POST",
      body: JSON.stringify({ slotId, medicalDetails }),
    },
  );
  return data.appointment;
}

export async function createPaymentCheckoutSession(
  appointmentId: string,
): Promise<CheckoutSessionResult> {
  return fetchExpressApi<CheckoutSessionResult>("/payments/checkout", {
    method: "POST",
    body: JSON.stringify({ appointmentId }),
  });
}

export async function getPaymentResult(
  appointmentId: string,
): Promise<PaymentResult> {
  return fetchExpressApi<PaymentResult>(
    `/payments/result/${encodeURIComponent(appointmentId)}`,
  );
}

export async function listMyAppointments(): Promise<PatientAppointment[]> {
  const data = await fetchExpressApi<{ appointments: PatientAppointment[] }>(
    "/appointments/my",
  );
  return data.appointments;
}

export async function cancelAppointment(
  appointmentId: string,
): Promise<PatientAppointment> {
  const data = await fetchExpressApi<{ appointment: PatientAppointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
    { method: "PATCH" },
  );
  return data.appointment;
}

export async function dismissAppointment(
  appointmentId: string,
): Promise<PatientAppointment> {
  const data = await fetchExpressApi<{ appointment: PatientAppointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}/dismiss`,
    { method: "PATCH" },
  );
  return data.appointment;
}

export async function listMyPayments(): Promise<PaymentRecord[]> {
  const data = await fetchExpressApi<{ payments: PaymentRecord[] }>(
    "/payments/my",
  );
  return data.payments;
}

export async function dismissPayment(paymentId: string): Promise<PaymentRecord> {
  const data = await fetchExpressApi<{ payment: PaymentRecord }>(
    `/payments/${encodeURIComponent(paymentId)}/dismiss`,
    { method: "PATCH" },
  );
  return data.payment;
}

export interface DoctorPatientAppointment {
  id: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  patientName: string;
  patientEmail: string | null;
  patientImage: string | null;
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: number;
  mode: SlotMode;
  status: AppointmentStatus;
  attendanceStatus?: AttendanceStatus;
  attendanceMarkedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  expiresAt: string | null;
  cancelledAt: string | null;
  medicalDetails: AppointmentMedicalDetails | null;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorAppointmentsQuery {
  page?: number;
  limit?: number;
  status?: AppointmentStatus;
}

export interface PaginatedDoctorAppointmentsResponse {
  appointments: DoctorPatientAppointment[];
  pagination: DoctorsPaginationMeta;
}

export interface AppointmentReportSignedUrlResult {
  signedUrl: string;
  expiresInSeconds: number;
  file: MedicalReportFile;
}

export async function listDoctorAppointments(
  query: DoctorAppointmentsQuery = {},
): Promise<PaginatedDoctorAppointmentsResponse> {
  const params = new URLSearchParams();
  if (query.page && query.page >= 1) {
    params.set("page", String(query.page));
  }
  if (query.limit && query.limit >= 1) {
    params.set("limit", String(query.limit));
  }
  if (query.status) {
    params.set("status", query.status);
  }
  const qs = params.toString();
  return fetchExpressApi<PaginatedDoctorAppointmentsResponse>(
    qs ? `/appointments/doctor/my?${qs}` : "/appointments/doctor/my",
  );
}

export async function getAppointmentReportSignedUrl(
  appointmentId: string,
  fileId: string,
): Promise<AppointmentReportSignedUrlResult> {
  return fetchExpressApi<AppointmentReportSignedUrlResult>(
    `/appointments/${encodeURIComponent(appointmentId)}/reports/${encodeURIComponent(fileId)}`,
  );
}

export interface PrescriptionVersion {
  version: number;
  writtenText: string | null;
  externalUrl: string | null;
  file: MedicalReportFile | null;
  updatedAt: string;
}

export interface PrescriptionRecord {
  id: string;
  appointmentId: string;
  doctorId: string;
  patientId: string;
  doctorName: string;
  patientName: string;
  appointmentDate: string;
  appointmentStartTime: string;
  appointmentEndTime: string;
  writtenText: string | null;
  externalUrl: string | null;
  file: MedicalReportFile | null;
  currentVersion: number;
  versions: PrescriptionVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface ConsultationNoteRecord {
  id: string;
  appointmentId: string;
  doctorId: string;
  patientId: string;
  doctorName: string;
  patientName: string;
  appointmentDate: string;
  appointmentStartTime: string;
  appointmentEndTime: string;
  writtenText: string | null;
  file: MedicalReportFile | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertPrescriptionInput {
  writtenText?: string | null;
  externalUrl?: string | null;
  file?: MedicalReportFile | null;
}

export interface UpsertConsultationNoteInput {
  writtenText?: string | null;
  file?: MedicalReportFile | null;
}

export async function uploadPrescriptionFile(
  file: File,
): Promise<MedicalReportFile> {
  const formData = new FormData();
  formData.append("file", file);
  const data = await fetchExpressApi<{ file: MedicalReportFile }>(
    "/prescriptions/upload",
    { method: "POST", body: formData },
  );
  return data.file;
}

export async function upsertPrescription(
  appointmentId: string,
  input: UpsertPrescriptionInput,
): Promise<PrescriptionRecord> {
  const data = await fetchExpressApi<{ prescription: PrescriptionRecord }>(
    `/prescriptions/appointment/${encodeURIComponent(appointmentId)}`,
    { method: "PUT", body: JSON.stringify(input) },
  );
  return data.prescription;
}

export async function listDoctorPrescriptions(): Promise<PrescriptionRecord[]> {
  const data = await fetchExpressApi<{ prescriptions: PrescriptionRecord[] }>(
    "/prescriptions/doctor/my",
  );
  return data.prescriptions;
}

export async function listPatientPrescriptions(): Promise<PrescriptionRecord[]> {
  const data = await fetchExpressApi<{ prescriptions: PrescriptionRecord[] }>(
    "/prescriptions/my",
  );
  return data.prescriptions;
}

export async function getPrescriptionFileSignedUrl(
  prescriptionId: string,
): Promise<AppointmentReportSignedUrlResult> {
  return fetchExpressApi<AppointmentReportSignedUrlResult>(
    `/prescriptions/${encodeURIComponent(prescriptionId)}/file`,
  );
}

export async function uploadConsultationNoteFile(
  file: File,
): Promise<MedicalReportFile> {
  const formData = new FormData();
  formData.append("file", file);
  const data = await fetchExpressApi<{ file: MedicalReportFile }>(
    "/consultation-notes/upload",
    { method: "POST", body: formData },
  );
  return data.file;
}

export async function upsertConsultationNote(
  appointmentId: string,
  input: UpsertConsultationNoteInput,
): Promise<ConsultationNoteRecord> {
  const data = await fetchExpressApi<{ note: ConsultationNoteRecord }>(
    `/consultation-notes/appointment/${encodeURIComponent(appointmentId)}`,
    { method: "PUT", body: JSON.stringify(input) },
  );
  return data.note;
}

export async function listDoctorConsultationNotes(): Promise<
  ConsultationNoteRecord[]
> {
  const data = await fetchExpressApi<{ notes: ConsultationNoteRecord[] }>(
    "/consultation-notes/doctor/my",
  );
  return data.notes;
}

export async function listPatientConsultationNotes(): Promise<
  ConsultationNoteRecord[]
> {
  const data = await fetchExpressApi<{ notes: ConsultationNoteRecord[] }>(
    "/consultation-notes/my",
  );
  return data.notes;
}

export async function getConsultationNoteFileSignedUrl(
  noteId: string,
): Promise<AppointmentReportSignedUrlResult> {
  return fetchExpressApi<AppointmentReportSignedUrlResult>(
    `/consultation-notes/${encodeURIComponent(noteId)}/file`,
  );
}

export async function markDoctorAppointmentAttendance(
  appointmentId: string,
  attendanceStatus: "PRESENT" | "ABSENT",
): Promise<DoctorPatientAppointment> {
  const data = await fetchExpressApi<{ appointment: DoctorPatientAppointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}/attendance`,
    {
      method: "PATCH",
      body: JSON.stringify({ attendanceStatus }),
    },
  );
  return data.appointment;
}

export async function updateDoctorAppointmentStatus(
  appointmentId: string,
  status: "IN_PROGRESS" | "COMPLETED",
): Promise<DoctorPatientAppointment> {
  const data = await fetchExpressApi<{ appointment: DoctorPatientAppointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
  return data.appointment;
}

export interface MonthlyOperatorStat {
  month: string;
  appointmentCount: number;
  completedCount: number;
  revenue: number;
  paidTransactions: number;
}

export interface PatientPaymentDetail {
  paymentId: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  amount: number;
  currency: string;
  paidAt: string;
  appointmentDate: string;
  appointmentStartTime: string;
  appointmentEndTime: string;
  appointmentMode: string;
  transactionRef: string | null;
}

export interface OperatorAnalytics {
  totalAppointments: number;
  todayAppointments: number;
  uniquePatients: number;
  completedAppointments: number;
  inProgressAppointments: number;
  confirmedAppointments: number;
  cancelledAppointments: number;
  totalRevenue: number;
  paidTransactions: number;
  currency: string;
  averageRating: number | null;
  ratingCount: number;
  monthlyStats: MonthlyOperatorStat[];
  patientPayments: PatientPaymentDetail[];
}

export async function getOperatorAnalytics(): Promise<OperatorAnalytics> {
  const data = await fetchExpressApi<{ analytics: OperatorAnalytics }>(
    "/analytics/operator",
  );
  return data.analytics;
}

export async function listDoctorPayments(query: {
  page?: number;
  limit?: number;
  status?: string;
} = {}): Promise<{
  payments: PaymentRecord[];
  pagination: DoctorsPaginationMeta;
}> {
  const params = new URLSearchParams();
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  if (query.status?.trim()) params.set("status", query.status.trim());
  const qs = params.toString();
  return fetchExpressApi<{
    payments: PaymentRecord[];
    pagination: DoctorsPaginationMeta;
  }>(qs ? `/payments/doctor/my?${qs}` : "/payments/doctor/my");
}

export async function submitAppointmentReview(
  appointmentId: string,
  input: { rating: number; review?: string | null },
): Promise<PatientAppointment> {
  const data = await fetchExpressApi<{ appointment: PatientAppointment }>(
    `/appointments/${encodeURIComponent(appointmentId)}/review`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return data.appointment;
}

export type WebsiteReviewStatus = "PENDING" | "ACTIVE" | "INACTIVE";
export type WebsiteReviewReviewerRole = "USER" | "OPERATOR";
export type PublicWebsiteReviewSortBy = "newest" | "rating";
export type AdminWebsiteReviewSortBy = "newest" | "oldest" | "rating";
export type WebsiteReviewSortOrder = "asc" | "desc";

export interface PublicWebsiteReview {
  id: string;
  reviewerName: string;
  reviewerRole: WebsiteReviewReviewerRole;
  reviewerImage: string | null;
  rating: number;
  message: string;
  createdAt: string;
}

export interface SubmittedWebsiteReview {
  id: string;
  status: WebsiteReviewStatus;
  rating: number;
  message: string;
  createdAt: string;
}

export interface AdminWebsiteReview extends PublicWebsiteReview {
  reviewerId: string;
  status: WebsiteReviewStatus;
  updatedAt: string;
}

export interface PaginatedPublicWebsiteReviewsResponse {
  reviews: PublicWebsiteReview[];
  pagination: DoctorsPaginationMeta;
}

export interface PaginatedAdminWebsiteReviewsResponse {
  reviews: AdminWebsiteReview[];
  pagination: DoctorsPaginationMeta;
}

export async function listPublicWebsiteReviews(
  query: {
    page?: number;
    limit?: number;
    sortBy?: PublicWebsiteReviewSortBy;
    sortOrder?: WebsiteReviewSortOrder;
    signal?: AbortSignal;
  } = {},
): Promise<PaginatedPublicWebsiteReviewsResponse> {
  const params = new URLSearchParams();
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortOrder) params.set("sortOrder", query.sortOrder);

  const qs = params.toString();
  return fetchPublicApi<PaginatedPublicWebsiteReviewsResponse>(
    qs ? `/website-reviews?${qs}` : "/website-reviews",
    query.signal ? { signal: query.signal } : {},
  );
}

export async function submitWebsiteReview(input: {
  rating: number;
  message: string;
}): Promise<SubmittedWebsiteReview> {
  const data = await fetchExpressApi<{ review: SubmittedWebsiteReview }>(
    "/website-reviews",
    {
      method: "POST",
      body: JSON.stringify({
        rating: input.rating,
        message: input.message,
      }),
    },
  );
  return data.review;
}

export async function listAdminWebsiteReviews(
  query: {
    status?: WebsiteReviewStatus;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: AdminWebsiteReviewSortBy;
    sortOrder?: WebsiteReviewSortOrder;
    signal?: AbortSignal;
  } = {},
): Promise<PaginatedAdminWebsiteReviewsResponse> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortOrder) params.set("sortOrder", query.sortOrder);

  const qs = params.toString();
  return fetchExpressApi<PaginatedAdminWebsiteReviewsResponse>(
    qs ? `/admin/website-reviews?${qs}` : "/admin/website-reviews",
    query.signal ? { signal: query.signal } : {},
  );
}

export async function approveAdminWebsiteReview(
  reviewId: string,
): Promise<AdminWebsiteReview> {
  const data = await fetchExpressApi<{ review: AdminWebsiteReview }>(
    `/admin/website-reviews/${encodeURIComponent(reviewId)}/approve`,
    { method: "PATCH" },
  );
  return data.review;
}

export async function deactivateAdminWebsiteReview(
  reviewId: string,
): Promise<AdminWebsiteReview> {
  const data = await fetchExpressApi<{ review: AdminWebsiteReview }>(
    `/admin/website-reviews/${encodeURIComponent(reviewId)}/deactivate`,
    { method: "PATCH" },
  );
  return data.review;
}

export async function reactivateAdminWebsiteReview(
  reviewId: string,
): Promise<AdminWebsiteReview> {
  const data = await fetchExpressApi<{ review: AdminWebsiteReview }>(
    `/admin/website-reviews/${encodeURIComponent(reviewId)}/reactivate`,
    { method: "PATCH" },
  );
  return data.review;
}

export async function deleteAdminWebsiteReview(
  reviewId: string,
): Promise<{ id: string }> {
  return fetchExpressApi<{ id: string }>(
    `/admin/website-reviews/${encodeURIComponent(reviewId)}`,
    { method: "DELETE" },
  );
}
