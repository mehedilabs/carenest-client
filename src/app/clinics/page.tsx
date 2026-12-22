import type { Metadata } from "next";

import { ClinicsPage } from "@/components/clinics/clinics-page";

export const metadata: Metadata = {
  title: "Clinics & Departments | CareNest",
  description:
    "Explore CareNest medical departments and partner clinics for in-person and telehealth care.",
};

export default function ClinicsAndDepartmentsPage() {
  return <ClinicsPage />;
}
