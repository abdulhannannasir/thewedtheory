import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/utils";
import { ABOUT, HOME, PORTFOLIO } from "./content";
import { SiteLink } from "./site-link";

/*
 * The front page below the services strip. Each section began as a Relume library layout (named on
 * each component) and was redrawn in this site's own type, colours, hairlines and spacing; the words
 * come from content.ts. The closing call to action is the shared ClosingCta.
 */

const shell = "mx-auto max-w-[1760px] px-5 sm:px-8 lg:px-[6.56vw]";
const kicker = "text-[10px] leading-none font-medium tracking-[0.22em] text-ink-soft uppercase";
const sectionTitle = "mt-4 text-[clamp(1.75rem,2.8vw,2.75rem)] leading-[1.1] font-normal text-ink";

/** An underlined text link with an arrow, for the quieter "see more" step at the end of a section. */
function MoreLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <SiteLink
      href={href}
      className={cn(
        "group inline-flex min-h-11 items-center gap-2.5 text-[15px] leading-none text-ink outline-none",
        className,
      )}
    >
      <span className="border-b border-ink-soft/70 pb-[3px] transition-colors duration-300 group-hover:border-ink group-focus-visible:border-ink">
        {label}
      </span>
      <ArrowRight
        className="size-[13px] transition-transform duration-300 group-hover:translate-x-0.5"
        strokeWidth={1.3}
        aria-hidden="true"
      />
    </SiteLink>
  );
}

