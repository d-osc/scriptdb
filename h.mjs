import http from 'node:http';

const server = http.createServer((req, res) => {
  if (req.url === '/') {
    // 1. ส่งหน้า HTML ปกติที่มี Script รอรับ Event
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.write(`
      <!DOCTYPE html>
      <html>
      <body>
        <h1>Server Stream Time</h1>
        <div id="time">Waiting for stream...</div>
        <script>
          // เปิด Connection ไปที่ endpoint /events
          const evtSource = new EventSource("/events");
          evtSource.onmessage = (event) => {
            document.getElementById("time").innerText = event.data;
          };
        </script>
      </body>
      </html>
    `);
    res.end();
  } 
  else if (req.url === '/events') {
    // 2. Endpoint นี้จะเปิดค้างไว้ (Stream)
    res.writeHead(200, {
      'Content-Type': 'text/event-stream', // Header สำคัญสำหรับ SSE
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });

    // 3. ยิงข้อมูลทุก 1 วินาที
    const intervalId = setInterval(() => {
      const data = new Date().toLocaleTimeString();
      // Format ของ SSE ต้องขึ้นต้นด้วย "data:" และจบด้วย "\n\n"
      res.write(`data: ${data}\n\n`);
    }, 1000);

    // 4. Cleanup เมื่อ Client ปิด browser
    req.on('close', () => {
      clearInterval(intervalId);
      res.end();
    });
  }
});

server.listen(3000);
