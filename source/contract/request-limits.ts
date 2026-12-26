const boundedTypes = ['boolean', 'enum', 'literal', 'picklist'] as const;
const gapsByType: Readonly<Record<string, GapReader>> = {
  array: ({ actions, leaf }, path) =>
    [
      lengthGaps(actions, `${path} has no maximum item count`),
      limitGaps(fieldOf(leaf, 'item'), `${path}[]`),
    ].flat(),
  number: ({ actions }, path) =>
    actions.has('min_value') && actions.has('max_value') ? [] : [`${path} has no range`],
  object: ({ leaf }, path) =>
    Object.entries(recordOf(leaf, 'entries')).flatMap(([name, entry]) =>
      limitGaps(entry, `${path}.${name}`),
    ),
  string: ({ actions }, path) => lengthGaps(actions, `${path} has no maximum length`),
  union: ({ leaf }, path) => listOf(leaf, 'options').flatMap((option) => limitGaps(option, path)),
};

export function limitGaps(schema: unknown, path: string): ReadonlyArray<string> {
  const flat = flattened(schema);
  const type = textOf(flat.leaf, 'type');
  const readGaps = gapsByType[type];
  if (readGaps != null) {
    return readGaps(flat, path);
  }
  return boundedTypes.some((bounded) => bounded === type)
    ? []
    : [`${path} is a ${type} that the limit check does not know`];
}

function lengthGaps(actions: ReadonlySet<string>, problem: string): ReadonlyArray<string> {
  return actions.has('max_length') ? [] : [problem];
}

export function answeredCodes(schema: unknown): ReadonlyArray<string> {
  const codes = new Set<string>();
  const visit = (node: unknown): void => {
    if (typeof node !== 'object' || node == null) {
      return;
    }
    const message = fieldOf(node, 'message');
    if (typeof message === 'string') {
      codes.add(message);
    }
    for (const child of childrenOf(node)) {
      visit(child);
    }
  };
  visit(schema);
  return [...codes].toSorted();
}

function flattened(schema: unknown): Flattened {
  const actions = new Set<string>();
  let leaf: unknown = schema;
  const visit = (node: unknown): void => {
    const pipeItems = listOf(node, 'pipe');
    const [base, ...items] = pipeItems;
    if (pipeItems.length > 0) {
      visit(base);
      for (const item of items) {
        if (textOf(item, 'kind') === 'schema') {
          visit(item);
          continue;
        }
        actions.add(textOf(item, 'type'));
      }
      return;
    }
    const wrapped = fieldOf(node, 'wrapped');
    if (wrapped != null) {
      visit(wrapped);
      return;
    }
    leaf = node;
  };
  visit(schema);
  return { actions, leaf };
}

function childrenOf(node: object): ReadonlyArray<unknown> {
  return [
    listOf(node, 'pipe'),
    listOf(node, 'options'),
    Object.values(recordOf(node, 'entries')),
    [fieldOf(node, 'item'), fieldOf(node, 'wrapped')],
  ]
    .flat()
    .filter((child) => child != null && child !== node);
}

function fieldOf(node: unknown, name: string): unknown {
  if (typeof node !== 'object' || node == null || !(name in node)) {
    return null;
  }
  const value: unknown = Reflect.get(node, name);
  return value;
}

function textOf(node: unknown, name: string): string {
  const value = fieldOf(node, name);
  return typeof value === 'string' ? value : '';
}

function listOf(node: unknown, name: string): ReadonlyArray<unknown> {
  const value = fieldOf(node, name);
  return Array.isArray(value) ? value : [];
}

function recordOf(node: unknown, name: string): Readonly<Record<string, unknown>> {
  const value = fieldOf(node, name);
  return typeof value === 'object' && value != null ? { ...value } : {};
}

type Flattened = { actions: ReadonlySet<string>; leaf: unknown };

type GapReader = (schema: Flattened, path: string) => ReadonlyArray<string>;
