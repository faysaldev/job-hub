/** The API has the same limits. */
export const HEADLINE_MAX = 120;
export const ABOUT_MAX = 3000;
export const COMPANY_ABOUT_MAX = 5000;

/** Also suggested on the company form, so that a company's industry matches the filter. */
export const INDUSTRIES = ["Information Technology", "Software Company", "IT Services", "Finance", "Healthcare", "Education", "E-commerce", "Manufacturing"];

/** "example.com" becomes "https://example.com". Null means it is not a web address; an empty link is fine. */
export const webAddress = (value?: string): string | null => {
  const text = value?.trim() || "";
  if (!text) return "";
  try {
    const address = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`, url = new URL(address);
    return ["http:", "https:"].includes(url.protocol) && url.hostname.includes(".") && !url.username ? address : null;
  } catch { return null; }
};

const FORM_FIELDS: Record<string, string> = { designation: "headline", aboutMe: "bio", userLocation: "location", portfolio: "website", "resume.resumeLink": "resume" };
/** The name on the profile form of a field that the API refused. */
export const profileField = (field: string) => FORM_FIELDS[field] || field;

export const PASSWORD_RULES: Array<{ label: string; met: (password: string) => boolean }> = [
  { label: "At least 8 characters", met: (password) => password.length >= 8 },
  { label: "One letter", met: (password) => /[a-zA-Z]/.test(password) },
  { label: "One number", met: (password) => /\d/.test(password) },
];
