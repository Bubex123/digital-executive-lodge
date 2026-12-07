"use client";

import { useState } from "react";
import { suiteCategories, suites } from "@/data/lodge";

export default function SuitesSection() {
  const [activeCategory, setActiveCategory] = useState("All Rooms");
  const visibleSuites = activeCategory === "All Rooms"
    ? suites
    : suites.filter((suite) => suite.category === activeCategory);

  function chooseSuite() {
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section className="suites-section page-section" id="suites">
      <div className="section-topline"><span>01. GUEST ACCOMMODATION</span><span className="topline-rule" /></div>
      <div className="section-title-row">
        <h2>Stay at Digital Executive Lodge</h2>
        <p>Ask us about a guest room for your dates. You can book for one day or longer.</p>
      </div>
      <div className="suite-tabs" role="tablist" aria-label="Room options">
        {suiteCategories.map((category) => <button
          key={category}
          type="button"
          role="tab"
          aria-selected={activeCategory === category}
          className={activeCategory === category ? "active" : ""}
          onClick={() => setActiveCategory(category)}
        >{category}</button>)}
      </div>
      <div className="suite-grid">
        {visibleSuites.map((suite) => <article className="suite-card" key={suite.id}>
          <div className="suite-image" style={{ backgroundImage: `url('${suite.image}')` }}>
            <span className="suite-area">Guest accommodation</span>
            <span className="suite-setting">{suite.setting}</span>
          </div>
          <div className="suite-card-body">
            <div className="suite-name-price"><h3>{suite.name}</h3><span>Ask for rate</span></div>
            <p className="suite-description">{suite.description}</p>
            <p className="suite-details">{suite.details}</p>
            <div className="suite-card-bottom">
              <span>{suite.bedding}</span>
              <button type="button" onClick={chooseSuite}>Check availability</button>
            </div>
          </div>
        </article>)}
      </div>
    </section>
  );
}
