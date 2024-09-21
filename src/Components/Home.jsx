/**
 * Home component
 *
 * The section at the top of the page to display image of your
 * choice, name and title that describes your career focus.
 */

import React from "react";
import arrowSvg from "../images/down-arrow.svg";
import PropTypes from "prop-types";

/**
 * Home background image
 *
 * Below is a sample image. Upload the image of your choice into the "images"
 * directory and import here for use. Then, set imageAltText to string that 
 * represents what you see in that image.
 *
 *
 * Need an image? Check out https://unsplash.com to download a photo you
 * freely use on your site.
 */
import image from "../images/note-taking.jpg";

const imageAltText = "note-taking";

const Home = ({ name, title }) => {
  const handleScrollToAbout = (event) => {
    event.preventDefault();
    document.getElementById("about").scrollIntoView({ behavior: "smooth" });
  };
  
  return (
    <section id="home" className="min-height" style={{ position: "relative" }}>
      <img className="background" src={image} alt={imageAltText} />
      <div className="home-container">
        <h1>{name}</h1>
        <h2>{title}</h2>
      </div>
      <a className="arrow" href="#about" onClick={handleScrollToAbout}>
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
