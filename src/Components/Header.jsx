import { React, useState } from "react";

const Header = () => {
  const [isNavVisible, setIsNavVisible] = useState(false);

  const handleScrollToLinks = (event) => {
    event.preventDefault();
    const targetId = event.target.getAttribute("href").substring(1);
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      window.scrollTo({ top: targetElement.offsetTop, behavior: "smooth" });
    }
    setIsNavVisible(false);
  };

  const toggleNavVisibility = () => {
    setIsNavVisible(!isNavVisible);
  };

  return (
    <div className="header">
      <button className="nav-toggle" onClick={toggleNavVisibility}>
        ☰
      </button>
      <div className={`nav-links ${isNavVisible ? "visible" : ""}`}>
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
    </div>
  );
};

export default Header;
