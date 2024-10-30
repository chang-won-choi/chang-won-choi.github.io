import React from "react";
import Header from "./Components/Header";
import About from "./Components/About";
import Experience from "./Components/Experience";
import Portfolio from "./Components/Portfolio";
import Footer from "./Components/Footer";
import Home from "./Components/Home";

import "./styles.css";

const siteProps = {
  name: "Chang Won Choi",
  title: "Software Engineer",
  email: "cchang0705@gmail.com",
  gitHub: "chang-won-choi",
  instagram: "",
  linkedIn: "changwon-choi",
  medium: "",
  twitter: "",
  youTube: "",
};

const primaryColor = "#4E567E";
const secondaryColor = "#D2F1E4";

const App = () => {
  return (
    <div id="main">
      <Header />
      <Home name={siteProps.name} title={siteProps.title} />
      <About />
      <Experience />
      <Portfolio />
      <Footer {...siteProps} primaryColor={primaryColor} secondaryColor={secondaryColor} />
    </div>
  );
};

export default App;
