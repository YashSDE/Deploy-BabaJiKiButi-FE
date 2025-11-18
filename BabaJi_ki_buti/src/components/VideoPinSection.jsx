// components/VideoPinSection.jsx
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/all";
import { useMediaQuery } from "react-responsive";

gsap.registerPlugin(ScrollTrigger);

const VideoPinSection = () => {
  const isMobile = useMediaQuery({ query: "(max-width: 768px)" });
  const wrapperRef = useRef(null);

  useGSAP(
    () => {
      if (isMobile) return; // no pinning on mobile

      const ctx = gsap.context(() => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapper,
            start: "top top",
            end: "+=200%",          // how long the video stays pinned
            scrub: 1.5,
            pin: wrapper,
            pinSpacing: true,       // ScrollTrigger handles spacing cleanly
            anticipatePin: 1,
          },
        });

        tl.to(".video-box", {
          clipPath: "circle(100% at 50% 50%)",
          ease: "power1.inOut",
        }).to(
          ".play-btn-wrapper",
          {
            opacity: 0,
            scale: 0.8,
            ease: "power2.out",
          },
          "<0.5"
        );
      }, wrapperRef);

      return () => ctx.revert();
    },
    { dependencies: [isMobile] }
  );

  return (
    <section
      ref={wrapperRef}
      className="vd-pin-section"
      style={{
        position: "relative",
        width: "100vw",
        marginLeft: "calc(-50vw + 50%)",
        height: isMobile ? "110vh" : "100vh",
        overflow: "hidden",
      }}
    >
      <div
        className="video-box"
        style={{
          clipPath: isMobile ? "circle(100% at 50% 50%)" : "circle(6% at 50% 50%)",
          position: "absolute",
          inset: 0,
        }}
      >
        <video
          src="/videos/pin-video.mp4"
          playsInline
          muted
          loop
          autoPlay
          aria-label="Herbal wellness video"
          style={{
            width: "100%",
            height: "110%",
            objectFit: "cover",
            display: "block",
          }}
        />

        {/* Touch-friendly overlay hidden by animation on desktop */}
        <div
          className="play-btn-wrapper pointer-events-none"
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
          }}
        >
          <div
            className="play-btn"
            style={{
              width: isMobile ? 56 : "9vw",
              height: isMobile ? 56 : "9vw",
              borderRadius: "9999px",
              display: "grid",
              placeItems: "center",
              background: "rgba(255,255,255,0.1)",
              backdropFilter: "blur(10px)",
            }}
          >
            <img src="/images/play.svg" alt="" style={{ width: isMobile ? 22 : "3vw" }} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default VideoPinSection;
