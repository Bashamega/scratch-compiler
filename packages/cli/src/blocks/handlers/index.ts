import type { ScratchBlock, ScratchTarget } from "@scratch-compiler/types";
import { generateMotionBlockCode } from "../motion";
import { generateControlBlockCode } from "../control";
import { generateLooksBlockCode } from "../looks";
import { generateSensingBlockCode } from "../sensing";
import { generateOperatorBlockCode } from "../operator";
import { generateDataBlockCode } from "../data";
import { generateEventStackBlockCode } from "../event-stack";
import { generateSoundBlockCode } from "../sound";
import { readInputBlockId } from "../utils";

type GeneratedSequence = { code: string; yields: boolean };

/**
 * Step through a chain of Scratch blocks, returning the generated code.
 */
export function generateSequenceCode(
  target: ScratchTarget,
  startBlockId: string | null,
  spriteVar: string,
): string {
  return generateSequenceResult(target, startBlockId, spriteVar).code;
}

function generateSequenceResult(
  target: ScratchTarget,
  startBlockId: string | null,
  spriteVar: string,
): GeneratedSequence {
  const code: string[] = [];
  const visited = new Set<string>();
  let currentBlockId = startBlockId;
  let yields = false;

  while (currentBlockId) {
    if (visited.has(currentBlockId)) {
      code.push(
        `console.warn(${JSON.stringify(
          `[Compiler] Stopped circular script at block ${currentBlockId}.`,
        )});`,
      );
      break;
    }

    visited.add(currentBlockId);
    const block = target.blocks[currentBlockId];
    if (!block) {
      code.push(
        `console.warn(${JSON.stringify(
          `[Compiler] Missing block ${currentBlockId} in script.`,
        )});`,
      );
      break;
    }

    const blockCode = generateBlockCode(target, block, spriteVar);
    if (blockAlwaysYields(target, block)) yields = true;
    if (blockCode) {
      code.push(blockCode);
    } else {
      code.push(`// Unsupported block: ${block.opcode}`);
    }

    currentBlockId = block.next;
  }

  return { code: code.join("\n"), yields };
}

// A loop may omit its fallback timer only if its body cannot finish without yielding.
function blockAlwaysYields(
  target: ScratchTarget,
  block: ScratchBlock,
  visited = new Set<string>(),
): boolean {
  switch (block.opcode) {
    case "control_wait":
    case "control_forever":
    case "sensing_askandwait":
    case "sound_playuntildone":
      return true;
    case "control_if_else":
      return (
        sequenceAlwaysYields(
          target,
          readInputBlockId(block.inputs, "SUBSTACK"),
          new Set(visited),
        ) &&
        sequenceAlwaysYields(
          target,
          readInputBlockId(block.inputs, "SUBSTACK2"),
          new Set(visited),
        )
      );
    default:
      return false;
  }
}

function sequenceAlwaysYields(
  target: ScratchTarget,
  startBlockId: string | null,
  visited = new Set<string>(),
): boolean {
  let currentBlockId = startBlockId;
  while (currentBlockId) {
    if (visited.has(currentBlockId)) return false;
    visited.add(currentBlockId);

    const block = target.blocks[currentBlockId];
    if (!block) return false;
    if (blockAlwaysYields(target, block, visited)) return true;
    currentBlockId = block.next;
  }
  return false;
}

/**
 * Dispatch block code generation based on the type of block.
 */
export function generateBlockCode(
  target: ScratchTarget,
  block: ScratchBlock,
  spriteVar: string,
): string | null {
  const [category] = block.opcode.split("_");
  switch (category) {
    case "motion":
      return generateMotionBlockCode(
        target,
        block,
        spriteVar,
        generateExpressionCode,
      );
    case "looks":
      return generateLooksBlockCode(
        target,
        block,
        spriteVar,
        generateExpressionCode,
      );
    case "sensing":
      return generateSensingBlockCode(target, block, spriteVar);
    case "operator":
      return generateOperatorBlockCode(target, block, spriteVar);
    case "data":
      return generateDataBlockCode(target, block, spriteVar);
    case "control":
      return generateControlBlockCode(
        target,
        block,
        spriteVar,
        generateSequenceCode,
        generateSequenceResult,
        generateExpressionCode,
      );
    case "event":
      return generateEventStackBlockCode(target, block, spriteVar);
    case "sound":
      return generateSoundBlockCode(target, block, spriteVar);
    default:
      return null;
  }
}

function generateExpressionCode(
  target: ScratchTarget,
  blockId: string,
  spriteVar: string,
): string | null {
  const block = target.blocks[blockId];
  if (!block) return null;

  if (block.opcode.startsWith("operator_")) {
    return generateOperatorBlockCode(target, block, spriteVar);
  }
  if (
    block.opcode === "sensing_answer" ||
    block.opcode === "sensing_keypressed" ||
    block.opcode === "sensing_mousex" ||
    block.opcode === "sensing_mousey" ||
    block.opcode === "sensing_touchingobject" ||
    block.opcode === "sensing_touchingcolor"
  ) {
    return generateSensingBlockCode(target, block, spriteVar);
  }
  if (block.opcode === "data_variable" || block.opcode === "data_listcontents") {
    return generateDataBlockCode(target, block, spriteVar);
  }
  return null;
}

export { readFieldString } from "../utils";

export function unsupportedSequenceComment(blockId: string): string {
  return `// No supported blocks found after ${blockId}`;
}
