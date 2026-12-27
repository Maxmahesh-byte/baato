import { useEffect } from "react";
import { bindDemandFlush, trackTrafficOnce } from "@/lib/demand";

/** Starts anonymous demand counts after paint. Failures stay off the shopping path. */
export function DemandBoot() {
  useEffect(() => {
    trackTrafficOnce();
    return bindDemandFlush();
  }, []);
  return null;
}
