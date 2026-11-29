import React from 'react';
import { Monitor, Server } from 'lucide-react';
import { ActiveWorkshop, VirtualMachine } from '../types/lab';
import { isDnsServiceListening, isIisServiceListening } from '../utils/networkEngine';

interface TopologyDiagramProps {
  workshop: ActiveWorkshop;
  vms: Record<string, VirtualMachine>;
  activeVmId: string;
  onSelectVm: (vmId: string) => void;
}

export const TopologyDiagram: React.FC<TopologyDiagramProps> = ({
  workshop,
  vms,
  activeVmId,
  onSelectVm,
}) => {
  const vmList = Object.values(vms);

  return (
    <div className="bg-white border border-[#D8DEE6] rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-slate-800">
          Topología de red · Subred 192.168.10.0/24 ({workshop === 'taller1' ? 'Empresa Pixel' : 'Empresa Kicks'})
        </h3>
        <span className="text-[11px] text-slate-500">Pulsa en un equipo para tomar su control</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {vmList.map((vm) => {
          const isActive = vm.id === activeVmId;
          const dnsUp = isDnsServiceListening(vm);
          const iisUp = isIisServiceListening(vm);

          return (
            <button
              key={vm.id}
              type="button"
              onClick={() => onSelectVm(vm.id)}
              className={`text-left p-2.5 rounded-md border transition-colors ${
                isActive
                  ? 'border-[#005A9E] bg-[#F0F7FF]'
                  : 'border-[#D8DEE6] bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {vm.os === 'Windows Server 2022' ? (
                    <Server className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#005A9E]' : 'text-slate-600'}`} />
                  ) : (
                    <Monitor className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#005A9E]' : 'text-slate-600'}`} />
                  )}
                  <span className="font-semibold text-xs text-slate-900 truncate">{vm.hostname}</span>
                </div>
                {isActive && (
                  <span className="text-[10px] font-semibold text-[#005A9E] shrink-0">Activo</span>
                )}
              </div>

              <div className="mt-1 text-[11px] text-slate-600 truncate">{vm.roleLabel}</div>

              <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-700">
                <span>IP: {vm.network.ipAddress}</span>
                <span>DNS: {vm.network.dnsPreferred || '---'}</span>
              </div>

              {vm.os === 'Windows Server 2022' && (
                <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-600">
                  <span>
                    Puerto 53 (DNS):{' '}
                    <strong className={dnsUp ? 'text-emerald-700' : 'text-slate-400'}>
                      {dnsUp ? 'LISTENING' : 'Cerrado'}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    80 (IIS):{' '}
                    <strong className={iisUp ? 'text-emerald-700' : 'text-slate-400'}>
                      {iisUp ? 'LISTENING' : 'Cerrado'}
                    </strong>
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
