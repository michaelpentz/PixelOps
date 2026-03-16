export interface Skill {
  id: string;
  label: string;
  icon: string;
}

export const SKILLS: Skill[] = [
  { id: 'brainstorming',  label: 'Brainstorm', icon: '🧠' },
  { id: 'tdd',            label: 'TDD',        icon: '🧪' },
  { id: 'debugging',      label: 'Debug',      icon: '🐛' },
  { id: 'code-review',    label: 'Review',     icon: '👁️' },
  { id: 'commit',         label: 'Commit',     icon: '📝' },
  { id: 'frontend-design',label: 'UI/UX',      icon: '🎨' },
];
