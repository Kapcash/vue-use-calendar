import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitepress';
import llmstxt, { copyOrDownloadAsMarkdownButtons } from 'vitepress-plugin-llms';
import { playgroundUrlPlugin } from './playground';

const repo = 'https://github.com/kapcash/vue-use-calendar';

export default defineConfig({
  title: 'vue-use-calendar',
  description: 'Headless calendar and date-picker composables for Vue 3.',
  base: '/vue-use-calendar/',
  cleanUrls: true,
  lastUpdated: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/vue-use-calendar/logo.svg' }]],

  markdown: {
    config(md) {
      md.use(copyOrDownloadAsMarkdownButtons);
    },
  },

  vite: {
    resolve: {
      alias: {
        // Demos import the package by name, exactly as a consumer would.
        'vue-use-calendar': fileURLToPath(new URL('../../lib/index.ts', import.meta.url)),
      },
    },
    plugins: [
      playgroundUrlPlugin(),
      llmstxt({
        description: 'Headless calendar and date-picker composables for Vue 3',
        ignoreFiles: ['index.md'],
      }),
    ],
  },

  themeConfig: {
    logo: '/logo.svg',
    nav: [
      { text: 'Guide', link: '/guide/introduction', activeMatch: '/guide/' },
      { text: 'Examples', link: '/examples/basic-month', activeMatch: '/examples/' },
      { text: 'API', link: '/api/use-calendar', activeMatch: '/api/' },
      {
        text: '1.0',
        items: [
          { text: 'Changelog', link: `${repo}/blob/main/CHANGELOG.md` },
          { text: 'Migrating from 0.0.2', link: '/guide/migration' },
        ],
      },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'What is vue-use-calendar?', link: '/guide/introduction' },
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Core concepts', link: '/guide/core-concepts' },
          ],
        },
        {
          text: 'Views',
          items: [
            { text: 'Monthly calendar', link: '/guide/monthly-calendar' },
            { text: 'Weekly calendar', link: '/guide/weekly-calendar' },
            { text: 'Several periods at once', link: '/guide/multiple-periods' },
          ],
        },
        {
          text: 'Selection',
          items: [
            { text: 'Selection modes', link: '/guide/selection-modes' },
            { text: 'Constraints and rejections', link: '/guide/constraints' },
            { text: 'Presets', link: '/guide/presets' },
            { text: 'Two-way binding (v-model)', link: '/guide/v-model' },
          ],
        },
        {
          text: 'Days',
          items: [
            { text: 'Bounds and availability', link: '/guide/date-bounds' },
            { text: 'Custom metadata', link: '/guide/custom-metadata' },
            { text: 'Localization', link: '/guide/localization' },
          ],
        },
        {
          text: 'Going further',
          items: [
            { text: 'Accessibility and keyboard', link: '/guide/accessibility' },
            { text: 'SSR and the clock', link: '/guide/ssr' },
            { text: 'Migrating from 0.0.2', link: '/guide/migration' },
          ],
        },
      ],
      '/examples/': [
        {
          text: 'Pickers',
          items: [
            { text: 'Basic month', link: '/examples/basic-month' },
            { text: 'Date picker', link: '/examples/date-picker' },
            { text: 'Date range', link: '/examples/date-range' },
            { text: 'Two-month range', link: '/examples/two-months' },
            { text: 'Multiple dates', link: '/examples/multiple-selection' },
            { text: 'Month and year picker', link: '/examples/month-year-picker' },
          ],
        },
        {
          text: 'Real-world',
          items: [
            { text: 'Booking calendar', link: '/examples/booking-calendar' },
            { text: 'Price calendar', link: '/examples/price-calendar' },
            { text: 'Week planner', link: '/examples/week-view' },
            { text: 'Form with v-model', link: '/examples/v-model' },
          ],
        },
        {
          text: 'Accessibility and i18n',
          items: [
            { text: 'Accessible keyboard grid', link: '/examples/keyboard-grid' },
            { text: 'Localization and RTL', link: '/examples/localization' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'Composables',
          items: [
            { text: 'useCalendar', link: '/api/use-calendar' },
            { text: 'useMonthlyCalendar', link: '/api/use-monthly-calendar' },
            { text: 'useWeeklyCalendar', link: '/api/use-weekly-calendar' },
            { text: 'useWeekdays', link: '/api/use-weekdays' },
            { text: 'useMonthsList', link: '/api/use-months-list' },
            { text: 'useYearsList', link: '/api/use-years-list' },
          ],
        },
        {
          text: 'Model',
          items: [
            { text: 'CalendarDay', link: '/api/calendar-day' },
            { text: 'dayAttrs', link: '/api/day-attrs' },
            { text: 'Types', link: '/api/types' },
            { text: 'Utilities', link: '/api/utilities' },
          ],
        },
      ],
    },

    socialLinks: [{ icon: 'github', link: repo }],
    editLink: { pattern: `${repo}/edit/main/docs/:path`, text: 'Edit this page on GitHub' },
    footer: { message: 'Released under the MIT License.' },
  },
});
