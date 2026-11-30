import React, { useMemo, useState } from 'react';
import { Globe, Play, RotateCw, Search, Server, Settings, Square } from 'lucide-react';
import { AppId, ServiceState, VirtualMachine } from '../../types/lab';

interface ServicesAppProps {
  vm: VirtualMachine;
  onUpdateServices: (services: ServiceState[], stoppedDns?: boolean) => void;
  onOpenApp?: (appId: AppId) => void;
}

export const ServicesApp: React.FC<ServicesAppProps> = ({
  vm,
  onUpdateServices,
  onOpenApp,
}) => {
  const [selectedName, setSelectedName] = useState<string>(vm.services[0]?.name || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'En ejecución' | 'Detenido'>('all');

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vm.services.filter((svc) => {
      if (statusFilter !== 'all' && svc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        svc.displayName.toLowerCase().includes(q) ||
        svc.name.toLowerCase().includes(q)
      );
    });
  }, [vm.services, searchQuery, statusFilter]);

  const selected = vm.services.find((s) => s.name === selectedName);
  const isDisabledService = selected?.startupType === 'Deshabilitado';

  const setServiceStatus = (name: string, nextStatus: 'En ejecución' | 'Detenido') => {
    const target = vm.services.find((s) => s.name === name);
    if (!target) return;
    if (nextStatus === 'En ejecución' && target.startupType === 'Deshabilitado') return;
    const next = vm.services.map((s) => (s.name === name ? { ...s, status: nextStatus } : s));
    onUpdateServices(next, name === 'DNS' && nextStatus === 'Detenido');
  };

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs select-none">
      {/* Toolbar */}
      <div className="px-3 py-1.5 bg-[#F3F4F6] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
          <Settings className="w-4 h-4 text-[#005A9E]" />
          <span>Servicios (services.msc) · {vm.hostname}</span>
        </div>
        {selected && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={selected.status === 'En ejecución' || isDisabledService}
              onClick={() => setServiceStatus(selected.name, 'En ejecución')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40"
            >
              <Play className="w-3 h-3 text-emerald-700" /> Iniciar
            </button>
            <button
              type="button"
              disabled={selected.status === 'Detenido'}
              onClick={() => setServiceStatus(selected.name, 'Detenido')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40"
            >
              <Square className="w-3 h-3 text-red-700" /> Detener
            </button>
            <button
              type="button"
              disabled={isDisabledService}
              onClick={() => setServiceStatus(selected.name, 'En ejecución')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40"
            >
              <RotateCw className="w-3 h-3 text-[#005A9E]" /> Reiniciar
            </button>
          </div>
        )}
      </div>

      {/* Server Consoles Strip (Accessible from Services on Windows Server) */}
      {vm.os === 'Windows Server 2022' && onOpenApp && (
        <div className="px-3 py-1.5 bg-[#F0F7FF] border-b border-[#CCE8FF] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#004578]">
            Consolas administrativas del servidor:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenApp('server-manager')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-[#005A9E] hover:bg-[#E1EFFA] text-[#005A9E] font-semibold"
            >
              <Server className="w-3.5 h-3.5" />
              <span>Administrador del servidor</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenApp('dns-manager')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-[#005A9E] hover:bg-[#E1EFFA] text-[#005A9E] font-semibold"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-700" />
              <span>Administrador de DNS (dnsmgmt.msc)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenApp('iis-manager')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-[#005A9E] hover:bg-[#E1EFFA] text-[#005A9E] font-semibold"
            >
              <Globe className="w-3.5 h-3.5 text-sky-600" />
              <span>Administrador de IIS (inetmgr.exe)</span>
            </button>
          </div>
        </div>
      )}

      {/* Search & Status Filter Strip */}
      <div className="px-3 py-1.5 bg-white border-b border-slate-200 flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[180px] flex items-center gap-1.5 px-2 py-1 border border-slate-300 rounded bg-slate-50 focus-within:bg-white focus-within:border-[#005A9E]">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar servicios (ej. DNS, DHCP, IIS, Firewall...)"
            className="w-full bg-transparent text-[11px] text-slate-800 focus:outline-none select-text"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'En ejecución' | 'Detenido')}
          className="px-2 py-1 border border-slate-300 rounded bg-white text-[11px] text-slate-700 focus:outline-none focus:border-[#005A9E]"
        >
          <option value="all">Todos ({vm.services.length})</option>
          <option value="En ejecución">
            En ejecución ({vm.services.filter((s) => s.status === 'En ejecución').length})
          </option>
          <option value="Detenido">
            Detenidos ({vm.services.filter((s) => s.status === 'Detenido').length})
          </option>
        </select>
      </div>

      {/* Split Pane */}
      <div className="flex-1 flex min-h-0">
        {/* Description Panel */}
        <div className="w-56 border-r border-slate-200 bg-[#FAFAFA] p-3 flex flex-col justify-between shrink-0 overflow-y-auto">
          {selected ? (
            <div className="space-y-3">
              <div>
                <div className="font-semibold text-sm text-slate-900">{selected.displayName}</div>
                <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                  Servicio: {selected.name}
                </div>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                  {selected.description}
                </p>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                {isDisabledService ? (
                  <div className="p-2 rounded border border-slate-200 bg-slate-100 text-[11px] text-slate-600 leading-snug">
                    Tipo de inicio <strong>Deshabilitado</strong>. No es necesario activarlo en estas prácticas.
                  </div>
                ) : selected.status === 'Detenido' ? (
                  <button
                    type="button"
                    onClick={() => setServiceStatus(selected.name, 'En ejecución')}
                    className="w-full py-1.5 px-3 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578] text-left"
                  >
                    Iniciar el servicio
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setServiceStatus(selected.name, 'Detenido')}
                    className="w-full py-1.5 px-3 rounded bg-red-700 text-white font-medium hover:bg-red-800 text-left"
                  >
                    Detener el servicio
                  </button>
                )}

                {selected.name === 'DNS' && vm.os === 'Windows Server 2022' && onOpenApp && (
                  <button
                    type="button"
                    onClick={() => onOpenApp('dns-manager')}
                    className="w-full py-1.5 px-3 rounded border border-[#005A9E] bg-white hover:bg-[#F0F7FF] text-[#005A9E] font-medium text-left"
                  >
                    Abrir Administrador de DNS
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-slate-500">Selecciona un servicio para ver sus acciones.</div>
          )}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 border-b border-slate-200 text-[11px] text-slate-600 sticky top-0">
              <tr>
                <th className="py-1.5 px-3 font-medium">Nombre</th>
                <th className="py-1.5 px-3 font-medium">Estado</th>
                <th className="py-1.5 px-3 font-medium">Tipo de inicio</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-slate-400">
                    No hay servicios que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filteredServices.map((svc) => (
                  <tr
                    key={svc.name}
                    onClick={() => setSelectedName(svc.name)}
                    className={`cursor-pointer border-b border-slate-100 ${
                      selectedName === svc.name ? 'bg-[#CCE8FF]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-3 font-medium text-slate-900">{svc.displayName}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`font-semibold ${
                          svc.status === 'En ejecución' ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {svc.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-600">{svc.startupType}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
