export const FORM_INPUT_COPY: Record<string, Record<string,string>>;
export function parseDateInput(value:string,locale?:string):string|null;
export function formatDateInput(value:string,locale?:string):string;
export function parseTimeInput(value:string):string|null;
export function parseMonthInput(value:string,locale?:string):string|null;
export function formatMonthInput(value:string,locale?:string):string;
export function dateInputAttributes(kind:string,locale:string,value?:string):string;
export function validateLocalizedForm(form:HTMLFormElement,locale?:string):{field:HTMLInputElement;message:string}|null;

export function parseDecimalInput(value:string):number|null;
