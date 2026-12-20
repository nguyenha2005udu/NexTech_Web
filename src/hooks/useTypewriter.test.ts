import { act, renderHook } from "@testing-library/react";
import { useTypewriter } from "./useTypewriter";

const TEXTS = ["Hi", "Yo"] as const;
const OPTS = { typeMs: 10, deleteMs: 5, holdMs: 100 };

function mockReducedMotion(matches: boolean) {
  return jest.spyOn(window, "matchMedia").mockImplementation(
    (query: string): MediaQueryList => ({
      matches,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  );
}

describe("useTypewriter", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("gõ từng ký tự của câu đầu tiên", () => {
    const { result } = renderHook(() => useTypewriter(TEXTS, OPTS));
    expect(result.current.text).toBe("");

    act(() => jest.advanceTimersByTime(10));
    expect(result.current.text).toBe("H");

    act(() => jest.advanceTimersByTime(10));
    expect(result.current.text).toBe("Hi");
  });

  it("gõ xong thì dừng, xoá rồi chuyển sang câu tiếp", () => {
    const { result } = renderHook(() => useTypewriter(TEXTS, OPTS));
    // Mỗi bước là một timer mới, đặt lại sau khi render → tiến từng bước trong act riêng.
    act(() => jest.advanceTimersByTime(10));
    act(() => jest.advanceTimersByTime(10)); // "Hi"
    act(() => jest.advanceTimersByTime(100)); // hết thời gian dừng → bắt đầu xoá
    act(() => jest.advanceTimersByTime(5));
    expect(result.current.text).toBe("H");
    act(() => jest.advanceTimersByTime(5));
    expect(result.current.text).toBe("");

    act(() => jest.advanceTimersByTime(60)); // nghỉ trước câu mới
    expect(result.current.fullText).toBe("Yo");
    act(() => jest.advanceTimersByTime(10));
    expect(result.current.text).toBe("Y");
  });

  it("không chạy khi enabled = false", () => {
    const { result } = renderHook(() => useTypewriter(TEXTS, { ...OPTS, enabled: false }));
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.text).toBe("");
  });

  it("giảm chuyển động: hiện nguyên câu, chỉ đổi câu theo chu kỳ", () => {
    mockReducedMotion(true);
    const { result } = renderHook(() => useTypewriter(TEXTS, OPTS));
    expect(result.current.text).toBe("Hi");

    act(() => jest.advanceTimersByTime(200));
    expect(result.current.text).toBe("Yo");
  });
});
