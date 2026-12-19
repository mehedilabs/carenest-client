import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PaymentResult } from "../src/lib/api-client";
import { buildPaymentReceiptPdfBlob } from "../src/lib/payment-receipt";

const result: PaymentResult = {
  appointment: {
    id: "507f1f77bcf86cd799439011",
    patientId: "507f191e810c19729de860ea",
    doctorId: "507f191e810c19729de860eb",
    slotId: "507f191e810c19729de860ec",
    doctorName: "Dr. Amina Rahman",
    doctorImage: null,
    doctorSpecialty: "Cardiology",
    doctorDepartment: "Cardiology",
    patientName: "Patient One",
    date: "2027-02-15",
    startTime: "10:00",
    endTime: "10:30",
    consultationFee: 1500,
    mode: "ONLINE",
    status: "CONFIRMED",
    slotAvailable: null,
    expiresAt: null,
    cancelledAt: null,
    dismissedAt: null,
    patientRating: null,
    patientReview: null,
    reviewedAt: null,
    medicalDetails: null,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
  },
  payment: {
    id: "507f191e810c19729de860ed",
    appointmentId: "507f1f77bcf86cd799439011",
    patientId: "507f191e810c19729de860ea",
    doctorId: "507f191e810c19729de860eb",
    amount: 1500,
    currency: "bdt",
    stripeCheckoutSessionId: "cs_test_verified",
    stripePaymentIntentId: "pi_test_verified",
    status: "PAID",
    refundStatus: "NONE",
    stripeRefundId: null,
    refundReason: null,
    transactionRef: "pi_test_verified",
    paidAt: "2027-01-01T00:05:00.000Z",
    refundedAt: null,
    dismissedAt: null,
    paymentMethod: "Stripe Checkout",
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:05:00.000Z",
  },
  patientName: "Patient One",
  retryEligible: false,
  retryReason: null,
};

describe("Payment receipt PDF", () => {
  it("generates a printable PDF containing verified receipt details", async () => {
    const blob = buildPaymentReceiptPdfBlob(result);
    const pdf = await blob.text();

    assert.equal(blob.type, "application/pdf");
    assert.match(pdf, /^%PDF-1\.4/);
    assert.match(pdf, /CARENEST TELEHEALTH PLATFORM/);
    assert.match(pdf, /Receipt reference: 507f191e810c19729de860ed/);
    assert.match(pdf, /Transaction ID: pi_test_verified/);
    assert.match(pdf, /Total paid: 1,500 BDT/);
  });

  it("rejects receipt generation without a verified paid payment", () => {
    assert.throws(
      () =>
        buildPaymentReceiptPdfBlob({
          ...result,
          payment: { ...result.payment!, status: "PENDING" },
        }),
      /paid payment record/,
    );
  });
});
