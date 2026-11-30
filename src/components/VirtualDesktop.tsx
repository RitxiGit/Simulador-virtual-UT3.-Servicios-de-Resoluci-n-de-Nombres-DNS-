import React, { useRef, useState } from 'react';
import {
  FileText,
  Folder,
  Globe,
  Maximize2,
  Minimize2,
  Network,
  RefreshCw,
  Server,
  Settings,
  ShieldAlert,
  Terminal,
  X,
  Minus,
} from 'lucide-react';
import {
  ActiveWorkshop,
  AppId,
  DnsZone,
  FileEntry,
  IisConfig,
  NetworkConfig,
  ServiceState,
  VirtualMachine,
  WindowInstance,
} from '../types/lab';
import { FileExplorerApp } from './windows/FileExplorerApp';
import { NotepadApp } from './windows/NotepadApp';
import { ServerManagerApp } from './windows/ServerManagerApp';
import { DnsManagerApp } from './windows/DnsManagerApp';
import { IisManagerApp } from './windows/IisManagerApp';
import { NetworkSettingsApp } from './windows/NetworkSettingsApp';
import { ServicesApp } from './windows/ServicesApp';
import { CmdTerminalApp } from './windows/CmdTerminalApp';
import { EdgeBrowserApp } from './windows/EdgeBrowserApp';

interface VirtualDesktopProps {
  vm: VirtualMachine;
  allVms: Record<string, VirtualMachine>;
  workshop: ActiveWorkshop;
  windows: WindowInstance[];
  onOpenApp: (appId: AppId, options?: { isAdmin?: boolean; payload?: Record<string, unknown> }) => void;
  onFocusWindow: (id: string) => void;
  onCloseWindow: (id: string) => void;
  onToggleMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onMoveWindow: (id: string, x: number, y: number) => void;
  onUpdateFiles: (vmId: string, files: FileEntry[]) => void;
  onInstallRoles: (vmId: string, roles: { dns: boolean; iis: boolean }) => void;
  onUpdateDns: (vmId: string, zones: DnsZone[], files?: FileEntry[]) => void;
  onUpdateIis: (vmId: string, iis: IisConfig) => void;
  onUpdateNetwork: (vmId: string, net: NetworkConfig) => void;
  onUpdateServices: (vmId: string, services: ServiceState[], stoppedDns?: boolean) => void;
  onExecuteCommand: (vmId: string, command: string) => void;
  onLogEvent: (event: {
    type: 'hosts_admin_saved' | 'hosts_perm_error' | 'iis_txt_mistake' | 'zone_transfer_error' | 'failover_cli' | 'edge_ok';
    detail?: string;
  }) => void;
}

interface DesktopItem {
  appId: AppId;
  label: string;
  serverOnly?: boolean;
  icon: React.ReactNode;
}

