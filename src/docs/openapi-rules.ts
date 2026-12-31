type Parameter = { $ref?: string; in?: string; name?: string };

type SecurityRequirement = Record<string, string[]>;

type Operation = {
  operationId?: string;
  parameters?: Parameter[];
  security?: SecurityRequirement[];
};

type PathItem = Partial<Record<(typeof METHODS)[number], Operation>> & {
  parameters?: Parameter[];
};

// The parts of an OpenAPI 3.0 document that the rules below read.
export type OpenApiDocument = {
  paths: Record<string, PathItem>;
  security?: SecurityRequirement[];
  components?: {
    parameters?: Record<string, Parameter>;
    securitySchemes?: Record<string, unknown>;
  };
};

const METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
] as const;

// Finds the value of a "$ref" to a place in the same document.
function resolvePointer(document: unknown, ref: string): unknown {
  if (!ref.startsWith("#/")) {
    return undefined;
  }
  let keys: string[];
  try {
    keys = decodeURIComponent(ref.slice(2)).split("/");
  } catch {
    return undefined;
  }
  let value = document;
  for (const key of keys) {
    const name = key.replaceAll("~1", "/").replaceAll("~0", "~");
    if (
      typeof value !== "object" ||
      value === null ||
      !Object.hasOwn(value, name)
    ) {
      return undefined;
    }
    value = (value as Record<string, unknown>)[name];
  }
  return value;
}

// Follows a chain of references. A circular chain has no parameter.
function resolveParameter(
  document: OpenApiDocument,
  parameter: Parameter,
): Parameter | undefined {
  const seen = new Set<string>();
  let current: Parameter | undefined = parameter;
  while (current?.$ref !== undefined) {
    if (seen.has(current.$ref)) {
      return undefined;
    }
    seen.add(current.$ref);
    current = resolvePointer(document, current.$ref) as Parameter | undefined;
  }
  return current;
}

// Checks rules between parts of the document, which the JSON Schema of OpenAPI
// cannot express. Expects a document that already matches that schema.
export function findRuleProblems(document: OpenApiDocument): string[] {
  const problems: string[] = [];
  const operationIds = new Map<string, string>();

  const pathParameterNames = (parameters: Parameter[] = []): string[] =>
    parameters
      .map((parameter) => resolveParameter(document, parameter))
      .flatMap((parameter) =>
        parameter?.in === "path" && parameter.name !== undefined
          ? [parameter.name]
          : [],
      );

  const checkSecurity = (
    place: string,
    security: SecurityRequirement[] = [],
  ): void => {
    for (const name of new Set(security.flatMap(Object.keys))) {
      if (!Object.hasOwn(document.components?.securitySchemes ?? {}, name)) {
        problems.push(
          `${place}: security scheme "${name}" is not declared in components.securitySchemes`,
        );
      }
    }
  };

  checkSecurity("/security", document.security);

  for (const [path, pathItem] of Object.entries(document.paths)) {
    // Other keys are "x-" extensions, which can have any value.
    if (!path.startsWith("/")) {
      continue;
    }
    const inPath = new Set(
      [...path.matchAll(/\{([^{}]+)\}/g)].map(([, name]) => name),
    );
    for (const method of METHODS) {
      const operation = pathItem[method];
      if (operation === undefined) {
        continue;
      }
      const place = `${method.toUpperCase()} ${path}`;

      const { operationId } = operation;
      if (operationId !== undefined) {
        const first = operationIds.get(operationId);
        if (first === undefined) {
          operationIds.set(operationId, place);
        } else {
          problems.push(
            `${place}: operationId "${operationId}" is already used by ${first}`,
          );
        }
      }

      const declared = new Set([
        ...pathParameterNames(pathItem.parameters),
        ...pathParameterNames(operation.parameters),
      ]);
      for (const name of inPath) {
        if (name !== undefined && !declared.has(name)) {
          problems.push(`${place}: path parameter "${name}" is not declared`);
        }
      }
      for (const name of declared) {
        if (!inPath.has(name)) {
          problems.push(
            `${place}: declared path parameter "${name}" is not in the path`,
          );
        }
      }

      checkSecurity(place, operation.security);
    }
  }
  return problems;
}
