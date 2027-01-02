import { defineEnvVars } from '@sveltejs/kit/env';
import * as v from 'valibot';

export const variables = defineEnvVars({
	GOOGLE_OAUTH_CLIENT_ID: {
		public: true,
		schema: v.optional(v.string()),
	},
});
