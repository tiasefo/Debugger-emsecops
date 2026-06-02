"use client";

import { useState } from "react";
import {
  Upload,
  GitBranch,
  Terminal,
  ChevronRight,
  Shield,
  Code,
  Zap,
  Search,
  Bell,
  HelpCircle,
  Settings,
  Menu,
  ChevronDown,
} from "lucide-react";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("upload");

  return (
    <div className="min-h-screen bg-[#EAEDED] font-sans">
      {/* AWS-style Top Nav Bar */}
      <header className="bg-[#232F3E] text-white">
        <div className="flex items-center h-[50px] px-4 gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2 pr-4 border-r border-[#3A4B5C]">
            <div className="flex gap-0.5">
              <div className="w-3 h-3 bg-[#FF9900] rounded-sm"></div>
              <div className="w-3 h-3 bg-white rounded-sm opacity-80"></div>
            </div>
            <span className="text-[#FF9900] font-bold text-sm tracking-wide">
              CodeGuard
            </span>
          </div>

          {/* Services Dropdown */}
          <button className="flex items-center gap-1 text-sm text-gray-300 hover:text-white px-2 py-1 rounded hover:bg-[#3A4B5C] transition-colors">
            <Menu size={14} />
            <span>Services</span>
          </button>

          {/* Search Bar */}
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

        {/* Sub-nav breadcrumb bar */}
        <div className="bg-[#16191F] flex items-center h-[36px] px-4 gap-2 text-xs text-gray-400">
          <span className="text-[#FF9900] hover:underline cursor-pointer">
            CodeGuard
          </span>
          <ChevronRight size={12} />
          <span className="text-white">New Scan</span>
        </div>
      </header>

      <div className="flex">
        {/* Left Sidebar */}
        <aside className="w-[220px] min-h-[calc(100vh-86px)] bg-white border-r border-[#D5DBDB] flex-shrink-0">
          <nav className="py-2">
            <NavItem label="Dashboard" active={false} />
            <NavItem label="New Scan" active={true} />
            <NavItem label="All Scans" active={false} />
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
          {/* Page header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-[20px] font-normal text-[#16191F] mb-1">
                Create new scan
              </h1>
              <p className="text-sm text-[#545B64]">
                Analyze your codebase for security vulnerabilities, bugs, and
                quality issues across all frameworks and languages.
              </p>
            </div>
          </div>

          {/* Info Banner */}
          <div className="bg-[#EBF5FF] border border-[#0073BB] rounded p-3 flex gap-3 mb-6">
            <div className="text-[#0073BB] mt-0.5 flex-shrink-0">
              <Shield size={16} />
            </div>
            <div className="text-sm text-[#16191F]">
              <strong>Supported engines:</strong> Semgrep, ESLint, Pylint,
              Bandit, PMD, CodeQL — covering 30+ languages and frameworks.
              <a href="#" className="text-[#0073BB] hover:underline ml-1">
                Learn more ↗
              </a>
            </div>
          </div>

          {/* Scan Source Panel */}
          <div className="bg-white border border-[#D5DBDB] rounded mb-4">
            <div className="border-b border-[#D5DBDB] bg-[#F2F3F3] px-4 py-3 flex items-center gap-2 rounded-t">
              <span className="text-sm font-semibold text-[#16191F]">
                Scan source
              </span>
              <span className="text-[#545B64] text-xs">
                — Choose how to provide your code
              </span>
            </div>
            <div className="p-4">
              {/* Tab Selector */}
              <div className="flex gap-0 mb-6 border border-[#879596] rounded overflow-hidden w-fit">
                <TabBtn
                  label="Upload files"
                  icon={<Upload size={13} />}
                  active={activeTab === "upload"}
                  onClick={() => setActiveTab("upload")}
                />
                <TabBtn
                  label="Git repository"
                  icon={<GitBranch size={13} />}
                  active={activeTab === "git"}
                  onClick={() => setActiveTab("git")}
                />
                <TabBtn
                  label="SSH connection"
                  icon={<Terminal size={13} />}
                  active={activeTab === "ssh"}
                  onClick={() => setActiveTab("ssh")}
                  badge="Pro"
                />
              </div>

              {activeTab === "upload" && <UploadTab />}
              {activeTab === "git" && <GitTab />}
              {activeTab === "ssh" && <SSHTab />}
            </div>
          </div>

          {/* Capabilities Panel */}
          <div className="bg-white border border-[#D5DBDB] rounded">
            <div className="border-b border-[#D5DBDB] bg-[#F2F3F3] px-4 py-3 rounded-t">
              <span className="text-sm font-semibold text-[#16191F]">
                What gets analyzed
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6">
              <CapabilityCard
                icon={<Shield size={18} className="text-[#D13212]" />}
                title="Security vulnerabilities"
                items={[
                  "SQL Injection (OWASP A3)",
                  "XSS & CSRF attacks",
                  "Hardcoded credentials",
                  "Insecure cryptography",
                  "Path traversal",
                ]}
              />
              <CapabilityCard
                icon={<Code size={18} className="text-[#0073BB]" />}
                title="Code quality & bugs"
                items={[
                  "Null pointer exceptions",
                  "Dead code detection",
                  "Bad API routing",
                  "Mis-wired dependencies",
                  "Type mismatches",
                ]}
              />
              <CapabilityCard
                icon={<Zap size={18} className="text-[#FF9900]" />}
                title="AI-powered remediation"
                items={[
                  "Step-by-step fix guides",
                  "Inline code suggestions",
                  "Best-practice references",
                  "Priority-based ranking",
                  "Custom rule support",
                ]}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function NavItem({ label, active }) {
  return (
    <div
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

function TabBtn({ label, icon, active, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
        active
          ? "bg-[#232F3E] text-white"
          : "bg-white text-[#16191F] hover:bg-[#F2F3F3]"
      }`}
    >
      {icon}
      {label}
      {badge && (
        <span className="bg-[#FF9900] text-[#16191F] text-[10px] px-1.5 py-0.5 rounded font-bold leading-none">
          {badge}
        </span>
      )}
    </button>
  );
}

function UploadTab() {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [projectName, setProjectName] = useState("");

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    await handleFiles(files);
  };

  const handleFileInput = async (e) => {
    const files = Array.from(e.target.files);
    await handleFiles(files);
  };

  const handleFiles = async (files) => {
    setUploading(true);
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    try {
      const response = await fetch("/api/scans/upload", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Upload failed");
      const data = await response.json();
      window.location.href = `/scans/${data.scanId}`;
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload files. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div>
        <label className="block text-sm font-medium text-[#16191F] mb-1">
          Project name <span className="text-[#D13212]">*</span>
        </label>
        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="my-project-scan"
          className="w-full px-3 py-1.5 border border-[#879596] rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#0073BB] focus:border-[#0073BB] text-[#16191F]"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-[#16191F] mb-1">
          Upload files
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded p-8 text-center transition-colors ${
            isDragging
              ? "border-[#0073BB] bg-[#EBF5FF]"
              : "border-[#879596] bg-[#F2F3F3]"
          }`}
        >
          <Upload className="mx-auto mb-3 text-[#545B64]" size={32} />
          <p className="text-sm text-[#16191F] mb-1">
            {uploading
              ? "Uploading and extracting files..."
              : "Drag and drop files or folders here"}
          </p>
          <p className="text-xs text-[#545B64] mb-4">
            Supports .zip archives, entire project folders, and individual
            source files
          </p>
          <label>
            <input
              type="file"
              multiple
              webkitdirectory=""
              directory=""
              onChange={handleFileInput}
              className="hidden"
              disabled={uploading}
            />
            <span className="inline-block bg-white border border-[#879596] text-[#16191F] text-sm px-4 py-1.5 rounded cursor-pointer hover:bg-[#F2F3F3] transition-colors">
              {uploading ? "Processing..." : "Choose files"}
            </span>
          </label>
        </div>
      </div>
      <button
        disabled={uploading}
        className="bg-[#FF9900] hover:bg-[#E88B00] text-[#16191F] font-medium text-sm px-6 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {uploading ? "Starting scan..." : "Start scan"}
      </button>
    </div>
  );
}

function GitTab() {
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/scans/git", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl, branch }),
      });
      if (!response.ok) throw new Error("Failed to start scan");
      const data = await response.json();
      window.location.href = `/scans/${data.scanId}`;
    } catch (error) {
      console.error("Git scan error:", error);
      alert("Failed to start scan. Please check the repository URL.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <div>
        <label className="block text-sm font-medium text-[#16191F] mb-1">
          Repository URL <span className="text-[#D13212]">*</span>
        </label>
        <input
          type="url"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          placeholder="https://github.com/username/repository.git"
          className="w-full px-3 py-1.5 border border-[#879596] rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#0073BB] focus:border-[#0073BB] text-[#16191F]"
          required
        />
        <p className="text-xs text-[#545B64] mt-1">
          Public repositories are supported. For private repos, configure a
          token in Integrations.
        </p>
      </div>
      <div>
        <label className="block text-sm font-medium text-[#16191F] mb-1">
          Branch
        </label>
        <input
          type="text"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          placeholder="main"
          className="w-full px-3 py-1.5 border border-[#879596] rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#0073BB] focus:border-[#0073BB] text-[#16191F]"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="bg-[#FF9900] hover:bg-[#E88B00] text-[#16191F] font-medium text-sm px-6 py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? "Starting scan..." : "Start scan"}
      </button>
    </form>
  );
}

function SSHTab() {
  return (
    <div className="max-w-2xl">
      <div className="bg-[#FDF3E3] border border-[#FF9900] rounded p-4 flex gap-3">
        <Terminal size={18} className="text-[#FF9900] flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-[#16191F] mb-1">
            Pro feature — SSH Connection
          </p>
          <p className="text-sm text-[#545B64] mb-3">
            Connect directly to your server or CI environment via SSH for
            real-time scanning of live codebases. Supports key-based and
            password authentication.
          </p>
          <button className="bg-[#FF9900] hover:bg-[#E88B00] text-[#16191F] font-medium text-sm px-4 py-1.5 rounded transition-colors">
            Upgrade to Pro
          </button>
        </div>
      </div>
    </div>
  );
}

function CapabilityCard({ icon, title, items }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="text-sm font-semibold text-[#16191F]">{title}</h3>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-[#545B64]">
            <ChevronRight
              size={14}
              className="text-[#879596] flex-shrink-0 mt-0.5"
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
