/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as semver from '../../../base/common/semver/semver.js';
import { IUpdate } from '../common/update.js';

/**
 * Viisor's update address is a file (`latest.json`) in the newest GitHub release and not a server that compares
 * versions, so the app compares them itself. A build that is newer than the release is never replaced by it.
 *
 * @param pendingCommit The commit of an update that is already downloaded, if there is one.
 */
export function isNewerRelease(release: IUpdate | null, currentVersion: string | undefined, currentCommit: string | undefined, pendingCommit?: string): release is IUpdate {
	return !!release?.url && !!release.sha256hash && !!release.version
		&& release.version !== currentCommit && release.version !== pendingCommit
		&& !!semver.valid(release.productVersion) && !!semver.valid(currentVersion)
		&& semver.gt(release.productVersion!, currentVersion!);
}
