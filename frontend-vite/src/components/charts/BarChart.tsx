import { useEffect, useRef } from "react";
import { select, scaleBand, scaleLinear, axisBottom, axisLeft } from "d3";

export default function BarChart({ data, color = "#FF9900" }: {
  data: { x: string; y: number }[]; color?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const svg = select(el); svg.selectAll("*").remove();
    const w = el.clientWidth || 600, h = 220, m = { t: 10, r: 16, b: 24, l: 32 };
    const x = scaleBand<string>().domain(data.map((d) => d.x)).range([m.l, w - m.r]).padding(0.25);
    const y = scaleLinear().domain([0, Math.max(...data.map((d) => d.y)) * 1.15 || 1]).range([h - m.b, m.t]);
    const g = svg.attr("viewBox", `0 0 ${w} ${h}`).append("g");
    g.append("g").attr("transform", `translate(0,${h - m.b})`).call(axisBottom(x).tickSizeOuter(0))
      .attr("font-size", 10).attr("color", "#5F6B7A");
    g.append("g").attr("transform", `translate(${m.l},0)`).call(axisLeft(y).ticks(4).tickSizeOuter(0))
      .attr("font-size", 10).attr("color", "#5F6B7A");
    g.selectAll("rect").data(data).enter().append("rect")
      .attr("x", (d) => x(d.x)!).attr("y", (d) => y(d.y))
      .attr("width", x.bandwidth()).attr("height", (d) => h - m.b - y(d.y))
      .attr("fill", color).attr("rx", 2);
  }, [data, color]);
  return <svg ref={ref} className="w-full h-[220px]" />;
}