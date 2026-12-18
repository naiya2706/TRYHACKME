import { describe, expect, it } from 'vitest';
import { analyzeRequest, splitSentencesWithOffsets } from './analyzer';
import type { Category } from './types';

const variedRequests = [
  { input: 'Build a website', quote: 'website', category: 'project_type' },
  { input: 'Create a web app', quote: 'web app', category: 'project_type' },
  { input: 'Need a landing page', quote: 'landing page', category: 'pages' },
  { input: 'We need an online store', quote: 'online store', category: 'project_type' },
  { input: 'Make an iOS app', quote: 'iOS app', category: 'project_type' },
  { input: 'Create an admin dashboard', quote: 'admin dashboard', category: 'features' },
  { input: 'Build 5 pages', quote: '5 pages', category: 'pages' },
  { input: 'Need a Home page, About page, and Contact page', quote: 'Home page', category: 'pages' },
  { input: 'Include a pricing page', quote: 'pricing page', category: 'pages' },
  { input: 'Need a Services screen', quote: 'Services screen', category: 'pages' },
  { input: 'Add a contact form', quote: 'contact form', category: 'features' },
  { input: 'Integrate Stripe payments', quote: 'Stripe payments', category: 'features' },
  { input: 'Include user login', quote: 'user login', category: 'features' },
  { input: 'Add a booking system', quote: 'booking system', category: 'features' },
  { input: 'Add a search bar', quote: 'search bar', category: 'features' },
  { input: 'Add login, payments and an admin panel', quote: 'login', category: 'features' },
  { input: 'Include search, blog, dashboard and notifications', quote: 'search', category: 'features' },
  { input: 'Need a photo gallery', quote: 'photo gallery', category: 'features' },
  { input: 'We will provide all copy and images', quote: 'provide all copy and images', category: 'content' },
  { input: 'The client will supply photos', quote: 'client will supply photos', category: 'content' },
  { input: 'Content will be provided', quote: 'Content will be provided', category: 'content' },
  { input: 'We need you to write the copy', quote: 'need you to write the copy', category: 'content' },
  { input: 'We already have our logo', quote: 'have our logo', category: 'design' },
  { input: 'Use our brand colors', quote: 'brand colors', category: 'design' },
  { input: 'Figma mockups are attached', quote: 'Figma mockups', category: 'design' },
  { input: 'We have a style guide', quote: 'have a style guide', category: 'design' },
  { input: 'Launch by March 20, 2027', quote: 'by March 20, 2027', category: 'deadline' },
  { input: 'Target date 2027-01-15', quote: '2027-01-15', category: 'deadline' },
  { input: 'Budget: $4,000', quote: '$4,000', category: 'budget' },
  { input: 'We can spend 5000 USD', quote: '5000 USD', category: 'budget' },
  { input: 'Budget is ₹2 lakh', quote: '₹2', category: 'budget' },
  { input: 'The cap is €2,500', quote: '€2,500', category: 'budget' },
  { input: 'Build it with React', quote: 'React', category: 'platform' },
  { input: 'Use WordPress', quote: 'WordPress', category: 'platform' },
  { input: 'Deploy on Vercel', quote: 'Vercel', category: 'platform' },
  { input: 'We already have a domain', quote: 'already have a domain', category: 'platform' },
  { input: 'Support desktop and mobile', quote: 'desktop and mobile', category: 'devices' },
  { input: 'Must work on Android', quote: 'Android', category: 'devices' },
  { input: 'Target tablets', quote: 'tablets', category: 'devices' },
  { input: 'Built for startups', quote: 'built for startups', category: 'audience' },
  { input: 'The target audience is small business owners', quote: 'target audience is small business owners', category: 'audience' },
  { input: 'Build this for local customers', quote: 'for local customers', category: 'audience' },
  { input: 'Include 2 rounds of revisions', quote: '2 rounds of revisions', category: 'definition_of_done' },
  { input: 'Code deployed to production', quote: 'deployed to production', category: 'definition_of_done' },
  { input: 'Source code handover is required', quote: 'Source code handover', category: 'definition_of_done' },
  { input: 'Include monthly maintenance', quote: 'monthly maintenance', category: 'maintenance' },
  { input: 'Need 3 months of post-launch support', quote: '3 months of post-launch support', category: 'maintenance' },
  { input: 'Provide ongoing updates', quote: 'ongoing updates', category: 'maintenance' },
  { input: 'Build a portfolio website with WordPress', quote: 'portfolio website', category: 'project_type' },
  { input: 'Create an Android app for patients', quote: 'for patients', category: 'audience' },
] satisfies Array<{ input: string; quote: string; category: Category }>;

