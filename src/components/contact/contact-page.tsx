import {
  AlertTriangle,
  Clock3,
  Headphones,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";
import { ContactMap } from "@/components/contact/contact-map";

export function ContactPage() {
  return (
    <div className="bg-background">
      <section className="border-border/70 border-b bg-[linear-gradient(135deg,var(--secondary)_0%,var(--background)_60%,var(--secondary)_100%)]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-primary text-xs font-semibold uppercase tracking-wider sm:text-sm">
              Contact CareNest
            </p>
            <h1 className="text-primary mt-2 text-2xl font-bold tracking-tight sm:mt-3 sm:text-4xl lg:text-[2.75rem]">
              Support that helps you find the right next step.
            </h1>
            <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6 sm:mt-5 sm:text-base sm:leading-7">
              Use this page to understand available support options and prepare
              a CareNest support request.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-5 sm:gap-6 lg:grid-cols-[1fr_0.72fr] lg:gap-8">
          <ContactForm />

          <div className="space-y-3 sm:space-y-4">
            <article className="border-border bg-card rounded-2xl border p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:p-6">
              <div className="bg-secondary text-primary flex size-9 items-center justify-center rounded-xl sm:size-10 sm:rounded-2xl">
                <Headphones aria-hidden="true" className="size-4 sm:size-5" />
              </div>
              <h2 className="text-primary mt-3 text-base font-bold sm:mt-4 sm:text-lg lg:text-xl">
                Support hotline
              </h2>
              <p className="text-muted-foreground mt-1.5 text-xs leading-5 sm:mt-2 sm:text-sm sm:leading-6">
                Call the CareNest support hotline for account and platform
                assistance.
              </p>
              <div className="bg-muted/70 mt-3 flex items-center gap-2.5 rounded-lg p-2.5 sm:mt-4 sm:gap-3 sm:rounded-xl sm:p-3">
                <Phone
                  aria-hidden="true"
                  className="text-primary size-3.5 sm:size-4"
                />
                <div>
                  <p className="text-primary text-xs font-semibold sm:text-sm">
                    Hotline number
                  </p>
                  <a
                    href="tel:+8801877168787"
                    className="text-primary text-[11px] font-semibold underline sm:text-xs"
                  >
                    +880 1877-168787
                  </a>
                </div>
              </div>
            </article>

            <article className="border-destructive/30 bg-destructive/10 rounded-2xl border p-4 sm:rounded-3xl sm:p-5 lg:p-6">
              <div className="flex gap-2.5 sm:gap-3">
                <AlertTriangle
                  aria-hidden="true"
                  className="text-destructive mt-0.5 size-4 shrink-0 sm:size-5"
                />
                <div>
                  <h2 className="text-destructive text-base font-bold sm:text-lg lg:text-xl">
                    Emergency help
                  </h2>
                  <p className="text-destructive/85 mt-1.5 text-xs leading-5 sm:mt-2 sm:text-sm sm:leading-6">
                    CareNest customer support is not an emergency service. If
                    someone is in immediate danger or experiencing a medical
                    emergency, contact your local emergency service now.
                  </p>
                  <div className="mt-3 rounded-lg border border-destructive/20 bg-background/70 p-2.5 sm:mt-4 sm:rounded-xl sm:p-3">
                    <p className="text-destructive text-xs font-semibold sm:text-sm">
                      Emergency helpline
                    </p>
                    <a
                      href="tel:999"
                      className="text-destructive mt-1 inline-block text-[11px] font-semibold underline sm:text-xs"
                    >
                      Call Bangladesh emergency helpline 999
                    </a>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="border-border/70 bg-muted/40 border-y">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid gap-5 sm:gap-6 lg:grid-cols-2 lg:gap-8">
            <article className="border-border bg-card rounded-2xl border p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:p-6">
              <div className="bg-secondary text-primary flex size-9 items-center justify-center rounded-xl sm:size-10 sm:rounded-2xl">
                <MapPin aria-hidden="true" className="size-4 sm:size-5" />
              </div>
              <h2 className="text-primary mt-3 text-base font-bold sm:mt-4 sm:text-lg lg:text-xl">
                CareNest location
              </h2>
              <p className="text-muted-foreground mt-1.5 text-xs leading-5 sm:mt-2 sm:text-sm sm:leading-6">
                This public medical location is shown as a reference point. It
                is not CareNest&apos;s actual office or clinic.
              </p>
              <div className="mt-3 sm:mt-4 lg:mt-5">
                <ContactMap />
              </div>
            </article>

            <article className="border-border bg-card rounded-2xl border p-4 shadow-sm sm:rounded-3xl sm:p-5 lg:p-6">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="bg-secondary text-primary flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-10 sm:rounded-2xl">
                  <Clock3 aria-hidden="true" className="size-4 sm:size-5" />
                </div>
                <div>
                  <h2 className="text-primary text-base font-bold sm:text-lg lg:text-xl">
                    Support availability
                  </h2>
                  <p className="text-muted-foreground mt-0.5 text-[11px] sm:text-xs">
                    We&apos;re here when you need assistance
                  </p>
                </div>
              </div>

              <p className="text-muted-foreground mt-3 text-xs leading-5 sm:mt-4 sm:text-sm sm:leading-6">
                Have a question or need help? Reach out to our support team for
                assistance with appointments, account access, and other
                platform-related concerns.
              </p>

              <div className="mt-3 space-y-2 sm:mt-4 sm:space-y-3">
                <div className="bg-secondary/60 flex items-start gap-2.5 rounded-xl p-3 sm:gap-3 sm:rounded-2xl sm:p-4">
                  <Headphones className="text-primary mt-0.5 size-4 shrink-0 sm:size-5" />
                  <div>
                    <p className="text-primary text-xs font-semibold sm:text-sm">
                      Personal support
                    </p>
                    <p className="text-muted-foreground mt-1 text-[11px] leading-4 sm:text-xs sm:leading-5">
                      Contact us through our support hotline or submit a support
                      ticket for assistance.
                    </p>
                  </div>
                </div>

                <div className="bg-secondary/60 flex items-start gap-2.5 rounded-xl p-3 sm:gap-3 sm:rounded-2xl sm:p-4">
                  <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0 sm:size-5" />
                  <div>
                    <p className="text-primary text-xs font-semibold sm:text-sm">
                      Medical guidance &amp; safety
                    </p>
                    <p className="text-muted-foreground mt-1 text-[11px] leading-4 sm:text-xs sm:leading-5">
                      Our support team cannot provide medical advice or
                      emergency care. Please consult a qualified healthcare
                      professional for medical concerns.
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-muted-foreground mt-3 text-[11px] leading-4 sm:mt-4 sm:text-xs sm:leading-5">
                For medical emergencies, contact Bangladesh&apos;s national
                emergency helpline at{" "}
                <a
                  href="tel:999"
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  999
                </a>
                .
              </p>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
