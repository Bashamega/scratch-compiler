import type { ScratchBlock, ScratchTarget } from "@scratch-compiler/types";

export function readFieldString(
  fields: ScratchBlock["fields"],
  fieldName: string,
): string | null {
  const field = fields[fieldName];
  if (!Array.isArray(field) || field.length === 0) {
    return null;
  }

  const value = field[0];
  return typeof value === "string" ? value : null;
}

/**
 * Resolves a block input to a block ID if it's a block reference.
 */
export function readInputBlockId(
  inputs: ScratchBlock["inputs"],
  inputName: string,
): string | null {
  const input = inputs[inputName];
  if (!Array.isArray(input)) return null;

  // Scratch input structure: [shadow, value, [optional shadow]]
  // value can be a string (block ID) or an array (primitive)
  const value = input[1];
  return typeof value === "string" ? value : null;
}

/**
 * Resolves a menu-style input to its selected string value.
 * Scratch commonly stores these as an input pointing at a shadow block whose
 * field contains the visible menu choice.
 */
export function readInputMenuString(
  target: ScratchTarget,
  inputs: ScratchBlock["inputs"],
  inputName: string,
  fieldName: string,
): string | null {
  const input = inputs[inputName];
  if (!Array.isArray(input)) {
    return null;
  }

  const value = input[1];
  if (typeof value !== "string") {
    return null;
  }

  const inputBlock = target.blocks[value];
  if (inputBlock) {
    return readFieldString(inputBlock.fields, fieldName);
  }

  return value;
}

export function readNumericInput(
  inputs: ScratchBlock["inputs"],
  inputName: string,
  fallback: number,
): number {
  const value = resolveNumericValue(inputs[inputName]);
  return value ?? fallback;
}

export function generateListItemReplacementCode(
  listIdentifier: string,
  listName: string,
  indexExpression: string,
  itemExpression: string,
): string {
  const listNameExpression = JSON.stringify(listName);
  return `(() => { const value = String(${indexExpression}).toLowerCase(); const index = value === "last" ? ${listIdentifier}.length - 1 : value === "random" || value === "any" ? Math.floor(Math.random() * ${listIdentifier}.length) : Math.floor(Number(value)) - 1; if (index >= 0 && index < ${listIdentifier}.length) { ${listIdentifier}[index] = ${itemExpression}; myStage.renderList(${listNameExpression}, ${listIdentifier}); } })();`;
}

// Predicate to detect tuple metadata slots used in Scratch block arrays
export function isTupleMetadataSlot(entry: unknown): boolean {
  if (typeof entry === "string") {
    return entry === "shadow" || entry === "field";
  }
  if (Array.isArray(entry)) {
    const metaTag = entry[0];
    return metaTag === "shadow" || metaTag === "field";
  }
  return false;
}

export function resolveNumericValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (Array.isArray(value)) {
    for (let index = value.length - 1; index >= 0; index -= 1) {
      if (isTupleMetadataSlot(value[index])) {
        continue;
      }
      const resolved = resolveNumericValue(value[index]);
      if (resolved !== null) {
        return resolved;
      }
    }
  }

  return null;
}
