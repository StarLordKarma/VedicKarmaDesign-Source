import React from "react";
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalizedTemporalInput, localizedValidationHandlers } from "./LocalizedTemporalInput";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("page-localized temporal fields", () => {
  it.each([
    ["en", "MM/DD/YYYY", "04/12/1990"],
    ["es", "DD/MM/AAAA", "12/04/1990"],
    ["de", "TT.MM.JJJJ", "12.04.1990"],
    ["ru", "ДД.ММ.ГГГГ", "12.04.1990"],
  ] as const)("keeps %s hints and ISO values with a Russian browser", (locale, placeholder, text) => {
    vi.spyOn(window.navigator, "language", "get").mockReturnValue("ru-RU");
    const changed = vi.fn();
    render(<LocalizedTemporalInput aria-label="Date" type="date" locale={locale} value="" onValueChange={changed} />);
    const input = screen.getByLabelText("Date");
    expect(input.getAttribute("placeholder")).toBe(placeholder);
    expect(input.getAttribute("type")).toBe("text");
    fireEvent.change(input, { target: { value: text } });
    expect(changed).toHaveBeenLastCalledWith("1990-04-12");
  });
  it("rejects an impossible date without changing a filter", () => {
    const changed = vi.fn();
    render(<LocalizedTemporalInput aria-label="Date" type="date" locale="de" value="2000-02-29" onValueChange={changed} />);
    const input = screen.getByLabelText("Date");
    fireEvent.change(input, { target: { value: "31.02.2000" } }); fireEvent.blur(input);
    expect(changed).not.toHaveBeenCalled();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBeTruthy();
  });
});

it("localizes native owner-form errors and clears them after editing", () => {
 render(<form {...localizedValidationHandlers("es")}><input aria-label="Email" type="email" required /></form>);
 const input = screen.getByLabelText("Email") as HTMLInputElement;
 fireEvent.invalid(input); expect(input.validationMessage).toBe("Completa este campo.");
 fireEvent.input(input, {target:{value:"test@example.com"}}); expect(input.validationMessage).toBe("");
});

it("does not leave stale errors after another field changes or the form resets", () => {
 render(<form aria-label="Owner form" {...localizedValidationHandlers("en")}><input aria-label="Amount" type="number" min="0" defaultValue="-1" /><input aria-label="Currency" /></form>);
 const amount=screen.getByLabelText("Amount") as HTMLInputElement;
 fireEvent.invalid(amount); expect(amount.validity.customError).toBe(true);
 amount.value="12"; fireEvent.input(screen.getByLabelText("Currency"),{target:{value:"USD"}});
 expect(amount.validity.valid).toBe(true);
 amount.value="-1";fireEvent.invalid(amount);fireEvent.reset(screen.getByRole("form"));
 expect(amount.validity.customError).toBe(false);
});

it("blocks saving an owner form while a typed calendar date is invalid", () => {
 render(<form aria-label="Edit client" {...localizedValidationHandlers("en")}><LocalizedTemporalInput aria-label="Birth date" type="date" locale="en" value="2000-02-29" onValueChange={() => {}} /><input aria-label="Other field" /></form>);
 const date=screen.getByLabelText("Birth date");
 fireEvent.change(date,{target:{value:"02/31/2000"}});fireEvent.blur(date);
 expect((screen.getByRole("form") as HTMLFormElement).checkValidity()).toBe(false);
 fireEvent.input(screen.getByLabelText("Other field"),{target:{value:"Updated"}});
 expect((screen.getByRole("form") as HTMLFormElement).checkValidity()).toBe(false);
 fireEvent.change(date,{target:{value:"03/01/2000"}});fireEvent.blur(date);
 expect((screen.getByRole("form") as HTMLFormElement).checkValidity()).toBe(true);
});
