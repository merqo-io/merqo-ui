import { TrendChart } from "../src";

const YEAR = Array.from({ length: 400 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 10, 1 + i)).toISOString().slice(0, 10),
  value: 1200 + Math.round(600 * Math.sin(i / 23)) + (i % 7) * 40,
  estimated: i < 60 || (i > 180 && i < 230) || i > 370,
}));

const WEEK = [320, 320, 540, 480, 610, 610, 720].map((value, i) => ({
  date: `2026-12-0${i + 1}`,
  value,
  estimated: i === 3 || i === 4,
}));

const dollars = (n: number) => `S$${n.toLocaleString("en-US")}`;
const rose = "Stock value rose from S$320 to S$720.";

export function TrendGallery() {
  return (
    <>
      <TrendChart variant="step" label="Stock value, one week" summary={rose} formatValue={dollars} points={WEEK} />
      <TrendChart label="Stock value, one week as a line" summary={rose} formatValue={dollars} points={WEEK} />
      <TrendChart variant="step" label="Stock value, 400 days" summary="Stock value over 400 days." formatValue={dollars} points={YEAR} />
      <TrendChart label="Single day" summary="One day of stock value." formatValue={dollars} points={[{ date: "2026-12-01", value: 12345678 }]} />
      <TrendChart label="No stock yet" summary="No stock value yet." formatValue={dollars} points={[]} />
    </>
  );
}
