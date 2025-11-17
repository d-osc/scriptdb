import { isIdentifier } from "./isIdentifier";

export function valueToCode(val: any, depth: number = 0): string {
    const indentUnit = "    ";
    const indent = indentUnit.repeat(depth);
    const indentInner = indentUnit.repeat(depth + 1);

    if (val === null) return "null";
    const t = typeof val;
    if (t === "string") return JSON.stringify(val);
    if (t === "number" || t === "boolean") return String(val);
    if (t === "function") return val.toString();
    if (Array.isArray(val)) {
        if (val.length === 0) return "[]";
        const items = val.map((v) => valueToCode(v, depth + 1));
        return (
            "[\n" +
            items.map((it) => indentInner + it).join(",\n") +
            "\n" +
            indent +
            "]"
        );
    }
    if (t === "object") {
        const keys = Object.keys(val);
        if (keys.length === 0) return "{}";
        const entries = keys.map((k) => {
            const keyPart = isIdentifier(k) ? k : JSON.stringify(k);
            const v = valueToCode(val[k], depth + 1);
            return indentInner + keyPart + ": " + v;
        });
        return "{\n" + entries.join(",\n") + "\n" + indent + "}";
    }
    return String(val);
}