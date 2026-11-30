import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveWorkshop,
  AppId,
  DnsZone,
  FileEntry,
  IisConfig,
  LabStep,
  NetworkConfig,
  ServiceState,
  SessionTelemetry,
  StepCheckResult,
  VirtualMachine,
  VisualTheme,
  WindowInstance,
  WorkshopLog,
  WorkshopMode,
} from './types/lab';
import {
  TALLER1_STEPS,
  TALLER2_STEPS,
  createTaller1Vms,
  createTaller2Vms,
} from './data/workshops';
import { LandingScreen } from './components/LandingScreen';
import { GuideSidebar } from './components/GuideSidebar';
import { TopologyDiagram } from './components/TopologyDiagram';
import { VirtualDesktop } from './components/VirtualDesktop';
import { CompletionReportModal } from './components/CompletionReportModal';
import { ThemeSwitcher } from './components/ThemeSwitcher';

const INACTIVITY_THRESHOLD_MS = 3 * 60 * 1000;

function createInitialLog(): WorkshopLog {
  return {
    hostsSavedAsAdmin: false,
    hostsPermissionErrorTriggered: false,
    iisTxtErrorTriggered: false,
    zoneTransferErrorTriggered: false,
    failoverObservedInCli: false,
    edgeLoadedUrls: [],
    executedCommands: [],
    errorsEncountered: [],
    skippedStepIds: [],
  };
}

function createInitialTelemetry(steps: LabStep[]): SessionTelemetry {
  return {
    startTime: Date.now(),
    endTime: null,
    stepDurations: steps.map((s) => ({
      stepId: s.id,
      stepNumber: s.number,
      title: s.title,
      activeMs: 0,
      failedChecks: 0,
    })),
    inactivityPauses: [],
  };
}

