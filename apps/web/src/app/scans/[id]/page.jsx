"use client";

import { useState, useEffect } from "react";
import {
  ChevronRight,
  CheckCircle,
  XCircle,
  Loader,
  Bell,
  HelpCircle,
  Settings,
  Search,
  ChevronDown,
  Menu,
  RefreshCw,
  Download,
  Filter,
} from "lucide-react";

const SEVERITY_CONFIG = {
  critical: {
    dot: "#D13212",
    text: "text-[#D13212]",
    bg: "bg-[#FDEEEA]",
    border: "border-[#D13212]",
    label: "Critical",
  },
  high: {
    dot: "#FF9900",
    text: "text-[#FF6600]",
    bg: "bg-[#FDF3E3]",
    border: "border-[#FF9900]",
    label: "High",
  },
  medium: {
    dot: "#F0AB00",
    text: "text-[#8D6605]",
    bg: "bg-[#FEFCE0]",
    border: "border-[#F0AB00]",
    label: "Medium",
  },
  low: {
    dot: "#1D8102",
    text: "text-[#1D8102]",
    bg: "bg-[#EAF5EA]",
    border: "border-[#1D8102]",
    label: "Low",
  },
  info: {
    dot: "#0073BB",
    text: "text-[#0073BB]",
    bg: "bg-[#EBF5FF]",
    border: "border-[#0073BB]",
    label: "Info",
  },
};

