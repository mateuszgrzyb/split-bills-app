import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { formatMoney } from "@/data";

// One series per chart, so one color and no legend; the card title names the measure.
const config = { amount: { label: "Spent", color: "var(--chart-1)" } };

const compactMoney = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});

const BAR_SIZE = 24; // mark spec: bars at most 24px thick
const ROW_HEIGHT = 40;

const moneyTooltip = (
  <ChartTooltipContent
    hideIndicator={false}
    formatter={(value) => (
      <span className="font-mono font-medium tabular-nums">
        {formatMoney(value)}
      </span>
    )}
  />
);

/** Horizontal bars, one per row: [{ name, amount }], largest first. */
export function RankedBarChart({ data }) {
  const height = data.length * ROW_HEIGHT + 8;
  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height }}
    >
      <BarChart
        data={data}
        layout="vertical"
        margin={{ left: 0, right: 64, top: 4, bottom: 4 }}
      >
        <XAxis type="number" dataKey="amount" hide />
        <YAxis
          type="category"
          dataKey="name"
          width={96}
          tickLine={false}
          axisLine={false}
          tickFormatter={(name) =>
            name.length > 13 ? `${name.slice(0, 12)}…` : name
          }
        />
        <ChartTooltip cursor={false} content={moneyTooltip} />
        <Bar
          dataKey="amount"
          fill="var(--color-amount)"
          radius={[0, 4, 4, 0]}
          maxBarSize={BAR_SIZE}
        >
          <LabelList
            dataKey="amount"
            position="right"
            offset={8}
            className="fill-foreground tabular-nums"
            fontSize={12}
            formatter={formatMoney}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

/** Columns over time: [{ label, amount }] in chronological order. */
export function TimelineChart({ data }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data} margin={{ left: 4, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={16}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(v) => compactMoney.format(v)}
        />
        <ChartTooltip cursor={{ fillOpacity: 0.5 }} content={moneyTooltip} />
        <Bar
          dataKey="amount"
          fill="var(--color-amount)"
          radius={[4, 4, 0, 0]}
          maxBarSize={BAR_SIZE}
        />
      </BarChart>
    </ChartContainer>
  );
}
