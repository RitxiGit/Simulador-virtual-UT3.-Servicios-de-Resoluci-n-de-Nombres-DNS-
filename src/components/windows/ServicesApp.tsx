import React, { useState } from 'react';
import { Play, RotateCw, Settings, Square } from 'lucide-react';
import { ServiceState, VirtualMachine } from '../../types/lab';

interface ServicesAppProps {
  vm: VirtualMachine;
  onUpdateServices: (services: ServiceState[], stoppedDns?: boolean) => void;
}

export const ServicesApp: React.FC<ServicesAppProps> = ({ vm, onUpdateServices }) => {
  const [selectedName, setSelectedName] = useState<string>(vm.services[0]?.name || '');
  const selected = vm.services.find((s) => s.name === selectedName);

  const setServiceStatus = (name: string, nextStatus: 'En ejecución' | 'Detenido') => {
    const next = vm.services.map((s) => (s.name === name ? { ...s, status: nextStatus } : s));
    onUpdateServices(next, name === 'DNS' && nextStatus === 'Detenido');
  };

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs select-none">
      {/* Toolbar */}
      <div className="px-3 py-1.5 bg-[#F3F4F6] border-b border-slate-200 flex items-center justify-between">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
          <Settings className="w-4 h-4 text-[#005A9E]" />
          <span>Servicios (services.msc) · {vm.hostname}</span>
        </div>
        {selected && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={selected.status === 'En ejecución'}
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
              onClick={() => setServiceStatus(selected.name, 'En ejecución')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50"
            >
              <RotateCw className="w-3 h-3 text-[#005A9E]" /> Reiniciar
            </button>
          </div>
        )}
      </div>

      {/* Split Pane */}
      <div className="flex-1 flex min-h-0">
        {/* Description Panel */}
        <div className="w-56 border-r border-slate-200 bg-[#FAFAFA] p-3 flex flex-col justify-between shrink-0">
          {selected ? (
            <div className="space-y-3">
              <div>
                <div className="font-semibold text-sm text-slate-900">{selected.displayName}</div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {selected.description}
                </p>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                {selected.status === 'Detenido' ? (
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
              </div>
            </div>
          ) : (
            <div className="text-slate-500">Selecciona un servicio para ver sus acciones.</div>
          )}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 border-b border-slate-200 text-[11px] text-slate-600">
              <tr>
                <th className="py-1.5 px-3 font-medium">Nombre</th>
                <th className="py-1.5 px-3 font-medium">Estado</th>
                <th className="py-1.5 px-3 font-medium">Tipo de inicio</th>
              </tr>
            </thead>
            <tbody>
              {vm.services.map((svc) => (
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
                        svc.status === 'En ejecución' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {svc.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-600">{svc.startupType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
