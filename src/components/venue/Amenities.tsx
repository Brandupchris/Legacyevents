import { Wine, Sparkles, Users, Maximize2, Bath } from "lucide-react";

const amenities = [
  { icon: Maximize2, title: "4,000 sq ft Open Hall", desc: "Column-free space that adapts to any floor plan." },
  { icon: Users, title: "Seats 450 Guests", desc: "Banquet-style with room to dance, mingle, and dine." },
  { icon: Wine, title: "Built-In Catering Bar", desc: "Polished, full-service bar ready for your bartenders." },
  { icon: Sparkles, title: "Beauty & Changing Suite", desc: "A private room with vanity mirrors for the celebrant." },
  { icon: Bath, title: "Spacious Restrooms", desc: "Generous his & hers facilities to keep lines moving." },
];

export const Amenities = () => (
  <section id="amenities" className="py-28 md:py-40 bg-canvas">
    <div className="container">
      <div className="grid lg:grid-cols-12 gap-12 mb-16 md:mb-20">
        <div className="lg:col-span-5">
          <p className="eyebrow text-clay mb-6">— Amenities</p>
          <h2 className="text-4xl md:text-6xl text-ink leading-[1.02] text-balance font-sans">
            Every detail, already considered.
          </h2>
        </div>
        <p className="lg:col-span-6 lg:col-start-7 text-ink/70 text-lg leading-relaxed self-end">
          From the moment your guests arrive to the last toast of the night, our amenities
          are designed to make hosting effortless.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-px bg-hairline border border-hairline">
        {amenities.map((a) => (
          <div
            key={a.title}
            className="bg-canvas p-8 hover:bg-bone transition-colors duration-300 group"
          >
            <a.icon className="text-clay group-hover:scale-110 transition-transform" size={26} strokeWidth={1.25} />
            <h3 className="font-display text-xl text-ink mt-6">{a.title}</h3>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{a.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
