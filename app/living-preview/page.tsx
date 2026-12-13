import type { Metadata } from "next";
import { LivingPreview } from "./LivingPreview";
import "./living.css";

export const metadata: Metadata = {
  title: "月給から手取りと生活費を試算",
  description:
    "月給から手取りの目安を計算。実家、一人暮らし、社員寮で生活費を比べて、毎月使えるお金と年間の貯金額を試せます。",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LivingPreview />;
}
