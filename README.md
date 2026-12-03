# @trackwire/google-analytics

[![CI](https://github.com/trackwire/google-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/trackwire/google-analytics/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-green)](https://github.com/trackwire/google-analytics/blob/master/LICENSE)

Google Analytics 4 and Google Tag Manager driver for [Trackwire](https://github.com/trackwire/core).

```bash
npm install @trackwire/core @trackwire/google-analytics
```

With Nuxt, add `'@trackwire/google-analytics/nuxt'` to `modules`. Without a framework, register it yourself:

```ts
tracker.extend(GoogleAnalyticsDriver);
```

## Config

```ts
drivers: {
  googleAnalytics: {
    driver: 'google-analytics',
    measurementId: 'G-XXXXXXX',
  },
}
```

| Option | Default | Description |
|---|---|---|
| `measurementId` | — | Loads `gtag.js` and configures this measurement id |
| `tagManagerId` | — | Loads Google Tag Manager |
| `category` | `'analytics'` | Consent category, also written to the scripts as `data-category` |

At least one of `measurementId` and `tagManagerId` is required. `gtag` and `dataLayer` are set up at boot; the scripts load once the category is granted.

## Events

| Event | Google Analytics event |
|---|---|
| `auth.login` | `login` |
| `auth.register` | `sign_up` |
| `content.share` | `share` |
| `search.submit` | `search` |
| `wishlist.add` | `add_to_wishlist` |
| `item.view` | `view_item` |
| `cart.add` | `add_to_cart` |
| `cart.remove` | `remove_from_cart` |
| `checkout.begin` | `begin_checkout` |
| `checkout.payment_info` | `add_payment_info` |
| `checkout.purchase` | `purchase` |
| Custom events | Their name, with dots replaced by underscores |

Every event carries its `params` and shared parameters, plus `content_id`, `value`, `currency`, `transaction_id` and `items` when given. String values are cut at 100 characters.

## Development

```bash
npm install
npm run build
npm test
npm run lint
npm run typecheck
```

Releases are managed with [Changesets](https://github.com/changesets/changesets): add a changeset with `npm run changeset`, and the release workflow publishes merged versions to npm.

## License

[MIT](https://github.com/trackwire/google-analytics/blob/master/LICENSE)
