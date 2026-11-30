import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Circle,
  HelpCircle,
  Info,
  List,
  Lock,
  Play,
  SkipForward,
  X,
} from 'lucide-react';
import { AppId, LabStep, StepCheckResult, VirtualMachine, WorkshopLog } from '../types/lab';

interface GuideSidebarProps {
  steps: LabStep[];
  currentStepIdx: number;
  vms: Record<string, VirtualMachine>;
  log: WorkshopLog;
  activeVmId: string;
  onSelectStep: (idx: number) => void;
  onSelectVm: (vmId: string) => void;
  onOpenTool: (appId: AppId, options?: { isAdmin?: boolean }) => void;
  onNextStep: () => void;
  onSkipStep: (stepId: string) => void;
  onRecordStepCheck?: (stepId: string, result: StepCheckResult) => void;
}

export const GuideSidebar: React.FC<GuideSidebarProps> = ({
  steps,
  currentStepIdx,
  vms,
  log,
  activeVmId,
  onSelectStep,
  onSelectVm,
  onOpenTool,
  onNextStep,
  onSkipStep,
  onRecordStepCheck,
}) => {
  const [showHint, setShowHint] = useState(false);
  const [showStepList, setShowStepList] = useState(false);
  const [lastCheck, setLastCheck] = useState<StepCheckResult | null>(null);
  const [modalResult, setModalResult] = useState<StepCheckResult | null>(null);

  const step = steps[currentStepIdx];
  const stepStatuses = steps.map((s) => s.validate(vms, log));
  const completedCount = stepStatuses.filter((r) => r.passed).length;
  const currentValidation = stepStatuses[currentStepIdx];
  const isCurrentSkipped = log.skippedStepIds.includes(step.id);

  const firstBlockedIdx = steps.findIndex(
    (s, idx) => !stepStatuses[idx].passed && !log.skippedStepIds.includes(s.id)
  );
  const maxUnlockedIdx = firstBlockedIdx === -1 ? steps.length - 1 : firstBlockedIdx;

  const handleVerify = () => {
    const res = step.validate(vms, log);
    setLastCheck(res);
    setModalResult(res);
    onRecordStepCheck?.(step.id, res);
  };

  const handleSkipCurrent = () => {
    setModalResult(null);
    setLastCheck(null);
    setShowHint(false);
    onSkipStep(step.id);
  };

  const toolLabels: Record<AppId, string> = {
    explorer: 'Explorador de archivos',
    notepad: 'Bloc de notas',
    'server-manager': 'Administrador del Servidor',
    'dns-manager': 'Administrador de DNS',
    'iis-manager': 'Administrador de IIS',
    'network-settings': 'Conexiones de red (ncpa.cpl)',
    services: 'Servicios (services.msc)',
    cmd: 'Símbolo del sistema (cmd)',
    edge: 'Microsoft Edge',
  };

  const diagnosticModal = modalResult
    ? createPortal(
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-[9999]">
          <div className="w-full max-w-md bg-white border border-[#D8DEE6] rounded-lg shadow-2xl overflow-hidden">
            <div
              className={`px-4 py-3 border-b flex items-center justify-between text-white ${
                modalResult.passed ? 'bg-emerald-700 border-emerald-800' : 'bg-red-700 border-red-800'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm">
                {modalResult.passed ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                )}
                <span>
                  {modalResult.passed
                    ? `Paso ${step.number} superado`
                    : modalResult.errorTitle || `Error en el paso ${step.number}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalResult(null)}
                className="p-1 rounded hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-800">
              <p className="text-sm font-semibold text-slate-900">{modalResult.message}</p>

              {!modalResult.passed && modalResult.errorDetail && (
                <div className="p-3 rounded border border-red-200 bg-red-50 text-red-900 leading-relaxed">
                  <div className="font-semibold mb-1">Error detectado:</div>
                  <div>{modalResult.errorDetail}</div>
                </div>
              )}

              {!modalResult.passed && (
                <details className="rounded border border-slate-200 bg-[#F4F6F9] px-3 py-2 text-slate-700 leading-relaxed">
                  <summary className="cursor-pointer font-semibold text-[#005A9E] select-none">
                    ¿Por qué ocurre este fallo en la práctica real?
                  </summary>
                  <div className="mt-1.5 space-y-1">
                    {modalResult.hint && <p className="font-medium text-slate-900">{modalResult.hint}</p>}
                    <p>{step.commonPitfall}</p>
                  </div>
                </details>
              )}

              {!modalResult.passed && currentStepIdx < steps.length - 1 && (
                <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-900 text-[11px] leading-relaxed">
                  Si estás bloqueado y no puedes resolverlo ahora, puedes avanzar al paso siguiente. Esta omisión quedará registrada en el informe final.
                </div>
              )}

              {modalResult.passed && (
                <div className="p-3 rounded border border-emerald-200 bg-emerald-50 text-emerald-900 leading-relaxed space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>Qué se ha realizado en este paso:</span>
                  </div>
                  <p>{step.completedNote || step.summary}</p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-[#F4F6F9] border-t border-[#D8DEE6] flex flex-wrap justify-end gap-2">
              {modalResult.passed && currentStepIdx < steps.length - 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setModalResult(null)}
                    className="px-3.5 py-2 rounded border border-[#D8DEE6] bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
                  >
                    Permanecer aquí
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalResult(null);
                      setLastCheck(null);
                      setShowHint(false);
                      onNextStep();
                    }}
                    className="px-4 py-2 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <span>Pasar al paso {step.number + 1}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : !modalResult.passed && currentStepIdx < steps.length - 1 ? (
                <>
                  <button
                    type="button"
                    onClick={handleSkipCurrent}
                    className="px-3 py-2 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Saltar paso (bloqueo)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalResult(null)}
                    className="px-4 py-2 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-xs font-semibold"
                  >
                    Entendido, volver al laboratorio
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setModalResult(null)}
                  className="px-4 py-2 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-xs font-semibold"
                >
                  {modalResult.passed ? 'Aceptar' : 'Entendido, volver al laboratorio'}
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <aside className="flex flex-col h-full bg-white border border-[#D8DEE6] rounded-lg overflow-hidden">
      {/* Compact Progress Header */}
      <div className="px-3 py-2.5 border-b border-[#D8DEE6] bg-[#FAFBFD]">
        <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1.5">
          <span className="font-semibold text-slate-900">Guía práctica del taller</span>
          <div className="flex items-center gap-2">
            <span className="tabular-nums font-medium text-slate-700">
              {completedCount}/{steps.length}
            </span>
            <button
              type="button"
              onClick={() => setShowStepList((v) => !v)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[10px] font-medium text-slate-700"
              title={showStepList ? 'Ocultar lista de pasos' : 'Ver títulos de todos los pasos'}
            >
              <List className="w-3 h-3" />
              <span>{showStepList ? 'Ocultar' : 'Índice'}</span>
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 bg-slate-200/80 rounded overflow-hidden">
          <div
            className="h-full bg-[#005A9E] transition-all duration-300"
            style={{ width: `${Math.round((completedCount / steps.length) * 100)}%` }}
          />
        </div>

        {/* Single-line Horizontal Step Strip */}
        <div className="mt-2 flex items-center gap-1">
          {steps.map((s, idx) => {
            const passed = stepStatuses[idx].passed;
            const skipped = !passed && log.skippedStepIds.includes(s.id);
            const isCurrent = idx === currentStepIdx;
            const isLocked = idx > maxUnlockedIdx;
            const tooltip = isLocked
              ? `${s.number}. ${s.title} (Completa o salta el paso anterior para desbloquear)`
              : passed && s.completedNote
              ? `${s.number}. ${s.title} — ${s.completedNote}`
              : `${s.number}. ${s.title}`;

            return (
              <button
                key={s.id}
                type="button"
                disabled={isLocked}
                title={tooltip}
                onClick={() => {
                  if (isLocked) return;
                  onSelectStep(idx);
                  setLastCheck(null);
                  setShowHint(false);
                }}
                className={`flex-1 h-7 rounded border text-[11px] font-semibold tabular-nums flex items-center justify-center gap-0.5 transition-colors ${
                  isCurrent
                    ? 'bg-[#005A9E] text-white border-[#005A9E] shadow-xs'
                    : passed
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    : skipped
                    ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                    : isLocked
                    ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {passed && !isCurrent && <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />}
                {skipped && !isCurrent && <SkipForward className="w-3 h-3 text-amber-700 shrink-0" />}
                {isLocked && <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" />}
                <span>{s.number}</span>
              </button>
            );
          })}
        </div>

        {/* Optional Expandable Step Index */}
        {showStepList && (
          <div className="mt-2 pt-2 border-t border-slate-200 space-y-1 max-h-40 overflow-y-auto pr-1">
            {steps.map((s, idx) => {
              const passed = stepStatuses[idx].passed;
              const skipped = !passed && log.skippedStepIds.includes(s.id);
              const isCurrent = idx === currentStepIdx;
              const isLocked = idx > maxUnlockedIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (isLocked) return;
                    onSelectStep(idx);
                    setShowStepList(false);
                    setLastCheck(null);
                    setShowHint(false);
                  }}
                  className={`w-full px-2 py-1 rounded text-left text-[11px] flex items-center gap-1.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#F0F7FF] text-[#005A9E] font-semibold border border-[#CCE8FF]'
                      : isLocked
                      ? 'text-slate-400 cursor-not-allowed'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {passed ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-700 shrink-0" />
                  ) : skipped ? (
                    <SkipForward className="w-3 h-3 text-amber-600 shrink-0" />
                  ) : isLocked ? (
                    <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                  ) : (
                    <Circle className="w-3 h-3 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate flex-1">
                    {s.number}. {s.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Current Step Details */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-3.5 text-xs">
        <div>
          <div className="text-[11px] text-slate-500 mb-1">
            Paso {step.number} de {steps.length} · Equipos: {step.targetVms.join(', ')}
          </div>
          <h2 className="text-base font-semibold text-slate-900 leading-snug">
            {step.title}
          </h2>
          <div className="mt-2 rounded border border-[#CCE8FF] bg-[#F5FAFF] p-2.5 space-y-1.5 text-[11px] leading-snug">
            <p className="text-slate-800">
              <strong className="text-[#004578]">Qué vas a realizar:</strong> {step.summary}
            </p>
            <p className="text-slate-700 pt-1 border-t border-[#DCEBFF]">
              <strong className="text-[#004578]">Repercusión y si merece la pena:</strong> {step.impact}
            </p>
            <p className="text-slate-700 pt-1 border-t border-[#DCEBFF]">
              <strong className="text-[#004578]">Concepto clave ({step.conceptTerm}):</strong> {step.conceptDef}
            </p>
          </div>
        </div>

        {/* Switch to Target VM quick buttons if active VM isn't target */}
        {!step.targetVms.includes(activeVmId) && (
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-900 space-y-1.5">
            <div className="font-semibold">Cambio de equipo requerido</div>
            <p className="text-[11px]">
              Actualmente controlas <strong>{activeVmId}</strong>. Este paso se realiza en{' '}
              <strong>{step.targetVms.join(' / ')}</strong>.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {step.targetVms.map((targetId) => (
                <button
                  key={targetId}
                  type="button"
                  onClick={() => onSelectVm(targetId)}
                  className="px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-900 font-medium hover:bg-amber-100"
                >
                  Cambiar a {targetId}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step-by-step DUA Instructions */}
        <div className="space-y-2">
          <div className="font-semibold text-slate-800">Instrucciones paso a paso</div>
          <ol className="space-y-2 list-decimal pl-4 text-slate-700 leading-relaxed">
            {step.instructions.map((inst, i) => (
              <li key={i}>{inst}</li>
            ))}
          </ol>
        </div>

        {/* Recommended Tool Launcher */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              if (!step.targetVms.includes(activeVmId)) {
                onSelectVm(step.targetVms[0]);
              }
              onOpenTool(step.recommendedTool);
            }}
            className="w-full py-2 px-3 rounded border border-[#D8DEE6] bg-[#F4F6F9] hover:bg-slate-200/70 text-slate-800 font-medium flex items-center justify-between"
          >
            <span>Abrir {toolLabels[step.recommendedTool]}</span>
            <Play className="w-3.5 h-3.5 text-[#005A9E]" />
          </button>
        </div>

        {/* DUA Contextual Hint Toggle */}
        <div className="border border-[#D8DEE6] rounded p-3 bg-[#F9FAFB]">
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="w-full flex items-center justify-between font-medium text-slate-800"
          >
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-[#005A9E]" />
              <span>Error frecuente y ayuda (DUA)</span>
            </span>
            <span className="text-[11px] text-[#005A9E]">{showHint ? 'Ocultar' : 'Mostrar'}</span>
          </button>
          {showHint && (
            <p className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
              {step.commonPitfall}
            </p>
          )}
        </div>

        {/* Live Verification / Error Feedback */}
        {(lastCheck || currentValidation.passed || isCurrentSkipped) && (
          <div
            className={`p-3 rounded border text-xs space-y-1.5 ${
              currentValidation.passed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : isCurrentSkipped && !lastCheck
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2 font-semibold">
              {currentValidation.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : isCurrentSkipped && !lastCheck ? (
                <SkipForward className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              )}
              <span>
                {currentValidation.passed
                  ? currentValidation.message
                  : isCurrentSkipped && !lastCheck
                  ? 'Paso omitido temporalmente por bloqueo (quedará registrado en el informe final).'
                  : lastCheck?.errorTitle || 'Comprobación incompleta'}
              </span>
            </div>

            {currentValidation.passed && step.completedNote && (
              <p className="text-[11px] leading-relaxed pl-6 text-emerald-800">
                <strong>Resumen:</strong> {step.completedNote}
              </p>
            )}

            {!currentValidation.passed && lastCheck && (
              <>
                <p className="text-[11px] leading-relaxed pl-6">
                  {lastCheck.errorDetail || lastCheck.message}
                </p>
                {lastCheck.hint && (
                  <p className="text-[11px] leading-relaxed pl-6 font-medium">
                    Sugerencia: {lastCheck.hint}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="p-3 border-t border-[#D8DEE6] bg-[#F9FAFB] space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleVerify}
            className="flex-1 py-2 px-3 rounded bg-[#005A9E] hover:bg-[#004578] text-white font-semibold text-xs transition-colors"
          >
            Comprobar paso
          </button>
          {currentStepIdx < steps.length - 1 && (
            <button
              type="button"
              disabled={!currentValidation.passed && !isCurrentSkipped}
              title={
                !currentValidation.passed && !isCurrentSkipped
                  ? 'Completa y comprueba este paso antes de avanzar'
                  : 'Pasar al siguiente paso'
              }
              onClick={() => {
                if (!currentValidation.passed && !isCurrentSkipped) return;
                setLastCheck(null);
                setShowHint(false);
                onNextStep();
              }}
              className={`py-2 px-3 rounded border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                currentValidation.passed || isCurrentSkipped
                  ? 'border-[#005A9E] bg-[#F0F7FF] hover:bg-[#E1EFFA] text-[#005A9E]'
                  : 'border-[#D8DEE6] bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {!currentValidation.passed && !isCurrentSkipped && <Lock className="w-3 h-3" />}
              <span>Siguiente</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!currentValidation.passed && !isCurrentSkipped && currentStepIdx < steps.length - 1 && (
          <button
            type="button"
            onClick={handleSkipCurrent}
            className="w-full py-1.5 px-3 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5 text-amber-700" />
            <span>¿Bloqueado? Saltar al siguiente paso (constará en informe)</span>
          </button>
        )}
      </div>

      {diagnosticModal}
    </aside>
  );
};
