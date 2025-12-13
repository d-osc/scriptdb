import path from "node:path";
import fs from "node:fs";
import * as os from "os";

export function remove(dbName: string, fnName: string) {
    const DIR = "databases";
    const basePath = path.join(os.homedir(), '.scriptdb');
    const baseDir: string = path.resolve(basePath, DIR); // โฟลเดอร์ที่อนุญาต   
    const dbPath = path.join(baseDir, `${dbName}.ts`);
    if (!fs.existsSync(dbPath)) return false;

    // if no functionName provided -> remove the whole file (after backup)
    if (!fnName) {
        const bak = `${dbPath}.bak`;
        try {
            fs.copyFileSync(dbPath, bak);
        } catch (e) {
            // ignore backup errors
        }
        try {
            fs.unlinkSync(dbPath);
            return "Removed successfully";
        } catch (e) {
            return "Removed failed";
        }
    }

    // create a backup before editing the file in-place
    const bak = `${dbPath}.bak`;
    try {
        fs.copyFileSync(dbPath, bak);
    } catch (e) {
        // ignore backup errors but continue carefully
    }

    let src = fs.readFileSync(dbPath, "utf8");
    const escaped = fnName.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");

    // regex to find a declaration of the named symbol (function, class, or var/const/let assignment)
    const startRe = new RegExp(
        `function\\s+${escaped}\\s*\\(|\\bclass\\s+${escaped}\\b|\\b(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:function\\b|class\\b|\\(|\\{|\\[)`,
        "m"
    );

    const startMatch = src.match(startRe);

    if (startMatch) {
        const startIdx = startMatch.index;

        // find the first meaningful character after startIdx: {, [, or ; or newline
        const len = src.length;
        const idxCurly = src.indexOf("{", startIdx);
        const idxBracket = src.indexOf("[", startIdx);
        let braceOpen = -1;
        if (idxCurly === -1) braceOpen = idxBracket;
        else if (idxBracket === -1) braceOpen = idxCurly;
        else braceOpen = Math.min(idxCurly, idxBracket);

        if (braceOpen !== -1) {
            const openingChar = src[braceOpen];
            const closingChar = openingChar === "[" ? "]" : "}";
            let i = braceOpen + 1;
            let depth = 1;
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
            src = before + after;
        } else {
            // fallback: remove until next semicolon or a blank line
            const semi = src.indexOf(";", startIdx);
            let endIdx = semi !== -1 ? semi + 1 : src.indexOf("\n\n", startIdx);
            if (endIdx === -1) endIdx = len;
            src = src.slice(0, startIdx) + src.slice(endIdx);
        }
    }

    // remove any export const <name>: any = <name>; lines
    const exportRe = new RegExp(
        `export\\s+const\\s+${escaped}\\s*:\\s*any\\s*=\\s*${escaped}\\s*;?`,
        "g"
    );
    src = src.replace(exportRe, "");

    // tidy up multiple blank lines
    src = src.replace(/\n{3,}/g, "\n\n");

    fs.writeFileSync(dbPath, src, "utf8");

    return `Removed ${fnName} from database ${dbName}.`;
}