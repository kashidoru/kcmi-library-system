"use client";

import { useState } from "react";

export default function TestUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>("");

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please choose an Excel file first.");
      return;
    }
    try {
      setBusy(true);
      setMessage("");
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/roster", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      setMessage(
        `Uploaded. Processed: ${data.processed}, Upserts: ${data.upserts}`
      );
    } catch (e: any) {
      setMessage(e?.message || "Failed to upload");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 max-w-xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Upload School Roster (Excel)</h1>
      <p className="text-gray-600">
        Accepted: .xlsx/.xls. First sheet will be read. Columns like
        idNumber/ID, role, enrollmentStatus are used. Optional: firstName,
        lastName, department, course, gradeLevel.
      </p>
      <input
        type="file"
        accept=".xlsx,.xls"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className="block"
      />
      <button
        disabled={busy || !file}
        onClick={handleUpload}
        className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
      >
        {busy ? "Uploading..." : "Upload"}
      </button>
      {message && <div className="text-sm text-gray-800">{message}</div>}
    </div>
  );
}
