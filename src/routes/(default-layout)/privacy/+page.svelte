<script lang="ts">
	import Container from '#lib/atoms/container.svelte';
</script>

{#snippet heading(type: 'h1' | 'h2' | 'h3', id: string, content: string)}
	<svelte:element this={type}>
		<span class="invisible relative -top-16 block" {id}></span>
		<a aria-hidden="true" tabindex="-1" href="#{id}">
			<span
				class="relative -mt-1 mr-1 inline-block align-middle text-base font-bold opacity-20 hover:opacity-60"
			>
				#
			</span>
		</a>
		{content}
	</svelte:element>
{/snippet}

<svelte:head>
	<title>Privacy-Policy - Pfadfinder</title>
</svelte:head>

<Container>
	<article class="prose w-full max-w-none select-text">
		{@render heading('h1', 'privacy-policy', 'Privacy Policy')}

		This policy sets out the different areas where user privacy is concerned and
		outlines the obligations & requirements of the users, the website and
		website owner. Furthermore the way this website processes, stores and
		protects user data and information will also be detailed within this policy.

		{@render heading('h2', 'tldr', 'TLDR')}

		<ul>
			<li>
				The website owner doesn't have access to any of your saved characters.
			</li>
			<li>Local storage is used where necessary.</li>
			<li>The site is hosted by GitHub Pages.</li>
		</ul>

		{@render heading('h2', 'github-pages', 'Hosting: Github Pages')}

		<p>
			This website is hosted on GitHub Pages. The website owner does not have
			access to data collected by the host. GitHub may collect User Personal
			Information as noted here:
		</p>

		<blockquote
			class="pr-8 text-justify"
			cite="https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages#data-collection"
		>
			<p>
				When a GitHub Pages site is visited, the visitor's IP address is logged
				and stored for security purposes, regardless of whether the visitor has
				signed into GitHub or not. For more information about GitHub's security
				practices, see <a
					class="link"
					href="https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement"
				>
					GitHub Privacy Statement
				</a>
				.
			</p>

			<cite>
				~ source:
				<a
					href="https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages#data-collection"
				>
					Github Pages Docs
				</a>
			</cite>
		</blockquote>

		{@render heading('h2', 'google-auth', 'Google Auth')}

		<p>
			If you have enabled the (currently experimental) Google Drive integration,
			this website will communicate with Google servers to do the following:
		</p>

		<ul>
			<li>Login using Google Authentication services</li>
			<li>Read and write data using Google Drive</li>
		</ul>

		<p>
			Communication is limited to a minimum, if you have not enabled the feature
			no requests will be sent.
		</p>

		{@render heading('h2', 'local-storage', 'Local Storage')}

		<p>
			This website uses the browser's local storage to save data entered by the
			user (i.e. characters and settings). This data is not available to the
			website owner, or sent to any third parties.
		</p>

		{@render heading('h2', 'external-links', 'External links')}

		<p>
			This website contains links to external sites. If you follow these links,
			you should become aware of their terms of service.
		</p>

		<p>
			External links will be marked <a
				class="external-link"
				href="#external-links">like this</a
			>
		</p>

		<p>The external sites are:</p>

		<ul>
			<li>GitHub for documentation and source code repositories.</li>
		</ul>
	</article>
</Container>
