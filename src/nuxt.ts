import { defineNuxtModule } from '@nuxt/kit';
import type {} from '@trackwire/nuxt';

export default defineNuxtModule({
  meta: {
    name: '@trackwire/google-analytics',
  },
  moduleDependencies: {
    '@trackwire/nuxt': {},
  },
  setup(_, nuxt) {
    nuxt.hook('tracking:drivers', (manifest) => {
      manifest.trackingDriver('google-analytics', { from: '@trackwire/google-analytics', name: 'GoogleAnalyticsDriver' });
    });
  },
});
