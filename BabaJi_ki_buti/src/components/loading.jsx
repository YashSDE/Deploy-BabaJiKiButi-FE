// src/components/Loading.jsx
import React, { useEffect } from "react";

export default function Loading() {
  useEffect(() => {
    if (document.getElementById("uiverse-loader-style")) return;

    const style = document.createElement("style");
    style.id = "uiverse-loader-style";
    style.innerHTML = `
      .loading-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.2); /* dark transparent overlay */
        display: grid;
        place-items: center;
        z-index: 1000;
      }

      /* Uiverse Loader */
      .custom-loader {
        width: 70px;
        height: 70px;
        background: #ffa01aff;
        border-radius: 50%;
        -webkit-mask: radial-gradient(circle 31px at 50% calc(100% + 13px), #000 95%, #0000) top 4px left 50%,
          radial-gradient(circle 31px, #000 95%, #0000) center,
          radial-gradient(circle 31px at 50% -13px, #000 95%, #0000) bottom 4px left 50%,
          linear-gradient(#000 0 0);
        -webkit-mask-composite: xor;
        mask-composite: exclude;
        -webkit-mask-repeat: no-repeat;
        animation: cu10 1.5s infinite;
      }

      @keyframes cu10 {
        0% { -webkit-mask-size: 0 18px, 0 18px, 0 18px, auto; }
        16.67% { -webkit-mask-size: 100% 18px, 0 18px, 0 18px, auto; }
        33.33% { -webkit-mask-size: 100% 18px, 100% 18px, 0 18px, auto; }
        50% { -webkit-mask-size: 100% 18px, 100% 18px, 100% 18px, auto; }
        66.67% { -webkit-mask-size: 0 18px, 100% 18px, 100% 18px, auto; }
        83.33% { -webkit-mask-size: 0 18px, 0 18px, 100% 18px, auto; }
        100% { -webkit-mask-size: 0 18px, 0 18px, 0 18px, auto; }
      }
    `;
    document.head.appendChild(style);
  }, []);

  return (
    <div className="loading-backdrop">
      <div className="custom-loader"></div>
    </div>
  );
}
