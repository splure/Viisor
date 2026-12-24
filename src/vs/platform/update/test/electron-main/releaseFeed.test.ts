/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../base/test/common/utils.js';
import { isNewerRelease } from '../../electron-main/releaseFeed.js';

suite('Release feed', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	const release = { version: 'new', productVersion: '1.0.10', url: 'https://example.com/setup.exe', sha256hash: 'abc' };

	test('only offers a newer, complete release', () => {
		assert.deepStrictEqual([
			isNewerRelease(release, '1.0.9', 'old'),
			isNewerRelease(release, '1.0.10', 'old'),
			isNewerRelease(release, '1.1.0', 'old'),
			isNewerRelease(release, '1.0.9', 'new'),
			isNewerRelease(release, '1.0.9', 'old', 'new'),
			isNewerRelease(release, '1.0.9', 'old', 'pending'),
			isNewerRelease({ ...release, sha256hash: undefined }, '1.0.9', 'old'),
			isNewerRelease({ ...release, productVersion: 'x' }, '1.0.9', 'old'),
			isNewerRelease(release, undefined, 'old'),
			isNewerRelease(null, '1.0.9', 'old'),
		], [true, false, false, false, false, true, false, false, false, false]);
	});
});
