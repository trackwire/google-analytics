import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tracker } from '@trackwire/core';
import type { TrackingDriverConfig } from '@trackwire/core';
import { FakeConsentDriver, FakeScriptLoader } from '@trackwire/core/testing';
import { GoogleAnalyticsDriver } from '../src';

type GtagWindow = Window & { dataLayer?: unknown[], gtag?: (...args: unknown[]) => void };

const target = window as GtagWindow;

function makeTracker(config: Partial<TrackingDriverConfig<'google-analytics'>> = {}, accepted = ['necessary', 'analytics']) {
  const scripts = new FakeScriptLoader();
  const consent = new FakeConsentDriver(accepted);
  const tracker = new Tracker({
    currency: 'TRY',
    drivers: { ga: { driver: 'google-analytics', measurementId: 'G-TEST', ...config } },
  }, scripts).extend(GoogleAnalyticsDriver);

  tracker.consent.extend('none', () => consent);
  tracker.shareParams(() => ({ app_platform: 'web' }));
  tracker.boot();

  return { tracker, scripts, consent };
}

function spyGtag() {
  const gtag = vi.fn();
  target.gtag = gtag;
  return gtag;
}

const commerce = {
  value: 300,
  quantity: 2,
  transactionId: 'order-1',
  items: [{ id: '12', name: 'Concert', variant: 'VIP', category: 'Music', brand: 'Org', price: 150, quantity: 2 }],
  content: { id: 12, title: 'Concert' },
};

const gaItems = [{ item_id: '12', item_name: 'Concert', item_variant: 'VIP', item_category: 'Music', item_brand: 'Org', price: 150, quantity: 2 }];

