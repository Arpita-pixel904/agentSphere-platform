"use client";

import React, { useState } from "react";
import { KnowledgeDocument } from "@/types/agentsphere";
import { knowledgeUploadSchema } from "@/lib/validation";
import { FileText, UploadCloud, Database, CheckCircle2, AlertCircle } from "lucide-react";

interface KnowledgeManagerProps {
  tenantName: string;
  documents: KnowledgeDocument[];
  onUploadDocument: (fileName: string, sizeKb: number) => void;
}

export default function KnowledgeManager({
  tenantName,
  documents,
  onUploadDocument,
}: KnowledgeManagerProps) {
  const [fileName, setFileName] = useState("");
  const [sizeKb, setSizeKb] = useState(250);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = knowledgeUploadSchema.safeParse({
      fileName: fileName.trim(),
      sizeKb: Number(sizeKb),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid file metadata");
      return;
    }

    onUploadDocument(parsed.data.fileName, parsed.data.sizeKb);
    setFileName("");
    setSizeKb(250);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">Tenant Knowledge Base</h2>
              <p className="text-xs text-slate-400">Isolated vector namespace for {tenantName}</p>
            </div>
          </div>
          <span className="text-xs font-mono bg-slate-950 border border-slate-800 px-3 py-1 rounded-full text-slate-300">
            {documents.reduce((acc, d) => acc + d.chunksCount, 0)} Total Chunks
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="pb-3 font-medium">Document</th>
                <th className="pb-3 font-medium">Format</th>
                <th className="pb-3 font-medium">Chunks</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Ingested At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-950/60">
                  <td className="py-3.5 pr-4 font-medium text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span className="truncate max-w-xs">{doc.fileName}</span>
                  </td>
                  <td className="py-3.5 text-xs font-mono text-slate-300">{doc.fileType}</td>
                  <td className="py-3.5 text-slate-300">{doc.chunksCount}</td>
                  <td className="py-3.5">
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" />
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-3.5 text-xs text-slate-400">{doc.uploadedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form
        onSubmit={handleUpload}
        className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 h-fit"
      >
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <UploadCloud className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-semibold text-white">Ingest Knowledge Source</h3>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Source File Name (.pdf, .md, .csv, .txt)
          </label>
          <input
            type="text"
            placeholder="e.g. Security_Compliance_Policy.pdf"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            Estimated File Size (KB)
          </label>
          <input
            type="number"
            min={1}
            max={25600}
            value={sizeKb}
            onChange={(e) => setSizeKb(Number(e.target.value))}
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
        >
          <UploadCloud className="w-4 h-4" />
          Chunk & Index Document
        </button>
      </form>
    </div>
  );
}