// Shows Viisor, and the file and folder you work in, as your Discord status.
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const { Discord } = require('./discord');

/** Discord takes 2 to 128 characters. */
const short = text => text.length > 100 ? text.slice(0, 99) + '…' : text;

function activity(started) {
	const shown = { timestamps: { start: started } };
	if (vscode.workspace.getConfiguration('discordStatus').get('showFiles')) {
		const document = vscode.window.activeTextEditor?.document;
		if (document && ['file', 'untitled', 'vscode-remote'].includes(document.uri.scheme)) {
			shown.details = 'Editing ' + short(path.posix.basename(document.uri.path));
		}
		if (vscode.workspace.name) {
			shown.state = 'In ' + short(vscode.workspace.name);
		}
	}
	return shown;
}

exports.activate = context => {
	const started = Date.now();
	const discord = new Discord();
	const me = `${process.pid}-${started}`;
	// Names the window used last, so that several windows don't show several statuses.
	const folder = context.globalStorageUri.fsPath;
	const marker = path.join(folder, 'window');
	let mine = false, hidden = false, timer, soon;

	const refresh = () => {
		const enabled = vscode.workspace.getConfiguration('discordStatus').get('enabled');
		discord.update(enabled && mine && !hidden ? activity(started) : undefined);
	};
	const focus = focused => {
		clearTimeout(timer);
		if (focused) {
			mine = true;
			hidden = false;
			fs.writeFile(marker, me, () => { });
		} else {
			const seconds = vscode.workspace.getConfiguration('discordStatus').get('hideAfter');
			if (seconds > 0) {
				timer = setTimeout(() => {
					hidden = true;
					refresh();
				}, seconds * 1000);
			}
		}
		refresh();
	};

	fs.mkdirSync(folder, { recursive: true });
	const watcher = fs.watch(folder, () => fs.readFile(marker, 'utf8', (error, owner) => {
		if (!error && owner && owner !== me && mine) {
			mine = false;
			refresh();
		}
	}));
	watcher.on('error', () => watcher.close());

	context.subscriptions.push(
		vscode.window.onDidChangeWindowState(state => focus(state.focused)),
		// While files are switched there is no active editor for a moment, which is not worth telling Discord.
		vscode.window.onDidChangeActiveTextEditor(() => {
			clearTimeout(soon);
			soon = setTimeout(refresh, 300);
		}),
		vscode.workspace.onDidChangeWorkspaceFolders(refresh),
		vscode.workspace.onDidChangeConfiguration(event => event.affectsConfiguration('discordStatus') && refresh()),
		{ dispose: () => { clearTimeout(timer); clearTimeout(soon); watcher.close(); discord.disconnect(); } }
	);
	if (vscode.window.state.focused) {
		focus(true);
	}
};
