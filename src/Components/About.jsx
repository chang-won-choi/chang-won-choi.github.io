/**
 * About component
 *
 * Space for you to describe more about yourself.
 */

import React from "react";
import arrowSvg from "../images/down-arrow.svg";

/**
 * About background image
 *
 * Below is a sample image. Upload the image of your choice into the "images"
 * directory and import here for use. Then, set imageAltText to string that 
 * represents what you see in that image.
 *
 * Need an image? Check out https://unsplash.com to download a image you
 * freely use on your site.
 */
import image from "../images/dark-abstract.jpg";

const imageAltText = "purple and blue abstract background";

/**
 * Sort description that expands on your title on the Home component.
 */
const description =
  "I am a Master's CS student studying at University of Illinois at Chicago with over three years of experience, specializing in full-stack application development.";

/**
 * List of some of skills or technologies you work on, are learning,
 * passionate about, or enjoy,
 */
const skillsList = ["Full-Stack Development", "AWS, Azure", "React, Vue, Node.js", "Cybersecurity"];

/**
 * Use this to give more information about what you are passionate about,
 * how you best work, or even a quote. This will help someone learn more
 * about you on a professional level.
 */
const detailOrQuote =
  "I am passionate about leveraging cybersecurity and AI to optimize and enhance software quality and user experience.";

const About = () => {
  const handleScrollToAbout = (event) => {
    event.preventDefault();
    document.getElementById("experience").scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="min-height" id="about">
      <img className="background" src={image} alt={imageAltText} />
      <div className="about-container">
        <h2>About Myself</h2>
        <p>{description}</p>
        <hr />
        <ul className="skills-list">
          {skillsList.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
        <hr />
        <p style={{ padding: "1rem 3rem 0" }}>{detailOrQuote}</p>
      </div>
      <a className="arrow" href="#experience" onClick={handleScrollToAbout}>
        <img src={arrowSvg} alt="arrow to next section" />
      </a>
    </section>
  );
};

export default About;
