import { createContext } from 'svelte';

import { awaited_throttle_re } from '#lib/utils/throttle.ts';

import type { SerdeProxy } from '../serde';
import {
	boolean,
	charProxy,
	ClassSerializer,
	DESERIALIZE_SYMBOL,
	string,
} from '../serde';
import { IDBStorage } from '../storage';

export class Settings extends ClassSerializer {
	readonly experimentalFeaturesEnabled = boolean(false);

	readonly lastAcknowledgedVersion = string(undefined, { optional: true });

	readonly lastAcknowledgedChangelog = string(undefined, { optional: true });

	readonly gdriveEnabled = boolean(false);

	readonly gdriveRefreshToken = string(undefined, { optional: true });
}

const [useSettings, setSettings] = createContext<SerdeProxy<Settings>>();
export { useSettings };

export async function loadSettings() {
	const db = IDBStorage.init();
	const values = await db.getSettings();

	const settingsObj = values.reduce<Record<string, unknown>>(
		(acc, cur) => ((acc[cur.key] = cur.value), acc),
		{},
	);

	const settings = new Settings();
	settings[DESERIALIZE_SYMBOL](settingsObj);

	return charProxy(settings);
}

export function initSettingsContext(settings: SerdeProxy<Settings>) {
	const db = IDBStorage.init();

	const settingsCallback = awaited_throttle_re(
		async (key: string, value: string | number | boolean | Date) => {
			await db.updateSetting(key, value);
		},
	);

	const settingsProxy = new Proxy(settings, {
		set(target, p, newValue, receiver) {
			const res = Reflect.set(target, p, newValue, receiver);

			if (res) settingsCallback(p as string, newValue);

			return res;
		},
	});

	setSettings(settingsProxy);
}