describe('GoogleAnalyticsDriver', () => {
  afterEach(() => {
    delete target.gtag;
    delete target.dataLayer;
  });

  it('needs a measurement id or a tag manager id', () => {
    expect(GoogleAnalyticsDriver.create({ driver: 'google-analytics' })).toBeNull();
  });

  it('sets up gtag before loading the scripts behind consent', () => {
    const { scripts } = makeTracker({ tagManagerId: 'GTM-TEST' });

    expect(scripts.scripts.get('googleTagManager')!.script.src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TEST');
    expect(scripts.scripts.get('googleTagManager')!.script.attributes).toEqual({ 'data-category': 'analytics' });
    expect(scripts.scripts.get('googleAnalytics')!.script.src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST');
    expect(scripts.scripts.get('googleAnalytics')!.script.attributes).toEqual({ 'data-category': 'analytics' });
    expect(scripts.scripts.get('googleAnalytics')!.trigger).toBeInstanceOf(Promise);

    const [gtm, js, config] = target.dataLayer!;
    expect(gtm).toEqual({ 'gtm.start': expect.any(Number), 'event': 'gtm.js' });
    expect(Object.prototype.toString.call(js)).toBe('[object Arguments]');
    expect(Array.from(js as ArrayLike<unknown>)).toEqual(['js', expect.any(Date)]);
    expect(Array.from(config as ArrayLike<unknown>)).toEqual(['config', 'G-TEST']);
  });

  it('tags its scripts with the configured consent category', () => {
    const { scripts } = makeTracker({ category: 'necessary' }, ['necessary']);

    const analytics = scripts.scripts.get('googleAnalytics')!;
    expect(analytics.script.attributes).toEqual({ 'data-category': 'necessary' });
    expect(analytics.trigger).toBeUndefined();
  });

  it('translates catalog events to recommended events', () => {
    const { tracker } = makeTracker();
    const gtag = spyGtag();

    tracker.dispatch('auth.login', { method: 'google' });
    tracker.dispatch('content.share', { method: 'copy', contentType: 'event', id: 7 }, { as: 'event.share' });
    tracker.dispatch('search.submit', { term: 'concert', params: { result_type: 'events', result_count: 3 } });
    tracker.dispatch('wishlist.add', { contentType: 'event', id: 9, params: { type: 'event' } });

    expect(gtag.mock.calls).toEqual([
      ['event', 'login', { app_platform: 'web', content_id: undefined, currency: undefined, value: undefined, transaction_id: undefined, items: undefined, method: 'google' }],
      ['event', 'share', { app_platform: 'web', content_id: 7, currency: undefined, value: undefined, transaction_id: undefined, items: undefined, method: 'copy', content_type: 'event', item_id: 7 }],
      ['event', 'search', { result_type: 'events', result_count: 3, app_platform: 'web', content_id: undefined, currency: undefined, value: undefined, transaction_id: undefined, items: undefined, search_term: 'concert' }],
      ['event', 'add_to_wishlist', { type: 'event', app_platform: 'web', content_id: 9, currency: undefined, value: undefined, transaction_id: undefined, content_type: 'event', items: [{ item_id: '9' }] }],
    ]);
  });

  it('sends ecommerce parameters for commerce events', () => {
    const { tracker } = makeTracker();
    const gtag = spyGtag();

    tracker.dispatch('checkout.purchase', commerce, { as: 'order.payment.success' });
    tracker.dispatch('cart.remove', { value: 0, items: [] });

    expect(gtag.mock.calls).toEqual([
      ['event', 'purchase', { app_platform: 'web', content_id: undefined, currency: 'TRY', value: 300, transaction_id: 'order-1', items: gaItems }],
      ['event', 'remove_from_cart', { app_platform: 'web', content_id: undefined, currency: 'TRY', value: 0, transaction_id: undefined, items: [] }],
    ]);
  });

  it('sends catalog events without a recommended event under their own name', () => {
    const { tracker } = makeTracker();
    const gtag = spyGtag();

    tracker.dispatch('content.rate', { contentType: 'event', id: 7, rating: 5 });
    tracker.dispatch('file.download', { fileName: 'ticket.pdf' });
    tracker.dispatch('group.join', { id: 3 });
    tracker.dispatch('item_list.view', { listName: 'Weekend', items: commerce.items });
    tracker.dispatch('item.select', { id: 12, listName: 'Weekend' });
    tracker.dispatch('promotion.view', { id: 'summer-1', name: 'Summer' });
    tracker.dispatch('order.refund', { value: 300, transactionId: 'order-1' });
    tracker.dispatch('lead.submit');
    tracker.dispatch('subscription.begin', { value: 90 });
    tracker.dispatch('contact.begin', { method: 'phone' });

    expect(gtag.mock.calls).toEqual([
      ['event', 'content_rate', { app_platform: 'web', content_id: 7, content_type: 'event', rating: 5 }],
      ['event', 'file_download', { app_platform: 'web', file_name: 'ticket.pdf' }],
      ['event', 'join_group', { app_platform: 'web', content_id: 3, group_id: '3' }],
      ['event', 'view_item_list', { app_platform: 'web', items: gaItems, item_list_name: 'Weekend' }],
      ['event', 'select_item', { app_platform: 'web', content_id: 12, item_list_name: 'Weekend', items: [{ item_id: '12' }] }],
      ['event', 'view_promotion', { app_platform: 'web', content_id: 'summer-1', promotion_id: 'summer-1', promotion_name: 'Summer' }],
      ['event', 'refund', { app_platform: 'web', currency: 'TRY', value: 300, transaction_id: 'order-1' }],
      ['event', 'generate_lead', { app_platform: 'web' }],
      ['event', 'subscription_begin', { app_platform: 'web', currency: 'TRY', value: 90 }],
      ['event', 'contact_begin', { app_platform: 'web', method: 'phone' }],
    ]);
  });

  it('sends custom events under their own name', () => {
    const { tracker } = makeTracker();
    const gtag = spyGtag();

    tracker.dispatch('story.open', { id: 4, params: { ring: 'r'.repeat(120) } });

    expect(gtag).toHaveBeenCalledWith('event', 'story_open', {
      ring: 'r'.repeat(100),
      app_platform: 'web',
      content_id: 4,
      currency: undefined,
      value: undefined,
      transaction_id: undefined,
      items: undefined,
    });
  });

  it('sends nothing without analytics consent', () => {
    const { tracker } = makeTracker({}, ['necessary']);
    const gtag = spyGtag();

    tracker.dispatch('auth.login', { method: 'google' });

    expect(gtag).not.toHaveBeenCalled();
  });
});
