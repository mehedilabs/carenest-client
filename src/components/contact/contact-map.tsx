"use client";

import dynamic from "next/dynamic";

const ContactMapLeaflet = dynamic(
  () =>
    import("@/components/contact/contact-map-leaflet").then(
      (module) => module.ContactMapLeaflet,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="bg-muted/70 flex h-72 items-center justify-center rounded-2xl border border-dashed border-border text-sm font-semibold text-muted-foreground sm:h-80"
      >
        Loading map...
      </div>
    ),
  },
);

export function ContactMap() {
  return <ContactMapLeaflet />;
}
