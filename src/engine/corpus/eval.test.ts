import { describe, expect, it } from 'vitest';
import requests from './requests.json';
import { analyzeRequest } from '../analyzer';
import type { Category } from '../types';

type LabeledRequest = {
  id: string;
  style: string;
  text: string;
  categories: Category[];
};

const categories: Category[] = [
  'project_type',
  'pages',
  'features',
  'content',
  'design',
  'deadline',
  'budget',
  'platform',
  'audience',
  'devices',
  'definition_of_done',
  'maintenance',
];

const accuracyFloors: Record<Category, { precision: number; recall: number }> = {
  project_type: { precision: 0.95, recall: 0.95 },
  pages: { precision: 0.95, recall: 0.95 },
  features: { precision: 0.95, recall: 0.95 },
  content: { precision: 0.95, recall: 0.95 },
  design: { precision: 0.95, recall: 0.95 },
  deadline: { precision: 0.95, recall: 0.95 },
  budget: { precision: 0.95, recall: 0.95 },
  platform: { precision: 0.95, recall: 0.95 },
  audience: { precision: 0.95, recall: 0.95 },
  devices: { precision: 0.95, recall: 0.95 },
  definition_of_done: { precision: 0.95, recall: 0.95 },
  maintenance: { precision: 0.95, recall: 0.95 },
};

const categorySet = new Set<string>(categories);
function isCategory(value: string): value is Category {
  return categorySet.has(value);
}

const corpus: LabeledRequest[] = requests.map((request) => ({
  ...request,
  categories: request.categories.filter(isCategory),
}));

const keywordBaseline: Record<Category, RegExp> = {
  project_type: /\b(?:website|web app|mobile app|online store|landing page|blog)\b/i,
  pages: /\b\d+\s*-?\s*(?:pages?|screens?)\b|\b(?:home|about|contact|pricing)\s+page\b/i,
  features: /\b(?:contact form|login|sign-up|payments?|booking|search|admin panel|notifications?)\b/i,
  content: /\b(?:provide|supply|copy|images?|photos?)\b/i,
  design: /\b(?:logo|brand colors?|Figma|style guide|mockups?)\b/i,
  deadline: /\b(?:by|before|due on|launch on)\s+(?:\d|January|February|March|April|May|June|July|August|September|October|November|December)/i,
  budget: /[$€£₹]\s?\d|\b\d[\d,]*\s?(?:INR|USD|EUR|GBP|k)\b/i,
  platform: /\b(?:React|WordPress|Shopify|Webflow|Vercel|Flutter|Next\.?js)\b/i,
  audience: /\b(?:for startups|for patients|for students|for parents|local customers|enterprise teams|target audience)\b/i,
  devices: /\b(?:Android|iOS|desktop|mobile|iPad|iPhone|tablet)\b/i,
  definition_of_done: /\b(?:revisions?|deployed to production|source code|staging approval|handoff)\b/i,
  maintenance: /\b(?:maintenance|post-launch support|ongoing updates)\b/i,
};

type Counts = { truePositive: number; falsePositive: number; falseNegative: number };
type Metric = Counts & { precision: number; recall: number };

function metric(counts: Counts): Metric {
  return {
    ...counts,
    precision:
      counts.truePositive + counts.falsePositive === 0
        ? 1
        : counts.truePositive / (counts.truePositive + counts.falsePositive),
    recall:
      counts.truePositive + counts.falseNegative === 0
        ? 1
        : counts.truePositive / (counts.truePositive + counts.falseNegative),
  };
}

function summarize(useBaseline: boolean) {
  const perCategory = Object.fromEntries(
    categories.map((category) => {
      const counts: Counts = { truePositive: 0, falsePositive: 0, falseNegative: 0 };
      for (const request of corpus) {
        const expected = new Set(request.categories);
        const predicted = useBaseline
          ? new Set(categories.filter((item) => keywordBaseline[item].test(request.text)))
          : new Set(
              analyzeRequest(request.text).confirmed.map((item) => item.category)
            );
        if (predicted.has(category) && expected.has(category)) counts.truePositive += 1;
        else if (predicted.has(category)) counts.falsePositive += 1;
        else if (expected.has(category)) counts.falseNegative += 1;
      }
      return [category, metric(counts)];
    })
  ) as Record<Category, Metric>;

  const overallCounts = Object.values(perCategory).reduce(
    (total, current) => ({
      truePositive: total.truePositive + current.truePositive,
      falsePositive: total.falsePositive + current.falsePositive,
      falseNegative: total.falseNegative + current.falseNegative,
    }),
    { truePositive: 0, falsePositive: 0, falseNegative: 0 }
  );
  return { perCategory, overall: metric(overallCounts) };
}

describe('labeled request corpus', () => {
  it('keeps exact quote integrity and measured category accuracy floors', () => {
    expect(corpus).toHaveLength(115);
    const engine = summarize(false);
    const baseline = summarize(true);
    const mismatches = corpus.flatMap((request) => {
      const expected = new Set(request.categories);
      const predicted = new Set(
        analyzeRequest(request.text).confirmed.map((item) => item.category)
      );
      const falsePositives = categories.filter(
        (category) => predicted.has(category) && !expected.has(category)
      );
      const falseNegatives = categories.filter(
        (category) => expected.has(category) && !predicted.has(category)
      );
      return falsePositives.length || falseNegatives.length
        ? [{ id: request.id, text: request.text, falsePositives, falseNegatives }]
        : [];
    });

    console.log(
      JSON.stringify(
        {
          engine: {
            overall: engine.overall,
            perCategory: engine.perCategory,
          },
          naiveKeywordBaseline: {
            overall: baseline.overall,
            perCategory: baseline.perCategory,
          },
          mismatches,
        },
        null,
        2
      )
    );

    for (const request of corpus) {
      const brief = analyzeRequest(request.text);
      for (const item of [...brief.confirmed, ...brief.unclear]) {
        expect(item.quote, `${request.id}: ${item.text}`).toBeDefined();
        expect(request.text.slice(item.quote!.start, item.quote!.end)).toBe(item.quote!.text);
      }
      for (const item of brief.outOfScope) {
        expect(request.text.slice(item.quote.start, item.quote.end)).toBe(item.quote.text);
      }
    }

    expect(engine.overall.precision).toBeGreaterThanOrEqual(0.95);
    expect(engine.overall.recall).toBeGreaterThanOrEqual(0.95);
    for (const category of categories) {
      expect(engine.perCategory[category].precision, `${category} precision`).toBeGreaterThanOrEqual(
        accuracyFloors[category].precision
      );
      expect(engine.perCategory[category].recall, `${category} recall`).toBeGreaterThanOrEqual(
        accuracyFloors[category].recall
      );
    }
  });
});
