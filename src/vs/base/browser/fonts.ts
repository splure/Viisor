/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { CodeWindow, mainWindow } from './window.js';
import type { IJSONSchemaSnippet } from '../common/jsonSchema.js';
import { FileAccess } from '../common/network.js';
import { isElectron, isMacintosh, isWindows } from '../common/platform.js';

/**
 * The best font-family to be used in CSS based on the platform:
 * - Windows: Geist preferred, then Segoe, fallback to sans-serif
 * - macOS: standard system font, fallback to sans-serif
 * - Linux: standard system font preferred, fallback to Ubuntu fonts
 *
 * Note: this currently does not adjust for different locales.
 */
export const DEFAULT_FONT_FAMILY = isWindows ? '"Geist", "Segoe WPC", "Segoe UI", sans-serif' : isMacintosh ? '-apple-system, BlinkMacSystemFont, sans-serif' : 'system-ui, "Ubuntu", "Droid Sans", sans-serif';

/** Fonts that ship with the app, in `media/fonts`. */
const BUNDLED_FONTS = [
	{ family: 'Geist', style: 'normal', weight: '100 900', file: 'Geist.ttf' },
	{ family: 'Geist', style: 'italic', weight: '100 900', file: 'Geist-Italic.ttf' },
	{ family: 'JetBrains Mono', style: 'normal', weight: '100 800', file: 'JetBrainsMono.ttf' },
	{ family: 'JetBrains Mono', style: 'italic', weight: '100 800', file: 'JetBrainsMono-Italic.ttf' },
];

/**
 * Loads the fonts that ship with the app into a window. Call it before text is measured, or the editor
 * and terminal use the size of a fallback font. This is not done with `@font-face` in CSS, because
 * Chromium unloads those fonts when another font is added to the page's styles, such as an icon font.
 * Never rejects: without the fonts, the fallbacks are used.
 */
export async function loadBundledFonts(targetWindow: CodeWindow): Promise<void> {
	await Promise.all(BUNDLED_FONTS.map(async ({ family, style, weight, file }) => {
		try {
			const url = FileAccess.asBrowserUri(`vs/base/browser/media/fonts/${file}`).toString(true);
			const font = new targetWindow.FontFace(family, `url("${url}")`, { style, weight });
			targetWindow.document.fonts.add(await font.load());
		} catch (error) {
			console.error(`Failed to load the font ${file}: ${error}`);
		}
	}));
}

interface FontData {
	readonly family: string;
}

export const getFonts = async (): Promise<string[]> => {
	try {
		// @ts-ignore
		const fonts = await mainWindow.queryLocalFonts() as FontData[];
		const fontsArray = [...fonts];
		const families = fontsArray.map(font => font.family);
		return families;
	} catch (error) {
		console.error(`Failed to query fonts: ${error}`);
		return [];
	}
};


export const getFontSnippets = async (): Promise<IJSONSchemaSnippet[]> => {
	if (!isElectron) {
		return [];
	}
	const fonts = await getFonts();
	const snippets: IJSONSchemaSnippet[] = fonts.map(font => {
		return {
			body: `${font}`
		};
	});
	return snippets;
};
