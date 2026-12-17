import React from "react";
import HeroSection from "./HeroSection";
import HowItWorks from "./HowItWorks";
import PopularCategories from "./PopularCategories";

const Home = () => {
  return (
    <section className="homePage">
      <HeroSection />
      <HowItWorks />
      <PopularCategories />
    </section>
  );
};

export default Home;
