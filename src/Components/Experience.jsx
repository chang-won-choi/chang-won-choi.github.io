import React from "react";
import image from "../images/person-coding.jpg";
import arrowSvg from "../images/down-arrow.svg";

const imageAltText = "purple and blue abstract background";

const Experience = () => {
  const handleScrollToAbout = (event) => {
    event.preventDefault();
    document.getElementById("portfolio").scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="padding" id="experience">
      <img className="background" src={image} alt={imageAltText} />
      <div className="experience-container">
        <h2>Experiences</h2>
        <div className="educations">
          <h3>
            <strong>Education</strong>
          </h3>
          <div className="education">
            <h4>University of Illinois at Chicago</h4>
            <p>Master&apos;s in Computer Science, Expected in 12/2025</p>
          </div>
          <div className="education">
            <h4>University of Wisconsin - Madison</h4>
            <p>Bachelor&apos;s in Computer Engineering, Graduated in 05/2021</p>
          </div>
        </div>
        <div className="jobs">
          <h3>
            <strong>Work History</strong>
          </h3>
          <div className="job">
            <h4>
              Research Assistant at Rehabilitation Robotics Laboratory, University of Illinois at
              Chicago
            </h4>
            <p>January 2025 - Present, Chicago, IL</p>
            <ul>
              <li>
                Participated in a study titled "A Machine Learning Approach for Predicting the
                Resilience of Home Care Workers Using Smart Wearables and Digital Cognitive
                Assessment Tools."
              </li>
              <li>
                Collected and managed data from smart rings and digital cognitive assessment tools.
              </li>
              <li>
                Contributed to data analysis and development of data-driven machine learning models.
              </li>
            </ul>
          </div>
          <div className="job">
            <h4>Software Engineering Consultant, Kaar Technologies</h4>
            <p>June 2021 - June 2024, Chicago, IL</p>
            <ul>
              <li>
                Developed and deployed over 10 full-stack applications with tech stacks like Java,
                Node.js, and AWS.
              </li>
              <li>
                Integrated product analysis and event tracking systems using Amplitude and Woopra to
                enhance application insights.
              </li>
              <li>
                Implemented project monitoring systems with Sentry and New Relic, enabling early
                detection of suspicious actions and application errors.
              </li>
            </ul>
          </div>
          <div className="job">
            <h4>Covid-19 Data Analysis Assistant, National Medical Center</h4>
            <p>March 2020 - June 2020, Seoul, South Korea</p>
            <ul>
              <li>
                Collaborated with multiple hospitals to streamline data-sharing processes during the
                COVID-19 pandemic.
              </li>
              <li>
                Performed data cleansing and transformation on large datasets of COVID-19 patient
                data using SAS and Python, significantly improving data accuracy for research
                purposes.
              </li>
            </ul>
          </div>
          <div className="job">
            <h4>Administrative Specialist, Republic of Korea Army</h4>
            <p>August 2018 - March 2020, South Korea</p>
            <ul>
              <li>
                Facilitated communication between officers and military contractors, ensuring smooth
                coordination and efficient project execution.
              </li>
              <li>
                Led and managed a squad of 10 soldiers, overseeing daily operations and maintaining
                high standards of discipline and performance.
              </li>
            </ul>
          </div>
        </div>
      </div>
      <a className="arrow" href="#portfolio" onClick={handleScrollToAbout}>
        <img src={arrowSvg} alt="arrow to next section" />
      </a>
    </section>
  );
};

export default Experience;
