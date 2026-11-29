import React, { useState } from 'react';
import { Folder, Globe, Play, RotateCw, Server, Settings, Square, X } from 'lucide-react';
import { IisConfig, VirtualMachine } from '../../types/lab';

interface IisManagerAppProps {
  vm: VirtualMachine;
  onUpdateIis: (iis: IisConfig) => void;
}

export const IisManagerApp: React.FC<IisManagerAppProps> = ({ vm, onUpdateIis }) => {
  const [selectedNode, setSelectedNode] = useState<'server' | 'sites' | 'default-site'>('default-site');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [physicalPathInput, setPhysicalPathInput] = useState(vm.iis.physicalPath);

  if (!vm.rolesInstalled.iis) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#F4F6F9] text-slate-700 p-6 text-xs text-center gap-2">
        <Globe className="w-8 h-8 text-slate-400" />
        <div className="font-semibold text-sm text-slate-900">El rol Servidor web (IIS) no está instalado en {vm.hostname}</div>
        <p className="max-w-md text-slate-600">
          Abre el Administrador del Servidor → Agregar roles y características para instalar Servidor web (IIS).
        </p>
      </div>
    );
  }

  const handleSaveAdvanced = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateIis({
      ...vm.iis,
      physicalPath: physicalPathInput.trim(),
    });
    setAdvancedOpen(false);
  };

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs relative select-none">
      {/* Classic MMC Console Strip */}
      <div className="px-3 py-1 bg-[#EAECEF] border-b border-slate-300 flex items-center justify-between text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5 font-medium truncate">
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#005A9E] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <rect x="2" y="2" width="12" height="12" rx="1.5" />
            <circle cx="8" cy="8" r="3" />
            <path d="M8 2v3M8 11v3M2 8h3M11 8h3" />
          </svg>
          <span className="truncate">Consola de administración (MMC) · inetmgr.exe</span>
        </div>
        <span className="hidden sm:inline font-mono text-[10px] text-slate-500">HTTP :80</span>
      </div>

      {/* Top Toolbar */}
      <div className="px-3 py-1.5 bg-[#F3F4F6] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5 min-w-0">
          <Globe className="w-4 h-4 text-[#005A9E] shrink-0" />
          <span className="truncate">Administrador de Internet Information Services (IIS) · {vm.hostname}</span>
        </div>
        <span className="text-[11px] text-slate-600 shrink-0">
          Estado del sitio: <strong className={vm.iis.status === 'Iniciado' ? 'text-emerald-700' : 'text-red-700'}>{vm.iis.status}</strong>
        </span>
      </div>

      {/* 3-Column MMC Layout */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-y-auto md:overflow-hidden">
        {/* Conexiones */}
        <div className="w-full md:w-52 border-b md:border-b-0 md:border-r border-slate-200 bg-[#FAFAFA] flex flex-col shrink-0">
          <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 font-semibold text-slate-700">
            Conexiones
          </div>
          <div className="p-2 space-y-1">
            <button
              type="button"
              onClick={() => setSelectedNode('server')}
              className={`w-full text-left px-2 py-1 rounded flex items-center gap-1.5 ${
                selectedNode === 'server' ? 'bg-[#CCE8FF] font-semibold' : 'hover:bg-slate-200/60'
              }`}
            >
              <Server className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />
              <span className="truncate">{vm.hostname} (Administrador)</span>
            </button>
            <div className="pl-3 space-y-1">
              <button
                type="button"
                onClick={() => setSelectedNode('sites')}
                className={`w-full text-left px-2 py-1 rounded flex items-center gap-1.5 ${
                  selectedNode === 'sites' ? 'bg-[#CCE8FF] font-semibold' : 'hover:bg-slate-200/60'
                }`}
              >
                <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Sitios</span>
              </button>
              <div className="pl-3">
                <button
                  type="button"
                  onClick={() => setSelectedNode('default-site')}
                  className={`w-full text-left px-2 py-1 rounded flex items-center gap-1.5 ${
                    selectedNode === 'default-site'
                      ? 'bg-[#CCE8FF] text-[#005A9E] font-semibold'
                      : 'hover:bg-slate-200/60'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />
                  <span className="truncate">Default Web Site</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Center Pane */}
        <div className="flex-1 p-4 md:overflow-y-auto min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            {selectedNode === 'default-site' ? 'Página principal de Default Web Site' : `Administración de IIS (${vm.hostname})`}
          </h3>

          <div className="border border-slate-200 rounded p-3 bg-slate-50 space-y-2 mb-4">
            <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-1.5">
              <span className="text-slate-600">Sitio web activo:</span>
              <span className="font-semibold">{vm.iis.siteName}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-1.5">
              <span className="text-slate-600">Enlaces (Bindings):</span>
              <span className="font-mono tabular-nums">http *:80</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-slate-600">Ruta física actual:</span>
              <span className="font-mono font-semibold text-[#005A9E] break-all">{vm.iis.physicalPath}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 border border-slate-200 rounded">
              <div className="font-semibold text-slate-800 mb-1">Documento predeterminado</div>
              <div className="text-[11px] text-slate-600 font-mono">index.html, Default.htm, iisstart.htm</div>
            </div>
            <div className="p-3 border border-slate-200 rounded">
              <div className="font-semibold text-slate-800 mb-1">Examen de directorios</div>
              <div className="text-[11px] text-slate-600">Deshabilitado (devuelve 403.14 si falta index.html)</div>
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="w-full md:w-48 border-t md:border-t-0 md:border-l border-slate-200 bg-[#FAFAFA] flex flex-col shrink-0">
          <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 font-semibold text-slate-700">
            Acciones
          </div>
          <div className="p-2.5 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Administrar sitio web
            </div>
            <div className="flex flex-wrap md:flex-col gap-1">
              <button
                type="button"
                onClick={() => onUpdateIis({ ...vm.iis, status: 'Iniciado' })}
                className="flex-1 md:flex-none md:w-full flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slate-200/70 text-left"
              >
                <Play className="w-3.5 h-3.5 text-emerald-700 shrink-0" /> Iniciar
              </button>
              <button
                type="button"
                onClick={() => onUpdateIis({ ...vm.iis, status: 'Detenido' })}
                className="flex-1 md:flex-none md:w-full flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slate-200/70 text-left"
              >
                <Square className="w-3.5 h-3.5 text-red-700 shrink-0" /> Detener
              </button>
              <button
                type="button"
                onClick={() => onUpdateIis({ ...vm.iis, status: 'Iniciado' })}
                className="flex-1 md:flex-none md:w-full flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-slate-200/70 text-left"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#005A9E] shrink-0" /> Reiniciar
              </button>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setPhysicalPathInput(vm.iis.physicalPath);
                  setAdvancedOpen(true);
                }}
                className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578] text-left"
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span>Configuración avanzada...</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Settings Modal */}
      {advancedOpen && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-2 sm:p-4 z-40">
          <div className="w-full max-w-md max-h-full overflow-y-auto bg-white border border-slate-400 shadow-2xl rounded">
            <div className="px-3.5 py-2 bg-white border-b border-slate-200 flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5 truncate">
                <Settings className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />
                <span className="truncate">Configuración avanzada · Default Web Site</span>
              </span>
              <button type="button" onClick={() => setAdvancedOpen(false)} className="p-0.5 rounded hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSaveAdvanced} className="p-4 space-y-3 bg-[#F0F0F0]">
              <div className="border border-slate-300 rounded overflow-hidden bg-white">
                <div className="bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 text-[11px] border-b border-slate-200">
                  General
                </div>
                <div className="p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Nombre:</span>
                    <span className="font-mono text-slate-800">Default Web Site</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-semibold text-slate-800">Ruta física:</label>
                    <input
                      type="text"
                      value={physicalPathInput}
                      onChange={(e) => setPhysicalPathInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                      placeholder="C:\Proyecto_Red\Web"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Aceptar
                </button>
                <button
                  type="button"
                  onClick={() => setAdvancedOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
