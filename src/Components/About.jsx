import React from "react";
import arrowSvg from "../images/down-arrow.svg";
import image from "../images/dark-abstract.jpg";
import resumePdf from "../resources/resume.pdf";
import "../styles/About.css";

const imageAltText = "purple and blue abstract background";
const description = `I am a Master's CS student studying at University of Illinois at Chicago with over three years of experience in full-stack application development.`;

const detailOrQuote =
  "My current focus is in leveraging cybersecurity and AI to optimize and enhance software quality and user experience.";

const About = () => {
  const handleScrollToExperience = (event) => {
    event.preventDefault();
    document.getElementById("experience").scrollIntoView({ behavior: "smooth" });
  };

  const categorizedSkills = {
    "Programming & Scripting": ["Java", "Python", "JavaScript", "TypeScript", "SQL", "C/C++"],
    "Web & Frameworks": ["React", "Vue", "Node.js", "RESTful API"],
    "Cloud & DevOps": ["AWS", "Azure", "Docker", "Linux", "Git", "CI/CD", "Jenkins"],
    Cybersecurity: ["Wireshark", "Nmap", "Tcpdump"],
    "E-Commerce & CMS": ["BigCommerce", "Liferay"],
    "Project Management & Collaboration": ["Scrum", "Agile", "Jira"],
  };

  return (
    <section className="padding" id="about">
      <img className="background" src={image} alt={imageAltText} />
      <div className="about-container">
        <h2>About Myself</h2>
        <p>
          {description}
          {" " + detailOrQuote}
        </p>
        <hr />
        {Object.entries(categorizedSkills).map(([category, skills]) => (
          <div key={category} className="skills-category">
            <h3>{category}</h3>
            <ul className="skills-list">
              {skills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
        ))}
        <hr />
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
