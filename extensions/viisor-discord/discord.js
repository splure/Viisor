// Discord Rich Presence, over the local pipe the Discord app listens on.
const net = require('net');

// The "Viisor" application on discord.com/developers, whose name and icon Discord shows.
const APP_ID = '1585458748384739523';
// Discord ignores updates that come faster than about one every four seconds.
const MIN_GAP = 4000;
// How often to look for Discord while it isn't running.
const RETRY = 15000;

const HANDSHAKE = 0, FRAME = 1, CLOSE = 2, PING = 3, PONG = 4;

function packet(op, message) {
	const body = Buffer.from(JSON.stringify(message));
	const head = Buffer.alloc(8);
	head.writeUInt32LE(op, 0);
	head.writeUInt32LE(body.length, 4);
	return Buffer.concat([head, body]);
}

/** Splits what came in into whole packets and the rest. */
function packets(data) {
	const found = [];
	while (data.length >= 8 && data.length >= 8 + data.readUInt32LE(4)) {
		const end = 8 + data.readUInt32LE(4);
		found.push({ op: data.readUInt32LE(0), message: JSON.parse(data.toString('utf8', 8, end)) });
		data = data.subarray(end);
	}
	return { found, rest: data };
}

class Discord {
	constructor(paths = Array.from({ length: 10 }, (_, i) => `\\\\?\\pipe\\discord-ipc-${i}`), gap = MIN_GAP, retry = RETRY) {
		Object.assign(this, { paths, gap, retry, wanted: undefined, sent: undefined, last: 0 });
	}

	/** Shows the activity, or removes the status if there is none. */
	update(activity) {
		this.wanted = activity;
		if (!activity) {
			this.disconnect();
		} else if (this.ready) {
			this.send();
		} else if (!this.socket) {
			this.connect();
		}
	}

	disconnect() {
		clearTimeout(this.timer);
		this.timer = undefined;
		this.ready = false;
		this.sent = undefined;
		// Discord removes the status when the connection ends.
		this.socket?.destroy();
		this.socket = undefined;
	}

	connect(index = 0) {
		clearTimeout(this.timer);
		this.timer = undefined;
		if (index === this.paths.length) {
			this.socket = undefined;
			this.timer = setTimeout(() => this.connect(), this.retry);
			return;
		}
		let rest = Buffer.alloc(0), opened = false;
		const socket = this.socket = net.connect(this.paths[index]);
		socket.on('connect', () => {
			opened = true;
			socket.write(packet(HANDSHAKE, { v: 1, client_id: APP_ID }));
		});
		socket.on('data', data => {
			try {
				const read = packets(Buffer.concat([rest, data]));
				rest = read.rest;
				for (const { op, message } of read.found) {
					if (op === PING) {
						socket.write(packet(PONG, message));
					} else if (op === CLOSE) {
						socket.destroy();
					} else if (message.evt === 'READY') {
						this.ready = true;
						this.send();
					}
				}
			} catch {
				socket.destroy();
			}
		});
		socket.on('error', () => { /* 'close' follows */ });
		socket.on('close', () => {
			if (this.socket !== socket) {
				return;
			}
			this.disconnect();
			if (opened) {
				this.timer = setTimeout(() => this.connect(), this.retry);
			} else {
				this.connect(index + 1);
			}
		});
	}

	send() {
		const text = JSON.stringify(this.wanted);
		if (text === this.sent || this.timer) {
			return;
		}
		const wait = this.last + this.gap - Date.now();
		if (wait > 0) {
			this.timer = setTimeout(() => {
				this.timer = undefined;
				this.send();
			}, wait);
			return;
		}
		this.sent = text;
		this.last = Date.now();
		this.socket.write(packet(FRAME, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity: this.wanted }, nonce: String(this.last) }));
	}
}

module.exports = { Discord, packet, packets };
