// src/pages/HomePage.jsx
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMe } from "../../auth/user/useMe";
import { ScrollSmoother, ScrollTrigger } from "gsap/all";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import HeroSection from "../../sections/HeroSection";
import KesarLaunchSection from "../../sections/KesarLaunchSection";

import FooterSection from "../../sections/FooterSection";
import FlavorSection from "../../sections/FlavorSection";
import NutritionSection from "../../sections/NutritionSection";
import TestimonialSection from "../../sections/TestimonialSection";
import BenefitSection from "../../sections/BenefitSection";
import MessageSection from "../../sections/MessageSection";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
/* ---------------- HERO + KESAR SLIDER ---------------- */

function HeroKesarSlider() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [loopStarted, setLoopStarted] = useState(false);

  const handleHeroVideoEnd = () => {
    setTimeout(() => {
      setActiveSlide(1);
      setLoopStarted(true);
    }, 7000);
  };

  useEffect(() => {
    if (!loopStarted) return;
    const id = setInterval(() => {
      setActiveSlide((p) => (p === 0 ? 1 : 0));
    }, 9000);
    return () => clearInterval(id);
  }, [loopStarted]);

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <div
        className="flex h-screen transition-transform duration-700 ease-out"
        style={{ 
          width: '200%',
          transform: `translateX(-${activeSlide * 50}%)` 
        }}
      >
        {/* HERO */}
        <div className="w-1/2 h-screen flex-shrink-0">
          <HeroSection onHeroVideoEnd={handleHeroVideoEnd}  showCategoryRibbon={activeSlide === 0}  />
        </div>

        {/* KESAR */}
        <div className="w-1/2 h-screen flex-shrink-0">
          <KesarLaunchSection />
        </div>
      </div>

      {/* Left Arrow */}
      {activeSlide === 1 && (
        <button
          onClick={() => setActiveSlide(0)}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-[30] w-12 h-12 rounded-full bg-white/90 backdrop-blur-sm border border-amber-200/50 shadow-lg flex items-center justify-center transition-all duration-300 hover:bg-amber-50 hover:scale-110 hover:shadow-xl group"
          aria-label="Previous slide"
        >
          <svg 
            className="w-6 h-6 text-amber-700 transition-transform duration-300 group-hover:-translate-x-0.5" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}

      {/* Right Arrow */}
      {activeSlide === 0 && (
        <button
          onClick={() => setActiveSlide(1)}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-[30] w-12 h-12 rounded-full bg-white/90 backdrop-blur-sm border border-amber-200/50 shadow-lg flex items-center justify-center transition-all duration-300 hover:bg-amber-50 hover:scale-110 hover:shadow-xl group"
          aria-label="Next slide"
        >
          <svg 
            className="w-6 h-6 text-amber-700 transition-transform duration-300 group-hover:translate-x-0.5" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* Slide Indicators (small dots at bottom) */}
      
    </div>
  );
}



/* ---------------- MAIN HOME PAGE ---------------- */
export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const { me, loading: meLoading } = useMe();
  const userId = me?.id ?? null;

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  const isTouch =
    typeof window !== "undefined" &&
    matchMedia("(pointer: coarse)").matches;

  useGSAP(
    () => {
      const prev = ScrollSmoother.get();
      if (prev) prev.kill();

      ScrollTrigger.getAll().forEach((t) => {
        if (t.vars && t.vars.id === "HOME_TMP") t.kill(true);
      });

      const smoother = ScrollSmoother.create({
        wrapper: "#smooth-wrapper",
        content: "#smooth-content",
        smooth: isTouch ? 0 : 1.4,
        smoothTouch: 0,
        normalizeScroll: true,
        effects: false,
      });

      try {
        smoother.scrollTo(0, false);
      } catch {}

      const onWindowLoad = () => ScrollTrigger.refresh();
      window.addEventListener("load", onWindowLoad);

      const imgs = Array.from(
        document.querySelectorAll("#smooth-content img")
      );
      const refreshOnce = () => ScrollTrigger.refresh();
      imgs.forEach((img) =>
        img.addEventListener("load", refreshOnce, { once: true })
      );

      ScrollTrigger.create({
        id: "HOME_TMP",
        trigger: "#smooth-content",
        start: "top top",
      });

      return () => {
        window.removeEventListener("load", onWindowLoad);
        imgs.forEach((img) =>
          img.removeEventListener("load", refreshOnce)
        );

        const s = ScrollSmoother.get();
        if (s) s.kill();

        ScrollTrigger.getAll().forEach((t) => t.kill(true));

        gsap.set("#smooth-content", {
          clearProps: "transform,willChange",
        });
      };
    },
    { dependencies: [isTouch] }
  );

  const HEADER_HEIGHT = 0;

  return (
    <div
      id="smooth-wrapper"
      style={{ paddingTop: HEADER_HEIGHT }}
      className="relative"
    >
      <div id="smooth-content" className="min-h-screen">
        {/* 🔥 new slider with Hero + Kesar */}
        <HeroKesarSlider />

        {/* rest of the page stays the same */}
        <MessageSection />
        <FlavorSection />
        <NutritionSection />
        <BenefitSection />
        <TestimonialSection />
        <FooterSection />
      </div>
    </div>
  );
}
