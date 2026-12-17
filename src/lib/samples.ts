export type RequestSample = {
  label: string;
  text: string;
};

export const REQUEST_SAMPLES: RequestSample[] = [
  {
    label: 'English',
    text: 'Build a modern website with 5 pages and a contact form. Launch by Friday.',
  },
  {
    label: 'Hinglish',
    text: 'Bhai ek modern website jaldi chahiye, thoda simple rakhna.',
  },
  {
    label: 'Email style',
    text: 'Hi, could you build a website for our bakery? We need a menu page and an online order form. We will provide the photos. Please share a timeline and estimate.',
  },
];

export const DEFAULT_REQUEST_SAMPLE = REQUEST_SAMPLES[0].text;
