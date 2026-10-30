"use client";
import { useState } from "react";
import { monthlyPayment } from "@/lib/property-location";
export default function MortgageCalculator({
  price: initial,
  currency,
}: {
  price: number;
  currency: string;
}) {
  const [price, setPrice] = useState(initial),
    [down, setDown] = useState(20),
    [rate, setRate] = useState(6),
    [years, setYears] = useState(30);
  const money = (v: number) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(v);
  return (
    <div className="un-mortgage">
      <label>
        Property price <strong>{money(price)}</strong>
        <input
          aria-label="Property price"
          type="range"
          min="0"
          max={Math.max(1000000, initial * 2)}
          step="1000"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
        />
      </label>
      <label>
        Down payment{" "}
        <strong>
          {down}% · {money((price * down) / 100)}
        </strong>
        <input
          aria-label="Down payment"
          type="range"
          min="0"
          max="100"
          value={down}
          onChange={(e) => setDown(Number(e.target.value))}
        />
      </label>
      <label>
        Annual interest rate <strong>{rate.toFixed(2)}%</strong>
        <input
          aria-label="Annual interest rate"
          type="range"
          min="0"
          max="20"
          step="0.05"
          value={rate}
          onChange={(e) => setRate(Number(e.target.value))}
        />
      </label>
      <label>
        Loan term <strong>{years} years</strong>
        <input
          aria-label="Loan term"
          type="range"
          min="1"
          max="40"
          value={years}
          onChange={(e) => setYears(Number(e.target.value))}
        />
      </label>
      <div className="un-payment">
        <span>Estimated monthly payment</span>
        <output aria-live="polite">
          {money(monthlyPayment(price, down, rate, years))}
        </output>
      </div>
      <p className="un-muted">
        Illustration only; principal and interest. Excludes taxes, insurance and
        fees. Rate is an editable example, not a lending offer.
      </p>
    </div>
  );
}
