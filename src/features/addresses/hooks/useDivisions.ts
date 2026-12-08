"use client";

import { useEffect, useState } from "react";
import { fetchProvinces, fetchWards, type Province, type Ward } from "../divisions";

// Cache trong module: mở hộp thoại nhiều lần không gọi lại API.
let provincesCache: Province[] | null = null;
const wardsCache = new Map<number, Ward[]>();

export function useDivisions(provinceCode: number | undefined) {
  const [provinces, setProvinces] = useState<Province[]>(provincesCache ?? []);
  const [wardsByProvince, setWardsByProvince] = useState<Record<number, Ward[]>>(() => Object.fromEntries(wardsCache));
  const [error, setError] = useState(false);

  useEffect(() => {
    if (provincesCache) return;
    let alive = true;
    fetchProvinces()
      .then((list) => {
        provincesCache = list;
        if (alive) setProvinces(list);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  const loaded = provinceCode !== undefined && wardsByProvince[provinceCode] !== undefined;
  useEffect(() => {
    if (!provinceCode || loaded) return;
    let alive = true;
    fetchWards(provinceCode)
      .then((list) => {
        wardsCache.set(provinceCode, list);
        if (alive) setWardsByProvince((prev) => ({ ...prev, [provinceCode]: list }));
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [provinceCode, loaded]);

  const wards = provinceCode ? (wardsByProvince[provinceCode] ?? []) : [];
  return { provinces, wards, loadingWards: Boolean(provinceCode) && !loaded && !error, error };
}
