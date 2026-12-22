import type { PublicDoctor } from "@/lib/api-client";

function hasActualRating(doctor: PublicDoctor): boolean {
  return (
    typeof doctor.reviewCount === "number" &&
    doctor.reviewCount > 0 &&
    typeof doctor.averageRating === "number" &&
    Number.isFinite(doctor.averageRating)
  );
}

function getCreatedAtTime(doctor: PublicDoctor): number {
  if (!doctor.createdAt) {
    return 0;
  }

  const parsed = Date.parse(doctor.createdAt);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Orders doctors for the homepage hero dashboard:
 * 1. Rated doctors before unrated doctors.
 * 2. Higher average rating first.
 * 3. More recently created doctor first when ratings are equal.
 * 4. Unrated doctors after all rated doctors, newest created first.
 */
export function sortDoctorsForHero(
  doctors: readonly PublicDoctor[],
): PublicDoctor[] {
  return [...doctors].sort((a, b) => {
    const aRated = hasActualRating(a);
    const bRated = hasActualRating(b);

    if (aRated !== bRated) {
      return aRated ? -1 : 1;
    }

    if (aRated && bRated) {
      const ratingDifference =
        (b.averageRating as number) - (a.averageRating as number);
      if (ratingDifference !== 0) {
        return ratingDifference;
      }
    }

    return getCreatedAtTime(b) - getCreatedAtTime(a);
  });
}
