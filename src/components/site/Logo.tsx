import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`group inline-flex flex-col leading-none ${className}`} aria-label="MOSELLA STUDIO — domov">
      <span className="font-serif text-2xl tracking-[0.18em] text-ivory">MOSELLA</span>
      <span className="mt-1 text-[0.55rem] tracking-[0.6em] text-gold">STUDIO</span>
    </Link>
  );
}
