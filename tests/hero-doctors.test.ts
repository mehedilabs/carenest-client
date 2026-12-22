import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PublicDoctor } from "../src/lib/api-client";

const { sortDoctorsForHero } = (await import(
  new URL("../src/lib/hero-doctors.ts", import.meta.url).href
)) as typeof import("../src/lib/hero-doctors");

function makeDoctor(
  overrides: Partial<PublicDoctor> & Pick<PublicDoctor, "id" | "name">,
): PublicDoctor {
  return {
    image: null,
    department: "Cardiology",
    specialtyTitle: "Cardiologist",
    clinicAffiliation: "CareNest Clinic",
    city: "Dhaka",
    consultationFee: 1000,
    verified: true,
    ...overrides,
  };
}

describe("sortDoctorsForHero", () => {
  it("puts rated doctors first, then higher ratings, then newest createdAt, with unrated doctors last by newest createdAt", () => {
    const doctors: PublicDoctor[] = [
      makeDoctor({
        id: "unrated-older",
        name: "Dr. Unrated Older",
        averageRating: null,
        reviewCount: 0,
        createdAt: "2025-01-01T00:00:00.000Z",
      }),
      makeDoctor({
        id: "older-fewer-reviews",
        name: "Dr. Older Tie",
        averageRating: 4.5,
        reviewCount: 1,
        createdAt: "2025-01-01T00:00:00.000Z",
      }),
      makeDoctor({
        id: "newer-more-reviews",
        name: "Dr. Newer Tie",
        averageRating: 4.5,
        reviewCount: 9,
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
      makeDoctor({
        id: "unrated-newer",
        name: "Dr. Unrated Newer",
        averageRating: null,
        reviewCount: 0,
        createdAt: "2026-06-01T00:00:00.000Z",
      }),
      makeDoctor({
        id: "highest-rated",
        name: "Dr. Highest Rated",
        averageRating: 4.8,
        reviewCount: 1,
        createdAt: "2024-01-01T00:00:00.000Z",
      }),
      makeDoctor({
        id: "zero-reviews-with-number",
        name: "Dr. Zero Review Count",
        averageRating: 5,
        reviewCount: 0,
        createdAt: "2026-03-01T00:00:00.000Z",
      }),
    ];

    assert.deepEqual(
      sortDoctorsForHero(doctors).map((doctor) => doctor.name),
      [
        "Dr. Highest Rated",
        "Dr. Newer Tie",
        "Dr. Older Tie",
        "Dr. Unrated Newer",
        "Dr. Zero Review Count",
        "Dr. Unrated Older",
      ],
    );
  });

  it("does not mutate the source list", () => {
    const doctors: PublicDoctor[] = [
      makeDoctor({
        id: "unrated",
        name: "Dr. Unrated",
        averageRating: null,
        reviewCount: 0,
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
      makeDoctor({
        id: "rated",
        name: "Dr. Rated",
        averageRating: 4.2,
        reviewCount: 2,
        createdAt: "2025-01-01T00:00:00.000Z",
      }),
    ];

    const originalOrder = doctors.map((doctor) => doctor.id);
    sortDoctorsForHero(doctors);
    assert.deepEqual(
      doctors.map((doctor) => doctor.id),
      originalOrder,
    );
  });
});
