import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";
import {
  HOME_ABOUT,
  HOME_PORTFOLIO,
  HOME_PROCESS,
  HOME_TESTIMONIALS,
  PORTFOLIO,
} from "./content";
import { AboutProcess } from "./about-sections";
import { ClosingCta } from "./closing-cta";
import { SiteLink } from "./site-link";

const kicker =
  "text-[10px] leading-none font-medium tracking-[0.22em] text-ink-soft uppercase";
const title =
  "mt-4 text-[clamp(1.75rem,2.8vw,2.75rem)] leading-[1.1] font-normal text-ink";
const wrap =
  "mx-auto max-w-[1760px] px-5 py-16 sm:px-8 lg:px-[6.56vw] lg:py-24";

function TextLink({ href, children }: { href: string; children: string }) {
  return (
    <SiteLink
      href={href}
      className="tap-target group mt-8 inline-flex items-center gap-2 text-[10px] leading-none font-medium tracking-[0.2em] text-ink-soft uppercase outline-none focus-visible:text-ink"
    >
      <span className="border-b border-ink-soft/70 pb-[3px] transition-colors group-hover:border-ink group-hover:text-ink">
        {children}
      </span>
      <ArrowRight
        className="size-3 transition-transform duration-300 group-hover:translate-x-0.5"
        strokeWidth={1.3}
        aria-hidden="true"
      />
    </SiteLink>
  );
}

export function HomeAbout() {
  return (
    <section
      aria-labelledby="home-about-heading"
      className={`${wrap} grid items-center gap-10 lg:grid-cols-12 lg:gap-16`}
    >
      <div className="lg:col-span-6 lg:col-start-1">
        <p className={kicker}>{HOME_ABOUT.kicker}</p>
        <h2 id="home-about-heading" className={title}>
          {HOME_ABOUT.headline.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h2>
        <div className="mt-6 flex max-w-[34rem] flex-col gap-4 text-[17px] leading-[1.5] text-ink-soft">
          {HOME_ABOUT.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <TextLink href={HOME_ABOUT.link.href}>{HOME_ABOUT.link.label}</TextLink>
      </div>
      <div className="lg:col-span-5 lg:col-start-8">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[28rem] overflow-hidden rounded-t-[999px] bg-cream lg:max-w-none">
          <Image
            src={HOME_ABOUT.photo.src}
            alt={HOME_ABOUT.photo.alt}
            fill
            sizes="(min-width: 1024px) 38vw, 90vw"
            style={{ objectPosition: HOME_ABOUT.photo.focus }}
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

export function HomePortfolio() {
  const items = HOME_PORTFOLIO.itemIds
    .map((id) => PORTFOLIO.items.find((item) => item.id === id))
    .filter((item) => item !== undefined);
  return (
    <section
      aria-labelledby="home-portfolio-heading"
      className="border-t border-line"
    >
      <div className={wrap}>
        <p className={kicker}>{HOME_PORTFOLIO.kicker}</p>
        <h2 id="home-portfolio-heading" className={title}>
          {HOME_PORTFOLIO.title}
        </h2>
        <p className="mt-4 max-w-[34rem] text-[17px] leading-[1.5] text-ink-soft">
          {HOME_PORTFOLIO.intro}
        </p>
        <ul className="mt-12 grid gap-x-7 gap-y-10 sm:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <SiteLink
                href={HOME_PORTFOLIO.link.href}
                className="group block outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-cream">
                  <Image
                    src={item.photo.src}
                    alt={item.photo.alt}
                    fill
                    sizes="(min-width: 640px) 30vw, 100vw"
                    style={{ objectPosition: item.photo.focus }}
                    className="object-cover transition-transform duration-[1400ms] ease-out motion-safe:group-hover:scale-[1.04]"
                  />
                </div>
                <p className={`${kicker} mt-5`}>{item.kicker}</p>
                <h3 className="mt-2.5 text-[24px] leading-[1.1] font-normal text-ink">
                  {item.title}
                </h3>
              </SiteLink>
            </li>
          ))}
        </ul>
        <TextLink href={HOME_PORTFOLIO.link.href}>
          {HOME_PORTFOLIO.link.label}
        </TextLink>
      </div>
    </section>
  );
}

export function HomeProcess() {
  return <AboutProcess process={HOME_PROCESS} />;
}

export function HomeTestimonials() {
  return (
    <section
      aria-labelledby="home-testimonials-heading"
      className="border-t border-line"
    >
      <div className={wrap}>
        <p className={kicker}>{HOME_TESTIMONIALS.kicker}</p>
        <h2 id="home-testimonials-heading" className={title}>
          {HOME_TESTIMONIALS.title}
        </h2>
        {HOME_TESTIMONIALS.placeholder && (
          <p className="mt-3 text-[13px] text-ink-soft italic">
            {HOME_TESTIMONIALS.placeholderNote}
          </p>
        )}
        <ul className="mt-12 grid gap-0 lg:grid-cols-3">
          {HOME_TESTIMONIALS.items.map((t, index) => (
            <Reveal
              as="li"
              key={t.id}
              delay={index * 110}
              className="border-t border-line py-7 lg:border-t-0 lg:border-l lg:px-8 lg:py-1 lg:first:border-l-0 lg:first:pl-0"
            >
              <figure>
                <blockquote className="text-[clamp(1.125rem,1.5vw,1.375rem)] leading-[1.45] text-ink italic">
                  {t.quote}
                </blockquote>
                <figcaption className="mt-5 text-[13px] text-ink-soft">
                  {t.name}, {t.event}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The closing contact call to action: the same deep-green band as the other pages. */
export function HomeContactCta() {
  return <ClosingCta />;
}
