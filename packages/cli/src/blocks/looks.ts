import type { ScratchBlock, ScratchTarget } from "@scratch-compiler/types";
import {
  readInputBlockId,
  readInputMenuString,
  readNumericInput,
} from "./utils";

type ExpressionGenerator = (
  target: ScratchTarget,
  blockId: string,
  spriteVar: string,
) => string | null;

function readNumericInputExpression(
  target: ScratchTarget,
  block: ScratchBlock,
  inputName: string,
  fallback: number,
  spriteVar: string,
  generateExpressionCode: ExpressionGenerator,
): string {
  const blockId = readInputBlockId(block.inputs, inputName);
  if (blockId) {
    const expression = generateExpressionCode(target, blockId, spriteVar);
    if (expression !== null) return expression;
  }

  return String(readNumericInput(block.inputs, inputName, fallback));
}

/**
 * Generates runtime calls for supported looks blocks.
 */
export function generateLooksBlockCode(
  target: ScratchTarget,
  block: ScratchBlock,
  spriteVar: string,
  generateExpressionCode: ExpressionGenerator,
): string | null {
  switch (block.opcode) {
    case "looks_nextcostume": {
      return `${spriteVar}.nextCostume();`;
    }
    case "looks_hide": {
      return `${spriteVar}.hide();`;
    }
    case "looks_show": {
      return `${spriteVar}.show();`;
    }
    case "looks_setsizeto": {
      const size = readNumericInputExpression(
        target,
        block,
        "SIZE",
        100,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.setSizeTo(${size});`;
    }
    case "looks_switchcostumeto": {
      const costumeName = readInputMenuString(
        target,
        block.inputs,
        "COSTUME",
        "COSTUME",
      );
      const costumeArg =
        costumeName === null ? "undefined" : JSON.stringify(costumeName);

      return `${spriteVar}.switchCostumeTo(${costumeArg});`;
    }
    case "looks_switchbackdropto": {
      const backdropName = readInputMenuString(
        target,
        block.inputs,
        "BACKDROP",
        "BACKDROP",
      );
      const backdropArg =
        backdropName === null ? "undefined" : JSON.stringify(backdropName);

      return `myStage.change(${backdropArg});`;
    }
    default:
      return null;
  }
}
