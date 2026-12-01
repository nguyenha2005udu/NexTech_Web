import { isAllowedImageSrc } from "./images";

describe("isAllowedImageSrc", () => {
  it("nhận ảnh Cloudinary (https) và ảnh nội bộ", () => {
    expect(isAllowedImageSrc("https://res.cloudinary.com/demo/image/upload/a.jpg")).toBe(true);
    expect(isAllowedImageSrc("/images/auth/auth-bg.svg")).toBe(true);
  });

  it("từ chối host chưa khai báo, http, URL hỏng", () => {
    expect(isAllowedImageSrc("https://tse1.mm.bing.net/th?id=abc")).toBe(false);
    expect(isAllowedImageSrc("http://res.cloudinary.com/demo/a.jpg")).toBe(false);
    expect(isAllowedImageSrc("//evil.example/a.jpg")).toBe(false);
    expect(isAllowedImageSrc("không phải url")).toBe(false);
  });
});
