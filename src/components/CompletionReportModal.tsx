import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Printer, X } from 'lucide-react';
import { LabStep, VirtualMachine, WorkshopLog } from '../types/lab';
import { downloadEvaluationQuizHtml } from '../data/evaluationQuizHtml';

interface CompletionReportModalProps {
  workshopTitle: string;
  steps: LabStep[];
  vms: Record<string, VirtualMachine>;
  log: WorkshopLog;
  onClose: () => void;
}

export const CompletionReportModal: React.FC<CompletionReportModalProps> = ({
  workshopTitle,
  steps,
  vms,
  log,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const results = steps.map((s) => ({ step: s, res: s.validate(vms, log) }));
  const passedCount = results.filter((r) => r.res.passed).length;
  const issuedAt = new Date().toLocaleString('es-ES');

  const handleCopySummary = async () => {
    const lines = [
      `RESUMEN DE PRÁCTICA · SERE UT3 (DNS e IIS)`,
      `Práctica: ${workshopTitle}`,
      `Fecha: ${issuedAt}`,
      `Progreso verificado: ${passedCount} / ${steps.length} pasos completados`,
      ``,
      `Detalle por pasos:`,
      ...results.map(
        ({ step, res }) => `  ${res.passed ? '[OK]' : '[PENDIENTE]'} Paso ${step.number}: ${step.title}`
      ),
      ``,
      `Comandos ejecutados (${log.executedCommands.length}):`,
      ...(log.executedCommands.length > 0
        ? log.executedCommands.slice(-8).map((c) => `  [${c.timestamp}] ${c.vmId}> ${c.command}`)
        : ['  Sin comandos registrados.']),
    ];
    const text = lines.join('\n');

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleDownloadReport = () => {
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Informe de Evidencias - ${workshopTitle}</title>
<style>
  body { font-family: "Segoe UI", system-ui, sans-serif; margin: 2rem; color: #0F172A; background: #F4F6F9; }
  .card { background: #fff; border: 1px solid #D8DEE6; border-radius: 8px; padding: 1.5rem; max-width: 860px; margin: 0 auto 1.5rem; }
  h1 { color: #005A9E; margin-top: 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 1rem; font-size: 14px; }
  th, td { border: 1px solid #D8DEE6; padding: 8px 10px; text-align: left; }
  th { background: #F4F6F9; }
  .ok { color: #047857; font-weight: 600; }
  .pending { color: #B91C1C; font-weight: 600; }
  pre { background: #0C0C0C; color: #E2E8F0; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 12px; }
  @media print { body { background: #fff; margin: 0; } .card { border: none; } }
</style>
</head>
<body>
  <div class="card">
    <h1>Informe de Evidencias · SERE UT3 (DNS e IIS)</h1>
    <p><strong>Práctica:</strong> ${workshopTitle}</p>
    <p><strong>Fecha de emisión:</strong> ${issuedAt}</p>
    <p><strong>Progreso verificado:</strong> ${passedCount} / ${steps.length} pasos superados</p>
    <table>
      <thead><tr><th>Paso</th><th>Descripción</th><th>Estado</th></tr></thead>
      <tbody>
        ${results
          .map(
            (r) =>
              `<tr><td>${r.step.number}</td><td>${r.step.title}</td><td class="${
                r.res.passed ? 'ok' : 'pending'
              }">${r.res.passed ? 'Completado' : 'Pendiente'}</td></tr>`
          )
          .join('')}
      </tbody>
    </table>
  </div>
  <div class="card">
    <h2>Comandos ejecutados en consola (cmd.exe)</h2>
    <pre>${
      log.executedCommands.length > 0
        ? log.executedCommands.map((c) => `[${c.timestamp}] ${c.vmId}> ${c.command}`).join('\n')
        : 'Sin comandos registrados.'
    }</pre>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evidencias-sere-ut3.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="print-report-root fixed inset-0 bg-slate-900/55 flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="print-report-card w-full max-w-2xl bg-white border border-[#D8DEE6] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-4 py-2.5 bg-[#005A9E] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold truncate">
              Informe de Evidencias · {workshopTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print p-1 rounded hover:bg-white/15 shrink-0"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Screenshot-Ready Body */}
        <div className="p-3 sm:p-4 overflow-y-auto space-y-3 text-xs">
          {/* Top Compact KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <div className="text-[11px] text-emerald-800">Progreso verificado</div>
                <div className="font-bold text-sm tabular-nums">
                  {passedCount} / {steps.length} pasos
                </div>
              </div>
            </div>
            <div className="p-2.5 rounded border border-[#D8DEE6] bg-[#F4F6F9]">
              <div className="text-[11px] text-slate-500">Módulo</div>
              <div className="font-semibold text-slate-900 truncate">SERE · UT3 (DNS e IIS)</div>
            </div>
            <div className="p-2.5 rounded border border-[#D8DEE6] bg-[#F4F6F9]">
              <div className="text-[11px] text-slate-500">Fecha y hora</div>
              <div className="font-semibold text-slate-900 tabular-nums truncate">{issuedAt}</div>
            </div>
          </div>

          {/* Compact 2-Column Checklist Grid for Single-Screen Screenshot */}
          <div>
            <div className="font-semibold text-slate-800 mb-1.5 flex items-center justify-between">
              <span>Resumen de verificación por pasos</span>
              <span className="text-[11px] font-normal text-slate-500">
                {Math.round((passedCount / steps.length) * 100)}% completado
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {results.map(({ step, res }) => (
                <div
                  key={step.id}
                  className={`px-2.5 py-1.5 rounded border flex items-center justify-between gap-2 ${
                    res.passed
                      ? 'border-emerald-200 bg-emerald-50/50 text-slate-900'
                      : 'border-amber-200 bg-amber-50/50 text-slate-700'
                  }`}
                >
                  <span className="truncate font-medium">
                    <span className="font-mono text-slate-500 mr-1">{step.number}.</span>
                    {step.title}
                  </span>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      res.passed ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {res.passed ? 'OK' : 'Pendiente'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Compact Console Evidence */}
          <div>
            <div className="font-semibold text-slate-800 mb-1 flex items-center justify-between">
              <span>Últimos comandos ejecutados ({log.executedCommands.length})</span>
            </div>
            <div className="bg-[#0C0C0C] text-slate-200 font-mono text-[11px] p-2.5 rounded max-h-24 overflow-y-auto space-y-0.5">
              {log.executedCommands.length === 0 ? (
                <div className="text-slate-500">Sin comandos registrados aún.</div>
              ) : (
                log.executedCommands.slice(-6).map((c, i) => (
                  <div key={i} className="truncate">
                    [{c.timestamp}] {c.vmId}&gt; {c.command}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions (Hidden when printing) */}
        <div className="no-print px-4 py-2.5 bg-[#F4F6F9] border-t border-[#D8DEE6] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-semibold transition-colors ${
                copied
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-[#005A9E] bg-[#F0F7FF] hover:bg-[#E1EFFA] text-[#005A9E]'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Resumen copiado al portapapeles' : 'Copiar resumen para el profesor'}</span>
            </button>

            <button
              type="button"
              onClick={downloadEvaluationQuizHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#D8DEE6] bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              Cuestionario (HTML)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#D8DEE6] bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar HTML
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded border border-[#D8DEE6] bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
