import { useEffect, useRef } from "react";
import { select, pie, arc } from "d3";

export default function DonutChart({ data, size = 180, centerLabel }: {
  data: { label: string; value: number; color: string }[]; size?: number; centerLabel?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const svg = select(ref.current); svg.selectAll("*").remove();
    const radius = size / 2, inner = radius * 0.62;
    const g = svg.attr("viewBox", `0 0 ${size} ${size}`).append("g")
      .attr("transform", `translate(${radius},${radius})`);
    const p = pie<any>().value((d) => d.value).sort(null);
    const a = arc<any>().innerRadius(inner).outerRadius(radius - 4);
    g.selectAll("path").data(p(data)).enter().append("path")
      .attr("d", a as any)
      .attr("fill", (d: any) => d.data.color)
      .attr("stroke", "#fff").attr("stroke-width", 2);
    if (centerLabel) {
      g.append("text").attr("text-anchor", "middle").attr("dy", "0.35em")
        .attr("font-size", radius * 0.32).attr("font-weight", 700)
        .attr("fill", "#232F3E").text(centerLabel);
    }
  }, [data, size, centerLabel]);
  return <svg ref={ref} width={size} height={size} />;
}