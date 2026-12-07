import React, { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { trackSuccess } from "../analytics";
import { enquiryForms, enquiryTypeForTopic } from "../../shared/enquiries";
export async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", ...options.headers } });
  const data = await response.json().catch(() => ({ error: "The service is unavailable. Please try again." }));
  if (!response.ok) throw new Error(data.error || "Request could not be completed.");
  return data;
}
export default function EnquiryForm({ topic = "General enquiry", formType }) {
  const type = formType || enquiryTypeForTopic(topic);
  const config = enquiryForms[type] || enquiryForms.general;
  const [state, setState] = useState({});
  const requestKey = useRef(null);
  const submitting = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    requestKey.current ||= crypto.randomUUID();
    const form = new FormData(event.currentTarget);
    const details = Object.fromEntries(config.fields.map(field => [field.key, String(form.get(field.key) || "").trim()]));
    setState({ busy: true });
    try {
      const result = await api("/api/enquiries", {
        method: "POST",
        body: JSON.stringify({
          name: form.get("name"), email: form.get("email"), phone: form.get("phone"),
          formType: type, details, topic: type === "general" ? form.get("interest") : config.title,
          message: form.get("message"), consent: form.get("consent") === "on",
          website: form.get("website"), requestKey: requestKey.current,
        }),
      });
      if (!result.id) throw new Error("Your enquiry could not be confirmed. Please try again.");
      setState({ id: result.id });
      trackSuccess("enquiry_success", result.id);
    } catch (error) { setState({ error: error.message }); }
    finally { submitting.current = false; }
  }
  if (state.id) return <div className="form-confirmation" role="status">
    <h3>Your enquiry is saved.</h3>
    <p>Thank you. The team can follow up using the contact details you provided.</p>
    {["retail", "course"].includes(type) && <p>This is an enquiry, not confirmation of admission. The course team will explain the next steps.</p>}
    <p className="small-note">Reference: {state.id}</p>
    <a href="/contact" className="text-link">Contact details <ArrowUpRight size={17} /></a>
  </div>;
  return <form onSubmit={submit} className="enquiry-form" aria-label={`${config.title} form`}>
    <p className="small-note">{config.title} · Fields marked * are required.</p>
    <div className="form-row">
      <label>Your name *<input name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>
      <label>Phone number{config.phoneRequired ? " *" : " (optional)"}<input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={25} required={!!config.phoneRequired} /></label>
    </div>
    <label>Email address{config.emailOptional ? " (optional)" : " *"}<input name="email" type="email" autoComplete="email" maxLength={200} required={!config.emailOptional} /></label>
    {type === "general" && <label>I’m interested in *<input name="interest" defaultValue={topic} minLength={2} maxLength={150} required /></label>}
    {config.fields.map(field => <label key={field.key}>{field.label}{field.required ? " *" : " (optional)"}<input name={field.key} type={field.type || "text"} min={field.min} max={field.max} step={field.type === "number" ? 1 : undefined} minLength={field.type === "number" ? undefined : 2} maxLength={200} required={!!field.required} placeholder={field.placeholder} defaultValue={field.key === "course" && topic !== "Course admission" ? topic : field.key === "documents" ? topic : undefined} /></label>)}
    <label>{config.messageRequired ? "Your message *" : "Your questions (optional)"}<textarea name="message" minLength={config.messageRequired ? 10 : undefined} maxLength={3000} rows={4} placeholder={config.messageRequired ? "Tell us how you would like to participate or what you need." : "Ask about timings, venue or the next batch."} required={!!config.messageRequired} /></label>
    <label className="honey" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <label className="consent"><input type="checkbox" name="consent" required /><span>I agree that the foundation may use these details to respond to my enquiry. <a href="/privacy">Privacy information</a></span></label>
    <button className="button button-gold" disabled={state.busy}>{state.busy ? "Saving…" : "Send enquiry"}<ArrowUpRight size={18} /></button>
    {state.error && <p role="alert" className="form-error">{state.error} You can also email <a href="mailto:info@ekatvabharatfoundation.com">info@ekatvabharatfoundation.com</a>.</p>}
  </form>;
}
