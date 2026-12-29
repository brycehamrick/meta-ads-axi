import { parseArgs } from "node:util";
import { AxiError } from "axi-sdk-js";
function buildOptions(flags) {
    const options = {};
    for (const [name, def] of Object.entries(flags)) {
        if (def.short && name.length === 1) {
            throw new Error(`internal: long flag ${name} must not be single-char`);
        }
        if (def.short) {
            if (flags[def.short]) {
                throw new Error(`internal: short flag -${def.short} collides with --${def.short}`);
            }
            const short = { type: def.type };
            if (def.multiple)
                short.multiple = true;
            options[def.short] = short;
        }
        const option = { type: def.type };
        if (def.multiple)
            option.multiple = true;
        options[name] = option;
    }
    return options;
}
export function parseFlags(argv, commandPath, flags) {
    try {
        const parsed = parseArgs({
            args: argv,
            options: buildOptions(flags),
            strict: true,
            allowPositionals: true,
        });
        const values = {};
        for (const [key, value] of Object.entries(parsed.values)) {
            values[key] = value;
        }
        return { values, positionals: parsed.positionals };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes("Unknown option") ||
            codeOf(error) === "ERR_PARSE_ARGS_UNKNOWN_OPTION" ||
            codeOf(error) === "ERR_PARSE_ARGS_INVALID_OPTION_VALUE") {
            const valid = Object.entries(flags)
                .map(([name, def]) => (def.type === "boolean" ? `--${name}` : `--${name} <${name}>`))
                .sort()
                .join(", ");
            throw new AxiError(`${commandPath}: ${message}`, "VALIDATION_ERROR", [`Valid flags for ${commandPath}: ${valid || "(none)"}`]);
        }
        throw new AxiError(`${commandPath}: ${message}`, "VALIDATION_ERROR");
    }
}
function codeOf(error) {
    if (error && typeof error === "object" && "code" in error) {
        const code = error.code;
        return typeof code === "string" ? code : undefined;
    }
    return undefined;
}
export function optionalString(values, name, commandPath) {
    const value = values[name];
    if (value === undefined)
        return undefined;
    if (typeof value !== "string" || value.trim().length === 0) {
        throw new AxiError(`--${name} requires a non-empty value`, "VALIDATION_ERROR", [
            `Run \`${commandPath} --help\` for usage`,
        ]);
    }
    return value.trim();
}
export function requiredString(values, name, commandPath) {
    const value = optionalString(values, name, commandPath);
    if (value === undefined) {
        throw new AxiError(`--${name} is required`, "VALIDATION_ERROR", [
            `Run \`${commandPath} --help\` for usage`,
        ]);
    }
    return value;
}
export function optionalStringArray(values, name) {
    const value = values[name];
    if (value === undefined)
        return [];
    if (Array.isArray(value)) {
        return value.map((v) => v.trim()).filter((v) => v.length > 0);
    }
    if (typeof value === "string" && value.trim().length > 0) {
        return [value.trim()];
    }
    return [];
}
export function optionalInt(values, name, opts) {
    const value = values[name];
    if (value === undefined)
        return undefined;
    if (typeof value !== "string" || !/^\d+$/.test(value.trim())) {
        throw new AxiError(`--${name} requires an integer, got: ${value}`, "VALIDATION_ERROR");
    }
    const n = Number(value.trim());
    if (n < opts.min || n > opts.max) {
        throw new AxiError(`--${name} must be between ${opts.min} and ${opts.max}, got: ${n}`, "VALIDATION_ERROR");
    }
    return n;
}
export function requiredInt(values, name, commandPath, opts) {
    const n = optionalInt(values, name, opts);
    if (n === undefined) {
        throw new AxiError(`--${name} is required`, "VALIDATION_ERROR", [
            `Run \`${commandPath} --help\` for usage`,
        ]);
    }
    return n;
}
export function oneOf(values, name, allowed) {
    const value = values[name];
    if (value === undefined)
        return undefined;
    if (typeof value !== "string" || !allowed.includes(value)) {
        throw new AxiError(`--${name} must be one of: ${allowed.join(", ")} (got: ${value})`, "VALIDATION_ERROR");
    }
    return value;
}
export function requiredOneOf(values, name, allowed, commandPath) {
    const v = oneOf(values, name, allowed);
    if (v === undefined) {
        throw new AxiError(`--${name} is required (one of: ${allowed.join(", ")})`, "VALIDATION_ERROR", [
            `Run \`${commandPath} --help\` for usage`,
        ]);
    }
    return v;
}
export function requirePositional(positionals, index, label, commandPath) {
    const value = positionals[index];
    if (value === undefined || value.trim().length === 0) {
        throw new AxiError(`${commandPath}: missing <${label}>`, "VALIDATION_ERROR", [
            `Run \`${commandPath} --help\` for usage`,
        ]);
    }
    return value.trim();
}
export function forbidExtraPositionals(positionals, expected, commandPath) {
    if (positionals.length > expected) {
        throw new AxiError(`${commandPath}: unexpected argument${positionals.length - expected > 1 ? "s" : ""}: ${positionals.slice(expected).join(" ")}`, "VALIDATION_ERROR", [`Run \`${commandPath} --help\` for usage`]);
    }
}
/** Reject mutually exclusive positive/negative boolean flags set together. */
export function forbidBothBooleans(values, positive, negative) {
    if (values[positive] === true && values[negative] === true) {
        throw new AxiError(`--${positive} and --${negative} are mutually exclusive`, "VALIDATION_ERROR");
    }
}
/** Gate mutations behind an explicit --confirm (single invocation, no memory). */
export function requireConfirm(values, commandPath, preview) {
    if (values["confirm"] !== true) {
        throw new AxiError(`${commandPath} requires --confirm to proceed`, "VALIDATION_ERROR", [`Would ${preview}`, `Rerun with --confirm to apply`]);
    }
}
/** Validate a CSV of enum values (e.g. --special-ad-categories or --study-types). */
export function optionalEnumCsv(values, name, allowed) {
    const raw = values[name];
    if (raw === undefined)
        return [];
    const items = (Array.isArray(raw) ? raw : [String(raw)])
        .flatMap((entry) => entry.split(","))
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
    for (const item of items) {
        if (!allowed.includes(item)) {
            throw new AxiError(`--${name} contains invalid value "${item}". Allowed: ${allowed.join(", ")}`, "VALIDATION_ERROR");
        }
    }
    return items;
}
