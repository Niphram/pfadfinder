import * as v from 'valibot';

export const AuthorizationCodeResponse = v.object({
	access_token: v.pipe(v.string(), v.nonEmpty()),
	expires_in: v.pipe(v.number(), v.minValue(0)),

	id_token: v.optional(v.string()),

	scope: v.pipe(
		v.string(),
		v.transform((input) => input.split(' ')),
		v.includes('https://www.googleapis.com/auth/drive.file'),
	),

	token_type: v.literal('Bearer'),

	refresh_token: v.optional(v.pipe(v.string(), v.nonEmpty())),
	refresh_token_expires_in: v.optional(v.pipe(v.number(), v.minValue(0))),
});

export const TokenEndpointErrorResponse = v.object({
	error: v.picklist([
		'invalid_request',
		'invalid_client',
		'invalid_grant',
		'unauthorized_client',
		'unsupported_grant_type',
		'invalid_scope',
	]),
	error_description: v.pipe(v.string(), v.nonEmpty()),
});
