import React from "react";
import arrowSvg from "../images/down-arrow.svg";
import image from "../images/dark-abstract.jpg";
import resumePdf from "../resources/resume.pdf";
import "../styles/About.css";

const imageAltText = "purple and blue abstract background";
const description = `I am a Master's CS student studying at University of Illinois at Chicago with over three years of experience in full-stack application development.`;
const skillsList = [
  "Java",
  "Python",
  "C/C++",
  "SQL",
  "Javascript",
  "JQuery",
  "Node.js",
  "Vue",
  "React",
  "AWS",
  "Azure Functions",
  "HTML",
  "CSS",
  "SAS",
  "Git",
  "Liferay",
  "BigCommerce",
  "Full-Stack Development",
  "Object-Oriented Programming",
  "Technical Support",
];

const detailOrQuote =
  "My current focus is in leveraging cybersecurity and AI to optimize and enhance software quality and user experience.";

const About = () => {
  const handleScrollToExperience = (event) => {
    event.preventDefault();
    document.getElementById("experience").scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="padding" id="about">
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
        <p>{detailOrQuote}</p>
        <a href={resumePdf} target="_blank" className="resume-button" rel="noreferrer">
          View Resume
        </a>
      </div>
      <a className="arrow" href="#experience" onClick={handleScrollToExperience}>
        <img src={arrowSvg} alt="arrow to next section" />
      </a>
    </section>
  );
};

export default About;
