import {
	GOOGLE_OAUTH_CLIENT_ID,
	GOOGLE_OAUTH_CLIENT_SECRET,
} from '$app/env/public';

import type { SerdeProxy } from '#lib/serde/proxy.ts';
import type { Settings } from '#lib/state/settings.svelte.ts';
import { Ok, type Result } from '#lib/utils/result.ts';

import { OAuthClient } from './oauth-client.svelte';

export class GDriveApi {
	public constructor(
		private readonly fetch: typeof window.fetch,
		private readonly settings: SerdeProxy<Settings>,
	) {
		this.oauthClient = new OAuthClient(this.fetch);
	}

	get configured() {
		return !!(GOOGLE_OAUTH_CLIENT_ID && GOOGLE_OAUTH_CLIENT_SECRET);
	}

	get enabled() {
		return this.settings.gdriveEnabled;
	}

	get authenticated() {
		return this.oauthClient.state === 'AUTHENTICATED';
	}

	get state() {
		return this.oauthClient.state;
	}

	private oauthClient: OAuthClient;

	async init(): Promise<this> {
		if (
			this.settings.gdriveEnabled &&
			this.settings.gdriveRefreshToken &&
			this.configured
		) {
			const result = await this.oauthClient.refresh(
				this.settings.gdriveRefreshToken,
			);

			if (!result.ok) {
				console.error(result.error);
				this.settings.gdriveRefreshToken = undefined;
			}
		}

		return this;
	}

	clearSession() {
		this.settings.gdriveRefreshToken = undefined;
		void this.oauthClient.logout();
	}

	async login() {
		await this.oauthClient.login();
	}

	async exchangeCode(code: string): Promise<Result<void, string>> {
		const result = await this.oauthClient.exchangeCode(code);

		// Always set refresh token (will also remove the token on errors)
		this.settings.gdriveRefreshToken = result.value;

		if (!result.ok) {
			return result;
		}

		return Ok();
	}

	async listCharacters() {
		// List all characters in gdrive

		const searchParams = new URLSearchParams({
			corpora: 'user',
			orderBy: 'modifiedTime',
			spaces: 'drive',
			trashed: 'false',
		});

		await this.fetch(
			`https://www.googleapis.com/drive/v3/files?${searchParams}`,
			{
				headers: {
					Authorization: this.oauthClient.authorizationHeader,
				},
			},
		);
	}
}
