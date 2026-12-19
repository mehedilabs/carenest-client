import type {
  AppointmentStatus,
  DoctorApplicationStatus,
  PaymentRecord,
} from "@/lib/api-client";
import type { AdminPillTone } from "./admin-ui";

export interface AdminPillMeta {
  label: string;
  tone: AdminPillTone;
}

export function getApplicationPillMeta(
  status: DoctorApplicationStatus,
): AdminPillMeta {
  switch (status) {
    case "APPROVED":
      return { label: "Approved", tone: "success" };
    case "REJECTED":
      return { label: "Rejected", tone: "danger" };
    case "PENDING":
    default:
      return { label: "Pending review", tone: "warning" };
  }
}

export function getAppointmentPillMeta(
  status: AppointmentStatus,
): AdminPillMeta {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmed", tone: "info" };
    case "IN_PROGRESS":
      return { label: "In progress", tone: "accent" };
    case "COMPLETED":
      return { label: "Completed", tone: "success" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "danger" };
    case "EXPIRED":
      return { label: "Expired", tone: "neutral" };
    case "PENDING_PAYMENT":
      return { label: "Pending payment", tone: "warning" };
    case "PENDING":
    default:
      return { label: "Pending", tone: "warning" };
  }
}

export function getPaymentPillMeta(
  status: PaymentRecord["status"] | null | undefined,
): AdminPillMeta {
  switch (status) {
    case "PAID":
      return { label: "Paid", tone: "success" };
    case "PENDING":
      return { label: "Pending", tone: "warning" };
    case "FAILED":
      return { label: "Failed", tone: "danger" };
    case "EXPIRED":
      return { label: "Expired", tone: "neutral" };
    case "REFUNDED":
      return { label: "Refunded", tone: "violet" };
    default:
      return { label: "No payment", tone: "neutral" };
  }
}

export function getRefundStatusLabel(status: string): string {
  switch (status) {
    case "PENDING":
      return "Refund pending";
    case "SUCCEEDED":
      return "Refund succeeded";
    case "FAILED":
      return "Refund failed";
    case "NONE":
    default:
      return "No refund";
  }
}

export function getAttendanceLabel(status: string): string {
  switch (status) {
    case "PRESENT":
      return "Present";
    case "ABSENT":
      return "Absent";
    case "NOT_MARKED":
    default:
      return "Not marked";
  }
}