export const VirtualDesktop: React.FC<VirtualDesktopProps> = ({
  vm,
  allVms,
  workshop,
  windows,
  onOpenApp,
  onFocusWindow,
  onCloseWindow,
  onToggleMinimize,
  onToggleMaximize,
  onMoveWindow,
  onUpdateFiles,
  onInstallRoles,
  onUpdateDns,
  onUpdateIis,
  onUpdateNetwork,
  onUpdateServices,
  onExecuteCommand,
  onLogEvent,
}) => {
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<
    | { kind: 'icon'; x: number; y: number; appId: AppId; label: string }
    | { kind: 'desktop'; x: number; y: number }
    | null
  >(null);
  const desktopRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);

  const vmWindows = windows.filter((w) => w.vmId === vm.id);
  const maxActiveZ = Math.max(0, ...vmWindows.filter((w) => !w.isMinimized).map((w) => w.zIndex));

  const renderTitleIcon = (appId: AppId) => {
    switch (appId) {
      case 'explorer':
        return <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'notepad':
        return <FileText className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />;
      case 'server-manager':
        return <Server className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />;
      case 'dns-manager':
        return <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" />;
      case 'iis-manager':
        return <Globe className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />;
      case 'network-settings':
        return <Network className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />;
      case 'services':
        return <Settings className="w-3.5 h-3.5 text-slate-600 shrink-0" />;
      case 'cmd':
        return <Terminal className="w-3.5 h-3.5 text-slate-800 shrink-0" />;
      case 'edge':
        return <Globe className="w-3.5 h-3.5 text-sky-600 shrink-0" />;
    }
  };

  const desktopItems: DesktopItem[] = [
    { appId: 'explorer', label: 'Explorador', icon: <Folder className="w-5 h-5 text-amber-300" /> },
    { appId: 'notepad', label: 'Bloc de notas', icon: <FileText className="w-5 h-5 text-sky-200" /> },
    { appId: 'services', label: 'Servicios', icon: <Settings className="w-5 h-5 text-slate-200" /> },
    { appId: 'cmd', label: 'Símbolo sistema', icon: <Terminal className="w-5 h-5 text-zinc-200" /> },
    { appId: 'edge', label: 'Microsoft Edge', icon: <Globe className="w-5 h-5 text-sky-300" /> },
  ];

  const startMenuItems: DesktopItem[] = [
    ...(vm.os === 'Windows Server 2022'
      ? [
          {
            appId: 'server-manager' as AppId,
            label: 'Administrador del servidor',
            serverOnly: true,
            icon: <Server className="w-5 h-5 text-blue-200" />,
          },
        ]
      : []),
    {
      appId: 'network-settings',
      label: 'Conexiones de red (ncpa.cpl)',
      icon: <Network className="w-5 h-5 text-indigo-200" />,
    },
    ...desktopItems,
  ];

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState.current || !desktopRef.current) return;
    const rect = desktopRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width - 200, e.clientX - rect.left - dragState.current.offsetX));
    const y = Math.max(0, Math.min(rect.height - 80, e.clientY - rect.top - dragState.current.offsetY));
    onMoveWindow(dragState.current.id, x, y);
  };

  const handleMouseUp = () => {
    dragState.current = null;
  };

  const renderWindowBody = (win: WindowInstance) => {
    switch (win.appId) {
      case 'explorer':
        return (
          <FileExplorerApp
            vm={vm}
            initialPath={(win.payload?.initialPath as string) || 'C:'}
            onUpdateFiles={(files) => onUpdateFiles(vm.id, files)}
            onOpenInNotepad={(filePath, isAdmin) =>
              onOpenApp('notepad', {
                isAdmin: Boolean(isAdmin),
                payload: { initialFilePath: filePath },
              })
            }
          />
        );
      case 'notepad':
        return (
          <NotepadApp
            vm={vm}
            isAdmin={Boolean(win.isAdmin)}
            workshop={workshop}
            initialFilePath={win.payload?.initialFilePath as string | undefined}
            onUpdateFiles={(files) => onUpdateFiles(vm.id, files)}
            onLogEvent={(ev) => onLogEvent(ev)}
          />
        );
      case 'server-manager':
        return (
          <ServerManagerApp
            vm={vm}
            onInstallRoles={(roles) => onInstallRoles(vm.id, roles)}
            onOpenApp={(appId) => onOpenApp(appId)}
          />
        );
      case 'dns-manager':
        return (
          <DnsManagerApp
            vm={vm}
            allVms={allVms}
            onUpdateDns={(zones, files) => onUpdateDns(vm.id, zones, files)}
            onLogZoneTransferError={() => onLogEvent({ type: 'zone_transfer_error' })}
          />
        );
      case 'iis-manager':
        return (
          <IisManagerApp
            vm={vm}
            onUpdateIis={(iis) => onUpdateIis(vm.id, iis)}
          />
        );
      case 'network-settings':
        return (
          <NetworkSettingsApp
            vm={vm}
            onUpdateNetwork={(net) => onUpdateNetwork(vm.id, net)}
          />
        );
      case 'services':
        return (
          <ServicesApp
            vm={vm}
            onUpdateServices={(svcs, stoppedDns) => onUpdateServices(vm.id, svcs, stoppedDns)}
            onOpenApp={(appId) => onOpenApp(appId)}
          />
        );
      case 'cmd':
        return (
          <CmdTerminalApp
            vm={vm}
            allVms={allVms}
            workshop={workshop}
            onExecuteCommand={(cmd) => onExecuteCommand(vm.id, cmd)}
            onUpdateFiles={(files) => onUpdateFiles(vm.id, files)}
            onLogFailover={() => onLogEvent({ type: 'failover_cli' })}
          />
        );
      case 'edge':
        return (
          <EdgeBrowserApp
            vm={vm}
            allVms={allVms}
            workshop={workshop}
            onSuccessLoadUrl={(url) => onLogEvent({ type: 'edge_ok', detail: url })}
          />
        );
    }
  };

  return (
    <div className="flex flex-col h-full w-full rounded-lg overflow-hidden border border-[#D8DEE6] shadow-sm select-none">
      {/* Desktop Canvas (#1E3A5F) */}
      <div
        ref={desktopRef}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={() => {
          setStartMenuOpen(false);
          setContextMenu(null);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setStartMenuOpen(false);
          const rect = desktopRef.current?.getBoundingClientRect();
          const rawX = e.clientX - (rect?.left || 0);
          const rawY = e.clientY - (rect?.top || 0);
          const x = Math.max(4, Math.min(rawX, (rect?.width || 680) - 235));
          const y = Math.max(4, Math.min(rawY, (rect?.height || 400) - 180));
          setContextMenu({ kind: 'desktop', x, y });
        }}
        className="virtual-desktop-canvas relative flex-1 bg-[#1E3A5F] overflow-hidden isolate"
        style={{
          backgroundImage:
            'radial-gradient(circle at 80% 20%, rgba(0, 90, 158, 0.45), transparent 55%)',
        }}
      >
        {/* Active Machine Subtle Overlay Info (Top-Right corner) */}
        <div className="absolute top-3 right-3 text-right text-white/80 text-[11px] pointer-events-none">
          <div className="font-semibold text-white">{vm.hostname}</div>
          <div className="font-mono tabular-nums">{vm.network.ipAddress}</div>
          <div>{vm.os}</div>
        </div>

        {/* Desktop Icons Grid (auto-wraps column before touching taskbar) */}
        <div className="absolute inset-0 p-2.5 flex flex-col flex-wrap content-start items-start gap-1.5 pointer-events-none">
          {desktopItems.map((item) => (
            <button
              key={item.appId}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStartMenuOpen(false);
                setContextMenu(null);
                onOpenApp(item.appId);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setStartMenuOpen(false);
                const rect = desktopRef.current?.getBoundingClientRect();
                const rawX = e.clientX - (rect?.left || 0);
                const rawY = e.clientY - (rect?.top || 0);
                const x = Math.max(4, Math.min(rawX, (rect?.width || 680) - 235));
                const y = Math.max(4, Math.min(rawY, (rect?.height || 400) - 120));
                setContextMenu({
                  kind: 'icon',
                  x,
                  y,
                  appId: item.appId,
                  label: item.label,
                });
              }}
              className="pointer-events-auto w-[74px] p-1.5 rounded hover:bg-white/15 focus-visible:bg-white/20 focus-visible:outline-none flex flex-col items-center gap-1 text-center transition-colors"
            >
              <div className="p-1.5 rounded bg-white/10 border border-white/15">{item.icon}</div>
              <span className="text-[10px] text-white font-medium leading-tight drop-shadow">
                {item.label}
              </span>
            </button>
          ))}
        </div>

        {/* Desktop & Icon Context Menu (Right Click) */}
        {contextMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ left: contextMenu.x, top: contextMenu.y }}
            className="absolute w-56 bg-white border border-slate-300 shadow-xl rounded py-1 z-50 text-xs text-slate-800"
          >
            {contextMenu.kind === 'icon' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const id = contextMenu.appId;
                    setContextMenu(null);
                    onOpenApp(id, { isAdmin: false });
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] font-semibold"
                >
                  Abrir {contextMenu.label}
                </button>
                {contextMenu.appId === 'notepad' && (
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      onOpenApp('notepad', { isAdmin: true });
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-2 font-semibold text-[#005A9E]"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    Ejecutar como administrador
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setContextMenu(null)}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-2 font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                  Actualizar escritorio
                </button>
                <div className="my-1 border-t border-slate-200" />
                <button
                  type="button"
                  onClick={() => {
                    setContextMenu(null);
                    onOpenApp('explorer');
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-2"
                >
                  <Folder className="w-3.5 h-3.5 text-amber-500" />
                  Abrir Explorador de archivos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContextMenu(null);
                    onOpenApp('cmd');
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-2"
                >
                  <Terminal className="w-3.5 h-3.5 text-slate-700" />
                  Abrir Símbolo del sistema (cmd)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContextMenu(null);
                    onOpenApp('network-settings');
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-2"
                >
                  <Network className="w-3.5 h-3.5 text-[#005A9E]" />
                  Conexiones de red (ncpa.cpl)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContextMenu(null);
                    onOpenApp('services');
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-600" />
                  Servicios (services.msc)
                </button>
              </>
            )}
          </div>
        )}

        {/* Open Windows */}
        {vmWindows.map((win) => {
          if (win.isMinimized) return null;
          const isActive = win.zIndex === maxActiveZ;
          const style: React.CSSProperties = win.isMaximized
            ? { left: 0, top: 0, width: '100%', height: '100%', zIndex: win.zIndex }
            : {
                left: `min(${win.x}px, max(4px, calc(100% - ${win.width}px)))`,
                top: `min(${win.y}px, max(4px, calc(100% - 240px)))`,
                width: `min(${win.width}px, calc(100% - 8px))`,
                height: `min(${win.height}px, calc(100% - 8px))`,
                maxWidth: '100%',
                zIndex: win.zIndex,
              };

          return (
            <div
              key={win.id}
              style={style}
              onMouseDown={() => onFocusWindow(win.id)}
              className={`absolute bg-white border shadow-2xl rounded-t overflow-hidden flex flex-col ${
                isActive ? 'border-[#005A9E] ring-1 ring-[#005A9E]/25' : 'border-slate-400'
              }`}
            >
              {/* Title Bar */}
              <div
                onMouseDown={(e) => {
                  onFocusWindow(win.id);
                  if (win.isMaximized) return;
                  dragState.current = {
                    id: win.id,
                    offsetX: e.clientX - (desktopRef.current?.getBoundingClientRect().left || 0) - win.x,
                    offsetY: e.clientY - (desktopRef.current?.getBoundingClientRect().top || 0) - win.y,
                  };
                }}
                className={`h-8 px-2.5 border-b flex items-center justify-between cursor-move shrink-0 ${
                  isActive
                    ? 'bg-white border-slate-300 text-slate-900'
                    : 'bg-[#F3F4F6] border-slate-200 text-slate-500'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold truncate min-w-0">
                  {renderTitleIcon(win.appId)}
                  {win.isAdmin && <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                  <span className="truncate">{win.title}</span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleMinimize(win.id);
                    }}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-600"
                    title="Minimizar"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleMaximize(win.id);
                    }}
                    className="p-1.5 rounded hover:bg-slate-200 text-slate-600"
                    title="Maximizar / Restaurar"
                  >
                    {win.isMaximized ? (
                      <Minimize2 className="w-3 h-3" />
                    ) : (
                      <Maximize2 className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseWindow(win.id);
                    }}
                    className="p-1.5 rounded hover:bg-red-600 hover:text-white text-slate-600"
                    title="Cerrar"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Window Content */}
              <div className="flex-1 min-h-0 overflow-hidden">{renderWindowBody(win)}</div>
            </div>
          );
        })}

        {/* Start Menu */}
        {startMenuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-0 left-0 w-[min(20rem,calc(100%-1rem))] bg-[#1B2638] text-white border-t border-r border-white/15 shadow-2xl z-50 rounded-tr-lg overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0F172A] border-b border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold">{vm.hostname}</div>
                <div className="text-[11px] text-slate-400">Administrador · {vm.os}</div>
              </div>
            </div>
            <div className="p-2 space-y-0.5 max-h-80 overflow-y-auto">
              {startMenuItems.map((item) => (
                <div key={item.appId} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStartMenuOpen(false);
                      onOpenApp(item.appId);
                    }}
                    className="flex-1 flex items-center gap-2.5 px-3 py-2 rounded hover:bg-white/10 text-left text-xs"
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                  {item.appId === 'notepad' && (
                    <button
                      type="button"
                      onClick={() => {
                        setStartMenuOpen(false);
                        onOpenApp('notepad', { isAdmin: true });
                      }}
                      className="px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 text-[10px] font-semibold flex items-center gap-1 shrink-0"
                      title="Ejecutar Bloc de notas como Administrador"
                    >
                      <ShieldAlert className="w-3 h-3" />
                      Admin
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Windows Taskbar */}
      <div className="h-10 bg-[#0F172A] text-white px-2 flex items-center justify-between border-t border-white/10 shrink-0 overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStartMenuOpen((o) => !o);
            }}
            className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              startMenuOpen ? 'bg-[#005A9E]' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-current text-sky-300" aria-hidden="true">
              <path d="M1 1h6.5v6.5H1V1zm7.5 0H15v6.5H8.5V1zM1 8.5h6.5V15H1V8.5zm7.5 0H15V15H8.5V8.5z" />
            </svg>
            <span>Inicio</span>
          </button>

          {/* Open Window Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pl-2">
            {vmWindows.map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() =>
                  win.isMinimized ? onToggleMinimize(win.id) : onFocusWindow(win.id)
                }
                className={`px-2.5 py-1 rounded text-[11px] max-w-[160px] truncate border ${
                  !win.isMinimized
                    ? 'bg-white/15 border-white/25 text-white font-medium'
                    : 'bg-transparent border-transparent text-slate-400 hover:bg-white/10'
                }`}
              >
                {win.title}
              </button>
            ))}
          </div>
        </div>

        {/* System Tray */}
        <div className="flex items-center gap-2.5 text-[11px] text-slate-200 shrink-0 pl-2">
          <button
            type="button"
            onClick={() => onOpenApp('network-settings')}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 border border-white/15 font-mono tabular-nums transition-colors"
            title="Abrir Configuración y Conexiones de red (ncpa.cpl)"
          >
            <Network className="w-3.5 h-3.5 text-sky-300" />
            <span className="font-sans font-medium text-sky-200">Red:</span>
            <span>{vm.network.ipAddress}</span>
          </button>
          <span className="hidden sm:inline text-slate-400">ESP</span>
        </div>
      </div>
    </div>
  );
};
