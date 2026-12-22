import "server-only";
import { after } from "next/server";
import { getDb } from "./db/client";
import { sendOrderConfirmation, sendOwnerNewOrder, sendShipped } from "./email";
import { getOrderById } from "./orders";

/** Send paid-order emails after the response. Best effort: the admin always has the order. */
export function notifyPaid(orderId: string) {
  after(async () => {
    try {
      const order = await getOrderById(getDb(), orderId);
      if (!order) return;
      await Promise.allSettled([sendOrderConfirmation(order), sendOwnerNewOrder(order)]);
    } catch (err) {
      console.error("[notify] paid emails failed:", (err as Error).message);
    }
  });
}

export function notifyShipped(orderId: string) {
  after(async () => {
    try {
      const order = await getOrderById(getDb(), orderId);
      if (order) await sendShipped(order);
    } catch (err) {
      console.error("[notify] shipped email failed:", (err as Error).message);
    }
  });
}
