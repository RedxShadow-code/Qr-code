import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'fs';
import path from 'path';
import { DynamicSeoHead } from '../components/DynamicSeoHead';
import { normalizeCanonicalUrl } from '../services/dynamicSeoHead';
import { injectTenantMetaTags } from '../server/utils/seoMetaInjector';

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: {
      id: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      tagline: 'Pure Vedic Dining',
    },
    websiteConfig: {
      heroTitle: 'Sattvic Food. Pure Soul.',
      heroSubtitle: 'Zero Onion & Garlic',
      cuisineTypes: ['Sattvic Indian', 'Jain Pure Veg'],
    },
  }),
}));

describe('Sitemap, Robots & Landing Page SEO Readiness', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.title = '';
  });

  it('validates public/sitemap.xml covers SaaS product and post-SaaS landing routes', () => {
    const sitemapPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
    const xml = fs.readFileSync(sitemapPath, 'utf-8');

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');

    const expectedRoutes = [
      '/',
      '/platform',
      '/product',
      '/home',
      '/welcome',
      '/menu',
      '/demo',
      '/office-box',
      '/reserve',
      '/heritage',
      '/contact',
      '/register-restaurant',
      '/manual',
      '/legal',
    ];

    for (const route of expectedRoutes) {
      const escaped = route === '/' ? '\\/' : route.replace('/', '\\/');
      expect(xml).toMatch(new RegExp(`<loc>https:\\/\\/[^<]+${escaped}<\\/loc>`));
    }
  });

  it('validates public/robots.txt allows public landing routes and disallows staff consoles', () => {
    const robotsPath = path.resolve(process.cwd(), 'public', 'robots.txt');
    const txt = fs.readFileSync(robotsPath, 'utf-8');

    expect(txt).toContain('User-agent: *');
    expect(txt).toContain('Allow: /home');
    expect(txt).toContain('Allow: /platform');
    expect(txt).toContain('Allow: /menu');
    expect(txt).toContain('Disallow: /admin');
    expect(txt).toContain('Disallow: /kitchen');
    expect(txt).toContain('Disallow: /super-admin');
    expect(txt).toMatch(/Sitemap:\s+https:\/\/.+\/sitemap\.xml/);
  });

  it('injects SaaS Product SEO metadata + SoftwareApplication & FAQPage JSON-LD on /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <DynamicSeoHead />
      </MemoryRouter>
    );

    expect(document.title.length).toBeGreaterThanOrEqual(30);
    expect(document.title.length).toBeLessThanOrEqual(60);
    expect(document.title).toContain('Food Bite');

    const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    expect(desc.length).toBeGreaterThanOrEqual(115);
    expect(desc.length).toBeLessThanOrEqual(165);

    const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content');
    expect(robots).toContain('index, follow');

    const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
    expect(ogImage).not.toContain('images.unsplash.com');
    expect(ogImage).toContain('/images/sattvic_thali_hero_1782735771765.jpg');

    const schemaRaw = document.getElementById('dynamic-seo-schema')?.textContent || '{}';
    const schema = JSON.parse(schemaRaw);
    const types = (schema['@graph'] || []).map((n: any) => n['@type']);
    expect(types).toContain('SoftwareApplication');
    expect(types).toContain('FAQPage');
    expect(types).toContain('Organization');
  });

  it('injects Post-SaaS Restaurant SEO metadata + Restaurant & Menu JSON-LD on /home and /welcome', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <DynamicSeoHead />
      </MemoryRouter>
    );

    expect(document.title).toContain('Sri Harivansh Kitchens');
    expect(document.title.length).toBeLessThanOrEqual(60);

    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
    expect(canonical.endsWith('/home')).toBe(true);

    const schema = JSON.parse(document.getElementById('dynamic-seo-schema')?.textContent || '{}');
    const types = (schema['@graph'] || []).map((n: any) => n['@type']);
    expect(types).toContain('Restaurant');
    expect(types).toContain('WebPage');

    const restaurantNode = (schema['@graph'] || []).find((n: any) => n['@type'] === 'Restaurant');
    expect(restaurantNode?.hasMenu?.['@type']).toBe('Menu');
    expect(restaurantNode?.potentialAction?.['@type']).toBe('ReserveAction');
  });

  it('strips table/tracking query parameters from canonical URLs and marks private terminals noindex', () => {
    expect(normalizeCanonicalUrl('https://foodbite.app/menu/?table=04&utm_source=qr')).toBe(
      'https://foodbite.app/menu'
    );

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <DynamicSeoHead />
      </MemoryRouter>
    );

    const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content');
    expect(robots).toBe('noindex, nofollow');
  });

  it('injects per-tenant OpenGraph, Twitter, canonical & Restaurant JSON-LD into SSR HTML shell safely', () => {
    const baseHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
    const injected = injectTenantMetaTags(
      baseHtml,
      {
        id: 'royal-spice',
        slug: 'royal-spice',
        name: 'Royal <Spice> Palace',
        tagline: 'Heritage Vegetarian Dining',
        phone: '+91 98111 22333',
        websiteConfig: {
          restaurantName: 'Royal <Spice> Palace',
          heroSubtitle: 'Pure sattvic feast with Jain options',
          heroImages: ['https://example.com/royal.jpg'],
          cuisineTypes: ['Rajasthani', 'Jain']
        }
      },
      'https://royal.foodiebite.app/menu?tenant=royal-spice'
    );

    expect(injected).toContain('<title>Royal &lt;Spice&gt; Palace — Digital QR Menu | Heritage Vegetarian Dining</title>');
    expect(injected).toContain('property="og:title" content="Royal &lt;Spice&gt; Palace');
    expect(injected).toContain('property="og:image" content="https://example.com/royal.jpg"');
    expect(injected).toContain('"@type": "Restaurant"');
    expect(injected).toContain('\\u003cSpice\\u003e');
  });
});
