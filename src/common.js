const isDev = false;

// 数值是下发 JSON 的操作码。已有编号不能改，新操作码只能往后加。
export const Op = {
  // 变量
  Identifier: isDev ? "Ident" : 0x1,
  // &&
  AmpersandAmpersandToken: isDev ? "&&" : 0x2,
  // ||
  BarBarToken: isDev ? "||" : 0x3,
  // ==
  EqualsEqualsToken: isDev ? "==" : 0x4,
  // !=
  ExclamationEqualsToken: isDev ? "!=" : 0x5,
  // <
  LessThanToken: isDev ? "<" : 0x6,
  // <=
  LessThanEqualsToken: isDev ? "<=" : 0x7,
  // >
  GreaterThanToken: isDev ? ">" : 0x8,
  // >=
  GreaterThanEqualsToken: isDev ? ">=" : 0x9,
  // !
  ExclamationToken: isDev ? "!" : 0xa,
  // ===
  EqualsEqualsEqualsToken: isDev ? "===" : 0xb,
  // !==
  ExclamationEqualsEqualsToken: isDev ? "!==" : 0xc,
  // satisfies
  SatisfiesToken: isDev ? "satisfies" : 0xd,
};

export function readParam(params, name) {
  const value = params[name];
  if (value === undefined) {
    throw new Error(`runAST runtime error no identifier: ${name} value`);
  }
  return value;
}
