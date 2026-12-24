/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'assert';
import { generateKeyPairSync, sign } from 'crypto';
import { promises } from 'fs';
import { tmpdir } from 'os';
import { join } from '../../../../base/common/path.js';
import { zip } from '../../../../base/node/zip.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../base/test/common/utils.js';
import { ExtensionSignatureVerificationCode } from '../../common/extensionManagement.js';
import { verifyGallerySignature } from '../../node/extensionSignatureVerificationService.js';

suite('Gallery signature verification', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	const signer = generateKeyPairSync('ed25519');
	const other = generateKeyPairSync('ed25519');
	const spki = (pair: typeof signer) => pair.publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
	const contents = Buffer.from('extension package');
	let dir: string, vsix: string, archive: string;

	setup(async () => {
		dir = await promises.mkdtemp(join(tmpdir(), 'gallery-signature-'));
		vsix = join(dir, 'a.vsix');
		archive = join(dir, 'a.sigzip');
		await promises.writeFile(vsix, contents);
		await zip(archive, [{ path: '.signature.sig', contents: sign(null, contents, signer.privateKey) }]);
	});

	teardown(() => promises.rm(dir, { recursive: true, force: true }));

	test('accepts a package signed with any of the known keys', async () => {
		const result = await verifyGallerySignature(vsix, archive, [spki(other), spki(signer)]);
		assert.strictEqual(result.code, ExtensionSignatureVerificationCode.Success);
	});

	test('rejects a changed package', async () => {
		await promises.writeFile(vsix, 'extension packagE');
		const result = await verifyGallerySignature(vsix, archive, [spki(signer)]);
		assert.strictEqual(result.code, ExtensionSignatureVerificationCode.SignatureIsNotValid);
	});

	test('rejects a package signed with an unknown key', async () => {
		const result = await verifyGallerySignature(vsix, archive, [spki(other)]);
		assert.strictEqual(result.code, ExtensionSignatureVerificationCode.SignatureIsNotValid);
	});

	test('rejects an archive without a signature', async () => {
		await zip(archive, [{ path: '.signature.p7s', contents: '' }]);
		const result = await verifyGallerySignature(vsix, archive, [spki(signer)]);
		assert.strictEqual(result.code, ExtensionSignatureVerificationCode.SignatureIsMissing);
	});
});
