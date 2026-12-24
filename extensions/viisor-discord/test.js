// Run with: node --test extensions/viisor-discord/test.js
const assert = require('assert');
const net = require('net');
const test = require('node:test');
const { Discord, packet, packets } = require('./discord');

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let count = 0;

/** Stands in for the Discord app and keeps what it is sent. */
async function fakeDiscord() {
	const path = `\\\\?\\pipe\\viisor-test-${process.pid}-${count++}`, got = [], sockets = [];
	const server = net.createServer(socket => {
		sockets.push(socket);
		let rest = Buffer.alloc(0);
		socket.on('error', () => { });
		socket.on('close', () => got.push('closed'));
		socket.on('data', data => {
			const read = packets(Buffer.concat([rest, data]));
			rest = read.rest;
			for (const { op, message } of read.found) {
				got.push({ op, message });
				if (op === 0) {
					// In two pieces, as a pipe may deliver it
					const ready = packet(1, { evt: 'READY' });
					socket.write(ready.subarray(0, 5));
					setTimeout(() => socket.write(ready.subarray(5)), 20);
				}
			}
		});
	});
	await new Promise(resolve => server.listen(path, resolve));
	return { path, got, sockets, stop: () => { sockets.forEach(s => s.destroy()); server.close(); } };
}

test('connects on the first pipe that answers and shows the activity', async () => {
	const fake = await fakeDiscord();
	const discord = new Discord(['\\\\?\\pipe\\viisor-nobody', fake.path], 50, 100);
	discord.update({ details: 'Editing a.rs' });
	await wait(150);
	assert.strictEqual(fake.got[0].message.client_id, '1585458748384739523');
	assert.strictEqual(fake.got[1].message.cmd, 'SET_ACTIVITY');
	assert.deepStrictEqual(fake.got[1].message.args, { pid: process.pid, activity: { details: 'Editing a.rs' } });
	discord.update(undefined);
	await wait(50);
	assert.strictEqual(fake.got.at(-1), 'closed');
	fake.stop();
});

test('quick changes are sent once, with the last value', async () => {
	const fake = await fakeDiscord();
	const discord = new Discord([fake.path], 200, 100);
	discord.update({ details: 'a' });
	await wait(100);
	for (const details of ['b', 'c', 'd', 'd']) {
		discord.update({ details });
	}
	await wait(300);
	assert.deepStrictEqual(fake.got.slice(1).map(g => g.message.args.activity.details), ['a', 'd']);
	discord.disconnect();
	fake.stop();
});

test('answers pings and comes back after Discord closes', async () => {
	const fake = await fakeDiscord();
	const discord = new Discord([fake.path], 10, 50);
	discord.update({ details: 'a' });
	await wait(100);
	fake.sockets[0].write(packet(3, { n: 1 }));
	await wait(50);
	assert.deepStrictEqual(fake.got.at(-1), { op: 4, message: { n: 1 } });
	fake.sockets[0].destroy();
	await wait(200);
	assert.strictEqual(fake.sockets.length, 2);
	assert.strictEqual(fake.got.at(-1).message.args.activity.details, 'a');
	discord.disconnect();
	fake.stop();
});
