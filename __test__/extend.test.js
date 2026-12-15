let {
  runDSL,
  runJson,
  runJsonObj,
  toJson,
  toJsonObj,
  compileDSL,
  compileJson,
} = require("../dist/bundle.js");

const legacyDsl =
  '(s == "ios" && sv >= "13.0.0") || (s == "android" && sv >= "8.0.0" && sv <= "v12")';
const legacyJson =
  '[3,[2,[4,[1,"s"],"ios"],[9,[1,"sv"],"13.0.0"]],[2,[2,[4,[1,"s"],"android"],[9,[1,"sv"],"8.0.0"]],[7,[1,"sv"],"v12"]]]';

function agree(dsl, params) {
  const astResult = runDSL(dsl, params);
  expect(runJson(toJson(dsl), params)).toEqual(astResult);
  expect(runJsonObj(toJsonObj(dsl), params)).toEqual(astResult);
  return astResult;
}

test("published json opcodes stay stable", () => {
  expect(toJson(legacyDsl)).toBe(legacyJson);
});

test("legacy json still matches ios 13 and rejects android 12.0.1", () => {
  const command = JSON.parse(legacyJson);
  expect(runJsonObj(command, { s: "ios", sv: "13.0.0" })).toBe(true);
  expect(runJsonObj(command, { s: "android", sv: "12.0.1" })).toBe(false);
});

test("numeric strings keep lexicographic order", () => {
  expect(agree("s > t", { s: "10", t: "4" })).toBe(false);
  expect(agree("s > t", { s: 10, t: 4 })).toBe(true);
});

test("spaces inside strings are part of the value", () => {
  expect(agree('s == "a b"', { s: "a b" })).toBe(true);
});

test("partial versions compare as semver when either side is a version", () => {
  expect(agree('sv == "1.0"', { sv: "1.0.0" })).toBe(true);
  expect(agree('sv != "1.0"', { sv: "1.0.0" })).toBe(false);
});

test("strict equality does not coerce versions or numeric literals", () => {
  expect(agree('sv === "1.0"', { sv: "1.0.0" })).toBe(false);
  expect(agree("s === 4", { s: 4 })).toBe(false);
  expect(agree("s === 4", { s: "4" })).toBe(true);
  expect(agree('s !== "ios"', { s: "android" })).toBe(true);
});

test("json <= and == match the ast runner", () => {
  expect(agree("s <= 4", { s: 4 })).toBe(true);
  expect(agree("s <= 4", { s: 5 })).toBe(false);
  expect(agree("s == 4", { s: 4 })).toBe(true);
  expect(agree('s == "4"', { s: 4 })).toBe(true);
  expect(agree("s != 4", { s: "4" })).toBe(false);
});

test("logical operators return booleans from both runners", () => {
  expect(agree("name && ok", { name: "ios", ok: "yes" })).toBe(true);
  expect(agree("s || t", { s: "", t: "ios" })).toBe(true);
  expect(agree("s && t", { s: 0, t: 1 })).toBe(false);
});

test("a missing identifier is an error on the json runner", () => {
  expect(() => runJson(toJson('missing > "1.0.0"'), {})).toThrow(/missing/);
});

test("logical operators skip the unused side", () => {
  expect(agree('s == "android" && missing > "1"', { s: "ios" })).toBe(false);
  expect(agree('s == "ios" || missing > "1"', { s: "ios" })).toBe(true);
});

test("trailing tokens are a parse error", () => {
  expect(() => runDSL('s == "ios" junk', { s: "ios" })).toThrow(/解析错误/);
});

test("unknown json opcodes name the command", () => {
  expect(() => runJsonObj([99, 1, 2], {})).toThrow(/99/);
});

test("negation", () => {
  expect(agree('!(s == "ios")', { s: "android" })).toBe(true);
  expect(agree('!(s == "ios")', { s: "ios" })).toBe(false);
  expect(agree("!!flag", { flag: true })).toBe(true);
});

test("semver ranges", () => {
  expect(agree('sv satisfies "^13.0.0"', { sv: "13.2.1" })).toBe(true);
  expect(agree('sv satisfies "^13.0.0"', { sv: "12.9.0" })).toBe(false);
  expect(agree('sv satisfies "^12.0.0"', { sv: "v12" })).toBe(true);
  expect(agree('sv satisfies ">=1.2.3"', { sv: "1.2.3-beta.1" })).toBe(false);
  expect(agree('sv satisfies "^13.0.0"', { sv: 13.2 })).toBe(true);
  expect(
    agree('s == "ios" && sv satisfies "^13.0.0"', {
      s: "ios",
      sv: "13.1.0",
    })
  ).toBe(true);
  expect(
    agree('sv satisfies "^13.0.0 || ^8.0.0"', { sv: "8.1.0" })
  ).toBe(true);
});

test("boolean literals", () => {
  expect(agree("flag == true", { flag: true })).toBe(true);
  expect(agree("flag == false", { flag: true })).toBe(false);
  expect(agree("!flag", { flag: false })).toBe(true);
  expect(agree('s == "true"', { s: true })).toBe(false);
});

test("rules can span lines and tabs", () => {
  const dsl = '(s == "ios"\n\t&& sv >= "13.0.0")';
  expect(agree(dsl, { s: "ios", sv: "13.0.0" })).toBe(true);
  expect(agree(dsl, { s: "ios", sv: "12.0.0" })).toBe(false);
});

test("identifier may start with _ or $", () => {
  expect(agree("_v > 1", { _v: 2 })).toBe(true);
  expect(agree('$s == "a"', { $s: "a" })).toBe(true);
});

test("compile once and run with different params", () => {
  const run = compileDSL('s == "ios" && sv >= "13.0.0"');
  expect(run({ s: "ios", sv: "13.0.0" })).toBe(true);
  expect(run({ s: "ios", sv: "12.0.0" })).toBe(false);

  const runJsonCompiled = compileJson(toJson('sv satisfies "^8.0.0"'));
  expect(runJsonCompiled({ sv: "8.0.0" })).toBe(true);
  expect(runJsonCompiled({ sv: "7.9.0" })).toBe(false);
});

test("invalid rules fail when compiled", () => {
  expect(() => compileDSL("???")).toThrow(/解析错误/);
  expect(() => compileJson("{")).toThrow();
});
