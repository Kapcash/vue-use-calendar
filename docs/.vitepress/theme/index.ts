import DefaultTheme from 'vitepress/theme';
import './custom.css';
import type { Theme } from 'vitepress';
import DemoBasicMonth from '../../components/DemoBasicMonth.vue';
import DemoPriceCalendar from '../../components/DemoPriceCalendar.vue';
import DemoDatePicker from '../../components/DemoDatePicker.vue';
import DemoDatePickerTwoMonths from '../../components/DemoDatePickerTwoMonths.vue';
import DemoRangePicker from '../../components/DemoRangePicker.vue';
import DemoMultiple from '../../components/DemoMultiple.vue';
import DemoWeekCalendar from '../../components/DemoWeekCalendar.vue';
import DemoLocalization from '../../components/DemoLocalization.vue';

export default {
  ...DefaultTheme,
  enhanceApp({ app }) {
    app.component('DemoBasicMonth', DemoBasicMonth);
    app.component('DemoPriceCalendar', DemoPriceCalendar);
    app.component('DemoDatePicker', DemoDatePicker);
    app.component('DemoDatePickerTwoMonths', DemoDatePickerTwoMonths);
    app.component('DemoRangePicker', DemoRangePicker);
    app.component('DemoMultiple', DemoMultiple);
    app.component('DemoWeekCalendar', DemoWeekCalendar);
    app.component('DemoLocalization', DemoLocalization);
  }
} satisfies Theme;