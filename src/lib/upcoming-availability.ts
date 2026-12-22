import type { PublicDoctor, PublicDoctorSlot } from "@/lib/api-client";

export interface UpcomingAvailabilityDate {
  date: string;
  slotCount: number;
}

export interface UpcomingDoctorAvailability {
  doctor: PublicDoctor;
  dates: UpcomingAvailabilityDate[];
  earliestDate: string;
}

export type AvailabilitySlot = Pick<
  PublicDoctorSlot,
  "id" | "doctorId" | "date"
>;

/**
 * Builds upcoming availability from already-filtered public doctor slots.
 * The API excludes booked, expired, cancelled, and past slots; this helper
 * groups the remaining slots by date and orders doctors by earliest date.
 */
export function groupUpcomingAvailability(
  doctors: readonly PublicDoctor[],
  slotsByDoctorId: ReadonlyMap<string, readonly AvailabilitySlot[]>,
): UpcomingDoctorAvailability[] {
  const availability: UpcomingDoctorAvailability[] = [];

  for (const doctor of doctors) {
    const slots = slotsByDoctorId.get(doctor.id) ?? [];
    const countByDate = new Map<string, number>();

    for (const slot of slots) {
      if (slot.doctorId !== doctor.id || !slot.date) {
        continue;
      }
      countByDate.set(slot.date, (countByDate.get(slot.date) ?? 0) + 1);
    }

    if (countByDate.size === 0) {
      continue;
    }

    const dates = [...countByDate.entries()]
      .map(([date, slotCount]) => ({ date, slotCount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    availability.push({
      doctor,
      dates,
      earliestDate: dates[0].date,
    });
  }

  return availability.sort((a, b) => {
    const dateDifference = a.earliestDate.localeCompare(b.earliestDate);
    if (dateDifference !== 0) {
      return dateDifference;
    }

    const nameDifference = a.doctor.name.localeCompare(b.doctor.name);
    if (nameDifference !== 0) {
      return nameDifference;
    }

    return a.doctor.id.localeCompare(b.doctor.id);
  });
}

export function paginateUpcomingAvailability<T>(
  items: readonly T[],
  pageIndex: number,
  pageSize: number,
): {
  items: T[];
  pageIndex: number;
  totalPages: number;
} {
  const safePageSize = Math.max(1, pageSize);
  const totalPages =
    items.length === 0 ? 0 : Math.ceil(items.length / safePageSize);
  const safePageIndex =
    totalPages === 0
      ? 0
      : Math.min(Math.max(0, pageIndex), totalPages - 1);
  const start = safePageIndex * safePageSize;

  return {
    items: items.slice(start, start + safePageSize),
    pageIndex: safePageIndex,
    totalPages,
  };
}
