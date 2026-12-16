import type { Category, CategoryMeta } from './types';

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: 'project_type',
    label: 'Project type',
    priority: 'critical',
    weight: 10,
    missingSummary: 'Project type is not specified (website, web app, store, etc.)',
    missingQuestion: 'What exact type of product are we building (e.g., marketing website, landing page, web app, mobile app, or online store)?',
    pendingDeliverable: 'Project format & scope - pending client confirmation',
  },
  {
    id: 'pages',
    label: 'Pages / screens',
    priority: 'critical',
    weight: 12,
    missingSummary: 'No page count or screen list specified',
    missingQuestion: 'Which specific pages or screens are needed in this release (e.g., Home, About, Services, Pricing, Contact)?',
    pendingDeliverable: 'Page / screen list - pending client confirmation',
  },
  {
    id: 'features',
    label: 'Features / functionality',
    priority: 'critical',
    weight: 12,
    missingSummary: 'No functional features or integrations specified',
    missingQuestion: 'What specific features or user interactions are required (e.g., contact form, booking, login, payments, CMS, search)?',
    pendingDeliverable: 'Feature specifications - pending client confirmation',
  },
  {
    id: 'content',
    label: 'Content ownership',
    priority: 'critical',
    weight: 10,
    missingSummary: 'Content ownership (text, images, logo) is not defined',
    missingQuestion: 'Who will provide the written copy, photos, videos, and brand assets, and when will they be ready?',
    pendingDeliverable: 'Copy & media content responsibility - pending client confirmation',
  },
  {
    id: 'deadline',
    label: 'Deadline',
    priority: 'critical',
    weight: 12,
    missingSummary: 'No target launch date or milestone schedule given',
    missingQuestion: 'What is the target launch date, and are there any hard deadlines or interim milestones?',
    pendingDeliverable: 'Project schedule & launch date - pending client confirmation',
  },
  {
    id: 'definition_of_done',
    label: 'Definition of done',
    priority: 'critical',
    weight: 10,
    missingSummary: 'Acceptance criteria, revisions, and handover expectations are missing',
    missingQuestion: 'How will we define project completion (e.g., number of revision rounds, staging sign-off, live deployment, source handover)?',
    pendingDeliverable: 'Acceptance criteria & handover terms - pending client confirmation',
  },
  {
    id: 'budget',
    label: 'Budget',
    priority: 'important',
    weight: 9,
    missingSummary: 'No budget range or spending cap stated',
    missingQuestion: 'What is your target budget range or cap for this project?',
    pendingDeliverable: 'Approved budget & payment schedule - pending client confirmation',
  },
  {
    id: 'platform',
    label: 'Platform / tech',
    priority: 'important',
    weight: 7,
    missingSummary: 'Preferred platform, tech stack, domain, or hosting not specified',
    missingQuestion: 'Do you have a preferred platform or tech stack (e.g., WordPress, Shopify, Webflow, React), and do you already have a domain and hosting?',
    pendingDeliverable: 'Platform, domain & hosting setup - pending client confirmation',
  },
  {
    id: 'design',
    label: 'Design / branding',
    priority: 'important',
    weight: 7,
    missingSummary: 'No brand assets, style guide, or visual direction provided',
    missingQuestion: 'Do you already have a logo, brand colors, style guide, or design mockups, or does visual design need to be created from scratch?',
    pendingDeliverable: 'Visual direction & brand assets - pending client confirmation',
  },
  {
    id: 'devices',
    label: 'Devices / responsiveness',
    priority: 'important',
    weight: 4,
    missingSummary: 'Target devices and screen sizes are not explicitly listed',
    missingQuestion: 'Which devices and viewports need first-class support (desktop, tablet, mobile phones, iOS/Android)?',
    pendingDeliverable: 'Supported device & browser matrix - pending client confirmation',
  },
  {
    id: 'audience',
    label: 'Target audience',
    priority: 'nice',
    weight: 4,
    missingSummary: 'Target users or customer segment not described',
    missingQuestion: 'Who is the primary target audience, and what action should they take when using the product?',
    pendingDeliverable: 'Target audience & user goals - pending client confirmation',
  },
  {
    id: 'maintenance',
    label: 'Maintenance / support',
    priority: 'nice',
    weight: 3,
    missingSummary: 'Post-launch maintenance and ongoing support expectations are unstated',
    missingQuestion: 'Do you need ongoing maintenance, updates, or post-launch support after handover?',
    pendingDeliverable: 'Post-launch maintenance plan - pending client confirmation',
  },
];

