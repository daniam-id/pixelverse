/**
 * Atlas — Contact.
 *
 * `href` is left off the sample rows on purpose: a row without a link renders as an
 * unlinked demonstration row instead of a dead link. Fill in the hrefs and the rows
 * become real links everywhere they are shown.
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
    'The fastest way to reach Adam is by email. Until real addresses are published, each row below is a labelled demonstration rather than a live link.',
  links: [
    { label: 'Email', detail: 'Not published yet', note: 'Best for anything that needs a reply' },
    { label: 'GitHub', detail: 'Not linked yet', note: 'Code and experiments' },
    { label: 'LinkedIn', detail: 'Not linked yet', note: 'Work history' },
    { label: 'Elsewhere', detail: 'Not linked yet', note: 'Writing, talks or a newsletter' },
  ],
};
