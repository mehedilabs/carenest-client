import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PublicDoctor } from "../src/lib/api-client";

const { groupUpcomingAvailability, paginateUpcomingAvailability } =
  (await import(new URL("../src/lib/upcoming-availability.ts", import.meta.url).href)) as typeof import("../src/lib/upcoming-availability");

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

describe("groupUpcomingAvailability", () => {
  it("groups actual slot counts by date, excludes doctors without slots, and sorts by earliest available date", () => {
    const laterDoctor = makeDoctor({
      id: "doctor-later",
      name: "Dr. Later",
    });
    const earlierDoctor = makeDoctor({
      id: "doctor-earlier",
      name: "Dr. Earlier",
    });
    const noSlotsDoctor = makeDoctor({
      id: "doctor-none",
      name: "Dr. No Slots",
    });

    const result = groupUpcomingAvailability(
      [laterDoctor, noSlotsDoctor, earlierDoctor],
      new Map([
        [
          "doctor-later",
          [
            { id: "slot-l1", doctorId: "doctor-later", date: "2026-12-25" },
            { id: "slot-l2", doctorId: "doctor-later", date: "2026-12-23" },
            { id: "slot-l3", doctorId: "doctor-later", date: "2026-12-23" },
            // A slot for another doctor must not leak into this doctor's count.
            { id: "slot-wrong", doctorId: "doctor-earlier", date: "2026-12-26" },
          ],
        ],
        [
          "doctor-earlier",
          [
            { id: "slot-e1", doctorId: "doctor-earlier", date: "2026-12-22" },
            { id: "slot-e2", doctorId: "doctor-earlier", date: "2026-12-22" },
            { id: "slot-e3", doctorId: "doctor-earlier", date: "2026-12-22" },
            { id: "slot-e4", doctorId: "doctor-earlier", date: "2026-12-22" },
            { id: "slot-e5", doctorId: "doctor-earlier", date: "2026-12-25" },
            { id: "slot-e6", doctorId: "doctor-earlier", date: "2026-12-25" },
          ],
        ],
        ["doctor-none", []],
      ]),
    );

    assert.deepEqual(
      result.map((item) => item.doctor.id),
      ["doctor-earlier", "doctor-later"],
    );
    assert.deepEqual(result[0]?.dates, [
      { date: "2026-12-22", slotCount: 4 },
      { date: "2026-12-25", slotCount: 2 },
    ]);
    assert.deepEqual(result[1]?.dates, [
      { date: "2026-12-23", slotCount: 2 },
      { date: "2026-12-25", slotCount: 1 },
    ]);
  });

  it("does not mutate the input doctors or slot lists", () => {
    const doctor = makeDoctor({ id: "doctor-1", name: "Dr. One" });
    const doctors = [doctor];
    const slots = [
      { id: "slot-1", doctorId: "doctor-1", date: "2026-12-23" },
      { id: "slot-2", doctorId: "doctor-1", date: "2026-12-22" },
    ];

    groupUpcomingAvailability(doctors, new Map([["doctor-1", slots]]));

    assert.deepEqual(doctors, [doctor]);
    assert.deepEqual(slots, [
      { id: "slot-1", doctorId: "doctor-1", date: "2026-12-23" },
      { id: "slot-2", doctorId: "doctor-1", date: "2026-12-22" },
    ]);
  });
});

describe("paginateUpcomingAvailability", () => {
  it("covers every doctor exactly once across all pages", () => {
    const items = Array.from({ length: 9 }, (_, index) => `doctor-${index + 1}`);

    for (const pageSize of [2, 4]) {
      const seen: string[] = [];
      let pageIndex = 0;
      let totalPages = 0;

      do {
        const page = paginateUpcomingAvailability(items, pageIndex, pageSize);
        totalPages = page.totalPages;
        seen.push(...page.items);
        pageIndex += 1;
      } while (pageIndex < totalPages);

      assert.deepEqual(seen, items);
      assert.equal(new Set(seen).size, items.length);
      assert.equal(totalPages, Math.ceil(items.length / pageSize));
    }
  });

  it("clamps out-of-range pages and handles empty lists", () => {
    const items = ["a", "b", "c", "d", "e"];

    assert.deepEqual(paginateUpcomingAvailability(items, 5, 2), {
      items: ["e"],
      pageIndex: 2,
      totalPages: 3,
    });
    assert.deepEqual(paginateUpcomingAvailability([], 2, 4), {
      items: [],
      pageIndex: 0,
      totalPages: 0,
    });
  });
});
