---
layout: home

hero:
  name: vue-use-calendar
  text: Headless calendar composables for Vue 3
  tagline: The date logic, selection state and keyboard model of a calendar or date picker. You write the markup and the CSS.
  image:
    src: /logo.svg
    alt: vue-use-calendar
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/kapcash/vue-use-calendar

features:
  - icon: 🧩
    title: Headless
    details: No components, no markup, no CSS. The library returns reactive days and functions; every pixel is yours.
  - icon: 📅
    title: Monthly and weekly views
    details: Month grids and week strips with the same API shape. Show several months or weeks at once, and step by any number of them.
  - icon: ✅
    title: Three selection modes
    details: Single, range and multiple, with min/max range, selection caps, read-only and required fields. Every refused gesture reports a typed reason.
  - icon: ♿
    title: Accessible by default
    details: dayAttrs gives each cell its data and ARIA attributes and a roving tabindex. One onKeydown implements the full ARIA grid keyboard model.
  - icon: 🖥️
    title: SSR-safe
    details: No DOM access anywhere. Inject today and the server and the client render the same calendar.
  - icon: 🔤
    title: Typed metadata
    details: Attach prices, availability or anything else to every day with meta. Its type flows through every CalendarDay.
  - icon: 🌍
    title: date-fns v4 locales
    details: Month and weekday names, week numbering and the default week start all follow the date-fns locale you pass.
---

<div style="max-width:900px; margin:40px auto 0; padding:0 24px; text-align:center">
  <p style="color:var(--vp-c-text-2); font-size:15px; margin-top:12px">
    Built with ❤️ by <a href="https://kapcash.dev" style="color:var(--vp-c-brand-1)">Kapcash</a> · MIT License
  </p>
</div>
