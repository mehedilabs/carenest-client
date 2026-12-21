import type { Metadata } from "next";

import { ContactPage } from "@/components/contact/contact-page";

export const metadata: Metadata = {
  title: "Contact Us | CareNest",
  description:
    "Contact CareNest support and learn about available support, emergency, and location information.",
};

export default function ContactUsPage() {
  return <ContactPage />;
}
