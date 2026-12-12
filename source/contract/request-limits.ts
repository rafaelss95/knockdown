const boundedTypes = ['boolean', 'enum', 'literal', 'picklist'] as const;

export function limitGaps(schema: unknown, path: string): readonly string[] {
  const { actions, leaf } = flattened(schema);
  const type = textOf(leaf, 'type');
  switch (type) {
    case 'array':
      return [
        actions.has('max_length') ? [] : [`${path} has no maximum item count`],
        limitGaps(fieldOf(leaf, 'item'), `${path}[]`),
      ].flat();
    case 'number':
      return actions.has('min_value') && actions.has('max_value') ? [] : [`${path} has no range`];
    case 'object':
      return Object.entries(recordOf(leaf, 'entries')).flatMap(([name, entry]) =>
        limitGaps(entry, `${path}.${name}`),
      );
    case 'string':
      return actions.has('max_length') ? [] : [`${path} has no maximum length`];
    case 'union':
      return listOf(leaf, 'options').flatMap((option) => limitGaps(option, path));
    default:
      return boundedTypes.some((bounded) => bounded === type)
        ? []
        : [`${path} is a ${type} that the limit check does not know`];
  }
}

export function answeredCodes(schema: unknown): readonly string[] {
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

function childrenOf(node: object): readonly unknown[] {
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

function listOf(node: unknown, name: string): readonly unknown[] {
  const value = fieldOf(node, name);
  return Array.isArray(value) ? value : [];
}

function recordOf(node: unknown, name: string): Readonly<Record<string, unknown>> {
  const value = fieldOf(node, name);
  return typeof value === 'object' && value != null ? { ...value } : {};
}

type Flattened = { actions: ReadonlySet<string>; leaf: unknown };
