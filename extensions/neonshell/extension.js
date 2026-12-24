// Offers the bundled neonshell.exe as a terminal profile.
const path = require('path');
const vscode = require('vscode');

exports.activate = context => {
	const shellPath = context.asAbsolutePath(path.join('bin', 'neonshell.exe'));
	// The command line starter of this editor, which the shell's `edit` command runs.
	const starter = path.join(path.dirname(process.execPath), 'bin', 'neonshell-ide.cmd');
	context.subscriptions.push(vscode.window.registerTerminalProfileProvider('neonshell.shell', {
		provideTerminalProfile: () => new vscode.TerminalProfile({
			name: 'Neonshell',
			shellPath,
			env: { NEONSHELL_EDITOR: starter }
		})
	}));
};
