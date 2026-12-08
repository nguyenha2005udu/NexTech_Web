// FDD 1.2.2 — Dữ liệu đơn vị hành chính (tỉnh/thành → phường/xã) cho dropdown địa chỉ.
// Nguồn: provinces.open-api.vn (v2, sau sáp nhập: 2 cấp). Backend chỉ lưu 1 chuỗi `full_address`.

export interface Province {
  code: number;
  name: string;
}
export interface Ward {
  code: number;
  name: string;
}

const BASE = "https://provinces.open-api.vn/api/v2";

interface ProvinceDetail {
  wards?: Ward[];
}

export async function fetchProvinces(): Promise<Province[]> {
  const res = await fetch(`${BASE}/`);
  if (!res.ok) throw new Error("PROVINCES_FAILED");
  const data = (await res.json()) as Province[];
  return data.map(({ code, name }) => ({ code, name }));
}

export async function fetchWards(provinceCode: number): Promise<Ward[]> {
  const res = await fetch(`${BASE}/p/${provinceCode}?depth=2`);
  if (!res.ok) throw new Error("WARDS_FAILED");
  const data = (await res.json()) as ProvinceDetail;
  return (data.wards ?? []).map(({ code, name }) => ({ code, name }));
}

/** Ghép chuỗi lưu xuống backend: "Số nhà, đường, Phường/Xã, Tỉnh/Thành". */
export function composeAddress(street: string, wardName: string, provinceName: string): string {
  return [street.trim(), wardName, provinceName].filter(Boolean).join(", ");
}

/** Tách địa chỉ cũ: nếu 2 đoạn cuối trùng tên tỉnh/phường thì trả lại phần số nhà + tỉnh để chọn sẵn. */
export function splitAddress(full: string, provinces: Province[]): { street: string; province?: Province; wardName?: string } {
  const parts = full.split(",").map((s) => s.trim()).filter(Boolean);
  const last = parts[parts.length - 1]?.toLowerCase();
  const province = provinces.find((p) => p.name.toLowerCase() === last);
  if (!province) return { street: full };
  const rest = parts.slice(0, -1);
  return { street: rest.slice(0, -1).join(", "), province, wardName: rest[rest.length - 1] };
}
