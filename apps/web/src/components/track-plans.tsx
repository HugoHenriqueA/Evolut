"use client";

import { useEffect } from "react";
import { trackConversion } from "@/lib/conversion-analytics";

export default function TrackPlans() {
  useEffect(() => { trackConversion("plans_viewed"); }, []);
  return null;
}
