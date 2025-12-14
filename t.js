const vm = require('node:vm');
const http = require('node:http');
const { Worker } = require('node:worker_threads');

// 1. จำลองโค้ดที่ User ส่งมา (สมมติว่า User เขียน Express หรือ HTTP server)
const userCode = `
    const server = http.createServer((req, res) => {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('Hello from VM Server! This code runs inside a sandbox.');
    });

    server.listen(9000, () => {
        console.log('VM Server is listening on port 9000...');
    });
`;

const user2Code = `
    const server = http.createServer((req, res) => {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('Hello from VM Server! This code runs inside a sandbox.');
    });

    server.listen(9001, () => {
        console.log('VM Server is listening on port 9001...');
    });
`;

const user3Code = `
    const server = http.createServer((req, res) => {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('Hello from VM Server! This code runs inside a sandbox.');
    });

    server.listen(9002, () => {
        console.log('VM Server is listening on port 9002...');
    });
`;

// 2. เก็บ server instances ทั้งหมดใน Map
const serverInstances = new Map();

// 3. รันโค้ดใน Background (Async) สำหรับแต่ละ user
async function runInBackground(code, userId) {
    try {
        console.log(`Starting user ${userId} server in VM (background mode)...`);
        
        // สร้าง sandbox แยกสำหรับแต่ละ user
        const sandbox = {
            http: http,
            console: console,
            require: require,
            serverInstance: null
        };
        
        vm.createContext(sandbox);
        
        // แก้ไข code ให้เก็บ server instance
        const modifiedCode = code.replace(
            'const server = http.createServer',
            'serverInstance = http.createServer'
        );
        
        // ใช้ setImmediate เพื่อให้โค้ดรันใน event loop ถัดไป
        setImmediate(() => {
            vm.runInContext(modifiedCode, sandbox);
            // เก็บ server instance โดยใช้ userId เป็น key
            serverInstances.set(userId, sandbox);
        });
        
        console.log(`VM for user ${userId} started in background.`);
        
    } catch (err) {
        console.error(`Error in VM for user ${userId}:`, err);
    }
}

// 4. Function สำหรับหยุด server ของ user คนใดคนหนึ่ง
function stopServer(userId) {
    const sandbox = serverInstances.get(userId);
    if (sandbox && sandbox.serverInstance) {
        console.log(`Stopping server for user ${userId}...`);
        sandbox.serverInstance.close(() => {
            console.log(`Server for user ${userId} stopped successfully`);
            serverInstances.delete(userId);
        });
    } else {
        console.log(`No server instance found for user ${userId}`);
    }
}

// 5. Function สำหรับหยุด server ทั้งหมด
function stopAllServers() {
    console.log("Stopping all servers...");
    for (const [userId, sandbox] of serverInstances.entries()) {
        if (sandbox.serverInstance) {
            sandbox.serverInstance.close(() => {
                console.log(`Server for user ${userId} stopped`);
            });
        }
    }
    serverInstances.clear();
    console.log("All servers stopped");
}

// รัน server ทั้ง 3 พร้อมกัน
runInBackground(userCode, 'user1');
runInBackground(user2Code, 'user2');
runInBackground(user3Code, 'user3');

console.log("Main process is still running!");

// ตัวอย่างการใช้: หยุด server เฉพาะ user2 หลัง 5 วินาที
setTimeout(() => {
    stopServer('user2');
}, 5000);

// หยุด server ทั้งหมดหลัง 10 วินาที
setTimeout(() => {
    stopAllServers();
}, 10000);