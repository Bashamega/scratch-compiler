import type { ScratchBlock, ScratchTarget } from "@scratch-compiler/types";
import { readInputBlockId, readNumericInput } from "./utils";

type ExpressionGenerator = (
  target: ScratchTarget,
  blockId: string,
  spriteVar: string,
) => string | null;

function readMotionInput(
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
 * Generates runtime calls for supported motion blocks.
 */
export function generateMotionBlockCode(
  target: ScratchTarget,
  block: ScratchBlock,
  spriteVar: string,
  generateExpressionCode: ExpressionGenerator,
): string | null {
  switch (block.opcode) {
    case "motion_turnright": {
      const degrees = readMotionInput(
        target,
        block,
        "DEGREES",
        15,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.turnRight(${degrees});`;
    }
    case "motion_turnleft": {
      const degrees = readMotionInput(
        target,
        block,
        "DEGREES",
        15,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.turnLeft(${degrees});`;
    }
    case "motion_movesteps": {
      const steps = readMotionInput(
        target,
        block,
        "STEPS",
        10,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.move(${steps});`;
    }
    case "motion_ifonedgebounce": {
      return `${spriteVar}.ifOnEdgeBounce();`;
    }
    case "motion_gotoxy": {
      const x = readMotionInput(
        target,
        block,
        "X",
        0,
        spriteVar,
        generateExpressionCode,
      );
      const y = readMotionInput(
        target,
        block,
        "Y",
        0,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.gotoXY(${x}, ${y});`;
    }
    case "motion_sety": {
      const y = readMotionInput(
        target,
        block,
        "Y",
        0,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.motionSetY(${y})`;
    }
    case "motion_setx": {
      const x = readMotionInput(
        target,
        block,
        "X",
        0,
        spriteVar,
        generateExpressionCode,
      );
      return `${spriteVar}.motionSetX(${x})`;
    }
    default:
      return null;
  }
}
