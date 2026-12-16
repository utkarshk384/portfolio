import portfolio from "./portfolio.json";

export function getResumeUrl() {
  return process.env.RESUME_URL?.trim() || portfolio.resumeUrl;
}

const defaultCountries = [
  "AD",
  "AL",
  "AT",
  "AX",
  "BA",
  "BE",
  "BG",
  "BY",
  "CH",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FO",
  "FR",
  "GB",
  "GG",
  "GI",
  "GR",
  "HR",
  "HU",
  "IE",
  "IM",
  "IS",
  "IT",
  "JE",
  "LI",
  "LT",
  "LU",
  "LV",
  "MC",
  "MD",
  "ME",
  "MK",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "RS",
  "SE",
  "SI",
  "SJ",
  "SK",
  "SM",
  "UA",
  "VA",
  "XK",
  "BT",
];

function acceptedCountries() {
  const configured = (process.env.RESUME_COUNTRIES ?? "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  return new Set(configured.length ? configured : defaultCountries);
}

// Country headers set by common hosts and CDNs.
const countryHeaders = [
  "x-vercel-ip-country",
  "cf-ipcountry",
  "cloudfront-viewer-country",
  "x-country-code",
];

export function isAcceptedCountryVisitor(headers: Headers) {
  for (const name of countryHeaders) {
    const country = headers.get(name)?.trim().toUpperCase();
    if (country) return acceptedCountries().has(country);
  }
  // No location information: keep the resume hidden.
  return false;
}
