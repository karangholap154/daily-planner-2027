import { describe, expect, it } from "vitest";
import {
  formatHeaderDate,
  formatMoney,
  formatRowDate,
  formatTime24,
  getDayLinePercent,
  getMinutesInTimezone,
} from "./utils";
import { profileUpdateSchema } from "./validation/profile";

describe("formatMoney", () => {
  it("formats INR values with Indian grouping and no decimals for whole amounts", () => {
    expect(formatMoney(18400, "INR")).toBe("₹18,400");
    expect(formatMoney(125000, "INR")).toBe("₹1,25,000");
  });

  it("formats fractional INR values with up to two decimals", () => {
    expect(formatMoney(1840.5, "INR")).toBe("₹1,840.50");
  });
});

describe("date and time formatting", () => {
  const sample = new Date("2026-12-25T13:30:00Z"); // 19:00 IST

  it("formats header date in user timezone", () => {
    expect(formatHeaderDate(sample, "Asia/Kolkata")).toBe("Friday, 25 December");
  });

  it("formats compact row date", () => {
    expect(formatRowDate(sample, "Asia/Kolkata")).toBe("Fri 25");
  });

  it("formats 24-hour time in user timezone", () => {
    expect(formatTime24(sample, "Asia/Kolkata")).toBe("19:00");
  });

  it("computes minutes and day line percentage (06:00 to 23:00)", () => {
    expect(getMinutesInTimezone(sample, "Asia/Kolkata")).toBe(1140);
    expect(getDayLinePercent(360)).toBe(0);
    expect(getDayLinePercent(1380)).toBe(100);
    expect(getDayLinePercent(870)).toBeCloseTo(50, 5);
  });
});

describe("profileUpdateSchema", () => {
  it("accepts valid defaults matching INR and Monday week start", () => {
    const parsed = profileUpdateSchema.safeParse({
      display_name: "Karan",
      timezone: "Asia/Kolkata",
      week_start: "monday",
      currency: "inr",
      date_format: "DD MMM YYYY",
      theme_preference: "system",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.currency).toBe("INR");
    }
  });

  it("rejects invalid timezone and currency codes", () => {
    const parsed = profileUpdateSchema.safeParse({
      display_name: "Karan",
      timezone: "Mars/Olympus",
      week_start: "monday",
      currency: "RUPEES",
      date_format: "DD MMM YYYY",
      theme_preference: "system",
    });

    expect(parsed.success).toBe(false);
  });
});
