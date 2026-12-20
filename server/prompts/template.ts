import { readFileSync } from 'node:fs';

const token = /\{\{([a-zA-Z][a-zA-Z0-9_]*)\}\}/g;

export function compileTemplate<K extends string>(
  source: string,
  fields: readonly K[],
  name: string,
): (values: Record<K, string>) => string {
  const text = source.replace(/\r\n?/g, '\n');
  const slots = [...text.matchAll(token)].map(match => match[1]);
  const unmatched = /\{\{|\}\}/.test(text.replace(token, ''));
  if (unmatched || slots.length !== fields.length || fields.some(key => !slots.includes(key))) {
    throw new Error(`${name} must contain exactly one placeholder for each of ${fields.join(', ')}`);
  }
  // Replace once, by callback. User text such as "$&" or "{{details}}" stays literal.
  return values => text.replace(token, (_, key: K) => values[key]);
}

export function loadTemplate<K extends string>({ file, fields }: { file: string; fields: readonly K[] }) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8');
  return compileTemplate(source, fields, file);
}