export default function ScanResultsPage() {
  const [scanId] = useState(() =>
    typeof window !== "undefined"
      ? window.location.pathname.split("/").pop()
      : "",
  );
  const [scan, setScan] = useState(null);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTool, setSelectedTool] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRows, setSelectedRows] = useState(new Set());

  useEffect(() => {
    if (!scanId) return;
    fetchScanResults();
  }, [scanId]);

  useEffect(() => {
    if (!scan) return;
    if (scan.status !== "processing" && scan.status !== "pending") return;
    const interval = setInterval(fetchScanResults, 3000);
    return () => clearInterval(interval);
  }, [scan?.status]);

  const fetchScanResults = async () => {
    try {
      const response = await fetch(`/api/scans/${scanId}`);
      if (!response.ok) throw new Error("Failed to fetch scan");
      const data = await response.json();
      setScan(data.scan);
      setFindings(data.findings || []);
    } catch (error) {
      console.error("Error fetching scan:", error);
    } finally {
      setLoading(false);
    }
  };

  const severityCounts = {
    critical: findings.filter((f) => f.severity === "critical").length,
    high: findings.filter((f) => f.severity === "high").length,
    medium: findings.filter((f) => f.severity === "medium").length,
    low: findings.filter((f) => f.severity === "low").length,
    info: findings.filter((f) => f.severity === "info").length,
  };

  const uniqueTools = [...new Set(findings.map((f) => f.tool_name))];

  const filteredFindings = findings.filter((f) => {
    if (selectedSeverity !== "all" && f.severity !== selectedSeverity)
      return false;
    if (selectedCategory !== "all" && f.category !== selectedCategory)
      return false;
    if (selectedTool !== "all" && f.tool_name !== selectedTool) return false;
    if (
      searchQuery &&
      !f.message.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !f.file_path.toLowerCase().includes(searchQuery.toLowerCase())
    )
      return false;
    return true;
  });

  const toggleRow = (id) => {
    const next = new Set(selectedRows);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRows(next);
  };

  const toggleAll = () => {
    if (selectedRows.size === filteredFindings.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(filteredFindings.map((f) => f.id)));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EAEDED] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#545B64]">
          <Loader size={20} className="animate-spin text-[#0073BB]" />
          <span className="text-sm">Loading scan results...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EAEDED] font-sans">
      {/* Top Nav */}
      <header className="bg-[#232F3E] text-white">
        <div className="flex items-center h-[50px] px-4 gap-4">
          <div className="flex items-center gap-2 pr-4 border-r border-[#3A4B5C]">
            <div className="flex gap-0.5">
              <div className="w-3 h-3 bg-[#FF9900] rounded-sm"></div>
              <div className="w-3 h-3 bg-white rounded-sm opacity-80"></div>
            </div>
            <span className="text-[#FF9900] font-bold text-sm tracking-wide">
              CodeGuard
            </span>
          </div>
          <button className="flex items-center gap-1 text-sm text-gray-300 hover:text-white px-2 py-1 rounded hover:bg-[#3A4B5C] transition-colors">
            <Menu size={14} />
            <span>Services</span>
          </button>
          <div className="flex-1 max-w-xl relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search for scans, projects, findings..."
              className="w-full bg-[#3A4B5C] text-white text-sm pl-9 pr-3 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-[#FF9900] placeholder-gray-400"
            />
          </div>
          <div className="flex items-center gap-1 ml-auto">
            <button className="p-2 text-gray-300 hover:text-white hover:bg-[#3A4B5C] rounded transition-colors">
              <Bell size={16} />
            </button>
            <button className="p-2 text-gray-300 hover:text-white hover:bg-[#3A4B5C] rounded transition-colors">
              <HelpCircle size={16} />
            </button>
            <button className="p-2 text-gray-300 hover:text-white hover:bg-[#3A4B5C] rounded transition-colors">
              <Settings size={16} />
            </button>
            <button className="flex items-center gap-1 text-sm text-gray-300 hover:text-white px-2 py-1.5 rounded hover:bg-[#3A4B5C] transition-colors ml-1">
              <span>admin</span>
              <ChevronDown size={12} />
            </button>
          </div>
        </div>
        <div className="bg-[#16191F] flex items-center h-[36px] px-4 gap-2 text-xs text-gray-400">
          <span
            className="text-[#0073BB] hover:underline cursor-pointer"
            onClick={() => (window.location.href = "/")}
          >
            CodeGuard
          </span>
          <ChevronRight size={12} />
          <span
            className="text-[#0073BB] hover:underline cursor-pointer"
            onClick={() => (window.location.href = "/")}
          >
            Scans
          </span>
          <ChevronRight size={12} />
          <span className="text-white">Scan #{scanId}</span>
        </div>
      </header>

      <div className="flex">
        {/* Left Sidebar */}
        <aside className="w-[220px] min-h-[calc(100vh-86px)] bg-white border-r border-[#D5DBDB] flex-shrink-0">
          <nav className="py-2">
            <NavItem label="Dashboard" active={false} />
            <NavItem label="New Scan" active={false} />
            <NavItem label="All Scans" active={true} />
            <NavItem label="Projects" active={false} />
            <div className="mx-3 my-2 border-t border-[#D5DBDB]" />
            <div className="px-4 py-1.5 text-[11px] font-semibold text-[#545B64] uppercase tracking-wider">
              Reports
            </div>
            <NavItem label="Security Findings" active={false} />
            <NavItem label="Code Quality" active={false} />
            <NavItem label="Remediation" active={false} />
            <div className="mx-3 my-2 border-t border-[#D5DBDB]" />
            <div className="px-4 py-1.5 text-[11px] font-semibold text-[#545B64] uppercase tracking-wider">
              Settings
            </div>
            <NavItem label="Rules & Policies" active={false} />
            <NavItem label="Integrations" active={false} />
            <NavItem label="API Keys" active={false} />
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 min-w-0">
          {/* Page title row */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-[20px] font-normal text-[#16191F]">
                Scan #{scanId}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <StatusBadge status={scan?.status} />
                <span className="text-xs text-[#545B64]">
                  Type:{" "}
                  <strong className="text-[#16191F]">{scan?.scan_type}</strong>
                </span>
                <span className="text-xs text-[#545B64]">
                  Files scanned:{" "}
                  <strong className="text-[#16191F]">
                    {scan?.files_scanned || 0} / {scan?.total_files || 0}
                  </strong>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchScanResults}
                className="flex items-center gap-1.5 bg-white border border-[#879596] text-[#16191F] text-sm px-3 py-1.5 rounded hover:bg-[#F2F3F3] transition-colors"
              >
                <RefreshCw size={13} />
                Refresh
              </button>
              <button className="flex items-center gap-1.5 bg-white border border-[#879596] text-[#16191F] text-sm px-3 py-1.5 rounded hover:bg-[#F2F3F3] transition-colors">
                <Download size={13} />
                Export report
              </button>
              <button
                onClick={() => (window.location.href = "/")}
                className="bg-[#FF9900] hover:bg-[#E88B00] text-[#16191F] font-medium text-sm px-4 py-1.5 rounded transition-colors"
              >
                New scan
              </button>
            </div>
          </div>

          {/* Progress bar if running */}
          {(scan?.status === "processing" || scan?.status === "pending") && (
            <div className="bg-[#EBF5FF] border border-[#0073BB] rounded p-3 mb-4 flex items-center gap-4">
              <Loader
                size={14}
                className="animate-spin text-[#0073BB] flex-shrink-0"
              />
              <div className="flex-1">
                <div className="flex justify-between text-xs text-[#16191F] mb-1.5">
                  <span>Scanning in progress...</span>
                  <span>
                    {scan?.files_scanned || 0} / {scan?.total_files || 0} files
                  </span>
                </div>
                <div className="w-full bg-[#D5DBDB] rounded-full h-1.5">
                  <div
                    className="bg-[#0073BB] h-1.5 rounded-full transition-all"
                    style={{
                      width: `${scan?.total_files > 0 ? (scan.files_scanned / scan.total_files) * 100 : 5}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Summary metric cards */}
          <div className="grid grid-cols-5 gap-3 mb-4">
            {["critical", "high", "medium", "low", "info"].map((sev) => {
              const cfg = SEVERITY_CONFIG[sev];
              return (
                <button
                  key={sev}
                  onClick={() =>
                    setSelectedSeverity(selectedSeverity === sev ? "all" : sev)
                  }
                  className={`bg-white border rounded p-3 text-left transition-all hover:border-[#0073BB] ${
                    selectedSeverity === sev
                      ? "border-[#0073BB] ring-1 ring-[#0073BB]"
                      : "border-[#D5DBDB]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cfg.dot }}
                    ></div>
                    <span className="text-[11px] font-semibold text-[#545B64] uppercase tracking-wide">
                      {cfg.label}
                    </span>
                  </div>
                  <div className="text-2xl font-light text-[#16191F]">
                    {severityCounts[sev]}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Findings table panel */}
          <div className="bg-white border border-[#D5DBDB] rounded">
            {/* Panel header */}
            <div className="border-b border-[#D5DBDB] bg-[#F2F3F3] px-4 py-2.5 flex items-center justify-between rounded-t">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-[#16191F]">
                  Findings
                </span>
                <span className="text-xs text-[#545B64]">
                  ({filteredFindings.length} of {findings.length})
                </span>
              </div>
              <div className="flex items-center gap-2">
                {selectedRows.size > 0 && (
                  <span className="text-xs text-[#0073BB]">
                    {selectedRows.size} selected
                  </span>
                )}
              </div>
            </div>

            {/* Filter toolbar */}
            <div className="border-b border-[#D5DBDB] px-4 py-2 flex items-center gap-3 flex-wrap">
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-[#879596]"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter findings..."
                  className="pl-7 pr-3 py-1 border border-[#879596] rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0073BB] w-[200px]"
                />
              </div>
              <div className="flex items-center gap-1 text-xs text-[#545B64]">
                <Filter size={12} />
                <span>Filter:</span>
              </div>
              <AWSSelect
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={[
                  { value: "all", label: "All categories" },
                  { value: "security", label: "Security" },
                  { value: "bug", label: "Bug" },
                  { value: "quality", label: "Code quality" },
                  { value: "performance", label: "Performance" },
                ]}
              />
              <AWSSelect
                value={selectedTool}
                onChange={setSelectedTool}
                options={[
                  { value: "all", label: "All tools" },
                  ...uniqueTools.map((t) => ({ value: t, label: t })),
                ]}
              />
              {(selectedSeverity !== "all" ||
                selectedCategory !== "all" ||
                selectedTool !== "all" ||
                searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedSeverity("all");
                    setSelectedCategory("all");
                    setSelectedTool("all");
                    setSearchQuery("");
                  }}
                  className="text-xs text-[#0073BB] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#D5DBDB] bg-[#F2F3F3]">
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={
                          selectedRows.size === filteredFindings.length &&
                          filteredFindings.length > 0
                        }
                        onChange={toggleAll}
                        className="rounded"
                      />
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#16191F] w-[110px]">
                      Severity
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#16191F] w-[110px]">
                      Category
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#16191F]">
                      File path
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#16191F]">
                      Issue
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#16191F] w-[90px]">
                      Tool
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold text-[#16191F] w-[80px]">
                      Line
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFindings.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-4 py-16 text-center">
                        <div className="text-[#545B64] text-sm">
                          {scan?.status === "completed"
                            ? "No findings match the current filters."
                            : "Scan is running. Findings will appear here."}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredFindings.map((finding, idx) => (
                      <FindingRow
                        key={finding.id}
                        finding={finding}
                        selected={selectedRows.has(finding.id)}
                        onSelect={() => toggleRow(finding.id)}
                        shaded={idx % 2 === 1}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table footer */}
            {findings.length > 0 && (
              <div className="border-t border-[#D5DBDB] px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs text-[#545B64]">
                  Showing {filteredFindings.length} of {findings.length}{" "}
                  findings
                </span>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function NavItem({ label, active }) {
  return (
    <div
      onClick={() => {
        if (!active) window.location.href = "/";
      }}
      className={`px-4 py-2 text-sm cursor-pointer transition-colors flex items-center gap-2 ${
        active
          ? "bg-[#232F3E] text-white font-medium border-l-4 border-[#FF9900]"
          : "text-[#16191F] hover:bg-[#F2F3F3]"
      }`}
    >
      {label}
    </div>
  );
}

function AWSSelect({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border border-[#879596] rounded text-xs px-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#0073BB] text-[#16191F] bg-white"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function StatusBadge({ status }) {
  const config = {
    pending: {
      icon: Loader,
      text: "Pending",
      className: "text-[#545B64] bg-[#F2F3F3]",
    },
    processing: {
      icon: Loader,
      text: "In progress",
      className: "text-[#0073BB] bg-[#EBF5FF]",
    },
    completed: {
      icon: CheckCircle,
      text: "Completed",
      className: "text-[#1D8102] bg-[#EAF5EA]",
    },
    failed: {
      icon: XCircle,
      text: "Failed",
      className: "text-[#D13212] bg-[#FDEEEA]",
    },
  };
  const { icon: Icon, text, className } = config[status] || config.pending;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${className}`}
    >
      <Icon
        size={12}
        className={status === "processing" ? "animate-spin" : ""}
      />
      {text}
    </span>
  );
}

function FindingRow({ finding, selected, onSelect, shaded }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = SEVERITY_CONFIG[finding.severity] || SEVERITY_CONFIG.info;

  return (
    <>
      <tr
        className={`border-b border-[#E9EBED] hover:bg-[#EBF5FF] cursor-pointer transition-colors ${
          selected ? "bg-[#EBF5FF]" : shaded ? "bg-[#F8F8F8]" : "bg-white"
        }`}
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={selected}
            onChange={onSelect}
            className="rounded"
          />
        </td>
        <td className="px-4 py-2.5">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: cfg.dot }}
            ></span>
            {cfg.label}
          </span>
        </td>
        <td className="px-4 py-2.5">
          <span className="text-xs text-[#0073BB] border border-[#0073BB] px-1.5 py-0.5 rounded bg-[#EBF5FF]">
            {finding.category}
          </span>
        </td>
        <td className="px-4 py-2.5">
          <div className="text-xs font-mono text-[#16191F] max-w-[200px] truncate">
            {finding.file_path}
          </div>
        </td>
        <td className="px-4 py-2.5">
          <div className="text-xs text-[#16191F] max-w-xs leading-relaxed">
            {finding.message}
          </div>
        </td>
        <td className="px-4 py-2.5">
          <span className="text-xs bg-[#F2F3F3] border border-[#D5DBDB] px-1.5 py-0.5 rounded text-[#545B64] font-mono">
            {finding.tool_name}
          </span>
        </td>
        <td className="px-4 py-2.5 text-xs text-[#545B64]">
          {finding.line_number ? `L${finding.line_number}` : "—"}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-[#E9EBED]">
          <td colSpan="7" className="px-6 py-4 bg-[#F8F8F8]">
            <FindingDetails finding={finding} />
          </td>
        </tr>
      )}
    </>
  );
}

function FindingDetails({ finding }) {
  const [remediation, setRemediation] = useState(null);
  const [loadingRemediation, setLoadingRemediation] = useState(false);
  const cfg = SEVERITY_CONFIG[finding.severity] || SEVERITY_CONFIG.info;

  const fetchRemediation = async () => {
    setLoadingRemediation(true);
    try {
      const response = await fetch(`/api/remediation/${finding.id}`);
      if (response.ok) {
        const data = await response.json();
        setRemediation(data.suggestion);
      }
    } catch (error) {
      console.error("Error fetching remediation:", error);
    } finally {
      setLoadingRemediation(false);
    }
  };

  useEffect(() => {
    if (finding.remediation) {
      setRemediation(finding.remediation);
    } else {
      fetchRemediation();
    }
  }, [finding.id]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 text-xs text-[#545B64]">
        <span>
          Rule:{" "}
          <span className="font-mono text-[#16191F]">{finding.rule_id}</span>
        </span>
        <span>
          Tool:{" "}
          <span className="font-mono text-[#16191F]">{finding.tool_name}</span>
        </span>
        {finding.line_number && (
          <span>
            Location:{" "}
            <span className="font-mono text-[#16191F]">
              {finding.file_path}:{finding.line_number}
            </span>
          </span>
        )}
      </div>

      {finding.code_snippet && (
        <div>
          <div className="text-xs font-semibold text-[#16191F] mb-1.5 uppercase tracking-wide">
            Code snippet
          </div>
          <pre
            className={`border-l-4 ${cfg.border} bg-white border border-[#D5DBDB] rounded p-3 text-xs overflow-x-auto font-mono text-[#16191F] leading-relaxed`}
          >
            <code>{finding.code_snippet}</code>
          </pre>
        </div>
      )}

      <div>
        <div className="text-xs font-semibold text-[#16191F] mb-1.5 uppercase tracking-wide">
          Remediation steps
        </div>
        {loadingRemediation ? (
          <div className="flex items-center gap-2 text-xs text-[#545B64]">
            <Loader size={12} className="animate-spin text-[#0073BB]" />
            Generating remediation guidance...
          </div>
        ) : remediation ? (
          <div className="bg-[#EBF5FF] border-l-4 border-[#0073BB] rounded p-4 text-xs text-[#16191F] whitespace-pre-wrap font-mono leading-relaxed">
            {remediation}
          </div>
        ) : (
          <div className="text-xs text-[#545B64]">
            No remediation data available.
          </div>
        )}
      </div>
    </div>
  );
}
