const nodeEnvironments = ["development", "test", "production"] as const;
const logLevels = ["debug", "info", "warn", "error"] as const;

export type NodeEnvironment = (typeof nodeEnvironments)[number];
export type LogLevel = (typeof logLevels)[number];

export interface RuntimeConfig {
  readonly nodeEnvironment: NodeEnvironment;
  readonly logLevel: LogLevel;
}

export class RuntimeConfigError extends Error {
  readonly variable: "NODE_ENV" | "LOG_LEVEL";

  constructor(variable: "NODE_ENV" | "LOG_LEVEL") {
    super(`Invalid runtime configuration for ${variable}.`);
    this.name = "RuntimeConfigError";
    this.variable = variable;
  }
}

function readEnum<T extends string>(
  variable: "NODE_ENV" | "LOG_LEVEL",
  value: string | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  if (value === undefined) {
    return fallback;
  }

  for (const candidate of allowed) {
    if (value === candidate) {
      return candidate;
    }
  }

  throw new RuntimeConfigError(variable);
}

/** Validate non-secret runtime settings without reading or mutating global state. */
export function readRuntimeConfig(
  environment: Readonly<Record<string, string | undefined>>,
): RuntimeConfig {
  return Object.freeze({
    nodeEnvironment: readEnum(
      "NODE_ENV",
      environment["NODE_ENV"],
      nodeEnvironments,
      "development",
    ),
    logLevel: readEnum(
      "LOG_LEVEL",
      environment["LOG_LEVEL"],
      logLevels,
      "info",
    ),
  });
}
