import React, { useState } from 'react';
import { CheckCircle2, Network, X } from 'lucide-react';
import { NetworkConfig, VirtualMachine } from '../../types/lab';

interface NetworkSettingsAppProps {
  vm: VirtualMachine;
  onUpdateNetwork: (network: NetworkConfig) => void;
}

export const NetworkSettingsApp: React.FC<NetworkSettingsAppProps> = ({ vm, onUpdateNetwork }) => {
  const [adapterPropsOpen, setAdapterPropsOpen] = useState(false);
  const [ipv4Open, setIpv4Open] = useState(false);

  const [dhcpEnabled, setDhcpEnabled] = useState(vm.network.dhcpEnabled);
  const [ipAddress, setIpAddress] = useState(vm.network.ipAddress);
  const [subnetMask, setSubnetMask] = useState(vm.network.subnetMask);
  const [gateway, setGateway] = useState(vm.network.gateway);
  const [dnsPreferred, setDnsPreferred] = useState(vm.network.dnsPreferred);
  const [dnsAlternate, setDnsAlternate] = useState(vm.network.dnsAlternate);
  const [savedNotice, setSavedNotice] = useState(false);

  const openIpv4 = () => {
    setDhcpEnabled(vm.network.dhcpEnabled);
    setIpAddress(vm.network.ipAddress);
    setSubnetMask(vm.network.subnetMask);
    setGateway(vm.network.gateway);
    setDnsPreferred(vm.network.dnsPreferred);
    setDnsAlternate(vm.network.dnsAlternate);
    setIpv4Open(true);
  };

  const handleSaveIpv4 = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateNetwork({
      ...vm.network,
      dhcpEnabled,
      ipAddress: dhcpEnabled ? '169.254.44.81' : ipAddress.trim(),
      subnetMask: dhcpEnabled ? '255.255.0.0' : subnetMask.trim(),
      gateway: dhcpEnabled ? '' : gateway.trim(),
      dnsPreferred: dhcpEnabled ? '' : dnsPreferred.trim(),
      dnsAlternate: dhcpEnabled ? '' : dnsAlternate.trim(),
    });
    setIpv4Open(false);
    setAdapterPropsOpen(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs relative select-none">
      {/* Header */}
      <div className="px-3 py-2 bg-[#F3F4F6] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-800 flex items-center gap-1.5">
          <Network className="w-3.5 h-3.5 text-[#005A9E]" />
          <span>Conexiones de red (ncpa.cpl) · {vm.hostname}</span>
        </span>
        {savedNotice && (
          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Configuración TCP/IPv4 aplicada
          </span>
        )}
      </div>

      {/* Adapter Card */}
      <div className="p-3 sm:p-4 overflow-y-auto">
        <div
          onDoubleClick={() => setAdapterPropsOpen(true)}
          className="max-w-md border border-[#005A9E] bg-[#F0F7FF] rounded p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded bg-white border border-[#CCE8FF] shrink-0">
              <Network className="w-6 h-6 text-[#005A9E]" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-slate-900">{vm.network.adapterName}</div>
              <div className="text-[11px] text-slate-600 truncate">
                Red identificada · Intel(R) PRO/1000 MT
              </div>
              <div className="text-[11px] font-mono text-slate-700 mt-1 tabular-nums break-all">
                IP: {vm.network.ipAddress} · DNS: {vm.network.dnsPreferred || '(Sin DNS)'}
                {vm.network.dnsAlternate ? ` / Alt: ${vm.network.dnsAlternate}` : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdapterPropsOpen(true)}
            className="px-3 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578] shrink-0 self-start sm:self-center"
          >
            Propiedades
          </button>
        </div>
      </div>

      {/* Adapter Properties Modal */}
      {adapterPropsOpen && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-2 sm:p-4 z-30">
          <div className="w-full max-w-sm max-h-full overflow-y-auto bg-[#F0F0F0] border border-slate-400 shadow-2xl rounded">
            <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5 truncate">
                <Network className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />
                <span className="truncate">Propiedades de {vm.network.adapterName}</span>
              </span>
              <button type="button" onClick={() => setAdapterPropsOpen(false)} className="p-0.5 rounded hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="px-3 pt-2 bg-[#F0F0F0] border-b border-slate-300 flex gap-1">
              <span className="px-3 py-1 bg-white border-t border-l border-r border-slate-300 rounded-t text-[11px] font-semibold -mb-px">
                Funciones de red
              </span>
            </div>
            <div className="p-4 bg-white space-y-3">
              <div className="text-[11px] text-slate-600">Esta conexión usa los siguientes elementos:</div>
              <div className="border border-slate-300 rounded divide-y divide-slate-100 bg-white">
                <div className="p-2 text-slate-500">Cliente para redes Microsoft</div>
                <button
                  type="button"
                  onClick={openIpv4}
                  className="w-full p-2 text-left bg-[#CCE8FF] font-semibold text-slate-900 flex items-center justify-between gap-2 focus:outline-none focus:ring-1 focus:ring-[#005A9E]"
                >
                  <span className="truncate">Protocolo de Internet versión 4 (TCP/IPv4)</span>
                  <span className="text-[11px] text-[#005A9E] shrink-0">Configurar</span>
                </button>
                <div className="p-2 text-slate-500">Protocolo de Internet versión 6 (TCP/IPv6)</div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={openIpv4}
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Propiedades IPv4
                </button>
                <button
                  type="button"
                  onClick={() => setAdapterPropsOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IPv4 Properties Modal */}
      {ipv4Open && (
        <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center p-2 sm:p-4 z-40">
          <div className="w-full max-w-md max-h-full overflow-y-auto bg-[#F0F0F0] border border-slate-400 shadow-2xl rounded">
            <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between font-semibold">
              <span className="truncate">Propiedades: Protocolo de Internet versión 4 (TCP/IPv4)</span>
              <button type="button" onClick={() => setIpv4Open(false)} className="p-0.5 rounded hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            {/* Classic Windows General Tab */}
            <div className="px-3 pt-2 bg-[#F0F0F0] border-b border-slate-300 flex gap-1">
              <span className="px-3 py-1 bg-white border-t border-l border-r border-slate-300 rounded-t text-[11px] font-semibold -mb-px">
                General
              </span>
            </div>
            <form onSubmit={handleSaveIpv4} className="p-3 sm:p-4 bg-white space-y-3">
              <div className="border border-slate-200 rounded p-2.5 space-y-2">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={dhcpEnabled}
                      onChange={() => setDhcpEnabled(true)}
                      className="accent-[#005A9E]"
                    />
                    <span>Obtener una dirección IP automáticamente</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="radio"
                      checked={!dhcpEnabled}
                      onChange={() => setDhcpEnabled(false)}
                      className="accent-[#005A9E]"
                    />
                    <span>Usar la siguiente dirección IP:</span>
                  </label>
                </div>

                <div className={`pl-2 sm:pl-5 space-y-2 ${dhcpEnabled ? 'opacity-45 pointer-events-none' : ''}`}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-1 sm:gap-2">
                    <label className="text-slate-700">Dirección IP:</label>
                    <input
                      type="text"
                      value={ipAddress}
                      onChange={(e) => setIpAddress(e.target.value)}
                      placeholder="192.168.10.30"
                      className="w-full min-w-0 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-1 sm:gap-2">
                    <label className="text-slate-700">Máscara de subred:</label>
                    <input
                      type="text"
                      value={subnetMask}
                      onChange={(e) => setSubnetMask(e.target.value)}
                      placeholder="255.255.255.0"
                      className="w-full min-w-0 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-1 sm:gap-2">
                    <label className="text-slate-700">Puerta de enlace predeterminada:</label>
                    <input
                      type="text"
                      value={gateway}
                      onChange={(e) => setGateway(e.target.value)}
                      placeholder="192.168.10.1"
                      className="w-full min-w-0 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                    />
                  </div>
                </div>
              </div>

              <div className={`border border-slate-200 rounded p-2.5 space-y-2 ${dhcpEnabled ? 'opacity-45 pointer-events-none' : ''}`}>
                <div className="font-medium text-slate-800">Usar las siguientes direcciones de servidor DNS:</div>
                <div className="pl-2 sm:pl-5 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-1 sm:gap-2">
                    <label className="text-slate-700">Servidor DNS preferido:</label>
                    <input
                      type="text"
                      value={dnsPreferred}
                      onChange={(e) => setDnsPreferred(e.target.value)}
                      placeholder="192.168.10.10"
                      className="w-full min-w-0 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-1 sm:gap-2">
                    <label className="text-slate-700">Servidor DNS alternativo:</label>
                    <input
                      type="text"
                      value={dnsAlternate}
                      onChange={(e) => setDnsAlternate(e.target.value)}
                      placeholder="192.168.10.11"
                      className="w-full min-w-0 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Aceptar
                </button>
                <button
                  type="button"
                  onClick={() => setIpv4Open(false)}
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
