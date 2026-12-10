import { describe, expect, it } from 'vitest';
import { analyzeRequest, splitSentencesWithOffsets } from './analyzer';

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

    // Only project_type: website should be confirmed
    expect(brief.confirmed).toHaveLength(1);
    expect(brief.confirmed[0].category).toBe('project_type');
    expect(brief.confirmed[0].text).toBe('Project type: website');
    expect(brief.confirmed[0].quote).toEqual({
      start: 15,
      end: 22,
      text: 'website',
    });

    // "modern" and "quickly" must be flagged as unclear with exact quotes
    const unclearTerms = brief.unclear.map((u) => u.term.toLowerCase());
    expect(unclearTerms).toContain('modern');
    expect(unclearTerms).toContain('quickly');
    for (const u of brief.unclear) {
      expect(u.quote).toBeDefined();
      expect(input.slice(u.quote!.start, u.quote!.end)).toBe(u.quote!.text);
      expect(u.why.length).toBeGreaterThan(5);
      expect(u.question.length).toBeGreaterThan(5);
    }

    // All critical missing categories must be present
    const missingCategories = brief.missing.map((m) => m.category);
    expect(missingCategories).toContain('pages');
    expect(missingCategories).toContain('features');
    expect(missingCategories).toContain('content');
    expect(missingCategories).toContain('deadline');
    expect(missingCategories).toContain('definition_of_done');

    // Deliverables include confirmed website + pending placeholders
    expect(brief.deliverables.some((d) => d.source === 'confirmed')).toBe(true);
    expect(brief.deliverables.some((d) => d.source === 'pending')).toBe(true);

    // Questions are populated and critical items come first
    expect(brief.questions.length).toBeGreaterThanOrEqual(5);
    expect(brief.questions[0].priority).toBe('critical');

    // Completeness score must be below 25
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

    // Every confirmed item must have an exact quote matching input.slice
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
