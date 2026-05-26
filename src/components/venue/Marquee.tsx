const items = [
  "Weddings",
  "Quinceañeras",
  "Sweet Sixteens",
  "Birthdays",
  "Corporate Galas",
  "Anniversaries",
  "Baby Showers",
  "Graduations",
];

export const Marquee = () => (
  <section className="bg-ink text-canvas py-8 overflow-hidden border-y border-ink">
    <div className="flex whitespace-nowrap animate-marquee">
      {[...items, ...items, ...items].map((it, i) => (
        <div key={i} className="flex items-center gap-10 px-8">
          <span className="font-display text-3xl md:text-4xl">{it}</span>
          <span className="text-clay text-xl">✦</span>
        </div>
      ))}
    </div>
  </section>
);
