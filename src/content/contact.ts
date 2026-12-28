/**
 * Atlas — Contact.
 *
 * `href` is left off the sample rows on purpose: a row without a link renders as
 * "add your address" instead of a dead link. Fill in the hrefs and the rows become
 * real links everywhere they are shown.
 */
export interface ContactLink {
  label: string;
  detail: string;
  href?: string;
  /** How the address is meant to be used, shown under the label. */
  note: string;
}

export interface ContactDef {
  demonstration: boolean;
  headline: string;
  blurb: string;
  links: ContactLink[];
}

export const CONTACT: ContactDef = {
  demonstration: true,
  headline: 'Say hello.',
  blurb:
    'The fastest way to reach Adam is by email. Add your own addresses in src/content/contact.ts — until then these rows stay unlinked and say so.',
  links: [
    { label: 'Email', detail: 'Add your email address', note: 'Best for anything that needs a reply' },
    { label: 'GitHub', detail: 'Add your profile link', note: 'Code and experiments' },
    { label: 'LinkedIn', detail: 'Add your profile link', note: 'Work history' },
    { label: 'Elsewhere', detail: 'Add a link', note: 'Writing, talks or a newsletter' },
  ],
};
