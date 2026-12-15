import type { Metadata } from "next";
import { ClosingCta } from "@/components/sites/twt/closing-cta";
import { BRAND, HOME } from "@/components/sites/twt/content";
import { Hero } from "@/components/sites/twt/hero";
import {
  HomeAbout,
  HomePortfolio,
  HomeProcess,
  HomeTestimonials,
} from "@/components/sites/twt/home-sections";
import { LocalBusinessSchema } from "@/components/sites/twt/local-business-schema";
import { ServicesStrip } from "@/components/sites/twt/services-strip";
import { SiteFooter } from "@/components/sites/twt/site-footer";

// The home page keeps the full default title from the layout; this adds its canonical link.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: { absolute: `${BRAND.fullName} | Event Planning & Design in ${BRAND.city}` },
};

export default function Home() {
  return (
    <div className="relative flex flex-col">
      <LocalBusinessSchema />
      <main id="main" tabIndex={-1} className="flex flex-col outline-none">
        {/* The first screen: the hero stretches so it and the services strip fill the window. */}
        <div className="flex min-h-svh flex-col">
          <Hero />
          <ServicesStrip />
        </div>
        <HomeAbout />
        <HomePortfolio />
        <HomeProcess />
        <HomeTestimonials />
        <ClosingCta content={HOME.closing} />
      </main>
      <SiteFooter />
    </div>
  );
}
