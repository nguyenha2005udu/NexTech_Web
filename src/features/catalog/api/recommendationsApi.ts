// FDD 2.1 — RTK Query cho sản phẩm gợi ý theo nhóm khách. Đổi nhóm (SegmentPrompt) làm mới qua tag "Segment".
import type { Product } from "@/entities/product";
import type { UserSegment } from "@/entities/user";
import { baseApi } from "@/lib/api/baseApi";

export const recommendationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** `userId` chỉ để tách cache theo tài khoản; server lấy danh tính từ cookie phiên. */
    getRecommendations: build.query<{ segment: UserSegment | null; products: Product[] }, { userId: string }>({
      query: () => "/profile/recommendations",
      providesTags: ["Segment"],
    }),
  }),
});

export const { useGetRecommendationsQuery } = recommendationsApi;
