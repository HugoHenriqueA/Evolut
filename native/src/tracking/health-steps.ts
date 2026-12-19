import { Platform } from "react-native";
import type { Interval } from "./model";

// Read only after the user opts in. Health Connect aggregates overlapping sources.
export async function requestHealthSteps(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    const health = await import("react-native-health-connect");
    if (!(await health.initialize())) return false;
    const granted = await health.requestPermission([{ accessType: "read", recordType: "Steps" }]);
    return granted.some(p => "recordType" in p && p.recordType === "Steps" && p.accessType === "read");
  } catch { return false; }
}

export async function readHealthSteps(intervals: Interval[]): Promise<number | null> {
  if (Platform.OS !== "android" || !intervals.length) return null;
  try {
    const health = await import("react-native-health-connect");
    if (!(await health.initialize())) return null;
    const permissions = await health.getGrantedPermissions();
    if (!permissions.some(p => p.recordType === "Steps" && p.accessType === "read")) return null;
    let total = 0, found = false;
    for (const interval of intervals) {
      if (interval.end <= interval.start) continue;
      const result = await health.aggregateRecord({ recordType: "Steps", timeRangeFilter: {
        operator: "between", startTime: new Date(interval.start).toISOString(), endTime: new Date(interval.end).toISOString(),
      } });
      if (result.dataOrigins.length) {
        found = true;
        total += result.COUNT_TOTAL ?? 0;
      }
    }
    return found && Number.isFinite(total) ? Math.round(total) : null;
  } catch { return null; }
}
