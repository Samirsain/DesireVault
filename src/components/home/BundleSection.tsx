import { Check, Send } from "lucide-react";
import type { ActivityFeed } from "@/lib/activity";
import { withCount } from "@/lib/settings";
import { ActivityPanel } from "@/components/home/ActivityPanel";

interface BundleSectionProps {
  title: string;
  description: string;
  count: string;
  benefits: string;
  buttonText: string;
  telegramUrl: string;
  activity: ActivityFeed;
}

/** The bundle offer, set like the printed label on a box of film. Red is reserved for the buy button. */
export function BundleSection(props: BundleSectionProps) {
  const benefits = props.benefits
    .split("\n")
    .map((line) => withCount(line.trim(), props.count))
    .filter(Boolean);

  return (
    <section id="bundle" aria-labelledby="bundle-title" className="mx-auto mt-14 w-full max-w-5xl scroll-mt-20 sm:mt-20">
      <article className="grid bg-paper text-dark lg:grid-cols-5">
        <section className="p-6 sm:p-10 lg:col-span-3">
          <h2
            id="bundle-title"
            className="font-display text-4xl leading-none font-black uppercase font-stretch-condensed text-balance sm:text-6xl"
          >
            {withCount(props.title, props.count)}
          </h2>
          {props.description && (
            <p className="mt-4 max-w-prose text-base leading-relaxed text-dark/75 sm:text-lg">{props.description}</p>
          )}

          {benefits.length > 0 && (
            <ul className="mt-6 border-b border-dark/20">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-3 border-t border-dark/20 py-2.5 text-base font-semibold">
                  <span className="flex size-5 shrink-0 items-center justify-center border-2 border-dark">
                    <Check aria-hidden="true" className="size-3.5" strokeWidth={3.5} />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          )}

          <section className="mt-8">
            {props.telegramUrl ? (
              <a
                href={props.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-14 w-full items-center justify-center gap-3 bg-stamp px-8 py-4 font-display text-lg font-black tracking-wide text-dark uppercase font-stretch-condensed transition-colors duration-200 hover:bg-dark hover:text-paper focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-dark sm:w-auto sm:text-xl"
              >
                <Send aria-hidden="true" className="size-5" />
                {withCount(props.buttonText, props.count)}
              </a>
            ) : (
              <span className="inline-flex min-h-14 w-full items-center justify-center border-2 border-dark/30 px-8 py-4 font-display text-lg font-bold text-dark/60 uppercase font-stretch-condensed sm:w-auto">
                Purchase link coming soon
              </span>
            )}
            <p className="mt-3 text-sm text-dark/70">You will continue on Telegram to complete your purchase.</p>
          </section>
        </section>

        <section className="border-t-2 border-dark p-6 sm:p-10 lg:col-span-2 lg:border-t-0 lg:border-l-2">
          <ActivityPanel initial={props.activity} />
        </section>
      </article>
    </section>
  );
}
