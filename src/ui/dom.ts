type Child = Node | string | false | null | undefined;

export function el(tag: string, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const c of children) if (c) node.append(c);
  return node;
}

export function button(label: string, onclick: () => void, cls = '', disabled = false): HTMLElement {
  return el('button', { onclick, className: cls, disabled }, label);
}
