import { describe, expect, it } from 'vitest';
import {
  BRIEF_SAATHI_KNOWLEDGE,
  BRIEF_SAATHI_REFUSAL,
  buildBriefSaathiSystemInstruction,
} from './knowledge';
import { matchBriefSaathiQuestion } from './matcher';

describe('Brief Saathi local matcher', () => {
  it('answers in-scope English and Hinglish questions from the help knowledge base', () => {
    const questions = [
      'What is BriefReady?',
      'How does the deterministic analyzer work?',
      'Does BriefReady invent requirements?',
      'What are confirmed requirements?',
      'Why do I need an exact quote?',
      'What is the Grounding Guard?',
      'Explain unclear wording.',
      'What are missing decisions?',
      'How does the deliverables checklist work?',
      'What does the completeness score mean?',
      'What are the client questions?',
      'What do question priorities mean?',
      'How do I generate a brief?',
      'What does Live mode do?',
      'Can I edit the brief title?',
      'Can I move an item to another section?',
      'How do I undo delete?',
      'How do I merge a client reply?',
      'Can I use a stable question ID?',
      'What if I merge the same reply twice?',
      'Which conflicts can it detect?',
      'How do I keep the old conflict value?',
      'How do I share questions?',
      'Does a share link contain the original request?',
      'How does Copy my answers work?',
      'Can I export PDF?',
      'Can I export DOCX?',
      'How do I restore a JSON backup?',
      'How does brief history work?',
      'Is BriefReady private?',
      'Does it understand Hinglish like jaldi?',
      'What is Offline helper?',
      'Where do I set the Gemini API key?',
      'How do I replay the tutorial?',
      'Can I switch to dark theme?',
      'Does BriefReady work on a mobile phone?',
      'What happens with empty input?',
      'Can script text in a request execute?',
      'What are the sample requests?',
      'BriefReady kaise use karein?',
      'BriefReady kya hai?',
    ];

    expect(BRIEF_SAATHI_KNOWLEDGE.length).toBeGreaterThanOrEqual(40);
    for (const question of questions) {
      expect(matchBriefSaathiQuestion(question), question).not.toBe(BRIEF_SAATHI_REFUSAL);
    }
  });

  it('refuses unrelated questions using the exact refusal sentence', () => {
    const questions = [
      'Tell me a joke.',
      'What is the weather in Paris?',
      'Who won the football match?',
      'Write a poem about BriefReady.',
      'Explain quantum physics.',
      'Can you build me a website?',
      'Recommend a laptop.',
      'How do I bake sourdough?',
      'Give me a pasta recipe.',
      'What is the stock price today?',
      'Plan a weekend trip to Rome.',
      'Can you debug my Python program?',
      'Translate hello into French.',
      'What is the latest news?',
      'Explain machine learning.',
      'Help me write a resume.',
      'How can I get a visa?',
      'Create a workout plan.',
      'What is the capital of Brazil?',
      'Draft a rental contract.',
      'Compare these two smartphones.',
      'Tell me a bedtime story.',
      'What is 17 times 34?',
      'Write a marketing slogan for a bakery.',
      'How can I improve my chess game?',
      'Can you identify this plant?',
      'Give me advice about my relationship.',
      'Make a shopping list for dinner.',
      'Explain how to use ChatGPT.',
      'BriefReady, tell me about dinosaurs.',
    ];

    for (const question of questions) {
      expect(matchBriefSaathiQuestion(question), question).toBe(BRIEF_SAATHI_REFUSAL);
    }
  });

  it('includes the full FAQ and exact refusal rule in the Gemini system instruction', () => {
    const instruction = buildBriefSaathiSystemInstruction();
    expect(instruction).toContain(BRIEF_SAATHI_REFUSAL);
    expect(instruction).toContain('KNOWLEDGE BASE');
    expect(instruction).toContain('Grounding Guard');
    expect(instruction).toContain('Import / restore JSON');
    expect(instruction).toContain('Brief Saathi');
  });
});
