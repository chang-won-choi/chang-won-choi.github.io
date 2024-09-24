/**
 * About component
 *
 * Space for you to describe more about yourself.
 */

import React from "react";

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
            <h4>Software Engineering Consultant, Kaar Technologies</h4>
            <p>
              <strong>Duration:</strong> June 2021 - June 2024, Chicago, IL
            </p>
            <ul>
              <li>
                Developed and deployed over 10 full stack applications using Java, Python, and
                Vue.js, improving project delivery speed.
              </li>
              <li>
                Successfully communicated technical choices to clients, enhancing client
                satisfaction scores.
              </li>
              <li>
                Implemented Agile methodologies using SpiraTeam and Jira, improving project tracking
                and reducing delivery times.
              </li>
            </ul>
          </div>

          <div className="job">
            <h4>Covid-19 Data Analysis Assistant, National Medical Center</h4>
            <p>
              <strong>Duration:</strong> March 2020 - June 2020, Seoul, South Korea
            </p>
            <ul>
              <li>
                Collaborated with multiple hospitals to streamline data sharing processes during the
                Covid-19 pandemic.
              </li>
              <li>
                Performed data cleansing and transformation on large datasets of Covid-19 patient
                data, improving data accuracy for research use.
              </li>
              <li>
                Created visual representations of Covid-19 patient data using Tableau, aiding
                researchers in data analysis and decision-making.
              </li>
            </ul>
          </div>

          <div className="job">
            <h4>Administrative Specialist, Republic of Korea Army</h4>
            <p>
              <strong>Duration:</strong> August 2018 - March 2020, South Korea
            </p>
            <ul>
              <li>
                Participated in daily training exercises with the 12th Signal Group, enhancing
                operational readiness and communication efficiency.
              </li>
              <li>
                Facilitated communication between officers and military contractors, ensuring smooth
                coordination and project execution.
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
