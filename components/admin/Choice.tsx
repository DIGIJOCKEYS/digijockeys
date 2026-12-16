import { Button } from '@/components/ui/button';

interface ChoiceProps<Key extends string> {
  label: string;
  choices: ReadonlyArray<{ key: Key; label: string }>;
  value: Key;
  onChange: (key: Key) => void;
}

/** A row of buttons of which one is chosen. */
export default function Choice<Key extends string>({ label, choices, value, onChange }: ChoiceProps<Key>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {choices.map((choice) => <Button key={choice.key} size="sm" variant={value === choice.key ? 'default' : 'outline'} aria-pressed={value === choice.key} onClick={() => onChange(choice.key)}>{choice.label}</Button>)}
    </div>
  );
}
