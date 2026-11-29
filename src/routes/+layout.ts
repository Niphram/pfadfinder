import type { LayoutLoad } from './$types';

import { loadSettings } from '#lib/state/settings.svelte.ts';
import { loadGDrive } from '#lib/sync/gdrive/index.ts';

export const prerender = true;

// Disable SSR
export const ssr = false;

export const load: LayoutLoad = async ({ fetch }) => {
	const settings = await loadSettings();
	const gdrive = await loadGDrive(fetch, settings);

	return {
		settings,
		gdrive,
	};
};
