let {
  createParser,
  runAST,
  toJson,
  toJsonObj,
  runJson,
  runJsonObj,
  compileDSL,
} = require("./dist/bundle.js");

const dsl =
  '(s == "ios" && sv >= "13.0.0") || (s == "android" && sv >= "8.0.0" && sv <= "v12")';
console.log(dsl);

const ast = createParser(dsl).parse();
console.log(runAST(ast, { s: "ios", sv: "13.0.1" }));

const json = toJson(dsl);
console.log(runJson(json, { s: "ios", sv: "13.0.1" }));

const jsonObj = toJsonObj(dsl);
console.log(runJsonObj(jsonObj, { s: "android", sv: "9.0.0" }));

const run = compileDSL(
  '(s == "ios" && sv satisfies "^13.0.0") || !(s == "web")'
);
console.log(run({ s: "ios", sv: "13.2.0" }));
console.log(run({ s: "web", sv: "1.0.0" }));
