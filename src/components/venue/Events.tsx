const events = [
  {
    n: "01",
    title: "Weddings",
    desc: "Ceremony, dinner, and dancing under one roof. Our open layout adapts seamlessly from vows to last call.",
    tags: ["Ceremony", "Reception", "Cocktail Hour"],
  },
  {
    n: "02",
    title: "Quinceañeras",
    desc: "A grand entrance, the waltz, the surprise dance — staged in a hall designed for the moments that matter most.",
    tags: ["Court of Honor", "Stage", "Dance Floor"],
  },
  {
    n: "03",
    title: "Private Parties",
    desc: "Birthdays, anniversaries, baby showers, corporate galas — turn-key elegance for any occasion you're hosting.",
    tags: ["Corporate", "Milestone", "Holiday"],
  },
];

export const Events = () => (
  <section id="events" className="py-28 md:py-40 bg-bone">
    <div className="container">
      <div className="flex items-end justify-between flex-wrap gap-8 mb-16 md:mb-20">
        <div className="max-w-2xl">
          <p className="eyebrow text-clay mb-6">— Event Availability</p>
          <h2 className="font-display text-4xl md:text-6xl text-ink leading-[1.02] text-balance">
            One room. Every kind of celebration.
          </h2>
        </div>
        <p className="text-ink/65 max-w-sm">
          From the first dance to the last toast, the room shapes itself around your event.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-px bg-hairline border border-hairline">
        {events.map((e) => (
          <article
            key={e.title}
            className="bg-canvas p-8 md:p-10 group hover:bg-ink hover:text-canvas transition-colors duration-500"
          >
            <div className="flex items-start justify-between mb-12">
              <span className="eyebrow text-clay group-hover:text-clay-soft transition-colors">{e.n}</span>
              <span className="h-px w-12 bg-hairline group-hover:bg-clay-soft transition-colors mt-3" />
            </div>
            <h3 className="font-display text-3xl md:text-4xl leading-tight">{e.title}</h3>
            <p className="mt-5 text-current/70 leading-relaxed">{e.desc}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {e.tags.map((t) => (
                <span
                  key={t}
                  className="text-[10px] tracking-[0.2em] uppercase border border-current/20 px-3 py-1.5"
                >
                  {t}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);
