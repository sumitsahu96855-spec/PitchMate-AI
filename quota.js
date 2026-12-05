const crypto = require("crypto");

function createQuotaChecker(options) {
  const {
    getUsage,
    setUsage,
    saveUsage,
    limits = {},
    now = () => new Date(),
    getDate = (date) => date.toISOString().slice(0, 10)
  } = options;

  const dailyGlobalLimit = Number(limits.DAILY_GLOBAL_LIMIT ?? 900);
  const dailyIpLimit = Number(limits.DAILY_IP_LIMIT ?? 20);
  const globalMinuteLimit = Number(limits.GLOBAL_MINUTE_LIMIT ?? 25);

  function freshUsage(date, minute) {
    return { date, minute, minuteCount: 0, dailyCount: 0, users: {} };
  }

  return function checkAndConsumeQuota(ip) {
    const currentTime = now();
    const today = getDate(currentTime);
    const minute = Math.floor(currentTime.getTime() / 60000);
    let usage = getUsage();

    if (!usage || usage.date !== today) {
      usage = freshUsage(today, minute);
      setUsage(usage);
    }

    if (usage.minute !== minute) {
      usage.minute = minute;
      usage.minuteCount = 0;
    }

    if (!usage.users || typeof usage.users !== "object") usage.users = {};

    // Hash the IP so raw network addresses are not written to disk.
    const userKey = crypto
      .createHash("sha256")
      .update(String(ip || "unknown"))
      .digest("hex");

    const userCount = Number(usage.users[userKey] || 0);

    if (usage.dailyCount >= dailyGlobalLimit) {
      return "PitchMate's daily usage limit has been reached. Please try again tomorrow.";
    }
    if (userCount >= dailyIpLimit) {
      return "This network has reached its daily request limit. Please try again tomorrow.";
    }
    if (usage.minuteCount >= globalMinuteLimit) {
      return "Too many requests are being made right now. Please wait a minute.";
    }

    usage.dailyCount += 1;
    usage.minuteCount += 1;
    usage.users[userKey] = userCount + 1;
    saveUsage();
    return null;
  };
}

module.exports = { createQuotaChecker };
