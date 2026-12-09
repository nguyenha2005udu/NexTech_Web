"use client";

// FDD 4.1 — Đồng bộ giỏ trên máy ⇄ giỏ server khi đã đăng nhập, để người dùng thấy cùng một giỏ trên mọi thiết bị
// (giả định kỹ thuật #2). Không render gì; đặt cạnh CartPersistence (lo phần localStorage).
//  - Khách đăng nhập: gộp giỏ của khách vào giỏ server rồi nạp giỏ server về máy.
//  - Đã đăng nhập từ trước trên máy này: lấy giỏ server (có thể vừa sửa ở thiết bị khác) thay cho bản trên máy.
//  - Sau đó mỗi thay đổi trên máy được đẩy lên server (chờ 300 ms để gom các lần bấm liên tiếp).
//  - Hết phiên / đăng xuất: xoá bản sao trên máy, giỏ vẫn còn trên server cho lần đăng nhập sau.
// Lỗi mạng: giỏ trên máy giữ nguyên, lần đổi giỏ sau thử lại. Checkout vẫn tính lại ở server nên không sai tiền.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSessionUser } from "@/lib/auth/session-client";
import { useAppDispatch, useAppSelector, useAppStore } from "@/lib/hooks";
import { loadServerCart, saveServerCart } from "../actions";
import { loadCartOwner, saveCartOwner } from "../cart.storage";
import { cartKey, keepSelection, toLines } from "../cart.sync";
import { hydrateCart } from "../model/cartSlice";
import { selectCartHydrated, selectCartItems } from "../model/selectors";

export const CART_PUSH_DELAY_MS = 300;

export function CartServerSync() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const user = useSessionUser(usePathname());
  const hydrated = useAppSelector(selectCartHydrated);
  const items = useAppSelector(selectCartItems);
  /** `undefined` khi chưa biết phiên, `null` khi là khách. */
  const userId = user === undefined ? undefined : (user?.id ?? null);

  /** Người dùng đã nạp xong giỏ server trong lần mount này (chỉ khi đó mới đẩy thay đổi lên). */
  const syncedUser = useRef<string | null>(null);
  /** Đang nạp giỏ server cho ai. Chặn gửi trùng (StrictMode chạy effect 2 lần): backend CỘNG DỒN khi thêm dòng. */
  const loadingFor = useRef<string | null>(null);
  /** Khoá của giỏ server gần nhất đã khớp với máy. */
  const savedKey = useRef<string | null>(null);
  /** Phiên mới nhất, để bỏ kết quả về muộn của phiên cũ. */
  const latestUser = useRef(userId);

  useEffect(() => {
    latestUser.current = userId;
    if (!hydrated || userId === undefined) return;
    const storage = window.localStorage;

    if (userId === null) {
      syncedUser.current = null;
      savedKey.current = null;
      // Bản trên máy là bản sao giỏ của người vừa đăng xuất: không để lại cho người dùng máy sau.
      if (loadCartOwner(storage)) {
        saveCartOwner(storage, null);
        dispatch(hydrateCart([]));
      }
      return;
    }
    if (syncedUser.current === userId || loadingFor.current === userId) return;

    const load = (mode: "merge" | "replace") => {
      loadingFor.current = userId;
      const sent = toLines(store.getState().cart.items);
      const done = () => {
        if (loadingFor.current === userId) loadingFor.current = null;
      };
      loadServerCart({ mode, items: sent })
        .then((result) => {
          if (latestUser.current !== userId || !result.ok) return done();
          const current = store.getState().cart.items;
          // Người dùng vừa đổi giỏ trong lúc chờ: gộp thêm lần nữa để không mất thay đổi đó.
          if (cartKey(toLines(current)) !== cartKey(sent)) return load("merge");
          const next = keepSelection(result.data, current);
          syncedUser.current = userId;
          savedKey.current = cartKey(toLines(next));
          saveCartOwner(storage, userId);
          dispatch(hydrateCart(next));
          done();
        })
        // Lỗi mạng: giữ giỏ trên máy, lần đổi phiên / mount sau thử lại
        .catch(done);
    };
    // Bản trên máy là giỏ của khách → gộp; là bản sao (của mình hoặc người khác) → lấy giỏ server.
    load(loadCartOwner(storage) === null ? "merge" : "replace");
  }, [hydrated, userId, store, dispatch]);

  useEffect(() => {
    if (!userId || syncedUser.current !== userId) return;
    const lines = toLines(items);
    const key = cartKey(lines);
    if (key === savedKey.current) return;
    const timer = setTimeout(() => {
      saveServerCart({ items: lines })
        .then((result) => {
          if (result.ok) savedKey.current = key;
        })
        .catch(() => {
          // Lỗi mạng: lần đổi giỏ sau đẩy lại cả giỏ
        });
    }, CART_PUSH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [items, userId]);

  return null;
}
