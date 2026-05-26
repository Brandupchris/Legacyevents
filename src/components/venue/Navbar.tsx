import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "@/assets/legacy-events-logo.png";

const links = [
  { to: "/", label: "Home" },
  { to: "/venue", label: "Venue" },
  { to: "/events", label: "Events" },
  { to: "/amenities", label: "Amenities" },
  { to: "/contact", label: "Contact" },
];

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 bg-canvas border-b border-hairline ${
        scrolled ? "shadow-soft" : ""
      }`}
    >
      <div className="relative flex items-center justify-between h-24 md:h-28 pl-0 pr-6 md:pr-10">
        <Link to="/" className="flex items-center pl-2 md:pl-4 -my-4">
          <img
            src={logo}
            alt="Legacy Events — Create Memories"
            className="h-24 md:h-32 w-auto object-contain"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-10">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="text-sm text-ink/70 hover:text-ink transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <Link
          to="/contact"
          className="hidden md:inline-flex items-center bg-ink text-canvas hover:bg-clay transition-colors px-5 py-2.5 text-xs tracking-[0.2em] uppercase"
        >
          Book a Tour
        </Link>

        <button
          aria-label="Menu"
          className="md:hidden text-ink"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-canvas border-t border-hairline">
          <div className="container py-6 flex flex-col gap-5">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="text-ink text-base" onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ))}
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="bg-ink text-canvas px-5 py-3 text-xs tracking-[0.2em] uppercase text-center"
            >
              Book a Tour
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
