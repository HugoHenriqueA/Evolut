import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.daily("remove old conversion feedback", { hourUTC: 3, minuteUTC: 0 }, internal.insights.pruneFeedback, {});
export default crons;
