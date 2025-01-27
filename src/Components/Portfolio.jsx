import React from "react";
import "../styles/Portfolio.css";
import image from "../images/coding-screen.jpg";

const imageAltText = "coding-screen";
const projectList = [
  {
    title: "AI Recipe Generator",
    description: "A web app that generates AI-created recipes based on user's inputs utilizing Astro, AWS Lambda, API Gateway, S3 and OpenAI API.",
    url: "https://ai-recipe-generator.pages.dev/",
  },
  {
    title: "My Plant Doctor",
    description:
      "A web app that helps users identify plant diseases and provides solutions to treat them utilizing Azure Functions, AWS Lambda, API Gateway, S3, and Plant.id API.",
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
        <h2>Projects</h2>
        <div className="portfolio-cards-container">
          {projectList.map((project) => (
            <div className="portfolio-card" key={project.title || project.description}>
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
