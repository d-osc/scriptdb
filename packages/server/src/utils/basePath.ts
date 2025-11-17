import * as fs from "fs";

export function getBasePath() {
    // เมื่อเรียกจากไฟล์ที่อยู่ใน root (เช่น index.js) __dirname จะเป็น project base
    return fs.realpathSync(".");
    // หรือถ้าต้องการแน่นอนจาก process working dir:
    // return process.cwd();
}

export default getBasePath;