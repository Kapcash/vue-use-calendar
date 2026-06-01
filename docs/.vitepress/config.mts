import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'vue-use-calendar',
  description: 'Calendar & dates composables for Vue 3',
  themeConfig: {
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Introduction', link: '/guide/introduction' },
          { text: 'Getting Started', link: '/guide/getting-started' },
          { text: 'Monthly Calendar', link: '/guide/monthly-calendar' },
          { text: 'Weekly Calendar', link: '/guide/weekly-calendar' },
          { text: 'Selection Modes', link: '/guide/selection-modes' },
          { text: 'Date Bounds', link: '/guide/date-bounds' },
          { text: 'Localization', link: '/guide/localization' },
          { text: 'Custom Metadata', link: '/guide/custom-metadata' }
        ]
      },
      {
        text: 'Examples',
        items: [
          { text: 'Basic Month', link: '/examples/basic-month' },
          { text: 'Date Picker', link: '/examples/date-picker' },
          { text: 'Date Picker (2 Months)', link: '/examples/date-picker-two-months' },
          { text: 'Date Range', link: '/examples/date-range' },
          { text: 'Multiple Selection', link: '/examples/multiple-selection' },
          { text: 'Week View', link: '/examples/week-view' },
          { text: 'Price Calendar', link: '/examples/price-calendar' }
        ]
      },
      {
        text: 'API',
        items: [
          { text: 'useCalendar', link: '/api/use-calendar' },
          { text: 'useMonthlyCalendar', link: '/api/use-monthly-calendar' },
          { text: 'useWeeklyCalendar', link: '/api/use-weekly-calendar' },
          { text: 'useWeekdays', link: '/api/use-weekdays' },
          { text: 'useMonthsList', link: '/api/use-months-list' },
          { text: 'useYearsList', link: '/api/use-years-list' },
          { text: 'CalendarDay', link: '/api/calendar-day' },
          { text: 'Types', link: '/api/types' }
        ]
      }
    ]
  }
})