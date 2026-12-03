import { CustomEvent, truncateStrings } from '@trackwire/core';
import type {
  CatalogEvent,
  CommerceEventName,
  ConsentCategory,
  DriverContext,
  EventRegistrar,
  TrackingDriver,
  TrackingDriverConfig,
  TrackingEvent,
  TrackingItem,
  TrackingParams,
} from '@trackwire/core';

declare module '@trackwire/core' {
  interface TrackingDriverConfigs {
    'google-analytics': GoogleAnalyticsConfig
  }
}

export interface GoogleAnalyticsConfig {
  measurementId?: string
  tagManagerId?: string
}

type Gtag = (...args: unknown[]) => void;

interface GtagWindow {
  dataLayer?: unknown[]
  gtag?: Gtag
}

const PARAM_VALUE_LIMIT = 100;

const COMMERCE_EVENTS: Record<CommerceEventName, string> = {
  'item.view': 'view_item',
  'cart.add': 'add_to_cart',
  'cart.remove': 'remove_from_cart',
  'checkout.begin': 'begin_checkout',
  'checkout.payment_info': 'add_payment_info',
  'checkout.purchase': 'purchase',
};

export class GoogleAnalyticsDriver implements TrackingDriver {
  static readonly driver = 'google-analytics';

  private constructor(
    readonly category: ConsentCategory,
    private readonly measurementId: string | undefined,
    private readonly tagManagerId: string | undefined,
  ) {}

  static create({ category = 'analytics', measurementId, tagManagerId }: TrackingDriverConfig<'google-analytics'>): GoogleAnalyticsDriver | null {
    return measurementId || tagManagerId ? new GoogleAnalyticsDriver(category, measurementId, tagManagerId) : null;
  }

  boot({ consent, scripts }: DriverContext): void {
    const trigger = consent.trigger(this.category);
    const attributes = { 'data-category': this.category };
    const { measurementId, tagManagerId } = this;

    if (tagManagerId) {
      scripts.load({
        key: 'googleTagManager',
        src: withId('https://www.googletagmanager.com/gtm.js', tagManagerId),
        attributes,
        beforeLoad: initTagManager,
      }, trigger);
    }

    if (measurementId) {
      scripts.load({
        key: 'googleAnalytics',
        src: withId('https://www.googletagmanager.com/gtag/js', measurementId),
        attributes,
        beforeLoad: () => initAnalytics(measurementId),
      }, trigger);
    }
  }

  subscribe(events: EventRegistrar): void {
    events.listen('auth.login', event => this.send('login', event, { method: event.data.method }));
    events.listen('auth.register', event => this.send('sign_up', event, { method: event.data.method }));
    events.listen('content.share', event => this.send('share', event, {
      method: event.data.method,
      content_type: event.data.contentType,
      item_id: event.data.id ?? undefined,
    }));
    events.listen('search.submit', event => this.send('search', event, { search_term: event.data.term }));
    events.listen('wishlist.add', event => this.send('add_to_wishlist', event, {
      content_type: event.data.contentType,
      items: [{ item_id: String(event.data.id) }],
    }));

    for (const [name, gaName] of Object.entries(COMMERCE_EVENTS) as Array<[CommerceEventName, string]>) {
      events.listen(name, event => this.send(gaName, event, commerce(event)));
    }

    events.listen(CustomEvent, event => this.send(event.name.replaceAll('.', '_'), event));
  }

  private send(name: string, event: TrackingEvent, params: TrackingParams = {}): void {
    const gtag = (window as Window & GtagWindow).gtag;
    if (!gtag) return;

    gtag('event', name, truncateStrings({ ...this.params(event), ...params }, PARAM_VALUE_LIMIT));
  }

  private params({ data, params, currency }: TrackingEvent): TrackingParams {
    return {
      ...params,
      content_id: data.id ?? undefined,
      currency: data.value !== undefined ? currency : undefined,
      value: data.value,
      transaction_id: data.transactionId,
      items: data.items?.map(toItem),
    };
  }
}

function commerce({ data, currency }: CatalogEvent<CommerceEventName>): TrackingParams {
  return { currency, value: data.value, transaction_id: data.transactionId, items: data.items?.map(toItem) };
}

function toItem(item: TrackingItem): TrackingParams {
  return {
    item_id: item.id,
    item_name: item.name,
    item_variant: item.variant,
    item_category: item.category,
    item_brand: item.brand,
    price: item.price,
    quantity: item.quantity,
  };
}

function withId(url: string, id: string): string {
  return `${url}?id=${encodeURIComponent(id)}`;
}

function initDataLayer(): unknown[] {
  const target = window as Window & GtagWindow;
  const dataLayer = target.dataLayer ??= [];

  target.gtag = function () {
    // gtag.js only processes Arguments objects pushed to the data layer.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };

  return dataLayer;
}

function initTagManager(): void {
  initDataLayer().push({ 'gtm.start': Date.now(), 'event': 'gtm.js' });
}

function initAnalytics(measurementId: string): void {
  initDataLayer();

  const gtag = (window as Window & GtagWindow).gtag!;
  gtag('js', new Date());
  gtag('config', measurementId);
}
