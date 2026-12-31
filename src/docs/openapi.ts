import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Validator } from "@seriousme/openapi-schema-validator";
import { parse } from "yaml";
import { findRuleProblems, type OpenApiDocument } from "./openapi-rules.ts";

const OPENAPI_PATH = fileURLToPath(
  new URL("../../docs/openapi.yaml", import.meta.url),
);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function assertValidOpenApi(text: string): Promise<void> {
  // The validator hides the YAML error position, so parse the text here.
  const document: unknown = parse(text);
  if (!isObject(document)) {
    throw new Error("The file has no OpenAPI document");
  }
  // The validator does not check the content of schemas in OpenAPI 3.1.
  if (!String(document["openapi"]).startsWith("3.0.")) {
    throw new Error('/openapi: must be a "3.0.x" version');
  }
  const { valid, errors } = await new Validator().validate(document);
  if (!valid) {
    throw new Error(
      Array.isArray(errors)
        ? errors
            .map(
              ({ instancePath, message }) =>
                `${instancePath || "/"}: ${message}`,
            )
            .join("\n  ")
        : errors,
    );
  }
  const problems = findRuleProblems(document as OpenApiDocument);
  if (problems.length > 0) {
    throw new Error(problems.join("\n  "));
  }
}

async function loadOpenApi(): Promise<string> {
  try {
    const text = await readFile(OPENAPI_PATH, "utf8");
    await assertValidOpenApi(text);
    return text;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Invalid OpenAPI file ${OPENAPI_PATH}:\n  ${reason}`);
    process.exit(1);
  }
}

export const openApiYaml = await loadOpenApi();
