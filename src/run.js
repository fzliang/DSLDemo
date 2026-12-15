import { SyntaxKind } from "./scanner";
import { createParser } from "./parser";
import { readParam } from "./common";
import { compare, satisfiesRange } from "./compare";

function runBinaryExpression(ast, params) {
  const operator = ast.operator;

  if (!(ast.left && ast.right)) {
    throw new Error(`runBinaryExpression 错误: ${JSON.stringify(ast)}`);
  }

  const leftValue = runAST(ast.left, params);

  // && / || 右值惰性计算。=== / !== 不做 semver 转换。
  switch (operator) {
    case SyntaxKind.AmpersandAmpersandToken:
      return Boolean(leftValue && runAST(ast.right, params));
    case SyntaxKind.BarBarToken:
      return Boolean(leftValue || runAST(ast.right, params));
    case SyntaxKind.EqualsEqualsEqualsToken:
      return leftValue === runAST(ast.right, params);
    case SyntaxKind.ExclamationEqualsEqualsToken:
      return leftValue !== runAST(ast.right, params);
    case SyntaxKind.SatisfiesToken:
      return satisfiesRange(leftValue, runAST(ast.right, params));
    default:
      return compare(operator, leftValue, runAST(ast.right, params));
  }
}

export function runAST(ast, params) {
  switch (ast.kind) {
    case SyntaxKind.StringLiteral:
    case SyntaxKind.NumericLiteral:
      return ast.text;
    case SyntaxKind.BooleanLiteral:
      return ast.value;
    case SyntaxKind.Identifier:
      return readParam(params, ast.text);
    case SyntaxKind.BinaryExpression:
      return runBinaryExpression(ast, params);
    case SyntaxKind.PrefixUnaryExpression:
      if (ast.operator !== SyntaxKind.ExclamationToken) {
        throw new Error(`runAST runtime error no kind: ${ast.kind}`);
      }
      return !runAST(ast.operand, params);
    case SyntaxKind.ParenExpression:
      return runAST(ast.expression, params);
    default:
      throw new Error(`runAST runtime error no kind: ${ast.kind}`);
  }
}

export function compileDSL(dsl) {
  const ast = createParser(dsl).parse();
  return function (params) {
    return runAST(ast, params);
  };
}

export function runDSL(dsl, injectParams) {
  return runAST(createParser(dsl).parse(), injectParams);
}
