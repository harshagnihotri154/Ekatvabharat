import EnquiryForm from "./EnquiryForm";
import React, { useEffect, useState } from "react";
import { ArrowUpRight, Phone, MessageCircle, ArrowRight } from "lucide-react";
import { retailCourse, retailWhatsApp, retailModules } from "../data/retailCourse";
import { trackRetailContact } from "../analytics";
import PageIntro from "./PageIntro";
import "./ContentPages.css";
import "./RetailCourse.css";

function useIntakeClosed() {
  // The initial render stays identical to prerendered HTML, even after the deadline.
  const [closed, setClosed] = useState(null);
  useEffect(() => {
    const update = () => setClosed(Date.now() >= Date.parse(retailCourse.closesAt));
    update();
    const timer = setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => { clearInterval(timer); window.removeEventListener("focus", update); };
  }, []);
  return closed;
}

export function RetailActions({ sticky = false }) {
  return <div className={sticky ? "retail-sticky" : "retail-actions"}>
    {!sticky && <a className="button button-navy" href="#retail-enquiry-form">Enquire online <ArrowRight size={18} aria-hidden="true" /></a>}
    <a className="button button-gold retail-whatsapp" href={retailWhatsApp} target="_blank" rel="noopener noreferrer" onClick={() => trackRetailContact("whatsapp")}><MessageCircle size={19} aria-hidden="true" /> Enquire on WhatsApp</a>
    <a className="button button-outline retail-call" href={`tel:${retailCourse.telephone}`} onClick={() => trackRetailContact("call")}><Phone size={18} aria-hidden="true" /> Call the course team</a>
  </div>;
}

export function RetailAnnouncement() {
  const closed = useIntakeClosed();
  return <a href={retailCourse.path} className="retail-announcement">Free Retail Management course · Pune <span>{closed ? "Ask about upcoming batches" : "Course details & enquiries"} <ArrowRight size={14} aria-hidden="true" /></span></a>;
}

export function RetailFeature({ compact = false }) {
  const closed = useIntakeClosed();
  if (!compact) return <section className="container retail-feature retail-home" aria-labelledby="retail-home-heading">
    <div className="retail-home-panel">
      <div className="retail-home-copy">
        <p className="eyebrow">LEARN WITH US <span>FREE CSR COURSE</span></p>
        <h2 id="retail-home-heading">Retail Management.<br /><em>A new beginning.</em></h2>
        <p className="retail-home-description">Build skills in billing, sales and customer service.<br className="retail-desktop-break" /> Take your next step with BIM and Ekatvabharat Foundation.</p>
        <ul className="retail-home-facts" aria-label="Course highlights"><li>1 month</li><li>Ages 18–30</li><li>Pune</li></ul>
        <div className="retail-home-bottom"><a className="button button-gold" href={retailCourse.path}>Explore the free course <ArrowUpRight size={18} aria-hidden="true" /></a><p>{closed ? "Ask about upcoming batches" : `Enquiry deadline: ${retailCourse.deadline}`}</p></div>
      </div>
      <figure className="retail-home-image"><img src="/media/retail-management-preview.jpg" alt="Promotional illustration of customer service in a retail store" loading="lazy" width="720" height="1280" /><figcaption><span>Practical skills. Fresh possibilities.</span></figcaption></figure>
    </div>
  </section>;
  return <section className={`retail-feature container section page-split ${compact ? "retail-feature-compact" : ""}`} aria-labelledby={compact ? "retail-program-heading" : "retail-feature-heading"}>
    <div className="page-archive retail-feature-visual"><img src="/media/retail-management-preview.jpg" alt="Promotional illustration of retail customer service" loading="lazy" width="720" height="1280" /></div>
    <div className="retail-feature-copy">
      <p className="eyebrow">BIM × EKATVABHARAT FOUNDATION · CSR INITIATIVE</p>
      <h2 id={compact ? "retail-program-heading" : "retail-feature-heading"}>Your next step could start in retail.</h2>
      <p>A free, one-month Retail Management course in Pune for ages 18–30. Explore billing, sales, customer service and merchandising.</p>
      <p className="retail-deadline">{closed ? "Contact the team for upcoming batches." : `Advertised last date: ${retailCourse.deadline}`}</p>
      <a className="button button-gold" href={retailCourse.path}>Explore the free course <ArrowUpRight size={18} aria-hidden="true" /></a>
    </div>
  </section>;
}

