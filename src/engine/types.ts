export type Category =
  | 'project_type'
  | 'pages'
  | 'features'
  | 'content'
  | 'design'
  | 'deadline'
  | 'budget'
  | 'platform'
  | 'audience'
  | 'devices'
  | 'definition_of_done'
  | 'maintenance';

export type Span = {
  start: number;
  end: number;
  text: string;
};

export const CLIENT_REPLY_SEPARATOR = '\n\n--- Client reply ---\n';

export type Item = {
  id: string;
  text: string;
  quote?: Span;
  category: Category;
  edited?: boolean;
  fromClientReply?: boolean;
};

export type UnclearItem = Item & {
  term: string;
  why: string;
  question: string;
  language?: 'hinglish';
};

export type ChangeLogAction =
  | 'created'
  | 'reply merged'
  | 'item edited'
  | 'item moved'
  | 'item deleted'
  | 'question reordered';

export type ChangeLogEntry = {
  id: string;
  time: string;
  action: ChangeLogAction;
  detail: string;
  beforeScore?: number;
  afterScore?: number;
};

export type MissingPriority = 'critical' | 'important' | 'nice';

export type MissingItem = Item & {
  question: string;
  priority: MissingPriority;
};

export type DeliverableItem = {
  id: string;
  text: string;
  done: boolean;
  source: 'confirmed' | 'pending';
  category?: Category;
};

export type QuestionItem = {
  id: string;
  text: string;
  category: Category;
  priority: MissingPriority | 'clarify';
};

export type Brief = {
  original: string;
  confirmed: Item[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  deliverables: DeliverableItem[];
  questions: QuestionItem[];
  completeness: number;
  createdAt: string;
};

export type CategoryMeta = {
  id: Category;
  label: string;
  priority: MissingPriority;
  weight: number;
  missingSummary: string;
  missingQuestion: string;
  pendingDeliverable: string;
};
