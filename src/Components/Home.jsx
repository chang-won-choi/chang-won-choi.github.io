import React from "react";
import arrowSvg from "../images/down-arrow.svg";
import PropTypes from "prop-types";
import image from "../images/note-taking.jpg";

const imageAltText = "note-taking";

const Home = ({ name, title }) => {
  const handleScrollToLink = (event) => {
    event.preventDefault();
    const targetId = event.target.getAttribute("href").substring(1);
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section id="home" className="min-height" style={{ position: "relative" }}>
      <img className="background" src={image} alt={imageAltText} />
      <div className="home-container">
        <h1>{name}</h1>
        <h2>{title}</h2>
      </div>
      <a className="arrow" href="#about" onClick={handleScrollToLink}>
        <img src={arrowSvg} alt="arrow to next section" />
      </a>
    </section>
  );
};

Home.defaultProps = {
  name: "",
  title: "",
};

Home.propTypes = {
  name: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
};

export default Home;
