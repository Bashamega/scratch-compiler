import type { ScratchBlock } from "@scratch-compiler/types";
import { readNumericInput } from "./utils";

/**
 * Generates runtime calls for supported motion blocks.
 */
export function generateMotionBlockCode(
  block: ScratchBlock,
  spriteVar: string,
): string | null {
  switch (block.opcode) {
    case "motion_turnright": {
      const degrees = readNumericInput(block.inputs, "DEGREES", 15);
      return `${spriteVar}.turnRight(${degrees});`;
    }
    case "motion_turnleft": {
      const degrees = readNumericInput(block.inputs, "DEGREES", 15);
      return `${spriteVar}.turnLeft(${degrees});`;
    }
    case "motion_movesteps": {
      const steps = readNumericInput(block.inputs, "STEPS", 10);
      return `${spriteVar}.move(${steps});`;
    }
    case "motion_ifonedgebounce": {
      return `${spriteVar}.ifOnEdgeBounce();`;
    }
    case "motion_gotoxy": {
      const x = readNumericInput(block.inputs, "X", 0);
      const y = readNumericInput(block.inputs, "Y", 0);
      return `${spriteVar}.gotoXY(${x}, ${y});`;
    }
    case "motion_sety": {
      const y = readNumericInput(block.inputs, "Y", 0);
      return `${spriteVar}.motionSetY(${y})`;
    }
    case "motion_setx": {
      const x = readNumericInput(block.inputs, "X", 0);
      return `${spriteVar}.motionSetX(${x})`;
    }
    default:
      return null;
  }
}
