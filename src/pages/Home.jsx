import heroImage from "../assets/images/final.png";
import "./Styles/Home.css";

export default function Home() {
  return (
    <div className="home">
      <div className="hero">

        {/* LEFT */}
        <div className="left">
          <h1 className="title">Aporema</h1>
          <p className="greek">(ἀπόρημα)</p>

          <p className="definition">
            From the Greek for “puzzle.”<br />
            Math problems designed to make you think.
          </p>
        </div>

        {/* RIGHT */}
        <div className="right">
          <img
            className="aristotle"
            src={heroImage}
            alt="Aristotle illustration"
          />

          <div className="quote-stater">
            <blockquote className="quote">
              “To puzzle and to learn are the same.”
            </blockquote>
            <cite className="stater">— Aristotle</cite>
          </div>
        </div>

      </div>
    </div>
  );
}
