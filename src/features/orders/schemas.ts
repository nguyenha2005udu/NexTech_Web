import { z } from "zod";

export const cancelOrderSchema = z.object({ orderId: z.string().min(1).max(64) });

export const confirmReceivedSchema = z.object({ orderId: z.string().min(1).max(64) });
