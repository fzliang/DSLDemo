import { SyntaxKind } from "./scanner";
import { Op } from "./common";

import valid from "semver/functions/valid";
import coerce from "semver/functions/coerce";

import gt from "semver/functions/gt";
import lt from "semver/functions/lt";
import eq from "semver/functions/eq";
import neq from "semver/functions/neq";
import gte from "semver/functions/gte";
import lte from "semver/functions/lte";
import satisfies from "semver/functions/satisfies";

function opcode(operator) {
  switch (operator) {
    case SyntaxKind.GreaterThanToken:
    case Op.GreaterThanToken:
      return ">";
    case SyntaxKind.GreaterThanEqualsToken:
    case Op.GreaterThanEqualsToken:
      return ">=";
    case SyntaxKind.LessThanToken:
    case Op.LessThanToken:
      return "<";
    case SyntaxKind.LessThanEqualsToken:
    case Op.LessThanEqualsToken:
      return "<=";
    case SyntaxKind.EqualsEqualsToken:
    case Op.EqualsEqualsToken:
      return "==";
    case SyntaxKind.ExclamationEqualsToken:
    case Op.ExclamationEqualsToken:
      return "!=";
    default:
      return "";
  }
}

export function isComparisonOp(operator) {
  return opcode(operator) !== "";
}

function primitive(op, left, right) {
  switch (op) {
    case ">":
      return left > right;
    case ">=":
      return left >= right;
    case "<":
      return left < right;
    case "<=":
      return left <= right;
    case "==":
      return left == right;
    case "!=":
      return left != right;
    default:
      throw new Error("runBinaryExpression runtime error: unknown operator");
  }
}

function semverCompare(op, left, right) {
  switch (op) {
    case ">":
      return gt(left, right);
    case ">=":
      return gte(left, right);
    case "<":
      return lt(left, right);
    case "<=":
      return lte(left, right);
    case "==":
      return eq(left, right);
    case "!=":
      return neq(left, right);
    default:
      throw new Error("runBinaryExpression runtime error: unknown operator");
  }
}

export function compare(operator, leftValue, rightValue) {
  const op = opcode(operator);
  if (!op) {
    throw new Error("runBinaryExpression runtime error: unknown operator");
  }

  // 两边都是数字时一定走普通比较。valid(number) 恒为 null，跳过 semver。
  if (typeof leftValue === "number" && typeof rightValue === "number") {
    return primitive(op, leftValue, rightValue);
  }

  let leftVersionStr = valid(leftValue);
  let rightVersionStr = valid(rightValue);

  if (leftVersionStr || rightVersionStr) {
    // 有一边是版本字符串时，两边都强制转换为版本对象
    return semverCompare(op, coerce(leftValue), coerce(rightValue));
  }

  return primitive(op, leftValue, rightValue);
}

export function satisfiesRange(version, range) {
  let versionToTest = version;
  if (!valid(version)) {
    const coerced = coerce(version);
    if (!coerced) {
      return false;
    }
    versionToTest = coerced;
  }
  return satisfies(versionToTest, range == null ? "" : String(range));
}
