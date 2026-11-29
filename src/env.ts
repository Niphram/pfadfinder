import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	GOOGLE_OAUTH_CLIENT_ID: {
		public: true,
	},
	// This isn't great, but google currently requires a secret even though we are using PKCE.
	// Since the client is configured to very specific domains and redirect URIs there should be no danger to the user.
	// Hopefully google changes this requirenment soon (although this problem has existed for years)
	GOOGLE_OAUTH_CLIENT_SECRET: {
		public: true,
	},
});
