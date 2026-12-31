import { describe, expect, it } from "vitest";
import { findRuleProblems, type OpenApiDocument } from "./openapi-rules.ts";

const id = { name: "id", in: "path" };

describe("findRuleProblems", () => {
  it("accepts a document that follows the rules", () => {
    const problems = findRuleProblems({
      paths: {
        "/items": { get: { operationId: "list", security: [{ session: [] }] } },
        "/items/{id}": {
          parameters: [id],
          get: { operationId: "getById" },
        },
        "/users/{id}": {
          get: { parameters: [{ $ref: "#/components/parameters/Id" }] },
        },
      },
      components: { parameters: { Id: id }, securitySchemes: { session: {} } },
    });

    expect(problems).toEqual([]);
  });

  it("follows a reference to another reference", () => {
    const problems = findRuleProblems({
      paths: {
        "/items/{id}": {
          get: { parameters: [{ $ref: "#/components/parameters/A" }] },
        },
      },
      components: {
        parameters: { A: { $ref: "#/components/parameters/B" }, B: id },
      },
    });

    expect(problems).toEqual([]);
  });

  it.each([
    ["A.B", "#/components/parameters/A%2EB"],
    ["A/B~C", "#/components/parameters/A~1B~0C"],
  ])("finds the parameter %s by an escaped reference", (name, $ref) => {
    const problems = findRuleProblems({
      paths: { "/items/{id}": { get: { parameters: [{ $ref }] } } },
      components: { parameters: { [name]: id } },
    });

    expect(problems).toEqual([]);
  });

  it("reports a parameter behind a circular reference", () => {
    const problems = findRuleProblems({
      paths: {
        "/items/{id}": {
          get: { parameters: [{ $ref: "#/components/parameters/A" }] },
        },
      },
      components: {
        parameters: {
          A: { $ref: "#/components/parameters/B" },
          B: { $ref: "#/components/parameters/A" },
        },
      },
    });

    expect(problems).toEqual([
      'GET /items/{id}: path parameter "id" is not declared',
    ]);
  });

  it.each([null, { get: { operationId: "same" } }])(
    "ignores an extension in paths: %j",
    (extension) => {
      const paths = JSON.parse(
        JSON.stringify({
          "x-note": extension,
          "/a": { get: { operationId: "same" } },
        }),
      ) as OpenApiDocument["paths"];

      expect(findRuleProblems({ paths })).toEqual([]);
    },
  );

  it("reports a repeated operationId", () => {
    const problems = findRuleProblems({
      paths: {
        "/a": { get: { operationId: "same" } },
        "/b": { post: { operationId: "same" } },
      },
    });

    expect(problems).toEqual([
      'POST /b: operationId "same" is already used by GET /a',
    ]);
  });

  it("reports path parameters that do not match the path", () => {
    const problems = findRuleProblems({
      paths: { "/items/{idx}": { parameters: [id], get: {} } },
    });

    expect(problems).toEqual([
      'GET /items/{idx}: path parameter "idx" is not declared',
      'GET /items/{idx}: declared path parameter "id" is not in the path',
    ]);
  });

  it("reports security schemes that are not declared", () => {
    const problems = findRuleProblems({
      security: [{ global: [] }],
      paths: { "/a": { get: { security: [{ nope: [] }] } } },
    });

    expect(problems).toEqual([
      '/security: security scheme "global" is not declared in components.securitySchemes',
      'GET /a: security scheme "nope" is not declared in components.securitySchemes',
    ]);
  });
});
