const net = require('net');

const client = net.createConnection(8081, '127.0.0.1');

setInterval(() => {
    client.write(Buffer.from([0, 0]));
}, 1000);
