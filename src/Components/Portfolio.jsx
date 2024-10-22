/**
 * Portfolio component
 *
 * Highlights some of  your creations. These can be designs, websites,
 * open source contributions, articles you've written and more.
 *
 * This is a great area for you to to continually add to and refine
 * as you continue to learn and create.
 */

import React from "react";
import "../styles/Portfolio.css";

/**
 * Portfolio background image
 *
 * Below is a sample image. Upload the image of your choice into the "images"
 * directory and import here for use. Then, set imageAltText to string that 
 * represents what you see in that image.
 *
 *
 * Need an image? Check out https://unsplash.com to download a photo you
 * freely use on your site.
 */
import image from "../images/coding-screen.jpg";

const imageAltText = "coding-screen";

/**
 * Project list
 *
 * An array of objects that will be used to display for your project
 * links section. Below is a sample, update to reflect links you'd like to highlight.
 */
const projectList = [
  {
    title: "My Plant Doctor",
    description:
      "A web app that helps users identify plant diseases and provides solutions to treat them utilizing Azure Functions and Plant.id API.",
    url: "https://chang-won-choi.github.io/my-plant-doctor-web-app/",
  },
  {
    title: "Log Analysis Tool",
    description:
      "A web app that helps users analyze log files and provides insights on the data utilizing Azure Functions and OpenAI API.",
    url: "https://chang-won-choi.github.io/log-analysis-web-app/",
  },
  {
    title: "Motion Shooter",
    description:
      "A web-based game that allows users to control a spaceship and shoot down enemy spaceships through arm motions utilizing Google's Teachable Machine.",
    url: "https://chang-won-choi.github.io/Motion-Shooter/",
  },
  {
    description:
      "Stay tuned for more projects! I am constantly working on new projects and will update this section as they are completed.",
  },
];

const Portfolio = () => {
  return (
    <section className="padding" id="portfolio">
      <img className="background" src={image} alt={imageAltText} />
      <div className="portfolio-container">
        <h2>Portfolio</h2>
        <div className="portfolio-cards-container">
          {projectList.map((project) => (
            <div className="portfolio-card" key={project.title || project.description}>
              {/* <img src={project.image} alt={project.title} /> */}
              <div className="portfolio-content">
                {project.title && <h3>{project.title}</h3>}
                <p>{project.description}</p>
                {project.url && (
                  <a href={project.url} target="_blank" rel="noopener noreferrer">
                    View Project
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Portfolio;
