import path from "node:path";
import fs from "node:fs";
import * as os from "os";
import { valueToCode } from "../utils/valueToCode";

export function update(dbName: string, fnName: string, code: string | Function) {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR); // โฟลเดอร์ที่อนุญาต
    const dbPath = path.join(baseDir, `${dbName}.ts`);

    let src;

    if (!fs.existsSync(dbPath)) {
        // If dbPath doesn't exist, create an empty module file so we can insert into it.
        try {
            fs.writeFileSync(dbPath, "", "utf8");
            // console.log("Created new database file:", dbPath);
            return `Created new database file: ${dbPath}`;
        } catch (e) {
            // console.error("Failed to create dbPath file:", dbPath, e && e.message ? e.message : e);
            return `Failed to create dbPath file: ${dbPath}`;
        }
    }

    src = fs.readFileSync(dbPath, "utf8");

    const originalSrc = src;

    const escaped = fnName.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
    const startRe = new RegExp(
        `function\\s+${escaped}\\s*\\(|\\bclass\\s+${escaped}\\b|\\b(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:function\\b|class\\b|\\(|\\{|\\[)`,
        "m"
    );
    const startMatch = src.match(startRe);

    // determine declKind in the current file (if present)
    let declKind = null;

    if (startMatch) {
        let startIdx: any = startMatch.index;
        const snippet = src.slice(startIdx, startIdx + 80);
        if (/^function\b/.test(snippet)) declKind = "functionDecl";
        else if (/^class\b/.test(snippet)) declKind = "classDecl";
        else if (/^\b(?:const|let|var)\b/.test(snippet)) declKind = "varAssign";
    }

    // build replacement code for this value
    let newCode;
    if (typeof code === "function") {
        const fnStr = code.toString();
        // prefer const assignment for anonymous functions/classes or arrow functions
        if (declKind === "functionDecl") {
            if (/^function\s+\w+/.test(fnStr)) newCode = fnStr;
            else
                newCode = `function ${fnName}${fnStr.replace(
                    /^function\s*\(/,
                    "("
                )}`;
        } else if (declKind === "classDecl") {
            if (/^class\s+\w+/.test(fnStr)) newCode = fnStr;
            else if (/^class\s*\{/.test(fnStr))
                newCode = fnStr.replace(/^class\s*\{/, `class ${fnName} {`);
            else newCode = `const ${fnName} = ${fnStr};`;
        } else {
            newCode = `const ${fnName} = ${fnStr};`;
        }
    } else {
        newCode = `const ${fnName} = ${valueToCode(code, 0)};`;
    }

    // replacement: if found startMatch, find block and replace between startIdx and endIdx
    if (startMatch) {
        const startIdx = startMatch.index;
        // find first '{' or '[' after startIdx
        const idxCurly = src.indexOf("{", startIdx);
        const idxBracket = src.indexOf("[", startIdx);
        let braceOpen = -1;
        if (idxCurly === -1) braceOpen = idxBracket;
        else if (idxBracket === -1) braceOpen = idxCurly;
        else braceOpen = Math.min(idxCurly, idxBracket);

        if (braceOpen === -1) {
            // no block — fallback: replace export or append
            const exportRe = new RegExp(
                `export\\s+const\\s+${escaped}\\s*:\\s*any\\s*=\\s*${escaped}\\s*;?`,
                "m"
            );
            if (exportRe.test(src)) {
                src = src.replace(
                    exportRe,
                    `${newCode}\n\nexport const ${fnName}: any = ${fnName};`
                );
            } else {
                src =
                    src + `\n\n${newCode}\n\nexport const ${fnName}: any = ${fnName};`;
            }
        } else {
            const openingChar = src[braceOpen];
            const closingChar = openingChar === "[" ? "]" : "}";
            let i = braceOpen + 1;
            let depth = 1;
            const len = src.length;
            while (i < len && depth > 0) {
                const ch = src[i];
                if (ch === openingChar) depth++;
                else if (ch === closingChar) depth--;
                i++;
            }
            let braceClose = i;
            let endIdx = braceClose;
            if (src.slice(braceClose, braceClose + 1) === ";")
                endIdx = braceClose + 1;

            const before = src.slice(0, startIdx);
            const after = src.slice(endIdx);
            src = before + newCode + after;
        }
    } else {
        // not found — try to insert before existing export or append
        const exportRe = new RegExp(
            `export\\s+const\\s+${escaped}\\s*:\\s*any\\s*=\\s*${escaped}\\s*;?`,
            "m"
        );
        if (exportRe.test(src)) {
            src = src.replace(
                exportRe,
                `${newCode}\n\nexport const ${fnName}: any = ${fnName};`
            );
        } else {
            src =
                src + `\n\n${newCode}\n\nexport const ${fnName}: any = ${fnName};`;
        }
    }

    fs.writeFileSync(dbPath, src, "utf8");

    if (src === originalSrc) {
        return `Saved ${fnName} to database ${dbName}.`;
    } else {
        return `Updated ${dbName} with ${fnName}.`;
    }
}
