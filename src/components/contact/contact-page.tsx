import {
  AlertTriangle,
  Clock3,
  Headphones,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";

export function ContactPage() {
  return (
    <div className="bg-background">
      <section className="border-border/70 border-b bg-[linear-gradient(135deg,var(--secondary)_0%,var(--background)_60%,var(--secondary)_100%)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-primary text-sm font-semibold uppercase tracking-wider">
              Contact CareNest
            </p>
            <h1 className="text-primary mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Support that helps you find the right next step.
            </h1>
            <p className="text-muted-foreground mt-5 max-w-2xl text-base leading-7 sm:text-lg">
              Use this page to understand available support options and prepare
              a CareNest support request.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_0.72fr]">
          <ContactForm />

          <div className="space-y-5">
            <article className="border-border bg-card rounded-3xl border p-5 shadow-sm sm:p-6">
              <div className="bg-secondary text-primary flex size-11 items-center justify-center rounded-2xl">
                <Headphones aria-hidden="true" className="size-5" />
              </div>
              <h2 className="text-primary mt-4 text-xl font-bold">
                Support hotline
              </h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                A verified CareNest support hotline number is not currently
                available in the project. This field is intentionally left
                unconfigured until an official number is provided.
              </p>
              <div className="bg-muted/70 mt-4 flex items-center gap-3 rounded-xl p-3">
                <Phone aria-hidden="true" className="text-primary size-4" />
                <div>
                  <p className="text-primary text-sm font-semibold">
                    Hotline number
                  </p>
                  <p className="text-muted-foreground text-xs">
                    To be configured
                  </p>
                </div>
              </div>
            </article>

            <article className="border-destructive/30 bg-destructive/10 rounded-3xl border p-5 sm:p-6">
              <div className="flex gap-3">
                <AlertTriangle
                  aria-hidden="true"
                  className="text-destructive mt-0.5 size-5 shrink-0"
                />
                <div>
                  <h2 className="text-destructive text-xl font-bold">
                    Emergency help
                  </h2>
                  <p className="text-destructive/85 mt-2 text-sm leading-6">
                    CareNest customer support is not an emergency service. If
                    someone is in immediate danger or experiencing a medical
                    emergency, contact your local emergency service now.
                  </p>
                  <div className="mt-4 rounded-xl border border-destructive/20 bg-background/70 p-3">
                    <p className="text-destructive text-sm font-semibold">
                      Emergency helpline
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      Official number not configured. Use your local emergency
                      service.
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="border-y border-border/70 bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <article className="border-border bg-card rounded-3xl border p-6 shadow-sm">
              <div className="bg-secondary text-primary flex size-11 items-center justify-center rounded-2xl">
                <MapPin aria-hidden="true" className="size-5" />
              </div>
              <h2 className="text-primary mt-4 text-xl font-bold">
                CareNest location
              </h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                No verified CareNest office or clinic location is available in
                the project. An interactive map will be added only when a
                confirmed address and coordinates are provided.
              </p>
              <div className="bg-muted/70 mt-5 flex min-h-44 items-center justify-center rounded-2xl border border-dashed border-border p-5 text-center">
                <div>
                  <MapPin
                    aria-hidden="true"
                    className="text-primary mx-auto size-6"
                  />
                  <p className="text-primary mt-3 text-sm font-semibold">
                    Location information coming soon
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Verified address and map details are required.
                  </p>
                </div>
              </div>
            </article>

            <article className="border-border bg-card rounded-3xl border p-6 shadow-sm">
              <div className="bg-secondary text-primary flex size-11 items-center justify-center rounded-2xl">
                <Clock3 aria-hidden="true" className="size-5" />
              </div>
              <h2 className="text-primary mt-4 text-xl font-bold">
                Support availability
              </h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                Verified support hours and a working hotline have not been
                configured. Until that information is available, the support
                ticket form should not be treated as a real-time communication
                channel.
              </p>
              <div className="mt-5 flex gap-3 rounded-2xl bg-secondary/60 p-4">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-primary mt-0.5 size-5 shrink-0"
                />
                <p className="text-muted-foreground text-sm leading-6">
                  For medical concerns, contact a qualified healthcare
                  professional. CareNest customer support cannot provide
                  emergency or clinical care.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