/** About, in brief: the studio's intro beside the arched photo from the About page. (Relume Layout 637) */
export function HomeAbout() {
  return (
    <section aria-labelledby="home-about-heading" className="border-t border-line">
      <div
        className={cn(shell, "grid items-center gap-12 py-16 lg:grid-cols-12 lg:gap-16 lg:py-24")}
      >
        <Reveal className="lg:col-span-6">
          <p className={kicker}>{ABOUT.eyebrow}</p>
          <h2
            id="home-about-heading"
            className="mt-4 text-[clamp(2rem,3.4vw,3.25rem)] leading-[1.06] font-normal text-ink"
          >
            <span className="block">{ABOUT.headline[0]}</span>
            <span className="block italic">{ABOUT.headline[1]}</span>
          </h2>
          <p className="mt-6 max-w-[34rem] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-[1.45] text-ink">
            {ABOUT.intro}
          </p>
          <p className="mt-4 max-w-[34rem] text-[16px] leading-[1.5] text-ink-soft">
            {ABOUT.approach.paragraphs[1]}
          </p>
          <MoreLink href={HOME.about.link.href} label={HOME.about.link.label} className="mt-6" />
        </Reveal>

        <Reveal delay={150} className="lg:col-span-5 lg:col-start-8">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[26rem] overflow-hidden rounded-t-[999px] bg-cream lg:max-w-none">
            <Image
              src={ABOUT.photo.src}
              alt={ABOUT.photo.alt}
              fill
              sizes="(min-width: 1024px) 36vw, 90vw"
              style={{ objectPosition: ABOUT.photo.focus }}
              className="object-cover"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/** A preview of the portfolio's first collections, two to a row, each linking to the full page. (Relume Portfolio 8) */
export function HomePortfolio() {
  const items = PORTFOLIO.items.slice(0, HOME.portfolio.count);
  return (
    <section aria-labelledby="home-portfolio-heading" className="border-t border-line">
      <div className={cn(shell, "py-16 lg:py-24")}>
        <header className="mx-auto max-w-[36rem] text-center">
          <p className={kicker}>{PORTFOLIO.eyebrow}</p>
          <h2 id="home-portfolio-heading" className={sectionTitle}>
            <span className="block">{PORTFOLIO.headline[0]}</span>
            <span className="block italic">{PORTFOLIO.headline[1]}</span>
          </h2>
          <p className="mt-5 text-[17px] leading-[1.45] text-ink-soft">{PORTFOLIO.intro}</p>
        </header>

        <ul className="mt-12 grid grid-cols-1 gap-x-7 gap-y-12 md:grid-cols-2 lg:mt-16 lg:gap-y-14">
          {items.map((item, index) => (
            <Reveal as="li" key={item.id} delay={(index % 2) * 120}>
              <SiteLink href={HOME.portfolio.link.href} className="group block outline-none">
                <div className="relative aspect-[4/3] overflow-hidden bg-cream group-focus-visible:ring-2 group-focus-visible:ring-forest/40">
                  <Image
                    src={item.photo.src}
                    alt={item.photo.alt}
                    fill
                    sizes="(min-width: 768px) 44vw, 100vw"
                    style={{ objectPosition: item.photo.focus }}
                    className="object-cover transition-transform duration-[1400ms] ease-out motion-safe:group-hover:scale-[1.04]"
                  />
                </div>
                <p className={cn(kicker, "mt-5")}>{item.kicker}</p>
                <h3 className="mt-2.5 text-[clamp(1.375rem,1.8vw,1.75rem)] leading-[1.1] font-normal text-ink transition-colors duration-300 group-hover:text-ink-soft">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-[30rem] text-[15.5px] leading-[1.45] text-ink-soft">
                  {item.body}
                </p>
              </SiteLink>
            </Reveal>
          ))}
        </ul>

        <footer className="mt-12 flex justify-center lg:mt-16">
          <SiteLink
            href={HOME.portfolio.link.href}
            className="group inline-flex h-11 items-center gap-2.5 bg-forest px-[30px] text-[15px] leading-none tracking-[0.02em] text-cream transition-colors duration-300 outline-none hover:bg-ink focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2"
          >
            {HOME.portfolio.link.label}
            <ArrowRight
              className="size-[13px] transition-transform duration-300 group-hover:translate-x-0.5"
              strokeWidth={1.3}
              aria-hidden="true"
            />
          </SiteLink>
        </footer>
      </div>
    </section>
  );
}

/**
 * How we work: the About page's four steps on a timeline, a line with a dot per step that runs
 * across from `md` up and down the left edge below that. (Relume Timeline 17)
 */
export function HomeProcess() {
  const { process } = ABOUT;
  return (
    <section aria-labelledby="home-process-heading" className="border-t border-line bg-cream">
      <div className={cn(shell, "py-16 lg:py-24")}>
        <header className="mx-auto max-w-[44rem] text-balance text-center">
          <p className={kicker}>{process.kicker}</p>
          <h2 id="home-process-heading" className={sectionTitle}>
            {process.title}
          </h2>
        </header>

        <ol className="mt-12 flex flex-col md:flex-row lg:mt-16">
          {process.steps.map((step, index) => {
            const last = index === process.steps.length - 1;
            return (
              <Reveal
                as="li"
                key={step.title}
                delay={index * 110}
                className="relative flex flex-1 gap-5 md:flex-col md:gap-0"
              >
                {/* The line and its dot. Across the top from md up, down the left on phones. */}
                <div
                  aria-hidden="true"
                  className="flex flex-col items-center md:mb-7 md:w-full md:flex-row"
                >
                  <span className="h-2 w-px bg-ink/30 md:h-px md:w-full" />
                  <span className="size-2.5 flex-none rounded-full bg-forest ring-[6px] ring-cream" />
                  <span
                    className={cn(
                      "h-full w-px bg-ink/30 md:h-px md:w-full",
                      last && "hidden md:block",
                    )}
                  />
                </div>
                <div className="pb-9 md:px-4 md:pb-0 md:text-center">
                  <span className="text-[12px] leading-none tracking-[0.2em] text-ink-soft">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 text-[24px] leading-none font-normal text-ink italic">
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-[18rem] text-[15.5px] leading-[1.45] text-ink-soft md:mx-auto">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </ol>

        <div className="mt-10 flex justify-center lg:mt-14">
          <MoreLink href={HOME.process.link.href} label={HOME.process.link.label} />
        </div>
      </div>
    </section>
  );
}

/**
 * Kind words: client quotes in cards. Entries marked `placeholder` in content.ts are drawn as
 * dashed, labelled stand-ins so they cannot pass for real reviews. (Relume Testimonial 18, without
 * the star ratings and avatars, which would need real data.)
 */
export function HomeTestimonials() {
  const { testimonials } = HOME;
  return (
    <section aria-labelledby="home-testimonials-heading" className="border-t border-line">
      <div className={cn(shell, "py-16 lg:py-24")}>
        <header className="mx-auto max-w-[36rem] text-center">
          <p className={kicker}>{testimonials.kicker}</p>
          <h2 id="home-testimonials-heading" className={sectionTitle}>
            {testimonials.title}
          </h2>
        </header>

        <ul className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-3 lg:mt-16">
          {testimonials.items.map((item, index) => (
            <Reveal as="li" key={`${item.event}-${index}`} delay={index * 110}>
              <figure
                className={cn(
                  "flex h-full flex-col border p-7 lg:p-9",
                  item.placeholder ? "border-dashed border-ink-soft/50" : "border-line bg-white/40",
                )}
              >
                {item.placeholder && (
                  <span className="mb-5 self-start bg-ink-soft/10 px-2 py-1 text-[10px] leading-none font-medium tracking-[0.22em] text-ink-soft uppercase">
                    Placeholder
                  </span>
                )}
                <span aria-hidden="true" className="text-[44px] leading-[0.6] text-ink-soft/60 italic">
                  “
                </span>
                <blockquote className="mt-3 flex-1 text-[19px] leading-[1.4] text-ink italic">
                  <p>{item.quote}</p>
                </blockquote>
                <figcaption className="mt-7 border-t border-line pt-5">
                  <span className="block text-[15px] leading-none font-medium text-ink">
                    {item.name}
                  </span>
                  <span className={cn(kicker, "mt-2.5 block")}>{item.event}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
