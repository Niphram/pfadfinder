<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	import { useGDrive } from '#lib/sync/gdrive/index.ts';

	import Alert from '#lib/atoms/alert.svelte';

	let { children } = $props();

	const isHome = $derived(page.route.id === '/(default-layout)');

	const gdrive = useGDrive();
</script>

<div class="flex min-h-dvh flex-col items-stretch gap-4">
	<div class="flex grow flex-col gap-4">
		<!-- HEADER -->
		<div
			style="view-transition-name: header;"
			class="sticky top-0 z-40 flex w-full flex-col bg-base-200 drop-shadow-xl"
		>
			<div class="flex flex-row items-center gap-2 p-2">
				<p class="text-lg font-bold">Pfadfinder</p>
			</div>
		</div>

		<!-- Content -->
		<div class="flex grow flex-col items-center px-2 md:px-4">
			<svelte:boundary>
				{#snippet pending()}
					<div
						class={[
							'fixed top-0 right-0 bottom-0 left-0 grid grow place-items-center items-center ',
							'opacity-100 transition-all delay-500 duration-200',
							'starting:opacity-0',
						]}
					>
						<span class="loading w-32 loading-bars"></span>
					</div>
				{/snippet}

				<div
					class={[
						'h-full w-full scale-100 transition-all duration-100',
						'starting:scale-75 starting:opacity-0',
					]}
				>
					{#if !isHome}
						<p style="view-transition-name: back-to-home;" class="mb-4">
							&lt;
							<a class="link" href={resolve('')}>Back to home</a>
						</p>
					{/if}

					<div class="mx-auto mb-4 max-w-max">
						<Alert level="warning">
							Pfadfinder is moving! Find out more:

							{#snippet actionChildren()}
								<a
									class="btn btn-primary btn-sm"
									href={resolve('/(default-layout)/changelog/[version]', {
										version: '2027-01-01 - New Year, New Name',
									})}
								>
									Update News
								</a>
							{/snippet}
						</Alert>
					</div>

					{#if gdrive.configured && gdrive.enabled && gdrive.state !== 'AUTHENTICATED'}
						<div class="mx-auto mb-4 max-w-3xl">
							<Alert level="warning">
								Google Drive feature is enabled but is currently not
								authenticated (you might have been logged out).

								{#snippet actionChildren()}
									<button
										class="btn btn-primary btn-sm"
										onclick={() =>
											gdrive
												.login()
												.catch((err) =>
													alert(`An Error occured: ${String(err)}`),
												)}
									>
										Login
									</button>
								{/snippet}
							</Alert>
						</div>
					{/if}

					{@render children()}
				</div>
			</svelte:boundary>
		</div>
	</div>

	<!-- Footer -->
	<footer
		style="view-transition-name: footer;"
		class="footer items-center gap-y-4 bg-neutral p-4 text-neutral-content sm:footer-horizontal"
	>
		<aside class="grid-flow-col items-center">
			<p>© Niphram - All rights reserved</p>
		</aside>

		<nav class="grid-flow-col gap-4 sm:justify-self-end">
			<a href={resolve('settings')} class="link">Settings</a>
			<a href={resolve('changelog')} class="link">Changelog</a>
			<a href={resolve('privacy')} class="link">Privacy Policy</a>
			<a href={resolve('licenses')} class="link">Licenses</a>

			<a href="https://github.com/Niphram/pfadfinder" class="link">Github</a>
		</nav>
	</footer>
</div>