export const CATEGORY_MAP: Record<Category, CategoryMeta> = Object.fromEntries(
  CATEGORY_LIST.map((meta) => [meta.id, meta])
) as Record<Category, CategoryMeta>;

export type ConfirmedRule = {
  category: Category;
  pattern: RegExp;
  format: (match: RegExpExecArray) => string;
  deliverable?: (match: RegExpExecArray) => string;
  priority?: number;
};

const MONTHS =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';

export const EXPLICIT_DEVICE_PATTERN =
  /\b(?:desktops?|laptops?|mobile(?:\s+(?:phones?|devices?|views?|first))?|smartphones?|phones?|tablets?|iPads?|iPhones?|Android|iOS|macOS|Windows|Chrome|Safari|Firefox)\b/gi;

export const CONFIRMED_RULES: ConfirmedRule[] = [
  {
    category: 'project_type',
    priority: 10,
    pattern: /\b(?:e-?commerce\s+(?:store|shop|website|site|platform)|online\s+(?:store|shop))\b/gi,
    format: (m) => `Project type: ${m[0].toLowerCase()}`,
    deliverable: (m) => `${capitalizeFirst(m[0].toLowerCase())} build`,
  },
  {
    category: 'project_type',
    priority: 9,
    pattern: /\b(?:landing\s+page|web\s+app(?:lication)?|mobile\s+app|iOS\s+app|Android\s+app|SaaS\s+(?:app|platform|product)|admin\s+(?:dashboard|panel)|dashboard|portfolio(?:\s+(?:site|website))?)\b/gi,
    format: (m) => `Project type: ${m[0].toLowerCase()}`,
    deliverable: (m) => `${capitalizeFirst(m[0].toLowerCase())} build`,
  },
  {
    category: 'project_type',
    priority: 5,
    pattern: /\b(?:website|web\s+site)\b/gi,
    format: () => 'Project type: website',
    deliverable: () => 'Website core build',
  },
  {
    category: 'project_type',
    priority: 4,
    pattern: /\b(?:build|create|launch|redesign|need|want)\s+(?:a|an|my|our)?\s*blog\b/gi,
    format: () => 'Project type: blog',
    deliverable: () => 'Blog platform build',
  },

  {
    category: 'pages',
    priority: 9,
    pattern: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|ek|do|teen|char|paanch|chhe|cheh|saat|aath|nau|das)\s*-?\s*(?:(?:product|service|total)\s+)?(pages?|screens?|views?)\b/gi,
    format: (m) => {
      const count = normalizeCount(m[1]);
      const unit = m[2].toLowerCase().replace(/s$/, '');
      return `Scope includes ${count} ${unit}${count === '1' ? '' : 's'}`;
    },
    deliverable: (m) => `${normalizeCount(m[1])} designed & built ${m[2].toLowerCase()}`,
  },
  {
    category: 'pages',
    priority: 8,
    pattern:
      /\b((?:home|landing|about(?:\s+us)?|services?|pricing|faq|testimonials?|portfolio|team|careers|blog|shop|store|product|checkout|cart|contact(?:\s+us)?|privacy|terms)\s+(?:page|screen|section|view))\b/gi,
    format: (m) => `Include ${m[1].toLowerCase()}`,
    deliverable: (m) => capitalizeFirst(m[1].toLowerCase()),
  },
  {
    category: 'pages',
    priority: 7,
    pattern:
      /\b(?:pages?|screens?)\s*(?::|including|like|such as|are)?\s*((?:home|about(?:\s+us)?|services?|pricing|faq|testimonials?|portfolio|team|blog|contact(?:\s+us)?)(?:\s*(?:,|and|&|\/)\s*(?:home|about(?:\s+us)?|services?|pricing|faq|testimonials?|portfolio|team|blog|contact(?:\s+us)?))+)\b/gi,
    format: (m) => `Named pages: ${m[1]}`,
    deliverable: (m) => `Pages: ${m[1]}`,
  },
  {
    category: 'pages',
    priority: 6,
    pattern:
      /\b((?:Home|About(?:\s+Us)?|Services|Pricing|FAQ|Testimonials|Portfolio|Contact(?:\s+Us)?)(?:\s*,\s*(?:Home|About(?:\s+Us)?|Services|Pricing|FAQ|Testimonials|Portfolio|Blog|Contact(?:\s+Us)?))+(?:\s*,?\s*(?:and|&)\s*(?:Home|About(?:\s+Us)?|Services|Pricing|FAQ|Testimonials|Portfolio|Blog|Contact(?:\s+Us)?))?)\b/g,
    format: (m) => `Named pages: ${m[1]}`,
    deliverable: (m) => `Pages: ${m[1]}`,
  },

  {
    category: 'features',
    priority: 8,
    pattern:
      /\b(contact\s+form|lead\s+(?:capture\s+)?form|signup\s+form|booking\s+(?:system|calendar|form|flow)|appointment\s+(?:booking|scheduling)|user\s+(?:login|auth(?:entication)?|accounts?|profiles?)|login|log[- ]?in|sign[- ]?up|authentication|auth|account creation|sign[- ]?up\s+(?:and|\/)\s+log[- ]?in|Stripe\s+payments?|PayPal|payment\s+(?:processing|gateway|integration)|payments?|payment gateway|checkout(?:\s+flow)?|shopping\s+cart|product\s+(?:catalog|filtering|search)|search(?:\s+(?:bar|functionality|filter))?|CMS|content\s+management(?:\s+system)?|newsletter(?:\s+(?:signup|integration))?|live\s+chat|chat\s+widget|photo\s+gallery|image\s+gallery|gallery|multilingual|multi-language|multiple languages|dark\s+mode|Google\s+Maps|analytics|admin\s+panel|admin dashboard|dashboard|push\s+notifications|notifications|file\s+upload|PDF\s+export|blog(?:\s+(?:section|functionality))?|with\s+a\s+blog)\b/gi,
    format: (m) => {
      const clean = m[1].replace(/^with\s+a\s+/i, '');
      return `Include ${clean.toLowerCase()}`;
    },
    deliverable: (m) => capitalizeFirst(m[1].replace(/^with\s+a\s+/i, '').toLowerCase()),
  },

  {
    category: 'content',
    priority: 9,
    pattern:
      /\b((?:we|I|our\s+team|the\s+client|client)\s+(?:will\s+|can\s+|are\s+going\s+to\s+)?(?:provide|supply|send|deliver|write|have)\s+(?:all\s+|the\s+)?(?:copy|text|written\s+content|content|images?|photos?|photography|videos?|assets?)(?:\s*(?:,|and|&)\s*(?:the\s+)?(?:copy|text|content|images?|photos?|photography|videos?|logo|assets?))*)\b/gi,
    format: (m) => `Content ownership: ${m[1]}`,
    deliverable: () => 'Client-supplied copy & media integration',
  },
  {
    category: 'content',
    priority: 8,
    pattern:
      /\b((?:copy|text|content|images?|photos?|assets?)\s+(?:will\s+be\s+|are\s+)?(?:provided|supplied|ready|written)(?:\s+by\s+(?:us|me|the\s+client|client|you|your\s+team))?)\b/gi,
    format: (m) => `Content ownership: ${m[1]}`,
    deliverable: () => 'Content integration per ownership agreement',
  },
  {
    category: 'content',
    priority: 8,
    pattern: /\b(we\s+(?:need|want)\s+you\s+to\s+write\s+(?:the\s+)?(?:copy|text|content)|copywriting\s+(?:is\s+)?included|need\s+copywriting)\b/gi,
    format: (m) => `Content ownership: ${m[1]}`,
    deliverable: () => 'Copywriting & content creation',
  },

  {
    category: 'design',
    priority: 8,
    pattern:
      /\b((?:we\s+(?:already\s+)?have|using|with|attached|included)\s+(?:our\s+|a\s+)?(?:logo|brand\s+(?:colors?|guidelines?|book|kit)|color\s+palette|style\s+guide|design\s+system|Figma(?:\s+(?:file|designs?|mockups?|link))?|wireframes?|mockups?)(?:\s*(?:,|and|&)\s*(?:a\s+|our\s+)?(?:logo|brand\s+(?:colors?|guidelines?)|color\s+palette|style\s+guide|Figma(?:\s+(?:file|designs?|mockups?))?|fonts?|typography))*)\b/gi,
    format: (m) => `Design / branding input: ${m[1]}`,
    deliverable: () => 'UI styling aligned to provided brand assets',
  },
  {
    category: 'design',
    priority: 7,
    pattern:
      /\b(logo|brand\s+(?:colors?|palette|guidelines?)|style\s+guide|Figma\s+(?:file|design|mockups?|link)|wireframes?|hex\s+codes?(?:\s+#[0-9a-fA-F]{3,6})?|#[0-9a-fA-F]{6})\b/gi,
    format: (m) => `Design / branding reference: ${m[1]}`,
    deliverable: () => 'Brand-aligned UI implementation',
  },

  {
    category: 'deadline',
    priority: 10,
    pattern: new RegExp(
      `\\b((?:by|before|on|until|due|launch(?:ing)?\\s+(?:on|by)?|target(?:ing)?\\s+(?:launch)?\\s*(?:is|of)?)\\s+(?:\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS}(?:,?\\s+\\d{4})?|${MONTHS}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?))\\b`,
      'gi'
    ),
    format: (m) => `Deadline: ${m[1]}`,
    deliverable: (m) => `Launch milestone (${m[1]})`,
  },
  {
    category: 'deadline',
    priority: 9,
    pattern: new RegExp(
      `\\b(${MONTHS}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS}(?:,?\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2})\\b`,
      'gi'
    ),
    format: (m) => `Target date: ${m[1]}`,
    deliverable: (m) => `Delivery for ${m[1]}`,
  },
  {
    category: 'budget',
    priority: 10,
    pattern:
      /\bbudget(?:\s+(?:is|of))?\s*[:\-]?\s*(?:[$€£₹¥]\s?)?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?(?:\s*(?:-|–|to)\s*(?:[$€£₹¥]\s?)?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?|\s*(?:USD|EUR|GBP|INR|AUD|CAD|dollars?|euros?|rupees?))\b/gi,
    format: (m) => `Budget: ${m[0].trim()}`,
  },
  {
    category: 'budget',
    priority: 8,
    pattern:
      /(?:[$€£₹¥]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?(?:\s*(?:-|–|to)\s*(?:[$€£₹¥]\s?)?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?)?|\b(?:Rs\.?|INR)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?|\b\d[\d,]*(?:\.\d{1,2})?(?:\s?[kKmM])?\s*(?:USD|EUR|GBP|INR|AUD|CAD|dollars?|euros?|rupees?)\b|\b\d+(?:\s*(?:-|–|to)\s*\d+)?\s?[kKmM]\b)/gi,
    format: (m) => `Budget stated: ${m[0].trim()}`,
  },

  {
    category: 'platform',
    priority: 9,
    pattern:
      /\b(WordPress|Shopify|Webflow|Wix|Squarespace|React(?:\s+Native)?|Next\.?js|Vue(?:\.?js)?|Angular|Svelte(?:Kit)?|TypeScript|Tailwind(?:\s+CSS)?|Framer|Bubble|Flutter|Swift|Kotlin|Node\.?js|Supabase|Firebase|Vercel|Netlify|AWS|Cloudflare|WooCommerce|Magento)\b/gi,
    format: (m) => `Platform / tech: ${m[1]}`,
    deliverable: (m) => `${m[1]} implementation & setup`,
  },
  {
    category: 'platform',
    priority: 7,
    pattern:
      /\b((?:already\s+have|using|on)\s+(?:a\s+|our\s+)?(?:custom\s+)?(?:domain|hosting(?:\s+on\s+\w+)?)|domain\s+and\s+hosting\s+(?:are\s+)?ready)\b/gi,
    format: (m) => `Hosting / domain: ${m[1]}`,
    deliverable: () => 'Deployment to existing domain & hosting',
  },

  {
    category: 'devices',
    priority: 9,
    pattern:
      /\b((?:desktop|laptop|mobile(?:\s+phones?)?|smartphones?|tablets?|iPads?|iPhones?|Android|iOS)(?:\s*(?:,|and|&|\/)\s*(?:desktop|laptop|mobile(?:\s+phones?)?|smartphones?|tablets?|iPads?|iPhones?|Android|iOS))+)\b/gi,
    format: (m) => `Supported devices: ${m[1]}`,
    deliverable: (m) => `Verified layout for ${m[1].toLowerCase()}`,
  },
  {
    category: 'devices',
    priority: 7,
    pattern: /\b(desktops?|laptops?|mobile\s+phones?|smartphones?|tablets?|iPads?|iPhones?|Android|iOS)\b/gi,
    format: (m) => `Device target: ${m[1]}`,
    deliverable: (m) => `${capitalizeFirst(m[1])} viewport support`,
  },

  {
    category: 'audience',
    priority: 8,
    pattern:
      /\b((?:target\s+audience|primary\s+users?|customers?)\s+(?:is|are)\s+[^.!?\n]{3,60})/gi,
    format: (m) => `Target audience: ${m[1].replace(/^(?:target\s+audience|primary\s+users?|customers?)\s+(?:is|are)\s+/i, '').trim()}`,
  },
  {
    category: 'audience',
    priority: 7,
    pattern:
      /\b((?:built\s+for|aimed\s+at|targeted\s+at|targeting|for)\s+(?:B2B(?:\s+\w+){0,2}|B2C(?:\s+\w+){0,2}|small\s+businesses|startups|SaaS\s+founders|local\s+customers|patients|clinics|restaurants|freelancers|freelance\s+designers|enterprise\s+teams|developers|designers|students|shoppers|clients|agencies))\b/gi,
    format: (m) => `Target audience: ${m[1]}`,
  },

  {
    category: 'definition_of_done',
    priority: 9,
    pattern:
      /\b((?:\d+|one|two|three|four|five)\s+rounds?\s+of\s+revisions?|revisions?\s+included|live\s+on\s+(?:our|the|my)\s+domain|deployed\s+to\s+production|deployment\s+to\s+production|source\s+code\s+(?:handover|delivery|ownership)|handover\s+(?:and\s+)?training|staging\s+approval|user\s+acceptance\s+testing|UAT|Lighthouse\s+score\s+(?:of\s+)?\d+\+?)\b/gi,
    format: (m) => `Definition of done: ${m[1]}`,
    deliverable: (m) => `Completion criteria: ${m[1].toLowerCase()}`,
  },

  {
    category: 'maintenance',
    priority: 8,
    pattern:
      /\b(\d+\s+(?:days?|weeks?|months?)\s+of\s+(?:post-launch\s+)?(?:support|maintenance|bug\s+fixes|warranty)|monthly\s+(?:maintenance|support|retainer)|ongoing\s+(?:maintenance|support|updates)|post[- ]launch\s+(?:support|maintenance)|no\s+ongoing\s+maintenance|we(?:'ll|\s+will)\s+maintain\s+it)\b/gi,
    format: (m) => `Maintenance / support: ${m[1]}`,
    deliverable: (m) => `Post-launch: ${m[1].toLowerCase()}`,
  },
];

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function normalizeCount(value: string): string {
  const counts: Record<string, string> = {
    one: '1',
    ek: '1',
    two: '2',
    do: '2',
    three: '3',
    teen: '3',
    four: '4',
    char: '4',
    five: '5',
    paanch: '5',
    six: '6',
    chhe: '6',
    cheh: '6',
    seven: '7',
    saat: '7',
    eight: '8',
    aath: '8',
    nine: '9',
    nau: '9',
    ten: '10',
    das: '10',
    twelve: '12',
  };
  return counts[value.toLowerCase()] ?? value;
}
