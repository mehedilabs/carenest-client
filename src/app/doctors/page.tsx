import type { Metadata } from "next";

import { DoctorDirectory } from "@/components/doctors/doctor-directory";

export const metadata: Metadata = {
  title: "Find Specialists | CareNest",
  description:
    "Browse verified specialist doctors approved on the CareNest telehealth platform.",
};

export default function DoctorsPage() {
  return <DoctorDirectory />;
}