describe('varied client requests', () => {
  it.each(variedRequests)('recognizes "$quote" in "$input"', ({ input, quote, category }) => {
    const brief = analyzeRequest(input);
    const expectedItem = brief.confirmed.find((item) => item.category === category);

    expect(expectedItem).toBeDefined();
    expect(expectedItem?.quote?.text.toLowerCase()).toContain(quote.toLowerCase());
    for (const item of brief.confirmed) {
      expect(input.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
  });
});

describe('splitSentencesWithOffsets', () => {
  it('preserves exact character offsets across sentences and newlines', () => {
    const input = 'Build a website.\nNeed 5 pages! By March 20?';
    const slices = splitSentencesWithOffsets(input);
    expect(slices).toHaveLength(3);
    for (const slice of slices) {
      expect(input.slice(slice.start, slice.end)).toBe(slice.text);
    }
  });
});

describe('analyzeRequest', () => {
  it('detects Hinglish vague wording with exact source spans and an English explanation', () => {
    const request = 'Bhai ek modern website jaldi chahiye, thoda simple rakhna';
    const brief = analyzeRequest(request);
    const detected = brief.unclear.filter((item) => item.language === 'hinglish');

    expect(detected.map((item) => item.quote?.text)).toEqual(
      expect.arrayContaining(['jaldi', 'thoda simple'])
    );
    expect(brief.unclear.some((item) => item.term === 'modern')).toBe(true);
    for (const item of detected) {
      expect(request.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
      expect(item.why.length).toBeGreaterThan(10);
      expect(item.question.length).toBeGreaterThan(10);
    }
  });

  it('matches Hinglish phrases case-insensitively without matching inside longer words', () => {
    const brief = analyzeRequest('JALDI SE deliver it; the word forjaldi should not be flagged.');
    expect(brief.unclear.some((item) => item.quote?.text === 'JALDI SE')).toBe(true);
    expect(brief.unclear.some((item) => item.quote?.text === 'forjaldi')).toBe(false);
  });

  it('keeps explicitly rejected features out of confirmed scope and deliverables', () => {
    const request = 'We do not need a contact form. No payment gateway, please.';
    const brief = analyzeRequest(request);

    expect(brief.confirmed.some((item) => item.category === 'features')).toBe(false);
    expect(brief.deliverables.some((item) => /contact form|payment gateway/i.test(item.text))).toBe(false);
    expect(brief.outOfScope.map((item) => item.quote.text)).toEqual([
      'We do not need a contact form',
      'No payment gateway',
    ]);
    for (const item of brief.outOfScope) {
      expect(request.slice(item.quote.start, item.quote.end)).toBe(item.quote.text);
    }
  });

  it.each([
    ["Don't want a login", "Don't want a login"],
    ['No login', 'No login'],
    ['Without login', 'Without login'],
    ['Login is not required', 'Login is not required'],
    ['Except login', 'Except login'],
  ])('recognizes the exact out-of-scope phrase "%s"', (request, quote) => {
    const brief = analyzeRequest(request);
    expect(brief.outOfScope[0]?.quote.text).toBe(quote);
    expect(brief.confirmed.some((item) => item.category === 'features')).toBe(false);
    expect(brief.deliverables.some((item) => /login/i.test(item.text))).toBe(false);
    expect(request.slice(brief.outOfScope[0].quote.start, brief.outOfScope[0].quote.end)).toBe(
      quote
    );
  });

  it.each([
    'Website nahi chahiye.',
    'Mujhe website nahin chahiye.',
    'App nahi chahie.',
    'Login mat banao.',
    'Admin panel mat banao.',
    'Payment gateway ki zaroorat nahi.',
    'Search ki zaroorat nahi hai.',
    'Website bina login ke banao.',
    'Store bina checkout ke chahiye.',
    'Contact form nahi chahiye.',
  ])('keeps the complete Hinglish rejection "%s" out of confirmed scope', (request) => {
    const brief = analyzeRequest(request);
    expect(brief.outOfScope).toHaveLength(1);
    expect(brief.outOfScope[0].quote.text).toBe(request);
    expect(brief.confirmed).toEqual([]);
    expect(request.slice(brief.outOfScope[0].quote.start, brief.outOfScope[0].quote.end)).toBe(
      brief.outOfScope[0].quote.text
    );
  });

  it.each([
    {
      request: 'Admin panel nahi chahiye, website 5 pages ka chahiye, budget Rs 20,000.',
      outOfScope: 'Admin panel nahi chahiye',
      confirmed: ['project_type', 'pages', 'budget'],
    },
    {
      request: 'Login mat banao, mobile app chahiye, iOS and Android support chahiye, budget Rs 30,000.',
      outOfScope: 'Login mat banao',
      confirmed: ['project_type', 'devices', 'budget'],
    },
    {
      request: 'Payment gateway ki zaroorat nahi, React website banao, 6 pages chahiye.',
      outOfScope: 'Payment gateway ki zaroorat nahi',
      confirmed: ['project_type', 'platform', 'pages'],
    },
    {
      request: 'Search nahi chahiye, online store chahiye, launch by March 20, 2027.',
      outOfScope: 'Search nahi chahiye',
      confirmed: ['project_type', 'deadline'],
    },
    {
      request: 'Admin panel mat banao, lekin contact form chahiye aur budget Rs 15,000.',
      outOfScope: 'Admin panel mat banao',
      confirmed: ['features', 'budget'],
    },
  ])('scopes Hinglish negation to its clause in "$request"', ({ request, outOfScope, confirmed }) => {
    const brief = analyzeRequest(request);
    expect(brief.outOfScope.map((item) => item.quote.text)).toEqual([outOfScope]);
    expect(brief.confirmed.map((item) => item.category)).toEqual(
      expect.arrayContaining(confirmed)
    );
    for (const item of [...brief.confirmed, ...brief.outOfScope]) {
      expect(request.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
  });

  it.each(['next week', 'end of month', 'in 2 weeks', 'tomorrow', 'by Friday', 'kal tak', 'agle hafte'])(
    'keeps relative date "%s" unclear instead of confirming a calendar date',
    (relativeDate) => {
      const request = `Please deliver ${relativeDate}.`;
      const brief = analyzeRequest(request);
      const item = brief.unclear.find((entry) => entry.category === 'deadline');
      expect(item?.quote?.text.toLowerCase()).toBe(relativeDate.toLowerCase());
      expect(item?.question).toMatch(/exact calendar date/i);
      expect(brief.confirmed.some((entry) => entry.category === 'deadline')).toBe(false);
      expect(request.slice(item!.quote!.start, item!.quote!.end)).toBe(item!.quote!.text);
    }
  );

  it.each([['$4,000'], ['Rs 20,000'], ['20000 INR'], ['10-15k']])(
    'confirms exact budget amount %s with the original quote',
    (amount) => {
      const request = `Approved budget: ${amount}`;
      const item = analyzeRequest(request).confirmed.find((entry) => entry.category === 'budget');
      expect(item?.quote?.text.toLowerCase()).toContain(amount.toLowerCase());
      expect(request.slice(item!.quote!.start, item!.quote!.end)).toBe(item!.quote!.text);
    }
  );

  it('excludes trailing punctuation from budget quote spans', () => {
    const request = 'Approved budget: $4,000.';
    const item = analyzeRequest(request).confirmed.find((entry) => entry.category === 'budget');
    expect(item?.quote?.text).toBe('$4,000');
    expect(request.slice(item!.quote!.start, item!.quote!.end)).toBe(item!.quote!.text);
  });

  it('does not duplicate a project type already represented by Include wording', () => {
    const brief = analyzeRequest('Include blog and build a blog.');
    expect(brief.confirmed.filter((item) => item.category === 'project_type')).toEqual([]);
  });

  it.each([['around 5k'], ['about $4,000'], ['approx 20,000 INR'], ['under 5k'], ['up to 5k']])(
    'marks qualified budget %s unclear',
    (amount) => {
      const request = `Budget ${amount}`;
      const brief = analyzeRequest(request);
      expect(brief.confirmed.some((item) => item.category === 'budget')).toBe(false);
      const item = brief.unclear.find((entry) => entry.category === 'budget');
      expect(item?.quote?.text.toLowerCase()).toContain(amount.toLowerCase());
      expect(item?.question).toMatch(/exact budget/i);
      expect(request.slice(item!.quote!.start, item!.quote!.end)).toBe(item!.quote!.text);
    }
  );

  it('splits requested feature lists and understands Hinglish page counts', () => {
    const request = 'Need login, payments and admin panel for 5 pages ka app.';
    const brief = analyzeRequest(request);
    const features = brief.confirmed.filter((item) => item.category === 'features');

    expect(features.map((item) => item.quote?.text.toLowerCase())).toEqual(
      expect.arrayContaining(['login', 'payments', 'admin panel'])
    );
    expect(brief.confirmed.some((item) => item.category === 'pages' && item.text.includes('5 pages'))).toBe(true);
    const hindiCount = analyzeRequest('Do pages chahiye.');
    expect(hindiCount.confirmed.some((item) => item.category === 'pages' && item.text.includes('2 pages'))).toBe(true);
    for (const item of brief.confirmed) {
      expect(request.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
  });

  it.each([
    'turant',
    'foran',
    'simple sa website',
    'ekdum modern',
    'mast',
    'badhiya',
    'accha sa',
    'kuch bhi',
    'wagairah',
    'aur bhi kuch',
  ])('recognizes the Hinglish phrase "%s"', (phrase) => {
    const brief = analyzeRequest(`Please make it ${phrase}`);
    expect(brief.unclear.some((item) => item.language === 'hinglish')).toBe(true);
    for (const item of brief.unclear.filter((entry) => entry.language === 'hinglish')) {
      expect(brief.original.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
  });

  it('handles empty and whitespace-only inputs gracefully without crashing', () => {
    const emptyBrief = analyzeRequest('');
    expect(emptyBrief.confirmed).toEqual([]);
    expect(emptyBrief.unclear).toEqual([]);
    expect(emptyBrief.missing).toEqual([]);
    expect(emptyBrief.deliverables).toEqual([]);
    expect(emptyBrief.questions).toEqual([]);
    expect(emptyBrief.completeness).toBe(0);

    const spacesBrief = analyzeRequest('   \n\t  ');
    expect(spacesBrief.confirmed).toEqual([]);
    expect(spacesBrief.completeness).toBe(0);
  });

  it('analyzes "Build a modern website quickly" with strict quote backing and low score', () => {
    const input = 'Build a modern website quickly';
    const brief = analyzeRequest(input);

    expect(brief.confirmed).toHaveLength(1);
    expect(brief.confirmed[0].category).toBe('project_type');
    expect(brief.confirmed[0].text).toBe('Project type: website');
    expect(brief.confirmed[0].quote).toEqual({
      start: 15,
      end: 22,
      text: 'website',
    });

    const unclearTerms = brief.unclear.map((u) => u.term.toLowerCase());
    expect(unclearTerms).toContain('modern');
    expect(unclearTerms).toContain('quickly');
    for (const u of brief.unclear) {
      expect(u.quote).toBeDefined();
      expect(input.slice(u.quote!.start, u.quote!.end)).toBe(u.quote!.text);
      expect(u.why.length).toBeGreaterThan(5);
      expect(u.question.length).toBeGreaterThan(5);
    }

    const missingCategories = brief.missing.map((m) => m.category);
    expect(missingCategories).toContain('pages');
    expect(missingCategories).toContain('features');
    expect(missingCategories).toContain('content');
    expect(missingCategories).toContain('deadline');
    expect(missingCategories).toContain('definition_of_done');

    expect(brief.deliverables.some((d) => d.source === 'confirmed')).toBe(true);
    expect(brief.deliverables.some((d) => d.source === 'pending')).toBe(true);

    expect(brief.questions.length).toBeGreaterThanOrEqual(5);
    expect(brief.questions[0].priority).toBe('critical');

    expect(brief.completeness).toBeLessThan(25);
  });

  it('produces a high score and accurate quotes for a detailed request', () => {
    const input =
      'We need a 5 pages website (Home page, About page, Services page, Pricing page, Contact page) built in React for B2B startups. ' +
      'Include a contact form and Stripe payments. ' +
      'We will provide all copy, images, and we have our logo and brand colors ready. ' +
      'Must support desktop and mobile, launch by March 20, 2026 with 2 rounds of revisions and monthly maintenance. ' +
      'Budget is $4,500.';

    const brief = analyzeRequest(input);

    expect(brief.completeness).toBeGreaterThanOrEqual(80);

    const categories = new Set(brief.confirmed.map((c) => c.category));
    expect(categories.has('project_type')).toBe(true);
    expect(categories.has('pages')).toBe(true);
    expect(categories.has('features')).toBe(true);
    expect(categories.has('content')).toBe(true);
    expect(categories.has('design')).toBe(true);
    expect(categories.has('devices')).toBe(true);
    expect(categories.has('deadline')).toBe(true);
    expect(categories.has('budget')).toBe(true);
    expect(categories.has('platform')).toBe(true);
    expect(categories.has('audience')).toBe(true);
    expect(categories.has('definition_of_done')).toBe(true);
    expect(categories.has('maintenance')).toBe(true);

    expect(brief.missing).toHaveLength(0);

    for (const item of brief.confirmed) {
      expect(item.quote).toBeDefined();
      expect(input.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
    }
  });

  it('flags "responsive" as unclear ONLY when no explicit devices are listed', () => {
    const vagueDevices = analyzeRequest('Need a responsive landing page');
    expect(vagueDevices.unclear.some((u) => u.term.toLowerCase() === 'responsive')).toBe(true);
    expect(vagueDevices.confirmed.some((c) => c.category === 'devices')).toBe(false);

    const explicitDevices = analyzeRequest('Need a responsive landing page for desktop and mobile');
    expect(explicitDevices.unclear.some((u) => u.term.toLowerCase() === 'responsive')).toBe(false);
    expect(explicitDevices.confirmed.some((c) => c.category === 'devices')).toBe(true);
  });

  it('detects "like Airbnb" without false-positiving on "would like a website"', () => {
    const polite = analyzeRequest('I would like a website');
    expect(polite.unclear.some((u) => u.term.toLowerCase().includes('like'))).toBe(false);

    const comparison = analyzeRequest('Build a web app like Airbnb with a basic dashboard');
    expect(comparison.unclear.some((u) => u.term === 'like Airbnb')).toBe(true);
    expect(comparison.unclear.some((u) => u.term === 'basic')).toBe(true);
  });

  it('never creates a confirmed item without a valid quote span across varied inputs', () => {
    const samples = [
      'Make a clean e-commerce store ASAP, something like Shopify, affordable budget, etc.',
      'Hi, we want an intuitive mobile app for patients with booking system and user login by Friday. Budget $3,000.',
      'Just need something simple and cool soon.',
    ];

    for (const text of samples) {
      const brief = analyzeRequest(text);
      for (const item of brief.confirmed) {
        expect(item.quote).toBeDefined();
        expect(item.quote!.start).toBeGreaterThanOrEqual(0);
        expect(item.quote!.end).toBeGreaterThan(item.quote!.start);
        expect(text.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
      }
    }
  });

  it('preserves exact highlight offsets with long, emoji, and non-English input', () => {
    const inputs = [
      '😀 Build a modern website quickly — café 東京',
      `${'x'.repeat(5000)} Build a modern website quickly 🚀`,
    ];

    for (const input of inputs) {
      const brief = analyzeRequest(input);
      expect(brief.confirmed.length).toBeGreaterThan(0);
      for (const item of [...brief.confirmed, ...brief.unclear]) {
        expect(item.quote).toBeDefined();
        expect(input.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
      }
    }
  });
});