export default function App() {
  const [mode, setMode] = useState<WorkshopMode | null>(null);
  const [activeWorkshop, setActiveWorkshop] = useState<ActiveWorkshop>('taller1');

  const [t1Vms, setT1Vms] = useState<Record<string, VirtualMachine>>(() => createTaller1Vms());
  const [t2Vms, setT2Vms] = useState<Record<string, VirtualMachine>>(() => createTaller2Vms());

  const [t1StepIdx, setT1StepIdx] = useState(0);
  const [t2StepIdx, setT2StepIdx] = useState(0);

  const [activeVmId, setActiveVmId] = useState<string>('SRV-PADRE');
  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [nextZ, setNextZ] = useState(10);

  const [t1Log, setT1Log] = useState<WorkshopLog>(() => createInitialLog());
  const [t2Log, setT2Log] = useState<WorkshopLog>(() => createInitialLog());

  const [t1Telemetry, setT1Telemetry] = useState<SessionTelemetry>(() =>
    createInitialTelemetry(TALLER1_STEPS)
  );
  const [t2Telemetry, setT2Telemetry] = useState<SessionTelemetry>(() =>
    createInitialTelemetry(TALLER2_STEPS)
  );

  const [reportOpen, setReportOpen] = useState(false);
  const [theme, setTheme] = useState<VisualTheme>(() => {
    try {
      const saved = window.localStorage.getItem('sere_ut3_theme');
      if (saved === 'crt-green' || saved === 'cyber-neon' || saved === 'windows') {
        return saved;
      }
    } catch {
      // ignore storage access issues
    }
    return 'windows';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('sere_ut3_theme', theme);
    } catch {
      // ignore storage access issues
    }
  }, [theme]);

  const lastActivityRef = useRef<number>(Date.now());
  const lastTickRef = useRef<number>(Date.now());
  const activePauseStartRef = useRef<number | null>(null);
  const graceAddedByStepRef = useRef<Record<string, number>>({});

  const currentVms = activeWorkshop === 'taller1' ? t1Vms : t2Vms;
  const setCurrentVms = activeWorkshop === 'taller1' ? setT1Vms : setT2Vms;
  const currentSteps = activeWorkshop === 'taller1' ? TALLER1_STEPS : TALLER2_STEPS;
  const currentStepIdx = activeWorkshop === 'taller1' ? t1StepIdx : t2StepIdx;
  const setCurrentStepIdx = activeWorkshop === 'taller1' ? setT1StepIdx : setT2StepIdx;
  const currentLog = activeWorkshop === 'taller1' ? t1Log : t2Log;
  const setCurrentLog = activeWorkshop === 'taller1' ? setT1Log : setT2Log;
  const currentTelemetry = activeWorkshop === 'taller1' ? t1Telemetry : t2Telemetry;
  const setCurrentTelemetry = activeWorkshop === 'taller1' ? setT1Telemetry : setT2Telemetry;

  const activeVm = useMemo(() => {
    return currentVms[activeVmId] || Object.values(currentVms)[0];
  }, [currentVms, activeVmId]);

  const allCurrentStepsResolved = useMemo(() => {
    return currentSteps.every(
      (s) =>
        s.validate(currentVms, currentLog).passed ||
        currentLog.skippedStepIds.includes(s.id)
    );
  }, [currentSteps, currentVms, currentLog]);

  const resetTimerRefs = () => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastTickRef.current = now;
    activePauseStartRef.current = null;
    graceAddedByStepRef.current = {};
  };

  // Silent session timer + >3-minute inactivity pause tracker
  useEffect(() => {
    if (!mode || reportOpen) return;

    const markActivity = () => {
      const now = Date.now();
      const idleGap = now - lastActivityRef.current;

      if (activePauseStartRef.current !== null) {
        const pauseStart = activePauseStartRef.current;
        activePauseStartRef.current = null;
        setCurrentTelemetry((prev) => ({
          ...prev,
          inactivityPauses: [
            ...prev.inactivityPauses,
            { startedAt: pauseStart, endedAt: now, durationMs: now - pauseStart },
          ],
        }));
      } else if (idleGap > INACTIVITY_THRESHOLD_MS) {
        const deducted = { ...graceAddedByStepRef.current };
        const pauseStart = lastActivityRef.current;
        setCurrentTelemetry((prev) => ({
          ...prev,
          stepDurations: prev.stepDurations.map((entry) => ({
            ...entry,
            activeMs: Math.max(0, entry.activeMs - (deducted[entry.stepId] || 0)),
          })),
          inactivityPauses: [
            ...prev.inactivityPauses,
            { startedAt: pauseStart, endedAt: now, durationMs: idleGap },
          ],
        }));
      }

      lastActivityRef.current = now;
      lastTickRef.current = now;
      graceAddedByStepRef.current = {};
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'input', 'click'];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));

    lastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      const now = Date.now();
      const dt = Math.max(0, now - lastTickRef.current);
      lastTickRef.current = now;

      const idleTime = now - lastActivityRef.current;
      const activeStepId = currentSteps[currentStepIdx]?.id;
      if (!activeStepId) return;

      if (idleTime > INACTIVITY_THRESHOLD_MS) {
        if (activePauseStartRef.current === null) {
          activePauseStartRef.current = lastActivityRef.current;
          const deducted = { ...graceAddedByStepRef.current };
          graceAddedByStepRef.current = {};
          setCurrentTelemetry((prev) => ({
            ...prev,
            stepDurations: prev.stepDurations.map((entry) => ({
              ...entry,
              activeMs: Math.max(0, entry.activeMs - (deducted[entry.stepId] || 0)),
            })),
          }));
        }
        return;
      }

      graceAddedByStepRef.current[activeStepId] =
        (graceAddedByStepRef.current[activeStepId] || 0) + dt;

      setCurrentTelemetry((prev) => {
        if (prev.endTime !== null) return prev;
        return {
          ...prev,
          stepDurations: prev.stepDurations.map((entry) =>
            entry.stepId === activeStepId
              ? { ...entry, activeMs: entry.activeMs + dt }
              : entry
          ),
        };
      });
    }, 1000);

    return () => {
      window.clearInterval(interval);
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
    };
  }, [mode, reportOpen, activeWorkshop, currentStepIdx, currentSteps, setCurrentTelemetry]);

  // Capture endTime silently when all steps are completed or resolved
  useEffect(() => {
    if (!mode || !allCurrentStepsResolved) return;
    setCurrentTelemetry((prev) =>
      prev.endTime === null ? { ...prev, endTime: Date.now() } : prev
    );
  }, [mode, allCurrentStepsResolved, setCurrentTelemetry]);

  const handleStartWorkshop = (selectedMode: WorkshopMode) => {
    resetTimerRefs();
    setMode(selectedMode);
    if (selectedMode === 'taller2') {
      setActiveWorkshop('taller2');
      setActiveVmId('KICKS-SERVER01');
      setT2Vms(createTaller2Vms());
      setT2StepIdx(0);
      setT2Log(createInitialLog());
      setT2Telemetry(createInitialTelemetry(TALLER2_STEPS));
    } else {
      setActiveWorkshop('taller1');
      setActiveVmId('SRV-PADRE');
      setT1Vms(createTaller1Vms());
      setT1StepIdx(0);
      setT1Log(createInitialLog());
      setT1Telemetry(createInitialTelemetry(TALLER1_STEPS));
      if (selectedMode === 'completo') {
        setT2Vms(createTaller2Vms());
        setT2StepIdx(0);
        setT2Log(createInitialLog());
        setT2Telemetry(createInitialTelemetry(TALLER2_STEPS));
      }
    }
    setWindows([]);
  };

  const handleResetActiveWorkshop = () => {
    resetTimerRefs();
    if (activeWorkshop === 'taller1') {
      setT1Vms(createTaller1Vms());
      setT1StepIdx(0);
      setT1Log(createInitialLog());
      setT1Telemetry(createInitialTelemetry(TALLER1_STEPS));
      setActiveVmId('SRV-PADRE');
    } else {
      setT2Vms(createTaller2Vms());
      setT2StepIdx(0);
      setT2Log(createInitialLog());
      setT2Telemetry(createInitialTelemetry(TALLER2_STEPS));
      setActiveVmId('KICKS-SERVER01');
    }
    setWindows((prev) => prev.filter((w) => !currentVms[w.vmId]));
  };

  const switchWorkshopPhase = (target: ActiveWorkshop) => {
    resetTimerRefs();
    setActiveWorkshop(target);
    setActiveVmId(target === 'taller1' ? 'SRV-PADRE' : 'KICKS-SERVER01');
    if (
      target === 'taller2' &&
      t2Telemetry.stepDurations.every((s) => s.activeMs === 0 && s.failedChecks === 0) &&
      t2Telemetry.inactivityPauses.length === 0
    ) {
      setT2Telemetry(createInitialTelemetry(TALLER2_STEPS));
    }
    if (
      target === 'taller1' &&
      t1Telemetry.stepDurations.every((s) => s.activeMs === 0 && s.failedChecks === 0) &&
      t1Telemetry.inactivityPauses.length === 0
    ) {
      setT1Telemetry(createInitialTelemetry(TALLER1_STEPS));
    }
  };

  const handleRecordStepCheck = (stepId: string, result: StepCheckResult) => {
    if (result.passed) return;
    const timestamp = new Date().toLocaleTimeString('es-ES');
    setCurrentTelemetry((prev) => ({
      ...prev,
      stepDurations: prev.stepDurations.map((entry) =>
        entry.stepId === stepId ? { ...entry, failedChecks: entry.failedChecks + 1 } : entry
      ),
    }));
    setCurrentLog((prev) => ({
      ...prev,
      errorsEncountered: [
        ...prev.errorsEncountered,
        {
          title: result.errorTitle || 'Comprobación fallida',
          detail: result.errorDetail || result.message,
          timestamp,
        },
      ],
    }));
  };

  const handleSkipStep = (stepId: string) => {
    setCurrentLog((prev) => ({
      ...prev,
      skippedStepIds: prev.skippedStepIds.includes(stepId)
        ? prev.skippedStepIds
        : [...prev.skippedStepIds, stepId],
    }));
    setCurrentStepIdx((i) => Math.min(currentSteps.length - 1, i + 1));
  };

  const appTitles: Record<AppId, string> = {
    explorer: 'Explorador de archivos',
    notepad: 'Bloc de notas',
    'server-manager': 'Administrador del servidor',
    'dns-manager': 'Administrador de DNS (dnsmgmt.msc)',
    'iis-manager': 'Administrador de IIS (inetmgr.exe)',
    'network-settings': 'Conexiones de red (ncpa.cpl)',
    services: 'Servicios (services.msc)',
    cmd: 'Símbolo del sistema (cmd.exe)',
    edge: 'Microsoft Edge',
  };

  const handleOpenApp = (
    appId: AppId,
    options?: { isAdmin?: boolean; payload?: Record<string, unknown> }
  ) => {
    const vmId = activeVm.id;
    const isAdmin = Boolean(options?.isAdmin);

    // Reuse existing non-notepad window or open fresh if admin privilege differs
    const existing = windows.find(
      (w) =>
        w.vmId === vmId &&
        w.appId === appId &&
        (appId !== 'notepad' || Boolean(w.isAdmin) === isAdmin) &&
        !options?.payload
    );

    if (existing) {
      setWindows((prev) =>
        prev.map((w) =>
          w.id === existing.id ? { ...w, isMinimized: false, zIndex: nextZ } : w
        )
      );
      setNextZ((z) => z + 1);
      return;
    }

    const offset = (windows.filter((w) => w.vmId === vmId).length % 5) * 24;
    const widthMap: Partial<Record<AppId, number>> = {
      'dns-manager': 760,
      'server-manager': 740,
      'iis-manager': 740,
      explorer: 700,
      edge: 740,
      cmd: 680,
      services: 680,
      notepad: 600,
      'network-settings': 560,
    };

    const newWin: WindowInstance = {
      id: `win-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      appId,
      vmId,
      title: isAdmin ? `Administrador: ${appTitles[appId]}` : appTitles[appId],
      isAdmin,
      isMinimized: false,
      isMaximized: false,
      zIndex: nextZ,
      x: 36 + offset,
      y: 22 + offset,
      width: widthMap[appId] || 660,
      height: 440,
      payload: options?.payload,
    };

    setNextZ((z) => z + 1);
    setWindows((prev) => [...prev, newWin]);
  };

  const handleUpdateFiles = (vmId: string, files: FileEntry[]) => {
    setCurrentVms((prev) => ({
      ...prev,
      [vmId]: { ...prev[vmId], files },
    }));
  };

  const handleInstallRoles = (vmId: string, roles: { dns: boolean; iis: boolean }) => {
    setCurrentVms((prev) => {
      const target = prev[vmId];
      let nextServices = [...target.services];
      if (roles.dns) {
        if (nextServices.some((s) => s.name === 'DNS')) {
          nextServices = nextServices.map((s) =>
            s.name === 'DNS'
              ? { ...s, status: 'En ejecución', startupType: 'Automático' }
              : s
          );
        } else {
          nextServices.unshift({
            name: 'DNS',
            displayName: 'Servidor DNS',
            description: 'Responde a solicitudes de consulta y actualización de nombres DNS.',
            status: 'En ejecución',
            startupType: 'Automático',
          });
        }
      }
      if (roles.iis) {
        if (nextServices.some((s) => s.name === 'W3SVC')) {
          nextServices = nextServices.map((s) =>
            s.name === 'W3SVC'
              ? { ...s, status: 'En ejecución', startupType: 'Automático' }
              : s
          );
        } else {
          nextServices.push({
            name: 'W3SVC',
            displayName: 'Servicio de publicación World Wide Web (IIS)',
            description: 'Proporciona conectividad web HTTP/HTTPS y administración a través de IIS.',
            status: 'En ejecución',
            startupType: 'Automático',
          });
        }
      }
      return {
        ...prev,
        [vmId]: {
          ...target,
          rolesInstalled: roles,
          services: nextServices,
          iis: roles.iis ? { ...target.iis, status: 'Iniciado' } : target.iis,
        },
      };
    });
  };

  const handleUpdateDns = (vmId: string, dnsZones: DnsZone[], files?: FileEntry[]) => {
    setCurrentVms((prev) => ({
      ...prev,
      [vmId]: {
        ...prev[vmId],
        dnsZones,
        files: files ?? prev[vmId].files,
      },
    }));
  };

  const handleUpdateIis = (vmId: string, iis: IisConfig) => {
    setCurrentVms((prev) => ({
      ...prev,
      [vmId]: { ...prev[vmId], iis },
    }));
  };

  const handleUpdateNetwork = (vmId: string, network: NetworkConfig) => {
    setCurrentVms((prev) => ({
      ...prev,
      [vmId]: { ...prev[vmId], network },
    }));
  };

  const handleUpdateServices = (
    vmId: string,
    services: ServiceState[],
    stoppedDns?: boolean
  ) => {
    setCurrentVms((prev) => ({
      ...prev,
      [vmId]: {
        ...prev[vmId],
        services,
        dnsStoppedOnce: prev[vmId].dnsStoppedOnce || Boolean(stoppedDns),
      },
    }));
  };

  const handleExecuteCommand = (vmId: string, command: string) => {
    const timestamp = new Date().toLocaleTimeString('es-ES');
    setCurrentVms((prev) => ({
      ...prev,
      [vmId]: {
        ...prev[vmId],
        commandHistory: [...prev[vmId].commandHistory, command],
      },
    }));
    setCurrentLog((prev) => ({
      ...prev,
      executedCommands: [...prev.executedCommands, { vmId, command, timestamp }],
    }));
  };

  const handleLogEvent = (event: {
    type:
      | 'hosts_admin_saved'
      | 'hosts_perm_error'
      | 'iis_txt_mistake'
      | 'zone_transfer_error'
      | 'failover_cli'
      | 'edge_ok';
    detail?: string;
  }) => {
    setCurrentLog((prev) => {
      switch (event.type) {
        case 'hosts_admin_saved':
          return { ...prev, hostsSavedAsAdmin: true };
        case 'hosts_perm_error':
          return { ...prev, hostsPermissionErrorTriggered: true };
        case 'iis_txt_mistake':
          return { ...prev, iisTxtErrorTriggered: true };
        case 'zone_transfer_error':
          return { ...prev, zoneTransferErrorTriggered: true };
        case 'failover_cli':
          return { ...prev, failoverObservedInCli: true };
        case 'edge_ok':
          return {
            ...prev,
            edgeLoadedUrls: event.detail
              ? Array.from(new Set([...prev.edgeLoadedUrls, event.detail]))
              : prev.edgeLoadedUrls,
          };
      }
    });
  };

  if (!mode) {
    return (
      <LandingScreen
        onStartWorkshop={handleStartWorkshop}
        theme={theme}
        onChangeTheme={setTheme}
      />
    );
  }

  const workshopTitle =
    activeWorkshop === 'taller1'
      ? 'Taller 1: Empresa Pixel (DNS Primario e IIS)'
      : 'Taller 2: Empresa Kicks (DNS Secundario y Tolerancia a Fallos)';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F4F6F9] text-slate-900 lg:overflow-hidden">
      {/* Top Bar (3-zone contract) */}
      <header className="no-print bg-white border-b border-[#D8DEE6] px-4 sm:px-5 py-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-8">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Laboratorio SERE · UT3
          </span>

          <nav className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setMode(null)}
              className="hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => switchWorkshopPhase('taller1')}
              className={`whitespace-nowrap shrink-0 ${
                activeWorkshop === 'taller1'
                  ? 'text-[#005A9E] font-semibold underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Taller 1 (Pixel)
            </button>
            <button
              type="button"
              onClick={() => switchWorkshopPhase('taller2')}
              className={`whitespace-nowrap shrink-0 ${
                activeWorkshop === 'taller2'
                  ? 'text-[#005A9E] font-semibold underline underline-offset-4'
                  : 'hover:text-slate-900'
              }`}
            >
              Taller 2 (Kicks)
            </button>
            <button
              type="button"
              onClick={handleResetActiveWorkshop}
              className="hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Reiniciar taller
            </button>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <ThemeSwitcher theme={theme} onChange={setTheme} />
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="px-3.5 py-1.5 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Informe de evidencias
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Zone Sandbox Workspace */}
      <div className="no-print flex-1 flex flex-col lg:flex-row gap-4 p-3 sm:p-4 min-h-0 lg:overflow-hidden">
        {/* Left Zone: DUA Guide Deck */}
        <div className="w-full lg:w-[390px] max-h-[420px] lg:max-h-none lg:h-full shrink-0 min-h-0">
          <GuideSidebar
            key={activeWorkshop}
            steps={currentSteps}
            currentStepIdx={currentStepIdx}
            vms={currentVms}
            log={currentLog}
            activeVmId={activeVm.id}
            onSelectStep={setCurrentStepIdx}
            onSelectVm={setActiveVmId}
            onOpenTool={(appId, opts) => handleOpenApp(appId, opts)}
            onRecordStepCheck={handleRecordStepCheck}
            onSkipStep={handleSkipStep}
            onNextStep={() => {
              const step = currentSteps[currentStepIdx];
              const res = step.validate(currentVms, currentLog);
              const isSkipped = currentLog.skippedStepIds.includes(step.id);
              if (res.passed || isSkipped) {
                setCurrentStepIdx((i) => Math.min(currentSteps.length - 1, i + 1));
              }
            }}
          />
        </div>

        {/* Right Zone: Topology Switcher + Realistic Virtual Desktop */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[520px] lg:min-h-0">
          <TopologyDiagram
            workshop={activeWorkshop}
            vms={currentVms}
            activeVmId={activeVm.id}
            onSelectVm={setActiveVmId}
          />

          <div className="flex-1 min-h-[440px] lg:min-h-0">
            <VirtualDesktop
              vm={activeVm}
              allVms={currentVms}
              workshop={activeWorkshop}
              windows={windows}
              onOpenApp={handleOpenApp}
              onFocusWindow={(id) => {
                setWindows((prev) =>
                  prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ } : w))
                );
                setNextZ((z) => z + 1);
              }}
              onCloseWindow={(id) =>
                setWindows((prev) => prev.filter((w) => w.id !== id))
              }
              onToggleMinimize={(id) =>
                setWindows((prev) =>
                  prev.map((w) =>
                    w.id === id ? { ...w, isMinimized: !w.isMinimized } : w
                  )
                )
              }
              onToggleMaximize={(id) =>
                setWindows((prev) =>
                  prev.map((w) =>
                    w.id === id ? { ...w, isMaximized: !w.isMaximized } : w
                  )
                )
              }
              onMoveWindow={(id, x, y) =>
                setWindows((prev) =>
                  prev.map((w) => (w.id === id ? { ...w, x, y } : w))
                )
              }
              onUpdateFiles={handleUpdateFiles}
              onInstallRoles={handleInstallRoles}
              onUpdateDns={handleUpdateDns}
              onUpdateIis={handleUpdateIis}
              onUpdateNetwork={handleUpdateNetwork}
              onUpdateServices={handleUpdateServices}
              onExecuteCommand={handleExecuteCommand}
              onLogEvent={handleLogEvent}
            />
          </div>
        </div>
      </div>

      {/* Completion Report Modal */}
      {reportOpen && (
        <CompletionReportModal
          workshopTitle={workshopTitle}
          steps={currentSteps}
          vms={currentVms}
          log={currentLog}
          telemetry={currentTelemetry}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}
