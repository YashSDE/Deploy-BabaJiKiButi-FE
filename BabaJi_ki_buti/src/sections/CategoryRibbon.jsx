import { useEffect, useRef, useState } from "react";

export default function CategoryRibbon({ categories }) {
  const maskRef = useRef(null);
  const [segWidth, setSegWidth] = useState(800);
  const [duration, setDuration] = useState(18);
  const [paused, setPaused] = useState(false);

  const Item = ({ c }) => (
    <a
      href={c.path}
      className="min-w-[220px] rounded-2xl px-4 py-3 bg-white/80 flex gap-3 items-center shadow-md"
    >
      <img src={c.icon} className="h-10 w-10" />
      <span className="font-bold text-sm">{c.name}</span>
    </a>
  );

  useEffect(() => {
    const el = maskRef.current;
    const measure = el.querySelector("[data-measure]");

    const update = () => {
      const w = measure.scrollWidth;
      setSegWidth(w);
      setDuration(Math.max(8, w / 70));
    };

    update();
    new ResizeObserver(update).observe(measure);
  }, []);

  return (
    <div
      className="w-full overflow-hidden px-4"
      ref={maskRef}
      style={{
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Hidden measure row */}
      <div className="absolute opacity-0 pointer-events-none" data-measure>
        <div className="flex gap-6">
          {categories.map((c, i) => (
            <Item c={c} key={`m-${i}`} />
          ))}
        </div>
      </div>

      {/* Actual moving content */}
      <div
        className="flex gap-6 marquee"
        style={{
          animation: `scroll-left ${duration}s linear infinite`,
          animationPlayState: paused ? "paused" : "running",
          width: segWidth * 2,
        }}
      >
        {categories.map((c, i) => (
          <Item c={c} key={i} />
        ))}
        {categories.map((c, i) => (
          <Item c={c} key={`dup-${i}`} />
        ))}
      </div>

      <style>{`
        @keyframes scroll-left {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
