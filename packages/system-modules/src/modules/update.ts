import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { valueToCode } from "../utils/valueToCode";

type DeclarationKind = "valueDecl" | "functionDecl" | "classDecl";
type UpdateValue = unknown;

interface DeclarationMatch {
    kind: DeclarationKind;
    start: number;
    end: number;
    exported: boolean;
    prefixEnd?: number;
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMatchingBlockEnd(source: string, openIndex: number): number {
    let depth = 0;
    let stringChar: string | null = null;

    for (let index = openIndex; index < source.length; index += 1) {
        const char = source[index];
        const nextChar = source[index + 1];

        if (stringChar) {
            if (char === "\\") {
                index += 1;
                continue;
            }

            if (char === stringChar) {
                stringChar = null;
            }
            continue;
        }

        if (char === "/" && nextChar === "/") {
            index += 2;
            while (index < source.length && source[index] !== "\n") {
                index += 1;
            }
            continue;
        }

        if (char === "/" && nextChar === "*") {
            index += 2;
            while (index < source.length && !(source[index] === "*" && source[index + 1] === "/")) {
                index += 1;
            }
            index += 1;
            continue;
        }

        if (char === '"' || char === "'" || char === "`") {
            stringChar = char;
            continue;
        }

        if (char === "{") {
            depth += 1;
        } else if (char === "}") {
            depth -= 1;
            if (depth === 0) {
                return index;
            }
        }
    }

    return source.length - 1;
}

function findInitializerEnd(source: string, startIndex: number): number {
    let braceDepth = 0;
    let bracketDepth = 0;
    let parenDepth = 0;
    let stringChar: string | null = null;

    for (let index = startIndex; index < source.length; index += 1) {
        const char = source[index];
        const nextChar = source[index + 1];

        if (stringChar) {
            if (char === "\\") {
                index += 1;
                continue;
            }

            if (char === stringChar) {
                stringChar = null;
            }
            continue;
        }

        if (char === "/" && nextChar === "/") {
            index += 2;
            while (index < source.length && source[index] !== "\n") {
                index += 1;
            }
            continue;
        }

        if (char === "/" && nextChar === "*") {
            index += 2;
            while (index < source.length && !(source[index] === "*" && source[index + 1] === "/")) {
                index += 1;
            }
            index += 1;
            continue;
        }

        if (char === '"' || char === "'" || char === "`") {
            stringChar = char;
            continue;
        }

        if (char === "{") {
            braceDepth += 1;
        } else if (char === "}") {
            braceDepth = Math.max(0, braceDepth - 1);
        } else if (char === "[") {
            bracketDepth += 1;
        } else if (char === "]") {
            bracketDepth = Math.max(0, bracketDepth - 1);
        } else if (char === "(") {
            parenDepth += 1;
        } else if (char === ")") {
            parenDepth = Math.max(0, parenDepth - 1);
        } else if (char === ";" && braceDepth === 0 && bracketDepth === 0 && parenDepth === 0) {
            return index;
        }
    }

    return source.length;
}

function looksLikeDeclarationSnippet(source: string): boolean {
    const trimmed = source.trim();
    return /^(?:export\s+)?(?:async\s+function\b|function\b|class\b|(?:const|let|var)\b)/.test(trimmed);
}

function toInitializerSource(code: UpdateValue): string {
    if (typeof code === "function") {
        return code.toString().trim();
    }

    if (typeof code === "string") {
        const trimmed = code.trim();
        if (
            looksLikeDeclarationSnippet(trimmed) ||
            /=>/.test(trimmed) ||
            /^(?:\{|\[|\(|"|'|`|\d|-\d|true\b|false\b|null\b|undefined\b|new\b|await\b)/.test(trimmed)
        ) {
            return trimmed;
        }

        return valueToCode(code, 0);
    }

    return valueToCode(code, 0);
}

function shouldUseDeclarationSource(code: UpdateValue): code is string | Function {
    return typeof code === "function" || (typeof code === "string" && looksLikeDeclarationSnippet(code));
}

function normalizeFunctionDeclaration(name: string, code: string): string {
    const trimmed = code.trim().replace(/^export\s+/, "");

    if (/^async\s+function\s+[A-Za-z_$][\w$]*/.test(trimmed)) {
        return trimmed.replace(/^async\s+function\s+[A-Za-z_$][\w$]*/, `async function ${name}`);
    }

    if (/^async\s+function\s*\(/.test(trimmed)) {
        return trimmed.replace(/^async\s+function\s*\(/, `async function ${name}(`);
    }

    if (/^function\s+[A-Za-z_$][\w$]*/.test(trimmed)) {
        return trimmed.replace(/^function\s+[A-Za-z_$][\w$]*/, `function ${name}`);
    }

    if (/^function\s*\(/.test(trimmed)) {
        return trimmed.replace(/^function\s*\(/, `function ${name}(`);
    }

    return `function ${name}() {\n${trimmed}\n}`;
}

function normalizeClassDeclaration(name: string, code: string): string {
    const trimmed = code.trim().replace(/^export\s+/, "");

    if (/^class\s+[A-Za-z_$][\w$]*/.test(trimmed)) {
        return trimmed.replace(/^class\s+[A-Za-z_$][\w$]*/, `class ${name}`);
    }

    if (/^class(?:\s+extends\b|\s*\{)/.test(trimmed)) {
        return trimmed.replace(/^class/, `class ${name}`);
    }

    return `class ${name} ${trimmed}`;
}

function findDeclaration(source: string, name: string): DeclarationMatch | null {
    const escaped = escapeRegExp(name);
    const matches: DeclarationMatch[] = [];

    const valueRegex = new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${escaped}(?:\\s*:\\s*[^=;]+)?\\s*=`, "m");
    const valueMatch = valueRegex.exec(source);
    if (valueMatch && valueMatch.index !== undefined) {
        const equalsIndex = source.indexOf("=", valueMatch.index);
        if (equalsIndex !== -1) {
            const initializerEnd = findInitializerEnd(source, equalsIndex + 1);
            const end = initializerEnd < source.length && source[initializerEnd] === ";"
                ? initializerEnd + 1
                : initializerEnd;
            matches.push({
                kind: "valueDecl",
                start: valueMatch.index,
                end,
                exported: /^\s*export\b/.test(valueMatch[0]),
                prefixEnd: equalsIndex + 1,
            });
        }
    }

    const functionRegex = new RegExp(`(?:export\\s+)?(?:async\\s+)?function\\s+${escaped}\\s*\\(`, "m");
    const functionMatch = functionRegex.exec(source);
    if (functionMatch && functionMatch.index !== undefined) {
        const braceOpen = source.indexOf("{", functionMatch.index);
        if (braceOpen !== -1) {
            const braceClose = findMatchingBlockEnd(source, braceOpen);
            const end = braceClose + 1 < source.length && source[braceClose + 1] === ";"
                ? braceClose + 2
                : braceClose + 1;
            matches.push({
                kind: "functionDecl",
                start: functionMatch.index,
                end,
                exported: /^\s*export\b/.test(functionMatch[0]),
            });
        }
    }

    const classRegex = new RegExp(`(?:export\\s+)?class\\s+${escaped}(?=\\s|\\{)`, "m");
    const classMatch = classRegex.exec(source);
    if (classMatch && classMatch.index !== undefined) {
        const braceOpen = source.indexOf("{", classMatch.index);
        if (braceOpen !== -1) {
            const braceClose = findMatchingBlockEnd(source, braceOpen);
            const end = braceClose + 1 < source.length && source[braceClose + 1] === ";"
                ? braceClose + 2
                : braceClose + 1;
            matches.push({
                kind: "classDecl",
                start: classMatch.index,
                end,
                exported: /^\s*export\b/.test(classMatch[0]),
            });
        }
    }

    if (matches.length === 0) {
        return null;
    }

    matches.sort((left, right) => left.start - right.start);
    return matches[0];
}

function createStructuredReplacement(kind: Extract<DeclarationKind, "functionDecl" | "classDecl">, name: string, code: UpdateValue): string {
    if (!shouldUseDeclarationSource(code)) {
        return `const ${name} = ${toInitializerSource(code)};`;
    }

    const source = code.toString();
    return kind === "functionDecl"
        ? normalizeFunctionDeclaration(name, source)
        : normalizeClassDeclaration(name, source);
}

function createDeclarationSnippet(name: string, code: UpdateValue): string {
    if (typeof code === "function") {
        const fnSource = code.toString().trim();
        if (/^(?:async\s+)?function\b/.test(fnSource)) {
            return `export ${normalizeFunctionDeclaration(name, fnSource)}`;
        }

        if (/^class\b/.test(fnSource)) {
            return `export ${normalizeClassDeclaration(name, fnSource)}`;
        }

        return `export const ${name} = ${fnSource};`;
    }

    if (typeof code === "string") {
        const trimmed = code.trim();
        if (looksLikeDeclarationSnippet(trimmed)) {
            return trimmed;
        }
    }

    return `export const ${name} = ${toInitializerSource(code)};`;
}

export function update(dbName: string, fnName: string, code: UpdateValue) {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR); // โฟลเดอร์ที่อนุญาต
    const dbPath = path.join(baseDir, `${dbName}.ts`);

    if (!fs.existsSync(dbPath)) {
        try {
            fs.writeFileSync(dbPath, "", "utf8");
        } catch {
            return `Failed to create dbPath file: ${dbPath}`;
        }
    }

    let src = fs.readFileSync(dbPath, "utf8");

    const originalSrc = src;

    const declaration = findDeclaration(src, fnName);

    if (declaration) {
        if (declaration.kind === "valueDecl" && declaration.prefixEnd !== undefined) {
            const initializer = toInitializerSource(code);
            src =
                src.slice(0, declaration.start) +
                src.slice(declaration.start, declaration.prefixEnd) +
                ` ${initializer};` +
                src.slice(declaration.end);
        } else if (declaration.kind === "functionDecl") {
            const replacement = createStructuredReplacement("functionDecl", fnName, code);

            src =
                src.slice(0, declaration.start) +
                `${declaration.exported ? "export " : ""}${replacement.replace(/^export\s+/, "")}` +
                src.slice(declaration.end);
        } else {
            const replacement = createStructuredReplacement("classDecl", fnName, code);

            src =
                src.slice(0, declaration.start) +
                `${declaration.exported ? "export " : ""}${replacement.replace(/^export\s+/, "")}` +
                src.slice(declaration.end);
        }
    } else {
        const snippet = createDeclarationSnippet(fnName, code);
        const separator = src.trim().length > 0 ? "\n\n" : "";
        src = `${src.trimEnd()}${separator}${snippet}\n`;
    }

    fs.writeFileSync(dbPath, src, "utf8");

    if (src === originalSrc) {
        return `Saved ${fnName} to database ${dbName}.`;
    } else {
        return `Updated ${dbName} with ${fnName}.`;
    }
}
