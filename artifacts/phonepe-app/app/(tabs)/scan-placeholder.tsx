import { useEffect } from "react";
import { router } from "expo-router";

export default function ScanPlaceholder() {
  useEffect(() => { router.replace("/scan-qr"); }, []);
  return null;
}
