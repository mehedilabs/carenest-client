import type { Metadata } from "next";

import { AboutPage } from "@/components/about/about-page";

export const metadata: Metadata = {
  title: "About Us | CareNest",
  description:
    "Learn about CareNest's vision, mission, clinical standards, and approach to trustworthy specialist healthcare.",
};

export default function AboutUsPage() {
  return <AboutPage />;
}
