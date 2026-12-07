<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/trackwire/.github/master/profile/assets/images/logo/dark/logo.svg">
    <img alt="TrackWire" src="https://raw.githubusercontent.com/trackwire/.github/master/profile/assets/images/logo/light/logo.svg" width="230" height="60">
  </picture>
</p>

# @trackwire/google-analytics

[![CI](https://github.com/trackwire/google-analytics/actions/workflows/ci.yml/badge.svg)](https://github.com/trackwire/google-analytics/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@trackwire/google-analytics?color=0d9488)](https://www.npmjs.com/package/@trackwire/google-analytics)
[![Bundle size](https://img.shields.io/bundlejs/size/@trackwire/google-analytics?color=0d9488)](https://bundlejs.com/?q=@trackwire/google-analytics)
[![Dependencies](https://img.shields.io/badge/dependencies-0-0d9488)](https://www.npmjs.com/package/@trackwire/google-analytics?activeTab=dependencies)
[![TypeScript](https://img.shields.io/badge/types-included-0d9488?logo=typescript&logoColor=white)](https://www.npmjs.com/package/@trackwire/google-analytics)
[![License](https://img.shields.io/badge/license-MIT-0d9488)](https://github.com/trackwire/google-analytics/blob/master/LICENSE)

Google Analytics 4 and Google Tag Manager driver for [TrackWire](https://github.com/trackwire/core).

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

### Account

| Event | Google Analytics event | Added parameters |
|---|---|---|
| `auth.register` | `sign_up` | `method` |
| `auth.login` | `login` | `method` |
| `tutorial.begin` | `tutorial_begin` | |
| `tutorial.complete` | `tutorial_complete` | |

### Content and community

| Event | Google Analytics event | Added parameters |
|---|---|---|
| `search.submit` | `search` | `search_term` |
| `content.select` | `select_content` | `content_type` |
| `content.share` | `share` | `method`, `content_type`, `item_id` |
| `content.save` | `content_save` | `content_type` |
| `content.rate` | `content_rate` | `content_type`, `rating` |
| `file.download` | `file_download` | `file_name` |
| `video.watch` | `video_watch` | `video_title` |
| `group.join` | `join_group` | `group_id` |
| `user.invite` | `user_invite` | `method` |

Google Analytics collects file downloads by itself when enhanced measurement is on. Turn its file downloads option off when you dispatch `file.download`, or they are counted twice.

### Products

| Event | Google Analytics event | Added parameters |
|---|---|---|
| `item_list.view` | `view_item_list` | `item_list_name` |
| `item.select` | `select_item` | `item_list_name`, `items` |
| `item.view` | `view_item` | |
| `item.customize` | `item_customize` | |
| `promotion.view` | `view_promotion` | `promotion_id`, `promotion_name` |
| `promotion.select` | `select_promotion` | `promotion_id`, `promotion_name` |
| `wishlist.add` | `add_to_wishlist` | `content_type`, `items` |

### Cart and checkout

| Event | Google Analytics event | Added parameters |
|---|---|---|
| `cart.add` | `add_to_cart` | |
| `cart.remove` | `remove_from_cart` | |
| `cart.view` | `view_cart` | |
| `checkout.begin` | `begin_checkout` | |
| `checkout.shipping_info` | `add_shipping_info` | |
| `checkout.payment_info` | `add_payment_info` | |
| `checkout.purchase` | `purchase` | |
| `order.refund` | `refund` | |

### Subscriptions and donations

| Event | Google Analytics event | Added parameters |
|---|---|---|
| `subscription.begin` | `subscription_begin` | |
| `trial.begin` | `trial_begin` | |
| `donation.complete` | `donation_complete` | |

### Leads

| Event | Google Analytics event | Added parameters |
|---|---|---|
| `lead.submit` | `generate_lead` | |
| `application.submit` | `application_submit` | |
| `contact.begin` | `contact_begin` | `method` |
| `appointment.book` | `appointment_book` | |
| `location.find` | `location_find` | |

### Custom events and parameters

Custom events are sent under their name, with dots replaced by underscores. Every event carries its `params` and shared parameters, plus `content_id`, `value`, `currency`, `transaction_id` and `items` when given. String values are cut at 100 characters.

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
