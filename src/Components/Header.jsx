/**
 * Header component
 *
 * Top navigation bar for your site. Set to remain visible as the
 * user scrolls so that they can constantly reach any part of your page.
 */
import React from "react";

const Header = () => {
  const handleScrollToLinks = (event) => {
    event.preventDefault();
    const targetId = event.target.getAttribute("href").substring(1);
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="header">
      <a href="#home" onClick={handleScrollToLinks}>
        Home
      </a>
      <a href="#about" onClick={handleScrollToLinks}>
        About
      </a>
      <a href="#experience" onClick={handleScrollToLinks}>
        Experiences
      </a>
      <a href="#portfolio" onClick={handleScrollToLinks}>
        Portfolio
      </a>
      <a href="#footer" onClick={handleScrollToLinks}>
        Contact
      </a>
    </div>
  );
};

export default Header;
