import React, { useEffect, useId, useState } from "react";

/**
 * One job in the Experience timeline. Closed, it shows a few main items; open,
 * everything, in groups if the job has them. The current job starts open.
 */
export default function RoleRow({ id, exp, current }) {
  const [open, setOpen] = useState(current);
  const details = useId();
  const rest = exp.highlights.length - exp.main.length;

  // The menu links straight to a job, so open the one that was asked for.
  useEffect(() => {
    const check = () => window.location.hash === `#${id}` && setOpen(true);
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [id]);

  return (
    <article id={id} className="reveal-item scroll-mt-16 border-t border-apple-border py-7 sm:py-10 lg:grid lg:grid-cols-4 lg:gap-8">
      <p className="flex flex-wrap items-center lg:flex-col lg:items-start gap-x-4 gap-y-3 text-[15px] sm:text-base leading-normal text-apple-subtext lg:max-w-[180px]">
        {exp.period}
        {current && (
          <span className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-apple-blue">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-current" />
            Current role
          </span>
        )}
      </p>

      <div className="mt-4 lg:mt-0 lg:col-span-3">
        <h3>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={details}
            className="group w-full flex items-start justify-between gap-6 text-left"
          >
            <span
              className={`font-semibold text-balance ${
                current
                  ? "text-[clamp(2.5rem,5.6vw,5.5rem)] leading-none tracking-[-0.042em]"
                  : "text-[clamp(1.875rem,3.6vw,3.5rem)] leading-[1.05] tracking-[-0.035em]"
              }`}
            >
              {exp.role}
            </span>
            <span aria-hidden="true" className="relative flex-none w-11 h-11 sm:w-[52px] sm:h-[52px] border border-apple-border group-hover:border-apple-text transition-colors">
              <span className="absolute left-1/2 top-1/2 w-4 h-px -translate-x-1/2 bg-apple-text" />
              <span className={`absolute left-1/2 top-1/2 w-px h-4 -translate-x-1/2 -translate-y-1/2 bg-apple-text transition-transform duration-300 ${open ? "scale-y-0" : ""}`} />
            </span>
          </button>
        </h3>
        <p className="mt-2.5 sm:mt-3 text-xl sm:text-[23px] font-semibold tracking-[-0.015em] text-apple-blue">{exp.company}</p>
        <p className="mt-4 max-w-[720px] text-lg sm:text-xl leading-[1.5] text-apple-subtext text-pretty">{exp.description}</p>

        {!open && (
          <ul className="mt-5 sm:mt-6 flex flex-wrap items-center gap-2 text-[15px]">
            {exp.main.map((item) => (
              <li key={item} className="px-3 py-1.5 border border-apple-border">{item}</li>
            ))}
            {rest > 0 && (
              <li>
                <button onClick={() => setOpen(true)} aria-label={`Show ${rest} more for ${exp.role}`} className="px-3 min-h-[44px] font-medium text-apple-blue hover:underline underline-offset-4">
                  + {rest} more
                </button>
              </li>
            )}
          </ul>
        )}

        <div id={details} className={`row-details ${open ? "is-open" : ""}`}>
          <div className="overflow-hidden">
            {exp.groups ? (
              <div className="pt-8 sm:pt-11 grid grid-cols-2 xl:grid-cols-4 gap-x-5 sm:gap-x-7 gap-y-8">
                {exp.groups.map(({ name, items }) => (
                  <div key={name}>
                    <h4 className="min-h-[46px] flex items-end pb-3 border-b-2 border-apple-text text-[13px] leading-tight font-semibold uppercase tracking-[0.12em]">{name}</h4>
                    <ul className="mt-3 text-base sm:text-[17px] leading-[1.4]">
                      {items.map((item) => <li key={item} className="py-1.5">{item}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="pt-7 sm:pt-9 sm:columns-2 xl:columns-3 gap-x-7 text-base sm:text-[17px] leading-[1.4]">
                {exp.highlights.map((item) => (
                  <li key={item} className="break-inside-avoid border-t border-apple-border py-3">{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
