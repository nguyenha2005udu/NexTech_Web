import { act, fireEvent, render, screen } from "@testing-library/react";
import { Scroller } from "./Scroller";

const scrollTo = jest.fn();

/** jsdom không dàn trang: tự gán kích thước để giả một dải dài 3 màn. */
function setLayout(list: HTMLElement, scrollLeft: number) {
  Object.defineProperties(list, {
    clientWidth: { configurable: true, value: 100 },
    scrollWidth: { configurable: true, value: 300 },
    scrollLeft: { configurable: true, writable: true, value: scrollLeft },
  });
  fireEvent.scroll(list);
}

function renderScroller(autoPlayMs?: number) {
  render(
    <Scroller label="Banner" autoPlayMs={autoPlayMs}>
      <li>Một</li>
      <li>Hai</li>
      <li>Ba</li>
    </Scroller>,
  );
  const list = screen.getByRole("list", { name: "Banner" });
  list.scrollTo = scrollTo;
  setLayout(list, 0);
  return list;
}

describe("Scroller", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("nút sau cuộn tới một màn", () => {
    renderScroller();
    fireEvent.click(screen.getByRole("button", { name: "Banner: xem phần sau" }));
    expect(scrollTo).toHaveBeenCalledWith({ left: 100, behavior: "smooth" });
  });

  it("nút trước cuộn lùi một màn", () => {
    setLayout(renderScroller(), 100);
    fireEvent.click(screen.getByRole("button", { name: "Banner: xem phần trước" }));
    expect(scrollTo).toHaveBeenCalledWith({ left: 0, behavior: "smooth" });
  });

  it("khoá nút trước ở đầu dải và nút sau ở cuối dải", () => {
    const list = renderScroller();
    expect(screen.getByRole("button", { name: "Banner: xem phần trước" })).toBeDisabled();
    setLayout(list, 200);
    expect(screen.getByRole("button", { name: "Banner: xem phần trước" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Banner: xem phần sau" })).toBeDisabled();
  });

  it("tự chuyển theo giờ và quay về đầu khi hết dải", () => {
    const list = renderScroller(5000);
    act(() => jest.advanceTimersByTime(5000));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 100, behavior: "smooth" });
    setLayout(list, 200);
    act(() => jest.advanceTimersByTime(5000));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0, behavior: "smooth" });
  });

  it("tạm dừng tự chuyển khi rê chuột", () => {
    const list = renderScroller(5000);
    fireEvent.mouseEnter(list);
    act(() => jest.advanceTimersByTime(20_000));
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.mouseLeave(list);
    act(() => jest.advanceTimersByTime(5000));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("dừng hẳn tự chuyển sau khi người dùng bấm nút", () => {
    renderScroller(5000);
    fireEvent.click(screen.getByRole("button", { name: "Banner: xem phần sau" }));
    act(() => jest.advanceTimersByTime(20_000));
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
