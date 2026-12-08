import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/lib/test-utils";
import { saveUserSegment } from "../actions";
import { SegmentPrompt, segmentAskedKey } from "./SegmentPrompt";

jest.mock("../actions", () => ({ saveUserSegment: jest.fn() }));

const mockSave = jest.mocked(saveUserSegment);
type Role = "user" | "admin";

/** Giả lập 2 route: /api/session và /api/profile/segment. */
function mockApi({ role, segment = null }: { role: Role | null; segment?: string | null }) {
  const fetchMock = jest.fn((url: string) => {
    const body = url === "/api/session" ? { user: role ? { id: "u-1", full_name: "A", role } : null } : { segment };
    return Promise.resolve({ ok: true, json: () => Promise.resolve(body) });
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

afterEach(() => localStorage.clear());

describe("SegmentPrompt", () => {
  it("người dùng chưa chọn nhóm thì thấy popup với 3 lựa chọn, nút Tiếp tục bị khoá", async () => {
    mockApi({ role: "user" });
    renderWithProviders(<SegmentPrompt />);
    expect(await screen.findByRole("dialog", { name: "Bạn thuộc nhóm nào?" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Sinh viên năm cuối / nhà phát triển phần cứng" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tiếp tục" })).toBeDisabled();
  });

  it("khách không thấy popup và không hỏi hồ sơ", async () => {
    const fetchMock = mockApi({ role: null });
    renderWithProviders(<SegmentPrompt />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/session", expect.anything()));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("admin không bị hỏi", async () => {
    const fetchMock = mockApi({ role: "admin" });
    renderWithProviders(<SegmentPrompt />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("trình duyệt đã hỏi tài khoản này thì không hỏi lại", async () => {
    localStorage.setItem(segmentAskedKey("u-1"), "1");
    const fetchMock = mockApi({ role: "user" });
    renderWithProviders(<SegmentPrompt />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("đã có nhóm trên server thì không hỏi và đánh dấu luôn", async () => {
    mockApi({ role: "user", segment: "general" });
    renderWithProviders(<SegmentPrompt />);
    await waitFor(() => expect(localStorage.getItem(segmentAskedKey("u-1"))).toBe("1"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("chọn nhóm rồi Tiếp tục thì lưu, đóng popup và không hỏi lại", async () => {
    mockApi({ role: "user" });
    mockSave.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    renderWithProviders(<SegmentPrompt />);

    await user.click(await screen.findByRole("radio", { name: "Tân sinh viên đại học" }));
    await user.click(screen.getByRole("button", { name: "Tiếp tục" }));

    expect(mockSave).toHaveBeenCalledWith("freshman");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(localStorage.getItem(segmentAskedKey("u-1"))).toBe("1");
  });

  it("lưu lỗi thì giữ popup và hiện thông báo", async () => {
    mockApi({ role: "user" });
    mockSave.mockResolvedValue({ ok: false, message: "Hệ thống bận" });
    const user = userEvent.setup();
    renderWithProviders(<SegmentPrompt />);

    await user.click(await screen.findByRole("radio", { name: "Người tiêu dùng phổ thông" }));
    await user.click(screen.getByRole("button", { name: "Tiếp tục" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Hệ thống bận");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(localStorage.getItem(segmentAskedKey("u-1"))).toBeNull();
  });

  it("Bỏ qua thì đóng popup, không lưu và không hỏi lại", async () => {
    mockApi({ role: "user" });
    const user = userEvent.setup();
    renderWithProviders(<SegmentPrompt />);

    await user.click(await screen.findByRole("button", { name: "Bỏ qua" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockSave).not.toHaveBeenCalled();
    expect(localStorage.getItem(segmentAskedKey("u-1"))).toBe("1");
  });
});