export default function RetailCourse() {
  const closed = useIntakeClosed();
  return <div className="interior-pages interior-public retail-page">
    <PageIntro path={retailCourse.path} page={{title: "Retail Management", heading: "Free Retail Management Course \nin Pune.", description: "A free, one-month course presented by Bharat Institute of Management (BIM) and Ekatvabharat Foundation, for young people aged 18–30."}} />
    <div id="page-content" />
    <section className="container section page-split">
      <div>
        <p className="eyebrow">FREE COURSE · CSR INITIATIVE</p>
        <h2>Build practical skills.<br />Take your next step.</h2>
        <p>Explore billing, sales, customer service and merchandising with a one-month Retail Management course in Pune.</p>
        <p>Contact the course team for batch details, eligibility, venue and class timings.</p>
        <RetailActions />
        <p className="retail-deadline" role="status">{closed ? "This intake’s advertised deadline has passed. Contact us for upcoming batches." : `Advertised last date: ${retailCourse.deadline}`}</p>
      </div>
      <div>
        <p className="eyebrow">THE COURSE AT A GLANCE</p>
        <dl className="bank-details">{[["Course fee", "Free"], ["Duration", "1 month"], ["Age group", "18–30 years"], ["Location", "Pune"], ["Career assistance", "Job support"]].map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      </div>
    </section>
    <section className="page-tinted section retail-learning" aria-labelledby="retail-learn-heading">
      <div className="container"><div className="retail-section-intro"><p className="eyebrow">PRACTICAL FOUNDATIONS</p><h2 id="retail-learn-heading">Get to know the world of retail.</h2><p>Explore the topics highlighted in the course introduction. The team can explain the detailed syllabus and training arrangements.</p></div>
      <div className="page-three retail-modules">{retailModules.map(([number, title, description]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div></div>
    </section>
    <section className="section retail-preview-section">
      <div className="container page-split retail-preview-grid">
        <figure className="retail-video">
          <video controls playsInline preload="none" poster="/media/retail-management-preview.jpg" aria-label="Retail Management course promotional preview" aria-describedby="retail-video-description">
            <source src="/media/retail-management-preview.mp4" type="video/mp4" />
            Your browser cannot play this video. Read the course overview alongside it.
          </video>
          <figcaption>Course preview · Promotional visuals</figcaption>
        </figure>
        <div>
          <p className="eyebrow">LEARNING WITH A NEXT STEP IN MIND</p>
          <h2>Explore the course.<br />Talk about your future.</h2>
          <p id="retail-video-description">The preview introduces retail checkout, sales, customer service, product displays and store operations. It uses promotional visuals to illustrate the course themes.</p>
          <h3>Job support, explained clearly.</h3>
          <p>Job support is advertised with the course. Speak with the team about the assistance provided and how the process works. Participation does not guarantee a job offer.</p>
          <h3>Make an informed start.</h3>
          <p>Confirm the start date, class timings, exact venue, education requirements and certificate details with the team before making arrangements.</p>
          <a className="text-link" href={retailWhatsApp} target="_blank" rel="noopener noreferrer" onClick={() => trackRetailContact("whatsapp")}>Ask the course team <ArrowUpRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
    <section className="container section page-split retail-enquire" aria-labelledby="retail-enquire-heading">
      <div><p className="eyebrow">A CONVERSATION IS THE FIRST STEP</p><h2 id="retail-enquire-heading">Interested? Let’s talk.</h2><p>Call or WhatsApp the course team. They’ll explain the batch details, eligibility and admission process.</p><a className="retail-number" href={`tel:${retailCourse.telephone}`} onClick={() => trackRetailContact("call")}>{retailCourse.phone}</a></div>
      <ol><li><strong>Tell us you’re interested.</strong><span>Send a WhatsApp message or call the course team.</span></li><li><strong>Get the details you need.</strong><span>Ask about the schedule, location and entry requirements.</span></li><li><strong>Discuss your next step.</strong><span>The team will guide you through the admission process.</span></li></ol>
      <RetailActions />
    </section>
    <section className="page-tinted section" id="retail-enquiry-form" aria-labelledby="retail-form-heading">
      <div className="container page-split">
        <div><p className="eyebrow">RETAIL MANAGEMENT COURSE ENQUIRY</p><h2 id="retail-form-heading">Tell us about yourself.</h2><p>Share your phone number, age and location. The course team can follow up about the batch, venue and admission process.</p><p>Email is optional. Submitting this form registers your interest; it does not confirm admission.</p>{closed && <p>The advertised deadline has passed. You can enquire about upcoming batches.</p>}</div>
        <EnquiryForm formType="retail" topic="Retail Management Course" />
      </div>
    </section>
    <RetailActions sticky />
  </div>;
}
