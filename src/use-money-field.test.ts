import { describe, it, expect, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ChangeEvent } from "react";
import { useMoneyField } from "./use-money-field";

const change = (value: string) => ({ target: { value } }) as ChangeEvent<HTMLInputElement>;

describe("useMoneyField", () => {
  it("formats the initial cents as dollars", () => {
    const { result } = renderHook(() => useMoneyField(650, vi.fn()));
    expect(result.current.value).toBe("6.50");
  });

  it("starts empty for undefined cents", () => {
    const { result } = renderHook(() => useMoneyField(undefined, vi.fn()));
    expect(result.current.value).toBe("");
  });

  it("commits parsed cents on change and keeps the raw text", () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useMoneyField(undefined, onCommit));
    act(() => result.current.onChange(change("6.5")));
    expect(onCommit).toHaveBeenCalledWith(650);
    expect(result.current.value).toBe("6.5");
  });

  it("commits undefined when the field is cleared", () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useMoneyField(100, onCommit));
    act(() => result.current.onChange(change("")));
    expect(onCommit).toHaveBeenCalledWith(undefined);
  });

  it("does not commit invalid or negative input but keeps the text", () => {
    const onCommit = vi.fn();
    const { result } = renderHook(() => useMoneyField(100, onCommit));
    act(() => result.current.onChange(change("abc")));
    act(() => result.current.onChange(change("-5")));
    expect(onCommit).not.toHaveBeenCalled();
    expect(result.current.value).toBe("-5");
  });

  it("reformats to the canonical string on blur", () => {
    const { result, rerender } = renderHook(
      ({ cents }) => useMoneyField(cents, vi.fn()),
      { initialProps: { cents: undefined as number | undefined } },
    );
    act(() => result.current.onFocus());
    act(() => result.current.onChange(change("6.5")));
    rerender({ cents: 650 });
    expect(result.current.value).toBe("6.5");
    act(() => result.current.onBlur());
    expect(result.current.value).toBe("6.50");
  });

  it("resyncs from an external cents change only while unfocused", () => {
    const { result, rerender } = renderHook(
      ({ cents }) => useMoneyField(cents, vi.fn()),
      { initialProps: { cents: 100 as number | undefined } },
    );
    rerender({ cents: 250 });
    expect(result.current.value).toBe("2.50");
    act(() => result.current.onFocus());
    act(() => result.current.onChange(change("9")));
    rerender({ cents: 300 });
    expect(result.current.value).toBe("9");
    rerender({ cents: undefined });
    act(() => result.current.onBlur());
    expect(result.current.value).toBe("");
  });
});
