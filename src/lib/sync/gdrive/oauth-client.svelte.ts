import * as v from 'valibot';

import {
	GOOGLE_OAUTH_CLIENT_ID,
	GOOGLE_OAUTH_CLIENT_SECRET,
} from '$app/env/public';
import { resolve } from '$app/paths';

import { Err, Ok, type Result } from '#lib/utils/result.ts';

import {
	AuthorizationCodeResponse,
	TokenEndpointErrorResponse,
} from './schemas';
import { generateChallenge, generateVerifier } from './utils';

const PKCE_STORAGE_KEY = 'google_auth_pkce_verifier';

const REDIRECT_URI = `${window.location.origin}${resolve('/(default-layout)/auth/google')}`;

type OAuthClientState =
	| 'NOT_AUTHENTICATED'
	| 'RATE_LIMITED'
	| 'AUTHENTICATED'
	| 'OFFLINE'
	| 'UNKNOWN';

export class OAuthClient {
	public constructor(private readonly fetch: typeof window.fetch) {}

	state: OAuthClientState = $state('NOT_AUTHENTICATED');

	private accessToken: string | undefined;

	private refreshTimer: number | undefined;

	get authorizationHeader() {
		return `Bearer ${this.accessToken}`;
	}

	/**
	 * Starts the login flow (this will redirect the user to google)
	 */
	public async login() {
		// Generate a verifier and challenge to secure the flow
		const verifier = generateVerifier();
		const challenge = await generateChallenge(verifier);
		sessionStorage.setItem(PKCE_STORAGE_KEY, verifier);

		const params = new URLSearchParams({
			client_id: GOOGLE_OAUTH_CLIENT_ID!,
			redirect_uri: REDIRECT_URI,
			response_type: 'code',
			scope: 'https://www.googleapis.com/auth/drive.file',
			code_challenge: challenge,
			code_challenge_method: 'S256',
			access_type: 'offline',
			prompt: 'consent',
		});

		window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
	}

	public async logout() {
		this.state = 'NOT_AUTHENTICATED';
		this.accessToken = undefined;
		window.clearTimeout(this.refreshTimer);

		// TODO: Actually revoke token?
	}

	/**
	 * Exchanges the authorization code for a tokenset
	 * @param code
	 * @returns result containing the refresh_token, if one was returned
	 */
	public async exchangeCode(
		code: string,
	): Promise<Result<string | undefined, string>> {
		console.info('Exchanging authorization code');

		const verifier = sessionStorage.getItem(PKCE_STORAGE_KEY);
		sessionStorage.removeItem(PKCE_STORAGE_KEY);

		if (!verifier) {
			console.error('No verifier was set!');
			return Err(
				'No verifier was set, this request was not initiated by pfadfinder.',
			);
		}

		try {
			const response = await this.fetch('https://oauth2.googleapis.com/token', {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: new URLSearchParams({
					client_id: GOOGLE_OAUTH_CLIENT_ID!,
					client_secret: GOOGLE_OAUTH_CLIENT_SECRET!,
					code,
					redirect_uri: REDIRECT_URI,
					grant_type: 'authorization_code',
					code_verifier: verifier,
				}),
			});

			const responseJson = await response.json();

			if (!response.ok) {
				const result = v.safeParse(TokenEndpointErrorResponse, responseJson);

				if (result.success) {
					this.state = 'NOT_AUTHENTICATED';
					return Err(
						`Received error from auth server. ${result.output.error}: ${result.output.error_description}`,
					);
				} else {
					this.state = 'UNKNOWN';
					return Err(
						`Received unknown response from auth server: ${v.summarize(result.issues)}`,
					);
				}
			}

			const tokensetResult = v.safeParse(
				AuthorizationCodeResponse,
				responseJson,
			);

			if (!tokensetResult.success) {
				this.state = 'NOT_AUTHENTICATED';
				return Err(
					`Could not parse response from auth server: ${v.summarize(tokensetResult.issues)}`,
				);
			}

			this.state = 'AUTHENTICATED';
			this.accessToken = tokensetResult.output.access_token;
			if (tokensetResult.output.refresh_token) {
				this.startRefreshTimer(
					tokensetResult.output.refresh_token,
					tokensetResult.output.expires_in,
				);
			}

			return Ok(tokensetResult.output.refresh_token);
		} catch (err) {
			console.error(err);
			this.state = 'UNKNOWN';
			return Err('Unknown error');
		}
	}

	/**
	 * Uses the refresh-token to request a fresh access token
	 * @param refreshToken
	 */
	public async refresh(refreshToken: string): Promise<Result<void, string>> {
		console.info('Refreshing google auth tokens');

		try {
			const response = await this.fetch('https://oauth2.googleapis.com/token', {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: new URLSearchParams({
					client_id: GOOGLE_OAUTH_CLIENT_ID!,
					client_secret: GOOGLE_OAUTH_CLIENT_SECRET!,
					refresh_token: refreshToken,
					grant_type: 'refresh_token',
					scope: 'https://www.googleapis.com/auth/drive.file',
				}),
			});

			if (!response.ok) {
				const json = await response.json();
				const result = v.safeParse(TokenEndpointErrorResponse, json);

				if (result.success) {
					this.state = 'NOT_AUTHENTICATED';
					return Err(
						`Received error from auth server. ${result.output.error}: ${result.output.error_description}`,
					);
				} else {
					this.state = 'UNKNOWN';
					return Err(
						`Received unknown response from auth server: ${v.summarize(result.issues)}`,
					);
				}
			}

			const tokensetResult = v.safeParse(
				AuthorizationCodeResponse,
				await response.json(),
			);

			if (!tokensetResult.success) {
				this.state = 'NOT_AUTHENTICATED';
				return Err(
					`Could not parse response from auth server: ${v.summarize(tokensetResult.issues)}`,
				);
			}

			this.accessToken = tokensetResult.output.access_token;
			this.startRefreshTimer(refreshToken, tokensetResult.output.expires_in);

			this.state = 'AUTHENTICATED';

			return Ok();
		} catch (err) {
			console.error(err);
			this.state = 'UNKNOWN';
			return Err('Unknown error');
		}
	}

	private startRefreshTimer(
		refreshToken: string,
		accessTokenExpiresIn: number,
	) {
		// Set a timer to refresh again after expires_in - 5 minutes
		window.clearTimeout(this.refreshTimer);
		this.refreshTimer = window.setTimeout(
			() => this.refresh(refreshToken),
			(accessTokenExpiresIn - 300) * 1000,
		);
	}
}
