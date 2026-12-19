"use client";

import {
  buildClinicalPdfBlob,
  type ClinicalPdfOptions,
} from "@/lib/clinical-pdf";
import type { PaymentResult } from "@/lib/api-client";

function formatReceiptDate(value: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-US", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export function buildPaymentReceiptPdfBlob(result: PaymentResult): Blob {
  const { appointment, payment, patientName } = result;
  if (!payment || payment.status !== "PAID") {
    throw new Error("A paid payment record is required to generate a receipt.");
  }

  const transactionId =
    payment.transactionRef ??
    payment.stripePaymentIntentId ??
    "Not available";
  const specialty =
    appointment.doctorSpecialty ?? appointment.doctorDepartment ?? "General";
  const bodyText = [
    `Receipt reference: ${payment.id}`,
    `Appointment reference: ${appointment.id}`,
    `Payment status: PAID`,
    "",
    `Patient: ${patientName}`,
    `Doctor: ${appointment.doctorName}`,
    `Department / specialty: ${specialty}`,
    `Appointment date: ${appointment.date}`,
    `Appointment time: ${appointment.startTime}-${appointment.endTime}`,
    `Consultation type: ${appointment.mode === "ONLINE" ? "Online" : "In person"}`,
    "",
    `Payment date: ${formatReceiptDate(payment.paidAt ?? payment.createdAt)}`,
    `Transaction ID: ${transactionId}`,
    `Payment method: ${payment.paymentMethod ?? "Stripe Checkout"}`,
    "",
    `Consultation fee: ${payment.amount.toLocaleString("en-US")} ${payment.currency.toUpperCase()}`,
    `Total paid: ${payment.amount.toLocaleString("en-US")} ${payment.currency.toUpperCase()}`,
    "",
    "This receipt confirms a payment recorded by CareNest and verified through the existing Stripe payment workflow.",
  ].join("\n");

  const options: ClinicalPdfOptions = {
    title: "Payment Receipt",
    subtitle: "CareNest Telehealth Platform",
    doctorName: appointment.doctorName,
    patientName,
    appointmentDate: appointment.date,
    appointmentTime: `${appointment.startTime}-${appointment.endTime}`,
    bodyText,
    footerNote: "Thank you for choosing CareNest.",
    filename: `carenest-payment-receipt-${appointment.id.slice(-8)}.pdf`,
  };

  return buildClinicalPdfBlob(options);
}

export function downloadPaymentReceipt(result: PaymentResult): void {
  const blob = buildPaymentReceiptPdfBlob(result);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `carenest-payment-receipt-${result.appointment.id.slice(-8)}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
