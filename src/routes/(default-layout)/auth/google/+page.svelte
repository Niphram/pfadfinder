<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import { useGDrive } from '#lib/sync/gdrive/index.ts';

	import Container from '#lib/atoms/container.svelte';

	const gdrive = useGDrive();
	if (!gdrive.enabled) {
		goto(resolve('/(default-layout)'), { replace: true });
	}

	const searchParams = $derived(page.url.searchParams);
	const code = $derived(searchParams.get('code'));
	const error = $derived(searchParams.get('error'));

	let message = $state({
		title: 'Logging in...',
		content: "Communicating with google's servers.",
	});
</script>

<Container>
	<div class="prose flex w-full max-w-none flex-col items-center">
		{#if error}
			<h1>An error occured!</h1>
			<p>{error}</p>
		{:else if !code}
			<h1>An error occured!</h1>
			<p>The authorization server did not provide an authorization token.</p>
		{:else}
			{#await gdrive.exchangeCode(code).then(async (result) => {
				if (result.ok) {
					await goto(resolve('/(default-layout)'), { replace: true });
				}

				return result.error;
			})}
				<h1>Loading...</h1>
			{:then resultError}
				<h1>Error while retrieving tokens</h1>
				<p>{resultError}</p>
			{/await}
		{/if}

		<a class="btn mx-auto btn-primary" href={resolve('/(default-layout)')}>
			Back to home
		</a>
	</div>
</Container>
