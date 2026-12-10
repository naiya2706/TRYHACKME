export type SamplePrompt = {
  id: string;
  label: string;
  title: string;
  text: string;
};

export const SAMPLE_PROMPTS: SamplePrompt[] = [
  {
    id: 'vague-website',
    label: 'Vague website',
    title: 'Modern Website Request',
    text: 'Build a modern website quickly',
  },
  {
    id: 'online-store',
    label: 'Online store',
    title: 'E-commerce Store Draft',
    text: 'Hi! We need a clean, eye-catching online store like Shopify for our handmade ceramics, ASAP. Include a few product categories, shopping cart, Stripe payments, etc. Should be responsive and SEO-friendly on an affordable budget.',
  },
  {
    id: 'mobile-app',
    label: 'Mobile app',
    title: 'Clinic Booking Mobile App',
    text: 'Looking for an intuitive mobile app for patients to book appointments. Needs user login, appointment booking calendar, and push notifications for iOS and Android. Must be fast, secure, and launched in 6 weeks. Budget is $8,000.',
  },
  {
    id: 'detailed-brief',
    label: 'Detailed brief',
    title: 'SaaS Marketing Website',
    text: 'We need a 5 pages website (Home, About, Services, Pricing, Contact) built in React and Tailwind CSS for B2B SaaS founders. Include a contact form and newsletter signup. We will provide all copy, photos, and we already have our logo and brand colors (#4F46E5) in a Figma file. Must support desktop and mobile, launch by March 20, 2026 with 2 rounds of revisions, live on our domain, plus 3 months of post-launch support. Budget is $4,500.',
  },
  {
    id: 'email-style',
    label: 'Email-style request',
    title: 'Consulting Firm Redesign',
    text: `Hey Alex,\n\nHope you're doing well! Our consulting firm wants to refresh our website so it looks more professional, sleek, and engaging—maybe something similar to Stripe in terms of polish.\n\nWe probably need Home, Services, Case Studies, and a Contact page with a contact form. We can share some text later, and we'd like it done soon before our conference next month.\n\nLet us know a rough estimate!\nBest,\nMaya`,
  },
];
