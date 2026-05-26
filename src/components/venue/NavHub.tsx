import { Link } from "react-router-dom";
import { ArrowLeft, Building2, CalendarHeart, Sparkles, ArrowUpRight, UserCircle2, Images, Mail, CalendarClock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const items = [
  {
    to: "/venue",
    icon: Building2,
    label: "About Our Venue",
    desc: "An open-plan, column-free hall built as a canvas for your vision.",
  },
  {
    to: "/events",
    icon: CalendarHeart,
    label: "Event Availability",
    desc: "Weddings, quinceañeras, galas — staged for the moments that matter.",
  },
  {
    to: "/amenities",
    icon: Sparkles,
    label: "Amenities",
    desc: "Bar, beauty suite, restrooms, and 4,000 sq ft ready to transform.",
  },
  {
    to: "/gallery",
    icon: Images,
    label: "Gallery",
    desc: "A look inside — the room, the details, and events we've hosted.",
  },
  {
    to: "/contact",
    icon: Mail,
    label: "Contact Us",
    desc: "Questions, tours, or custom requests — we'd love to hear from you.",
  },
  {
    to: "/dashboard",
    icon: CalendarClock,
    label: "Schedule a Tour",
    desc: "Walk the space in person — pick a time that works for you.",
  },
];

const headline = "Where would you like to start?";

export const NavHub = () => {
  const { user, role } = useAuth();
  const accountHref = user ? (role === "owner" ? "/owner" : "/dashboard") : "/auth";
  const accountLabel = user ? "Your account" : "Sign in";
  return (
    <section id="start" className="relative bg-canvas py-24 md:py-32 overflow-hidden">
      {/* Curtain reveal */}
      <div
        className="absolute inset-0 bg-ink z-20 origin-top animate-curtain-up pointer-events-none"
        aria-hidden
      />

      <div className="relative z-10 container">
        <div className="flex items-center justify-between mb-10 md:mb-14">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-ink/60 hover:text-ink transition-colors animate-fade-up"
            style={{ animationDelay: "0.9s" }}
          >
            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="eyebrow">Back</span>
          </Link>
          <Link
            to={accountHref}
            className="group inline-flex items-center gap-2 text-ink/60 hover:text-ink transition-colors animate-fade-up"
            style={{ animationDelay: "0.9s" }}
          >
            <UserCircle2 size={18} />
            <span className="eyebrow">{accountLabel}</span>
          </Link>
        </div>

        <div className="max-w-2xl mb-14 md:mb-20">
          <p
            className="eyebrow text-clay mb-5 animate-fade-up"
            style={{ animationDelay: "0.9s" }}
          >
            — Welcome
          </p>
          <h2
            className="text-4xl md:text-6xl text-ink leading-[1.02] text-balance flex flex-wrap font-sans"
            aria-label={headline}
          >
            {headline.split(" ").map((word, wi) => (
              <span key={wi} className="inline-flex mr-[0.25em] last:mr-0 overflow-hidden pb-1">
                {word.split("").map((char, ci) => (
                  <span
                    key={ci}
                    className="inline-block animate-letter-rise"
                    style={{ animationDelay: `${1.0 + wi * 0.08 + ci * 0.025}s` }}
                  >
                    {char}
                  </span>
                ))}
              </span>
            ))}
          </h2>
          <p
            className="text-ink/70 text-lg leading-relaxed mt-6 animate-fade-up"
            style={{ animationDelay: "1.6s" }}
          >
            Step inside the venue, browse the events we host, or explore our amenities.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-hairline border border-hairline">
          {items.map(({ to, icon: Icon, label, desc }, i) => (
            <Link
              key={to}
              to={to}
              className="group relative bg-canvas p-8 md:p-10 flex flex-col gap-6 hover:bg-bone transition-colors animate-card-pop"
              style={{ animationDelay: `${1.8 + i * 0.12}s` }}
            >
              <div className="flex items-center justify-between">
                <Icon className="text-ink" size={28} strokeWidth={1.25} />
                <ArrowUpRight
                  className="text-ink/40 group-hover:text-ink group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all"
                  size={20}
                />
              </div>
              <div>
                <h3 className="text-2xl md:text-3xl text-ink mb-3 font-sans">
                  {label}
                </h3>
                <p className="text-ink/65 text-sm leading-relaxed">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
