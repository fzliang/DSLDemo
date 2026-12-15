import { Op, readParam } from "./common";
import { compare, isComparisonOp, satisfiesRange } from "./compare";

export function runCommand(command, params) {
  if (!Array.isArray(command)) {
    return command;
  }

  const [op, left, right] = command;

  if (op === Op.Identifier) {
    return readParam(params, left);
  }

  if (op === Op.ExclamationToken) {
    return !runCommand(left, params);
  }

  const leftValue = runCommand(left, params);

  // && 和 || 可以只算左值。结果与 AST 一样收成布尔。
  switch (op) {
    case Op.AmpersandAmpersandToken:
      return Boolean(leftValue && runCommand(right, params));
    case Op.BarBarToken:
      return Boolean(leftValue || runCommand(right, params));
    case Op.EqualsEqualsEqualsToken:
      return leftValue === runCommand(right, params);
    case Op.ExclamationEqualsEqualsToken:
      return leftValue !== runCommand(right, params);
    case Op.SatisfiesToken:
      return satisfiesRange(leftValue, runCommand(right, params));
    default:
      break;
  }

  if (!isComparisonOp(op)) {
    throw new Error("非法 op: " + JSON.stringify(command));
  }

  return compare(op, leftValue, runCommand(right, params));
}

export function compileJson(json) {
  const command = JSON.parse(json);
  return function (params) {
    return runCommand(command, params);
  };
}

export function runJson(json, params) {
  const command = JSON.parse(json);
  return runCommand(command, params);
}

export function runJsonObj(jsonObj, params) {
  return runCommand(jsonObj, params);
}
