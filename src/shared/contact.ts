// The one address people write to about the extension, its data and support (MAR-344). The site and the store listing give the same one.
export const CONTACT_EMAIL = 'privacy@patternshero.com';

// A `mailto:` link to the contact address, with an optional subject line.
export function contactMailto(subject?: string): string {
  return subject ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}` : `mailto:${CONTACT_EMAIL}`;
}
