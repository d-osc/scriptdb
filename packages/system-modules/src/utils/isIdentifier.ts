export function isIdentifier(key: any) {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);
}