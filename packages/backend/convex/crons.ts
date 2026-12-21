import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.daily("remove old conversion feedback", { hourUTC: 3, minuteUTC: 0 }, internal.insights.pruneFeedback, {});
crons.daily("remove old usage and contact requests", { hourUTC: 3, minuteUTC: 15 }, internal.usage.pruneUsage, {});
crons.daily("remove old product feedback", { hourUTC: 3, minuteUTC: 30 }, internal.product.pruneProductFeedback, {});
crons.daily("remove closed support tickets", { hourUTC: 3, minuteUTC: 45 }, internal.support.pruneClosed, {});
crons.daily("remove old admin activity", { hourUTC: 4, minuteUTC: 0 }, internal.notifications.prune, {});
crons.daily("email admin daily summary", { hourUTC: 11, minuteUTC: 0 }, internal.notifications.sendDaily, {});
export default crons;
