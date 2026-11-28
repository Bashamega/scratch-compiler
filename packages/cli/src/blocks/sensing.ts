import type { ScratchBlock, ScratchTarget } from "@scratch-compiler/types";
import { readInputBlockId, readFieldString } from "./utils";
import { resolveTargetIdentifier } from "../ident";
import { generateOperatorBlockCode } from "./operator";

function resolveQuestionExpression(
  target: ScratchTarget,
  block: ScratchBlock,
  spriteVar: string,
  inputName = "QUESTION",
): string {
  const input = block.inputs[inputName];
  if (!Array.isArray(input)) return JSON.stringify("");

  const value = input[1];
  if (Array.isArray(value)) {
    if (value[0] === 12 && typeof value[1] === "string") {
      const name = value[1];
      const id = typeof value[2] === "string" ? value[2] : null;
      return resolveTargetIdentifier(
        target,
        spriteVar,
        name,
        id,
        "variable",
      );
    }
    if (typeof value[1] === "string") return JSON.stringify(value[1]);
    if (typeof value[1] === "number" && Number.isFinite(value[1])) {
      return String(value[1]);
    }
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value !== "string") return JSON.stringify("");

  const questionBlock = target.blocks[value];
  if (!questionBlock) return JSON.stringify("");
  if (questionBlock.opcode === "data_variable") {
    const field = questionBlock.fields["VARIABLE"];
    if (!Array.isArray(field) || typeof field[0] !== "string") {
      return JSON.stringify("");
    }
    const id = typeof field[1] === "string" ? field[1] : null;
    return resolveTargetIdentifier(
      target,
      spriteVar,
      field[0],
      id,
      "variable",
    );
  }
  if (questionBlock.opcode === "sensing_answer") return "myStage.answer";
  if (questionBlock.opcode === "sensing_keyoptions") {
    const field = readFieldString(questionBlock.fields, "KEY_OPTION");
    return JSON.stringify(field ?? "space");
  }
  if (questionBlock.opcode.startsWith("operator_")) {
    return (
      generateOperatorBlockCode(target, questionBlock, spriteVar) ??
      JSON.stringify("")
    );
  }
  return JSON.stringify("");
}

function resolveKeyOption(
  target: ScratchTarget,
  block: ScratchBlock,
  spriteVar: string,
): string {
  const fieldValue = readFieldString(block.fields, "KEY_OPTION");
  if (fieldValue !== null) return JSON.stringify(fieldValue);

  const input = block.inputs["KEY_OPTION"];
  if (!Array.isArray(input)) return JSON.stringify("space");

  return resolveQuestionExpression(target, block, spriteVar, "KEY_OPTION") ||
    JSON.stringify("space");
}

/**
 * Generates runtime calls for supported sensing blocks.
 */
export function generateSensingBlockCode(
  target: ScratchTarget,
  block: ScratchBlock,
  spriteVar: string,
): string | null {
  switch (block.opcode) {
    case "sensing_askandwait":
      return `await myStage.askAndWait(String(${resolveQuestionExpression(target, block, spriteVar)}));`;
    case "sensing_answer":
      return "myStage.answer";
    case "sensing_mousex":
      return "(myStage.konvaStage.getPointerPosition()?.x ?? myStage.logicalWidth / 2) - myStage.logicalWidth / 2";
    case "sensing_mousey":
      return "myStage.logicalHeight / 2 - (myStage.konvaStage.getPointerPosition()?.y ?? myStage.logicalHeight / 2)";
    case "sensing_keypressed":
      return `myStage.isKeyPressed(${resolveKeyOption(target, block, spriteVar)})`;
    case "sensing_touchingobject": {
      const menuBlockId = readInputBlockId(block.inputs, "TOUCHINGOBJECTMENU");
      if (!menuBlockId) return "false";

      const menuBlock = target.blocks[menuBlockId];
      if (!menuBlock || menuBlock.opcode !== "sensing_touchingobjectmenu") {
        return "false";
      }

      const touchingObject = readFieldString(
        menuBlock.fields,
        "TOUCHINGOBJECTMENU",
      );
      return `${spriteVar}.isTouching(${JSON.stringify(touchingObject)})`;
    }
    case "sensing_touchingcolor":
      return `${spriteVar}.isTouchingColor(${resolveQuestionExpression(
        target,
        block,
        spriteVar,
        "COLOR",
      )})`;
    default:
      return null;
  }
}
