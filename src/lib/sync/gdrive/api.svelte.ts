import { nanoid } from 'nanoid';
import * as v from 'valibot';

import { GOOGLE_OAUTH_CLIENT_ID } from '$app/env/public';

import { SERIALIZE_SYMBOL } from '#lib/serde/interfaces.ts';
import type { SerdeProxy } from '#lib/serde/proxy.ts';
import type { Settings } from '#lib/state/settings.svelte.ts';
import type { BaseCharacter } from '#lib/systems/character.ts';
import { Err, Ok, type Result } from '#lib/utils/result.ts';

import { OAuthClient } from './oauth-client.svelte';
import { FileListSchema, FileSchema } from './schemas';

export class GDriveApi {
	public constructor(
		private readonly fetch: typeof window.fetch,
		private readonly settings: SerdeProxy<Settings>,
	) {
		this.oauthClient = new OAuthClient(this.fetch);
	}

	get configured() {
		return !!GOOGLE_OAUTH_CLIENT_ID;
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

	async exchangeCode(
		code: string,
		state: string,
	): Promise<Result<void, string>> {
		const result = await this.oauthClient.exchangeCode(code, state);

		// Always set refresh token (will also remove the token on errors)
		this.settings.gdriveRefreshToken = result.value;

		if (!result.ok) {
			return result;
		}

		return Ok();
	}

	async listCharacters(): Promise<
		Result<v.InferOutput<typeof FileSchema>[], string>
	> {
		// List all characters in gdrive
		const searchParams = new URLSearchParams({
			corpora: 'user',
			orderBy: 'modifiedTime',
			spaces: 'appDataFolder',
			q: 'trashed=false',
			fields:
				'incompleteSearch,kind,files(kind,id,name,mimeType,headRevisionId,modifiedTime,trashed)',
		});

		const response = await this.fetch(
			`https://www.googleapis.com/drive/v3/files?${searchParams}`,
			{
				headers: {
					Authorization: this.oauthClient.authorizationHeader,
				},
			},
		);

		if (!response.ok) {
			return Err('Google Drive returned an error');
		}

		const parsed = v.safeParse(FileListSchema, await response.json());

		if (!parsed.success) {
			return Err(`Data could not be parsed: ${v.summarize(parsed.issues)}`);
		}

		return Ok(parsed.output.files);
	}

	async getCharacter(id: string): Promise<Result<unknown, string>> {
		// Download character from gdrive
		const searchParams = new URLSearchParams({
			alt: 'media',
			acknowledgeAbuse: 'true',
		});

		const response = await this.fetch(
			`https://www.googleapis.com/drive/v3/files/${id}?${searchParams}`,
			{
				headers: {
					Authorization: this.oauthClient.authorizationHeader,
				},
			},
		);

		if (!response.ok) {
			return Err('Google Drive returned an error');
		}

		const parsed = await response.json();

		return Ok(parsed);
	}

	async upsertCharacter(
		char: BaseCharacter,
	): Promise<Result<v.InferOutput<typeof FileSchema>, string>> {
		const content = JSON.stringify(char[SERIALIZE_SYMBOL]());

		const searchParams = new URLSearchParams({
			uploadType: 'multipart',
			fields: 'kind,id,name,mimeType,headRevisionId,modifiedTime,trashed',
		});

		const metadata: Record<string, unknown> = {
			name: `${char.name.value}.json`,
			mimeType: 'application/json',
			modifiedTime: char.updatedAt.value.toISOString(), // Use character updatedAt to overwrite modifedTime
		};

		let url: string;
		let method: string;

		if (char.sync.gdriveId.value) {
			// Update
			url = `https://www.googleapis.com/upload/drive/v3/files/${char.sync.gdriveId.value}?${searchParams}`;
			method = 'PATCH';
		} else {
			// Create
			url = `https://www.googleapis.com/upload/drive/v3/files?${searchParams}`;
			method = 'POST';
			metadata.parents = ['appDataFolder'];
		}

		const boundary = nanoid(64);
		const body = new Blob([
			`--${boundary}\r\n`,
			'Content-Type: application/json; charset=UTF-8\r\n\r\n',
			JSON.stringify(metadata),
			`\r\n--${boundary}\r\n`,
			'Content-Type: application/json\r\n\r\n',
			content,
			`\r\n--${boundary}--`,
		]);

		const response = await this.fetch(url, {
			method,
			headers: {
				Authorization: this.oauthClient.authorizationHeader,
				'Content-Type': `multipart/related; boundary=${boundary}`,
			},
			body,
		});

		if (!response.ok) {
			return Err('Error while uploading...');
		}

		const parsed = v.safeParse(FileSchema, await response.json());

		if (!parsed.success) {
			return Err(`Data could not be parsed: ${v.summarize(parsed.issues)}`);
		}

		return Ok(parsed.output);
	}

	async deleteCharacter(id: string): Promise<Result<void, string>> {
		const searchParams = new URLSearchParams({
			fields: 'kind,id,name,mimeType,headRevisionId,modifiedTime,trashed',
		});

		const metadata = {
			trashed: true,
		};

		const response = await this.fetch(
			`https://www.googleapis.com/drive/v3/files/${id}?${searchParams}`,
			{
				method: 'PATCH',
				headers: {
					Authorization: this.oauthClient.authorizationHeader,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(metadata),
			},
		);

		if (!response.ok) {
			return Err('Error while deleting...');
		}

		return Ok();
	}
}
