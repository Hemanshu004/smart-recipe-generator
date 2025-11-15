import React, { useEffect, useRef } from "react";
import "./ProjectInfo.css";

export default function ProjectInfo() {
  // reveal animation: observes hero and step cards, adds 'visible' when scrolled into view
  const heroRef = useRef(null);

  useEffect(() => {
    const stepEls = Array.from(document.querySelectorAll(".pi-step"));
    const els = [];
    if (heroRef.current) els.push(heroRef.current);
    stepEls.forEach(e => els.push(e));

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    els.forEach(el => { if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);

  return (
    <div className="pi-root">
      <main className="pi-container">
        <section className="pi-hero pi-reveal" ref={heroRef} aria-labelledby="pi-hero-title">
          <h1 id="pi-hero-title">Turn pantry ingredients into dinner in minutes</h1>
          <p className="pi-hero-sub">
            Smart Recipe Generator helps users convert what’s already in the pantry into quick,
            personalized recipes — with filters for dietary needs, time, and difficulty. No fuss, just
            tasty meals.
          </p>
        </section>

        <section className="pi-how" id="how" aria-label="How it works">
          <h2 className="pi-how-title">How it works</h2>
          <p className="pi-how-sub">A simple flow: add ingredients → generate → cook. Here’s how users interact:</p>

          <div className="pi-steps">
            <article className="pi-step pi-reveal" role="listitem" aria-label="Enter ingredients">
              <div className="pi-step-icon pi-icon-bg" aria-hidden>
                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path stroke="white" strokeWidth="1.5" d="M12 16V4m0 0l4 4m-4-4L8 8" />
                  <rect x="3" y="14" width="18" height="7" rx="2" stroke="white" strokeWidth="1.5" />
                </svg>
              </div>
              <h3>Enter ingredients</h3>
              <p>Type, paste, scan or pick items from your pantry — add tags like vegan or gluten-free.</p>
            </article>

            <article className="pi-step pi-reveal" role="listitem" aria-label="Processing">
              <div className="pi-step-icon pi-icon-bg" aria-hidden>
                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="1.5" opacity="0.28" />
                  <path stroke="white" strokeWidth="1.8" d="M12 2a10 10 0 0 1 10 10" />
                </svg>
              </div>
              <h3>Processing</h3>
              <p>The app matches your ingredients to recipes, applies filters, and builds step-by-step instructions.</p>
            </article>

            <article className="pi-step pi-reveal" role="listitem" aria-label="View recipes">
              <div className="pi-step-icon pi-icon-bg" aria-hidden>
                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path stroke="white" strokeWidth="1.5" d="M12 4v12m0 0l4-4m-4 4l-4-4" />
                  <rect x="3" y="17" width="18" height="4" rx="1.5" stroke="white" strokeWidth="1.5" />
                </svg>
              </div>
              <h3>View recipes</h3>
              <p>See full steps, cook time, ingredients list and save favorites for later.</p>
            </article>
          </div>

          <div className="pi-cta-row" role="group" aria-label="Call to action">
            <button
              className="pi-cta-btn"
              onClick={() => {
                // Smooth scroll to your manual input field or pantry. Change selector if you have a specific ID.
                const el = document.querySelector("input[placeholder*='tomato'], textarea, #manual-input");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            >
              Try it in the app
            </button>
            <button
              className="pi-cta-btn secondary"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Back to top
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
