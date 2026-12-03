import {describe,it,expect} from 'vitest';
import {JSDOM} from 'jsdom';
import {FORM_INPUT_COPY,parseDateInput,formatDateInput,parseTimeInput,parseMonthInput,formatMonthInput,parseDecimalInput,validateLocalizedForm} from '../reading-core/form-inputs.mjs';
import {renderPage} from '../reading-core/site.mjs';
import {renderFreePreview} from './free-preview-page';
describe.each(['en','ru','es','de'])('website-language form inputs %s',locale=>{
 it('round-trips dates and months independently of the browser language',()=>{
  for(const iso of ['1990-04-12','2000-02-29','2026-12-02'])expect(parseDateInput(formatDateInput(iso,locale),locale)).toBe(iso);
  expect(parseDateInput('2000-02-29',locale)).toBe('2000-02-29');
  expect(parseMonthInput(formatMonthInput('2026-12',locale),locale)).toBe('2026-12');
  expect(parseDateInput(locale==='en'?'02/29/1900':locale==='es'?'29/02/1900':'29.02.1900',locale)).toBeNull();
  expect(parseDateInput('2026-02-30',locale)).toBeNull();
  expect(parseTimeInput('23:59')).toBe('23:59');expect(parseTimeInput('24:00')).toBeNull();expect(parseTimeInput('14:60')).toBeNull();
 });
 it('renders explicit localized hints and disables OS validation bubbles',()=>{
  for(const html of [renderPage(locale),renderFreePreview(locale)]){
   const doc=new JSDOM(html).window.document;
   expect(doc.querySelectorAll('input[type=date],input[type=time],input[type=month]')).toHaveLength(0);
   for(const form of doc.querySelectorAll('form'))expect(form.noValidate).toBe(true);
   const date=doc.querySelector<HTMLInputElement>('[data-date-kind=date]')!;
   expect(date.placeholder).toBe(FORM_INPUT_COPY[locale].datePlaceholder);
   expect(date.title).toBe(FORM_INPUT_COPY[locale].dateHint);
  }
 });
 it('shows website-language required and email errors without browser messages',()=>{
  const doc=new JSDOM('<form novalidate><input required><input type=email></form>').window.document;
  const form=doc.querySelector('form')!;expect(validateLocalizedForm(form,locale)?.message).toBe(FORM_INPUT_COPY[locale].required);
  form.querySelector('input')!.value='Valid';form.querySelectorAll('input')[1].value='bad';
  expect(validateLocalizedForm(form,locale)?.message).toBe(FORM_INPUT_COPY[locale].email);
 });
});
it('does not silently swap day and month across language formats',()=>{
 expect(parseDateInput('04/12/1990','en')).toBe('1990-04-12');expect(parseDateInput('04/12/1990','es')).toBe('1990-12-04');
 expect(parseDateInput('04.12.1990','de')).toBe('1990-12-04');expect(parseDateInput('12.04.1990','ru')).toBe('1990-04-12');
 expect(parseDateInput('12/04/1990','de')).toBeNull();
});

describe('localized decimal coordinates',()=>{
 it('accepts decimal commas and dots without accepting malformed or empty numbers',()=>{
  expect(parseDecimalInput('12,5')).toBe(12.5);expect(parseDecimalInput('-12.5')).toBe(-12.5);
  for(const value of ['', ' ', '12,5,6', '1.2.3', 'NaN', 'Infinity', '12abc'])expect(parseDecimalInput(value)).toBeNull();
 });
 it.each(['en','ru','es','de'])('validates required and bounded coordinates in %s',locale=>{
  const doc=new JSDOM('<form novalidate><input required data-number-kind="decimal" data-min="-90" data-max="90"></form>').window.document;
  const form=doc.querySelector('form')!,field=doc.querySelector('input')!;
  expect(validateLocalizedForm(form,locale)?.message).toBe(FORM_INPUT_COPY[locale].required);
  for(const value of ['12,5,6','90,01','-90.01']){field.value=value;expect(validateLocalizedForm(form,locale)?.message).toBe(FORM_INPUT_COPY[locale].invalid);}
  for(const value of ['12,5','90','-90']){field.value=value;expect(validateLocalizedForm(form,locale)).toBeNull();}
 });
});
