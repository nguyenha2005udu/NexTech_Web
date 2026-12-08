import { act, renderHook } from "@testing-library/react";
import { useControllableState } from "./useControllableState";

describe("useControllableState<T>", () => {
  afterEach(() => jest.clearAllMocks());

  it("uncontrolled: bắt đầu từ defaultValue và tự cập nhật", () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useControllableState({ defaultValue: 1, onChange }));
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("controlled: giá trị lấy từ value, setter chỉ báo onChange", () => {
    const onChange = jest.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useControllableState({ value, defaultValue: "a", onChange }),
      { initialProps: { value: "x" } },
    );
    expect(result.current[0]).toBe("x");
    act(() => result.current[1]("y"));
    expect(onChange).toHaveBeenCalledWith("y");
    expect(result.current[0]).toBe("x");
    rerender({ value: "y" });
    expect(result.current[0]).toBe("y");
  });

  it("đặt lại đúng giá trị hiện tại thì không gọi onChange", () => {
    const onChange = jest.fn();
    const { result } = renderHook(() => useControllableState({ defaultValue: "a", onChange }));
    act(() => result.current[1]("a"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("giữ kiểu generic cho object", () => {
    type Range = { min: number; max: number };
    const { result } = renderHook(() => useControllableState<Range>({ defaultValue: { min: 0, max: 10 } }));
    act(() => result.current[1]({ min: 5, max: 10 }));
    expect(result.current[0]).toEqual({ min: 5, max: 10 });
  });
});
