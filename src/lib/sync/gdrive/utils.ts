export function generateVerifier() {
	const buffer = new Uint8Array(64);
	window.crypto.getRandomValues(buffer);
	return buffer.toBase64();
}

export async function generateChallenge(verifier: string) {
	const encoder = new TextEncoder();
	const data = encoder.encode(verifier);
	const digest = await crypto.subtle.digest('SHA-256', data);

	return new Uint8Array(digest).toBase64({
		alphabet: 'base64url',
		omitPadding: true,
	});
}
