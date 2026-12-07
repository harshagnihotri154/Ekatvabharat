export const enquiryForms = {
  general: { title: "General enquiry", messageRequired: true, fields: [] },
  retail: { title: "Retail Management Course", phoneRequired: true, emailOptional: true, fields: [
    { key: "age", label: "Your age", type: "number", min: 18, max: 30, required: true },
    { key: "location", label: "City / area", required: true },
    { key: "education", label: "Highest education", required: false },
  ] },
  course: { title: "Course admission", phoneRequired: true, emailOptional: true, fields: [
    { key: "course", label: "Course of interest", required: true },
    { key: "location", label: "City / area", required: true },
    { key: "education", label: "Highest education", required: false },
  ] },
  volunteer: { title: "Volunteering", messageRequired: true, fields: [
    { key: "location", label: "City / area", required: true },
    { key: "skills", label: "Skills / interests", required: true },
    { key: "availability", label: "Your availability", required: true, placeholder: "For example: weekends, 2 hours a week" },
  ] },
  partnership: { title: "CSR partnership", messageRequired: true, fields: [
    { key: "organisation", label: "Organisation name", required: true },
    { key: "role", label: "Your role", required: false },
    { key: "focus", label: "Partnership focus", required: true, placeholder: "For example: skills training or employee volunteering" },
    { key: "timeline", label: "Proposed timeline", required: false },
  ] },
  documents: { title: "Foundation document request", messageRequired: true, fields: [
    { key: "documents", label: "Documents requested", required: true },
    { key: "financialYear", label: "Financial year / period", required: false },
  ] },
};
export function enquiryTypeForTopic(topic = "") {
  if (/retail/i.test(topic)) return "retail";
  if (/document|registration|annual accounts|tax approval/i.test(topic)) return "documents";
  if (/csr|partnership/i.test(topic)) return "partnership";
  if (/volunteer|get involved/i.test(topic)) return "volunteer";
  if (/course|admission|earn & learn|cookery|café|food & beverage|sales & digital|skills & livelihoods/i.test(topic)) return "course";
  return "general";
}
