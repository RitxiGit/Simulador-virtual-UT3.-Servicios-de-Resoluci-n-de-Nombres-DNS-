import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  X,
} from 'lucide-react';
import { LabStep, SessionTelemetry, VirtualMachine, WorkshopLog } from '../types/lab';
import { downloadEvaluationQuizHtml } from '../data/evaluationQuizHtml';

interface CompletionReportModalProps {
  workshopTitle: string;
  steps: LabStep[];
  vms: Record<string, VirtualMachine>;
  log: WorkshopLog;
  telemetry: SessionTelemetry;
  onClose: () => void;
}

function formatDurationMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatHour(ts: number): string {
  return new Date(ts).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const CompletionReportModal: React.FC<CompletionReportModalProps> = ({
  workshopTitle,
  steps,
  vms,
  log,
  telemetry,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [snapshotNow] = useState(() => Date.now());

  const results = steps.map((s) => {
    const res = s.validate(vms, log);
    const skipped = !res.passed && log.skippedStepIds.includes(s.id);
    return { step: s, res, skipped };
  });
  const passedCount = results.filter((r) => r.res.passed).length;
  const skippedSteps = results.filter((r) => r.skipped);
  const effectiveEndTime = telemetry.endTime ?? snapshotNow;
  const issuedAt = new Date(effectiveEndTime).toLocaleString('es-ES');

  const timingStats = useMemo(() => {
    const totalActiveMs = telemetry.stepDurations.reduce((acc, s) => acc + s.activeMs, 0);
    const totalPausedMs = telemetry.inactivityPauses.reduce((acc, p) => acc + p.durationMs, 0);
    const realMinMs = Math.round(totalActiveMs * 1.8);
    const realMaxMs = Math.round(totalActiveMs * 2.5);

    const slowestStep = telemetry.stepDurations.reduce(
      (best, cur) => (cur.activeMs > best.activeMs ? cur : best),
      telemetry.stepDurations[0]
    );
    const mostBlockedStep = telemetry.stepDurations.reduce(
      (best, cur) => (cur.failedChecks > best.failedChecks ? cur : best),
      telemetry.stepDurations[0]
    );

    const stepMap = new Map(telemetry.stepDurations.map((s) => [s.stepId, s]));
    return {
      totalActiveMs,
      totalPausedMs,
      realMinMs,
      realMaxMs,
      slowestStep,
      mostBlockedStep,
      stepMap,
    };
  }, [telemetry]);

  const handleCopySummary = async () => {
    const lines = [
      `RESUMEN DE PRÁCTICA · SERE UT3 (DNS e IIS)`,
      `Práctica: ${workshopTitle}`,
      `Fecha: ${issuedAt}`,
      `Progreso verificado: ${passedCount} / ${steps.length} pasos completados`,
      ...(skippedSteps.length > 0
        ? [
            `Pasos saltados por bloqueo (${skippedSteps.length}): ${skippedSteps
              .map((s) => `Paso ${s.step.number} (${s.step.title})`)
              .join(', ')}`,
          ]
        : []),
      ``,
      `BLOQUE DE TEMPORALIZACIÓN Y RENDIMIENTO:`,
      `- Inicio: ${formatHour(telemetry.startTime)} | Fin: ${formatHour(effectiveEndTime)}${telemetry.endTime === null ? ' (en curso)' : ''}`,
      `- Duración activa en simulador: ${formatDurationMmSs(timingStats.totalActiveMs)} (mm:ss)`,
      `- Pausas por inactividad (>3 min): ${telemetry.inactivityPauses.length}${telemetry.inactivityPauses.length > 0 ? ` (${formatDurationMmSs(timingStats.totalPausedMs)})` : ''}`,
      `- Estimación en entorno real de laboratorio (PC/VMs, factor 1,8x - 2,5x): ${formatDurationMmSs(timingStats.realMinMs)} a ${formatDurationMmSs(timingStats.realMaxMs)}`,
      ...(timingStats.slowestStep && timingStats.slowestStep.activeMs > 0
        ? [`- Paso con mayor dedicación: Paso ${timingStats.slowestStep.stepNumber} (${formatDurationMmSs(timingStats.slowestStep.activeMs)})`]
        : []),
      ...(timingStats.mostBlockedStep && timingStats.mostBlockedStep.failedChecks > 0
        ? [`- Paso con más bloqueos: Paso ${timingStats.mostBlockedStep.stepNumber} (${timingStats.mostBlockedStep.failedChecks} comprobaciones fallidas)`]
        : []),
      ``,
      `Detalle por pasos:`,
      ...results.map(({ step, res, skipped }) => {
        const st = timingStats.stepMap.get(step.id);
        const dur = formatDurationMmSs(st?.activeMs || 0);
        const fails = st?.failedChecks || 0;
        const statusTag = res.passed
          ? '[OK]'
          : skipped
          ? '[SALTADO POR BLOQUEO]'
          : '[PENDIENTE]';
        const note = res.passed && step.completedNote ? ` — ${step.completedNote}` : '';
        return `  ${statusTag} Paso ${step.number}: ${step.title} · Tiempo: ${dur}${fails > 0 ? ` (${fails} fallos)` : ''}${note}`;
      }),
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
  .card { background: #fff; border: 1px solid #D8DEE6; border-radius: 8px; padding: 1.5rem; max-width: 860px; margin: 0 auto 1.25rem; }
  h1 { color: #005A9E; margin-top: 0; font-size: 20px; }
  h2 { color: #0F172A; font-size: 16px; margin-top: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin: 12px 0; }
  .kpi { background: #F4F6F9; border: 1px solid #D8DEE6; border-radius: 6px; padding: 10px; font-size: 13px; }
  .kpi strong { display: block; font-size: 15px; color: #005A9E; margin-top: 2px; }
  .warn-box { background: #FFFBEB; border: 1px solid #FDE68A; color: #92400E; border-radius: 6px; padding: 10px 12px; font-size: 13px; margin-top: 10px; }
  table { width: 100%; border-collapse: collapse; margin-top: 1rem; font-size: 13px; }
  th, td { border: 1px solid #D8DEE6; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #F4F6F9; }
  .note { display: block; font-size: 11px; color: #475569; margin-top: 3px; }
  .ok { color: #047857; font-weight: 600; }
  .skipped { color: #B45309; font-weight: 600; }
  .pending { color: #B91C1C; font-weight: 600; }
  pre { background: #0C0C0C; color: #E2E8F0; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 12px; }
  @media print { body { background: #fff; margin: 0; } .card { border: 1px solid #CBD5E1; } }
</style>
</head>
<body>
  <div class="card">
    <h1>Informe de Evidencias · SERE UT3 (DNS e IIS)</h1>
    <p><strong>Práctica:</strong> ${workshopTitle}</p>
    <p><strong>Fecha de emisión:</strong> ${issuedAt}</p>
    <p><strong>Progreso verificado:</strong> ${passedCount} / ${steps.length} pasos superados</p>
    ${
      skippedSteps.length > 0
        ? `<div class="warn-box"><strong>Pasos avanzados por bloqueo (${skippedSteps.length}):</strong> ${skippedSteps
            .map((s) => `Paso ${s.step.number} (${s.step.title})`)
            .join(', ')}</div>`
        : ''
    }
  </div>
  <div class="card">
    <h2>Bloque de Temporalización y Rendimiento</h2>
    <div class="grid">
      <div class="kpi">Inicio / Fin<strong>${formatHour(telemetry.startTime)} → ${formatHour(effectiveEndTime)}</strong></div>
      <div class="kpi">Duración activa en simulador<strong>${formatDurationMmSs(timingStats.totalActiveMs)} (mm:ss)</strong></div>
      <div class="kpi">Pausas &gt; 3 min<strong>${telemetry.inactivityPauses.length}${telemetry.inactivityPauses.length > 0 ? ` (${formatDurationMmSs(timingStats.totalPausedMs)})` : ''}</strong></div>
      <div class="kpi">Estimación PC/VM real (1,8x–2,5x)<strong>${formatDurationMmSs(timingStats.realMinMs)} – ${formatDurationMmSs(timingStats.realMaxMs)}</strong></div>
    </div>
    <table>
      <thead><tr><th>Paso</th><th>Descripción y resumen</th><th>Tiempo</th><th>Bloqueos</th><th>Estado</th></tr></thead>
      <tbody>
        ${results
          .map((r) => {
            const st = timingStats.stepMap.get(r.step.id);
            const statusClass = r.res.passed ? 'ok' : r.skipped ? 'skipped' : 'pending';
            const statusText = r.res.passed
              ? 'Completado'
              : r.skipped
              ? 'Saltado (bloqueo)'
              : 'Pendiente';
            const noteHtml =
              r.res.passed && r.step.completedNote
                ? `<span class="note">${r.step.completedNote}</span>`
                : '';
            return `<tr><td>${r.step.number}</td><td><strong>${r.step.title}</strong>${noteHtml}</td><td>${formatDurationMmSs(st?.activeMs || 0)}</td><td>${st?.failedChecks || 0}</td><td class="${statusClass}">${statusText}</td></tr>`;
          })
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

  return createPortal(
    <div className="print-report-root fixed inset-0 bg-slate-900/55 flex items-center justify-center p-2 sm:p-4 z-[9998]">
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
              <div className="text-[11px] text-slate-500">Fecha de emisión</div>
              <div className="font-semibold text-slate-900 tabular-nums truncate">{issuedAt}</div>
            </div>
          </div>

          {skippedSteps.length > 0 && (
            <div className="p-2.5 rounded border border-amber-300 bg-amber-50 text-amber-950 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>
                  Pasos avanzados por bloqueo ({skippedSteps.length}):
                </strong>{' '}
                {skippedSteps
                  .map((s) => `Paso ${s.step.number} (${s.step.title})`)
                  .join(' · ')}
              </div>
            </div>
          )}

          {/* Timing & Performance Block */}
          <div className="border border-[#D8DEE6] rounded bg-[#F9FAFB] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#005A9E]" />
                <span>Temporalización y Rendimiento</span>
              </div>
              <span className="text-[11px] text-slate-500 tabular-nums">
                Pausas &gt; 3 min: {telemetry.inactivityPauses.length}
                {telemetry.inactivityPauses.length > 0
                  ? ` (${formatDurationMmSs(timingStats.totalPausedMs)})`
                  : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="bg-white border border-[#D8DEE6] rounded px-2.5 py-1.5">
                <div className="text-slate-500">Hora inicio / fin</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatHour(telemetry.startTime).slice(0, 5)} → {formatHour(effectiveEndTime).slice(0, 5)}
                </div>
              </div>
              <div className="bg-white border border-[#D8DEE6] rounded px-2.5 py-1.5">
                <div className="text-slate-500">Duración simulador</div>
                <div className="font-mono font-bold text-[#005A9E] text-xs tabular-nums">
                  {formatDurationMmSs(timingStats.totalActiveMs)}
                </div>
              </div>
              <div className="bg-white border border-[#D8DEE6] rounded px-2.5 py-1.5 col-span-2">
                <div className="text-slate-500">Estimación aula real (PC/VMs · 1,8×–2,5×)</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatDurationMmSs(timingStats.realMinMs)} – {formatDurationMmSs(timingStats.realMaxMs)}
                  <span className="font-sans font-normal text-slate-500 ml-1">
                    (arranque SO, roles y reinicios)
                  </span>
                </div>
              </div>
            </div>

            {((timingStats.slowestStep && timingStats.slowestStep.activeMs > 0) ||
              (timingStats.mostBlockedStep && timingStats.mostBlockedStep.failedChecks > 0)) && (
              <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
                {timingStats.slowestStep && timingStats.slowestStep.activeMs > 0 && (
                  <span>
                    Mayor dedicación: <strong>Paso {timingStats.slowestStep.stepNumber}</strong> (
                    <span className="font-mono tabular-nums">
                      {formatDurationMmSs(timingStats.slowestStep.activeMs)}
                    </span>
                    )
                  </span>
                )}
                {timingStats.mostBlockedStep && timingStats.mostBlockedStep.failedChecks > 0 && (
                  <span className="text-amber-800">
                    Más bloqueos: <strong>Paso {timingStats.mostBlockedStep.stepNumber}</strong> (
                    {timingStats.mostBlockedStep.failedChecks} fallos al comprobar)
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Compact 2-Column Checklist + Per-Step Duration Grid */}
          <div>
            <div className="font-semibold text-slate-800 mb-1.5 flex items-center justify-between">
              <span>Desglose por pasos (estado, resumen y tiempo)</span>
              <span className="text-[11px] font-normal text-slate-500">
                {Math.round((passedCount / steps.length) * 100)}% completado
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {results.map(({ step, res, skipped }) => {
                const st = timingStats.stepMap.get(step.id);
                const dur = formatDurationMmSs(st?.activeMs || 0);
                const fails = st?.failedChecks || 0;
                return (
                  <div
                    key={step.id}
                    title={res.passed ? step.completedNote : undefined}
                    className={`px-2.5 py-1.5 rounded border space-y-0.5 ${
                      res.passed
                        ? 'border-emerald-200 bg-emerald-50/50 text-slate-900'
                        : skipped
                        ? 'border-amber-300 bg-amber-50/70 text-amber-950'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium min-w-0">
                        <span className="font-mono text-slate-500 mr-1">{step.number}.</span>
                        {step.title}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] tabular-nums">
                        <span className="text-slate-500">{dur}</span>
                        {fails > 0 && (
                          <span className="text-red-700 font-sans font-medium">· {fails}F</span>
                        )}
                        <span
                          className={`font-sans font-semibold ${
                            res.passed
                              ? 'text-emerald-700'
                              : skipped
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {res.passed ? 'OK' : skipped ? 'Saltado' : 'Pend.'}
                        </span>
                      </span>
                    </div>
                    {res.passed && step.completedNote && (
                      <div className="text-[10px] text-slate-600 leading-snug line-clamp-2">
                        {step.completedNote}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Console Evidence */}
          <div>
            <div className="font-semibold text-slate-800 mb-1 flex items-center justify-between">
              <span>Últimos comandos ejecutados ({log.executedCommands.length})</span>
            </div>
            <div className="bg-[#0C0C0C] text-slate-200 font-mono text-[11px] p-2.5 rounded max-h-20 overflow-y-auto space-y-0.5">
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
    </div>,
    document.body
  );
};
