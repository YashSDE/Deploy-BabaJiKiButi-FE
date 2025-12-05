// src/sections/KesarLaunchSection.jsx
import { useRef, useEffect } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/all";
import { useMediaQuery } from "react-responsive";

gsap.registerPlugin(ScrollTrigger);

const KesarLaunchSection = () => {
  const rootRef = useRef(null);
  const containerRef = useRef(null);
  const imageRef = useRef(null);
  const textRef = useRef(null);

  const isMobile = useMediaQuery({ query: "(max-width: 768px)" });

  // ✅ Force full page reload when switching between mobile & desktop
  const modeRef = useRef(isMobile ? "mobile" : "desktop");
  useEffect(() => {
    const currentMode = isMobile ? "mobile" : "desktop";
    if (modeRef.current !== currentMode) {
      modeRef.current = currentMode;
      if (typeof window !== "undefined") {
        // full reload so GSAP + layout start 100% fresh
        window.location.reload();
      }
    }
  }, [isMobile]);

  /* ------------ Falling + settling + continuous loop petals ------------ */
  useGSAP(
    () => {
      if (!rootRef.current) return;

      // ✅ Always clear old tweens so animation restarts clean
      gsap.killTweensOf(".kesar-petal");
      gsap.killTweensOf(".kesar-bottom-petal");

      const petals = gsap.utils.toArray(".kesar-petal");
      const bottomPetals = gsap.utils.toArray(".kesar-bottom-petal");

      if (!petals.length || !bottomPetals.length) return;

      const section = rootRef.current;

      // helper to compute target positions (re-usable if layout changes)
      const computeGeometry = () => {
        const sectionRect = section.getBoundingClientRect();
        const sectionHeight =
          section.offsetHeight || window.innerHeight || 600;

        const firstBottomRect = bottomPetals[0].getBoundingClientRect();
        const pileBaseY = firstBottomRect.top - sectionRect.top;
        const pileTargetY = pileBaseY - 14; // slightly above pile

        let mobileTargetY = pileTargetY;

        // 🔹 for mobile: strictly just after product image
        if (imageRef.current) {
          const imgEl =
            imageRef.current.querySelector("img") || imageRef.current;
          const imgRect = imgEl.getBoundingClientRect();
          mobileTargetY = imgRect.bottom - sectionRect.top + 8; // just under image
        }

        return { sectionHeight, pileTargetY, mobileTargetY };
      };

      let geom = computeGeometry();

      // recompute on resize so targets stay correct
      const handleResize = () => {
        geom = computeGeometry();
      };
      window.addEventListener("resize", handleResize);

      // bottom pile starts hidden / tucked down
      gsap.set(bottomPetals, {
        opacity: 0,
        yPercent: 40,
        rotation: () => gsap.utils.random(-25, 25),
      });

      petals.forEach((petal, i) => {
        const targetBottom = bottomPetals[i % bottomPetals.length];

        // -------- continuous loop function (BOTH VIEWS, smooth) --------
        const startContinuousLoop = () => {
          const loopFall = () => {
            const targetBaseY = isMobile
              ? geom.mobileTargetY
              : geom.pileTargetY;

            // start a bit above visible area
            const startY = gsap.utils.random(
              -geom.sectionHeight * 0.7,
              -geom.sectionHeight * 0.4
            );
            const endY = targetBaseY + gsap.utils.random(-6, 6);

            gsap
              .timeline({ onComplete: loopFall })
              .set(petal, {
                y: startY,
                xPercent: gsap.utils.random(-40, 40),
                x: 0,
                scale: gsap.utils.random(0.85, 1.05),
                rotation: gsap.utils.random(-25, 25),
                opacity: gsap.utils.random(0.45, 0.85),
                transformOrigin: "50% 50%",
              })
              .to(petal, {
                opacity: 1,
                duration: 0.25,
                ease: "power1.out",
              })
              .to(petal, {
                y: endY,
                x: `+=${gsap.utils.random(-20, 20)}`,
                rotation: gsap.utils.random(-45, 45),
                duration: gsap.utils.random(
                  isMobile ? 2.6 : 3.4,
                  isMobile ? 3.4 : 4.6
                ),
                ease: "sine.inOut",
              })
              .to(petal, {
                y: endY + gsap.utils.random(3, 7),
                duration: 0.25,
                ease: "power1.out",
              })
              .to(petal, {
                y: endY,
                duration: 0.3,
                ease: "power1.inOut",
              })
              .to(
                petal,
                {
                  opacity: 0,
                  duration: 0.45,
                  ease: "power1.in",
                },
                "-=0.25"
              );
          };

          loopFall();
        };

        // -------- initial "realistic" fall + settle --------
        const initialStartY = gsap.utils.random(
          -geom.sectionHeight * 0.7,
          -geom.sectionHeight * 0.3
        );

        const baseTargetY = isMobile
          ? geom.mobileTargetY
          : geom.pileTargetY;
        const initialEndY = baseTargetY + gsap.utils.random(-8, 8);

        gsap.set(petal, {
          xPercent: gsap.utils.random(-40, 40),
          y: initialStartY,
          opacity: 0,
          scale: gsap.utils.random(0.85, 1.05),
          rotation: gsap.utils.random(-25, 25),
          transformOrigin: "50% 50%",
        });

        const tl = gsap.timeline({
          delay: 0.4 + i * 0.12 + gsap.utils.random(0, 0.3),
        });

        tl.to(petal, {
          opacity: 1,
          y: initialEndY,
          x: `+=${gsap.utils.random(-20, 20)}`,
          rotation: gsap.utils.random(-45, 45),
          duration: gsap.utils.random(1.3, 1.9),
          ease: "power2.inOut",
        })
          .to(petal, {
            y: initialEndY + gsap.utils.random(4, 9),
            duration: 0.22,
            ease: "power1.out",
          })
          .to(petal, {
            y: initialEndY,
            duration: 0.25,
            ease: "power1.inOut",
          });

        // 🔸 Let desktop petals fade out after initial fall so pile looks clean
        if (!isMobile) {
          tl.to(
            petal,
            {
              opacity: 0,
              duration: 0.35,
              ease: "power1.in",
            },
            "-=0.15"
          );
        }

        // 🔸 Bottom pile becomes visible as petals "store" at bottom
        if (targetBottom) {
          tl.to(
            targetBottom,
            {
              opacity: 1,
              yPercent: 0,
              rotation: gsap.utils.random(-15, 15),
              duration: 0.6,
              ease: "back.out(2)",
            },
            "-=0.25"
          );
        }

        // ✅ After initial nice fall, start continuous smooth loop (both views)
        tl.call(startContinuousLoop);
      });

      return () => {
        window.removeEventListener("resize", handleResize);
      };
    },
    { scope: rootRef, dependencies: [isMobile] }
  );

  /* ------------ Simple entrance animation on scroll ------------ */
  useGSAP(
    () => {
      if (!rootRef.current) return;

      gsap.set([imageRef.current, textRef.current], {
        opacity: 0,
        y: 40,
      });

      const triggerConfig = {
        trigger: rootRef.current,
        start: "top 80%",
      };

      gsap.to(imageRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: triggerConfig,
      });

      gsap.to(textRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        delay: 0.15,
        ease: "power2.out",
        scrollTrigger: triggerConfig,
      });
    },
    { scope: rootRef }
  );

  /* ------------ Page folding / parallax like HeroSection ------------ */
  useGSAP(
    () => {
      // no parallax on mobile
      if (!containerRef.current || isMobile) return;

      ScrollTrigger.getById("kesarParallax")?.kill();

      gsap
        .timeline({
          scrollTrigger: {
            id: "kesarParallax",
            trigger: containerRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
            refreshPriority: 1,
          },
        })
        .to(containerRef.current, {
          rotate: 7,
          scale: 0.9,
          yPercent: 30,
          ease: "none",
          immediateRender: false,
        });

      const onLoadOnce = () => ScrollTrigger.refresh();
      window.addEventListener("load", onLoadOnce, { once: true });

      return () => {
        window.removeEventListener("load", onLoadOnce);
        ScrollTrigger.getById("kesarParallax")?.kill();
      };
    },
    { scope: rootRef, dependencies: [isMobile] }
  );

  return (
    <section ref={rootRef} className="relative overflow-hidden">
      {/* BG like ref image-1 */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#FFE7A9] via-[#F9C768] to-[#F4AA4A]" />

      {/* soft vignette so centre is brighter */}
      <div
        className="absolute inset-0 opacity-80 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 20%, #fff8df 0, rgba(255,248,223,0.8) 30%, rgba(255,248,223,0) 65%)",
        }}
      />

      {/* container that gets folded / rotated on scroll */}
      <div ref={containerRef} className="kesar-container gpu-smooth relative">
        {/* falling petals */}
        <div className="pointer-events-none absolute inset-0 z-0">
          {Array.from({ length: 18 }).map((_, i) => {
            const isCluster = i % 3 === 0;
            const src = isCluster
              ? "/images/kesar-petal-cluster2.png"
              : "/images/kesar-petal.png";

            return (
              <img
                key={i}
                src={src}
                alt=""
                className="kesar-petal absolute"
                style={{
                  width: isCluster ? "28px" : "18px",
                  height: isCluster ? "70px" : "60px",
                  left: `${5 + i * (90 / 18)}%`,
                  top: "-40px",
                }}
                draggable={false}
              />
            );
          })}
        </div>

        {/* content wrapper */}
        <div
          className={
            "relative z-[1] max-w-6xl mx-auto px-4 lg:px-8 " +
            (isMobile ? "pt-10 pb-28" : "py-14 lg:py-28")
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* LEFT: big product visual */}
            <div ref={imageRef} className="flex justify-center lg:justify-start">
              <div className="relative w-full max-w-xs sm:max-w-sm lg:max-w-md">
                <div
                  className="absolute inset-x-0 top-6 mx-auto w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] rounded-full opacity-80"
                  style={{
                    background:
                      "radial-gradient(circle, #fff6dd 0, #ffe39c 40%, rgba(255,227,156,0) 70%)",
                  }}
                />
                <div className="relative flex justify-center">
                  <img
                    src="/images/kesarProd2.png"
                    alt="Babaji Kesar"
                    className="w-[290px] sm:w-[340px] lg:w-[400px] object-contain drop-shadow-[0_22px_50px_rgba(150,80,25,0.55)] pointer-events-none select-none"
                    draggable={false}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT: text */}
            <div ref={textRef} className="max-w-xl space-y-5 lg:space-y-6">
              <div className="space-y-3 lg:space-y-4">
                <p className="text-[10px] lg:text-xs font-semibold tracking-[0.35em] uppercase text-[#8a4714]">
                  New Launch • Limited Harvest
                </p>

                <div className="space-y-1">
                  <div className="inline-block relative">
                    <span className="block text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-br from-[#ffb14a] via-[#e36a16] to-[#a53b0f]">
                      KESAR
                    </span>

                    <img
                      src="/images/kesar-petal.png"
                      alt=""
                      className="hidden sm:block absolute -top-4 -left-6 w-7 h-10 opacity-90"
                      draggable={false}
                    />
                    <img
                      src="/images/kesar-petal-cluster2.png"
                      alt=""
                      className="hidden sm:block absolute -bottom-5 right-0 w-9 h-14 opacity-90 rotate-6"
                      draggable={false}
                    />
                  </div>

                  <p className="text-[11px] sm:text-xs lg:text-sm font-semibold tracking-[0.3em] uppercase text-[#4b2a16]">
                    by Babaji ki Buti
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-[#6f3f20]">
                गाढ़ा रंग, दमदार खुशबू और शुद्ध केसर के रेशे – Babaji Kesar आपके
                दूध, खीर, मिठाई और पूजन को देता है festival-level टच, हर रोज़।
              </p>

              <div className="flex flex-wrap gap-2 text-[10px] sm:text-xs font-semibold text-[#8a4f27]">
                <span className="px-3 py-1 rounded-full bg-white/70 border border-amber-100/80">
                  Sourced from Pampore, Kashmir
                </span>
                <span className="px-3 py-1 rounded-full bg-white/70 border border-amber-100/80">
                  Deep Red Mongra Threads
                </span>
                <span className="px-3 py-1 rounded-full bg-white/70 border border-amber-100/80">
                  Limited Harvest • Lab Tested
                </span>
              </div>

              {/* Info card hidden on mobile to keep layout clean */}
              <div
                className={
                  "bg-white/80 border border-amber-100 rounded-2xl p-3 lg:p-4 shadow-sm backdrop-blur-sm space-y-2 " +
                  (isMobile ? "hidden" : "")
                }
              >
                <h3 className="text-xs sm:text-sm font-bold text-[#5b3218]">
                  सिर्फ कुछ रेशे, बड़ा फ़र्क
                </h3>
                <ul className="space-y-1.5 text-[11px] sm:text-xs text-[#7a4b27]">
                  <li>• 3–5 रेशे ही दूध, चाय या मिठाई का रंग बदलने के लिए काफी।</li>
                  <li>
                    • Strong aroma & flavour – पूजा और special occasions के लिए
                    perfect।
                  </li>
                  <li>
                    • Airtight glass jar में sealed freshness, हर बार same
                    experience।
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  onClick={() => (window.location.href = "/shop/kesar")}
                  className="text-dark-brown bg-light-brown uppercase font-bold text-sm lg:text-base rounded-full lg:py-3.5 py-3 lg:px-12 px-10 shadow-md shadow-amber-200/70 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  Explore Babaji Kesar
                </button>

                <button
                  type="button"
                  onClick={() => (window.location.href = "/products/kesar")}
                  className="text-[11px] sm:text-xs lg:text-sm font-semibold text-[#5b3218] underline-offset-2 hover:underline"
                >
                  View full product details →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* bottom settled pile */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 sm:h-24 lg:h-32 overflow-hidden z-0">
          <div className="absolute inset-0">
            {Array.from({ length: 22 }).map((_, i) => {
              const isCluster = i % 3 === 0;
              const src = isCluster
                ? "/images/kesar-petal-cluster2.png"
                : "/images/kesar-petal.png";

              const left = 2 + i * (100 / 22);
              const offsetY = gsap.utils.random(-8, 6);

              return (
                <img
                  key={i}
                  src={src}
                  alt=""
                  className="kesar-bottom-petal absolute"
                  style={{
                    width: isCluster ? "28px" : "18px",
                    height: isCluster ? "70px" : "54px",
                    left: `${left}%`,
                    bottom: `${offsetY}px`,
                  }}
                  draggable={false}
                />
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        .gpu-smooth {
          will-change: transform;
          backface-visibility: hidden;
          transform: translateZ(0);
        }
      `}</style>
    </section>
  );
};

export default KesarLaunchSection;
