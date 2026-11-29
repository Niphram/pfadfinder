<script lang="ts">
	import '../app.css';
	import './transition.css';

	import { untrack } from 'svelte';

	import type { LayoutProps } from './$types';

	import { onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';

	import { initSettingsContext } from '#lib/state/settings.svelte.ts';
	import { initGDriveContext } from '#lib/sync/gdrive/index.ts';

	import DialogProvider from '#lib/components/dialog-provider.svelte';
	import BrokenScreen from '#lib/components/fun/broken-screen.svelte';
	import PageLoader from '#lib/components/page-loader.svelte';
	import ThemeChanger from '#lib/components/theme-changer.svelte';
	import ToastProvider from '#lib/components/toast-provider.svelte';
	import UpdateNotification from '#lib/components/update-notification.svelte';

	// Nice looking transitions (if supported)
	onNavigate((navigation) => {
		if (navigation.shallow) return;
		if (!document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	let { children, data }: LayoutProps = $props();

	initSettingsContext(untrack(() => data.settings));
	initGDriveContext(untrack(() => data.gdrive));
</script>

<PageLoader loading={navigating.complete !== null} />

<ThemeChanger>
	<DialogProvider>
		<ToastProvider>
			<UpdateNotification />

			<BrokenScreen />

			{@render children()}
		</ToastProvider>
	</DialogProvider>
</ThemeChanger>
