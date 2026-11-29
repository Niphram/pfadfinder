import { createContext } from 'svelte';

import type { SerdeProxy } from '#lib/serde/proxy.ts';
import type { Settings } from '#lib/state/settings.svelte.ts';

import { GDriveApi } from './api.svelte';

export * from './api.svelte';
export { useGDrive };

const [useGDrive, setGDrive] = createContext<GDriveApi>();

export function loadGDrive(
	fetch: typeof window.fetch,
	settings: SerdeProxy<Settings>,
) {
	const gdriveApi = new GDriveApi(fetch, settings);

	return gdriveApi.init();
}

export function initGDriveContext(gdrive: GDriveApi) {
	setGDrive(gdrive);
}
