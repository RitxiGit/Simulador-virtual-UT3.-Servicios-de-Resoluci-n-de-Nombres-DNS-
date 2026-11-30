import React, { useState } from 'react';
import { CheckCircle2, Globe, Network, Server, Settings, ShieldCheck, X } from 'lucide-react';
import { AppId, VirtualMachine } from '../../types/lab';

interface ServerManagerAppProps {
  vm: VirtualMachine;
  onInstallRoles: (roles: { dns: boolean; iis: boolean }) => void;
  onOpenApp?: (appId: AppId) => void;
}

export const ServerManagerApp: React.FC<ServerManagerAppProps> = ({
  vm,
  onInstallRoles,
  onOpenApp,
}) => {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [selectDns, setSelectDns] = useState<boolean>(vm.rolesInstalled.dns);
  const [selectIis, setSelectIis] = useState<boolean>(vm.rolesInstalled.iis);
  const [featurePrompt, setFeaturePrompt] = useState<'dns' | 'iis' | null>(null);
  const [installing, setInstalling] = useState(false);
  const [installDone, setInstallDone] = useState(false);

  const openWizard = () => {
    setSelectDns(vm.rolesInstalled.dns);
    setSelectIis(vm.rolesInstalled.iis);
    setWizardStep(1);
    setInstallDone(false);
    setInstalling(false);
    setWizardOpen(true);
  };

  const handleToggleDns = (checked: boolean) => {
    if (checked && !vm.rolesInstalled.dns) {
      setFeaturePrompt('dns');
    } else {
      setSelectDns(checked);
    }
  };

  const handleToggleIis = (checked: boolean) => {
    if (checked && !vm.rolesInstalled.iis) {
      setFeaturePrompt('iis');
    } else {
      setSelectIis(checked);
    }
  };

  const handleInstall = () => {
    setInstalling(true);
    setTimeout(() => {
      onInstallRoles({ dns: selectDns, iis: selectIis });
      setInstalling(false);
      setInstallDone(true);
    }, 600);
  };

  if (vm.os !== 'Windows Server 2022') {
    return (
      <div className="h-full flex items-center justify-center bg-[#F4F6F9] text-slate-700 p-6 text-xs text-center">
        El Administrador del Servidor solo está disponible en sistemas Windows Server ({vm.hostname} ejecuta {vm.os}).
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#F0F3F7] text-slate-900 text-xs relative select-none">
      {/* Left Navigation */}
      <div className="w-44 bg-[#004578] text-white flex flex-col shrink-0">
        <div className="px-3 py-3 font-semibold text-sm border-b border-white/15">
          Administrador del servidor
        </div>
        <div className="p-2 space-y-1 text-xs">
          <div className="px-2.5 py-1.5 rounded bg-white/15 font-medium">Panel</div>
          <div className="px-2.5 py-1.5 rounded text-white/80">Servidor local</div>
          <div className="px-2.5 py-1.5 rounded text-white/80">Todos los servidores</div>
          {vm.rolesInstalled.dns && (
            <div className="px-2.5 py-1.5 rounded text-emerald-200 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5" /> DNS
            </div>
          )}
          {vm.rolesInstalled.iis && (
            <div className="px-2.5 py-1.5 rounded text-sky-200 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> IIS
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-5 overflow-y-auto">
        <h2 className="text-base font-semibold text-[#004578] mb-1">
          Bienvenido al Administrador del servidor · {vm.hostname}
        </h2>
        <p className="text-slate-600 mb-4">
          Dirección IPv4: <span className="font-mono tabular-nums">{vm.network.ipAddress}</span>
        </p>

        <div className="bg-white border border-slate-200 rounded p-4 mb-4">
          <h3 className="font-semibold text-slate-800 mb-3">Configurar este servidor local</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={openWizard}
              className="p-3 rounded border border-[#005A9E] bg-[#F0F7FF] hover:bg-[#E1EFFA] text-left transition-colors"
            >
              <div className="font-semibold text-[#005A9E]">
                2. Agregar roles y características
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                Instala Servidor DNS, Servidor web (IIS) y herramientas de administración.
              </div>
            </button>

            <div className="p-3 rounded border border-slate-200 bg-slate-50">
              <div className="font-semibold text-slate-800 mb-1">Roles instalados actualmente</div>
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between">
                  <span>Servidor DNS</span>
                  <span className={vm.rolesInstalled.dns ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                    {vm.rolesInstalled.dns ? 'Instalado' : 'No instalado'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Servidor web (IIS)</span>
                  <span className={vm.rolesInstalled.iis ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                    {vm.rolesInstalled.iis ? 'Instalado' : 'No instalado'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {onOpenApp && (
          <div className="bg-white border border-slate-200 rounded p-4">
            <h3 className="font-semibold text-slate-800 mb-2">Herramientas y consolas de administración</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenApp('dns-manager')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-[#F9FAFB] hover:bg-[#F0F7FF] hover:border-[#005A9E] text-slate-800 font-medium"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-700" />
                <span>Administrador de DNS (dnsmgmt.msc)</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenApp('iis-manager')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-[#F9FAFB] hover:bg-[#F0F7FF] hover:border-[#005A9E] text-slate-800 font-medium"
              >
                <Globe className="w-3.5 h-3.5 text-sky-600" />
                <span>Administrador de IIS (inetmgr.exe)</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenApp('services')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-[#F9FAFB] hover:bg-[#F0F7FF] hover:border-[#005A9E] text-slate-800 font-medium"
              >
                <Settings className="w-3.5 h-3.5 text-slate-600" />
                <span>Servicios (services.msc)</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenApp('network-settings')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-[#F9FAFB] hover:bg-[#F0F7FF] hover:border-[#005A9E] text-slate-800 font-medium"
              >
                <Network className="w-3.5 h-3.5 text-[#005A9E]" />
                <span>Conexiones de red (ncpa.cpl)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Roles and Features Wizard Modal */}
      {wizardOpen && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-3 z-40">
          <div className="w-full max-w-2xl bg-white border border-slate-300 shadow-2xl rounded flex flex-col max-h-full overflow-hidden">
            {/* Wizard Title */}
            <div className="px-4 py-2.5 bg-[#005A9E] text-white flex items-center justify-between">
              <span className="font-semibold">Asistente para agregar roles y características</span>
              <button type="button" onClick={() => setWizardOpen(false)} className="hover:bg-white/15 p-0.5 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Wizard Body */}
            <div className="flex flex-1 min-h-[290px]">
              {/* Left Steps */}
              <div className="w-44 bg-[#F3F4F6] border-r border-slate-200 p-3 space-y-2 text-[11px]">
                {[
                  { n: 1, label: 'Antes de comenzar' },
                  { n: 2, label: 'Tipo de instalación' },
                  { n: 3, label: 'Selección de servidor' },
                  { n: 4, label: 'Roles de servidor' },
                  { n: 5, label: 'Confirmación' },
                  { n: 6, label: 'Resultados' },
                ].map((st) => (
                  <div
                    key={st.n}
                    className={`px-2 py-1 rounded ${
                      wizardStep === st.n
                        ? 'bg-[#005A9E] text-white font-semibold'
                        : wizardStep > st.n
                        ? 'text-slate-700 font-medium'
                        : 'text-slate-400'
                    }`}
                  >
                    {st.label}
                  </div>
                ))}
              </div>

              {/* Right Content */}
              <div className="flex-1 p-4 overflow-y-auto">
                {wizardStep === 1 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm text-slate-900">Antes de comenzar</h4>
                    <p className="text-slate-600 leading-relaxed">
                      Este asistente te ayuda a instalar roles, servicios de rol o características en{' '}
                      <span className="font-semibold">{vm.hostname}</span>.
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      Verifica que la dirección IP estática está configurada correctamente antes de instalar el Servidor DNS.
                    </p>
                  </div>
                )}

                {wizardStep === 2 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm text-slate-900">Seleccionar tipo de instalación</h4>
                    <label className="flex items-start gap-2 p-2.5 border border-[#005A9E] bg-[#F0F7FF] rounded">
                      <input type="radio" checked readOnly className="mt-0.5" />
                      <div>
                        <div className="font-semibold text-slate-900">Instalación basada en características o en roles</div>
                        <div className="text-[11px] text-slate-600">
                          Configura un único servidor agregando roles, servicios de rol y características.
                        </div>
                      </div>
                    </label>
                  </div>
                )}

                {wizardStep === 3 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm text-slate-900">Seleccionar servidor de destino</h4>
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <table className="w-full text-left">
                        <thead className="bg-slate-100 text-[11px] text-slate-600">
                          <tr>
                            <th className="py-1.5 px-3">Nombre</th>
                            <th className="py-1.5 px-3">Dirección IP</th>
                            <th className="py-1.5 px-3">Sistema operativo</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="bg-[#E1EFFA]">
                            <td className="py-2 px-3 font-semibold">{vm.hostname}</td>
                            <td className="py-2 px-3 font-mono tabular-nums">{vm.network.ipAddress}</td>
                            <td className="py-2 px-3">{vm.os}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {wizardStep === 4 && (
                  <div className="space-y-2.5">
                    <h4 className="font-semibold text-sm text-slate-900">Seleccionar roles de servidor</h4>
                    <div className="border border-slate-200 rounded divide-y divide-slate-100">
                      <label className="flex items-center gap-2.5 p-2.5 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectDns}
                          onChange={(e) => handleToggleDns(e.target.checked)}
                          className="w-4 h-4 accent-[#005A9E]"
                        />
                        <div>
                          <div className="font-semibold text-slate-900">Servidor DNS</div>
                          <div className="text-[11px] text-slate-500">
                            Resolución de nombres de dominio y administración de zonas DNS.
                          </div>
                        </div>
                      </label>
                      <label className="flex items-center gap-2.5 p-2.5 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectIis}
                          onChange={(e) => handleToggleIis(e.target.checked)}
                          className="w-4 h-4 accent-[#005A9E]"
                        />
                        <div>
                          <div className="font-semibold text-slate-900">Servidor web (IIS)</div>
                          <div className="text-[11px] text-slate-500">
                            Infraestructura web confiable y escalable (puerto HTTP 80).
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                {wizardStep === 5 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm text-slate-900">Confirmar selecciones de instalación</h4>
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                      <div className="font-medium text-slate-700">Servidor de destino: {vm.hostname}</div>
                      <ul className="list-disc pl-5 text-slate-600 space-y-1">
                        {selectDns && <li>Servidor DNS (incluye Herramientas del servidor DNS)</li>}
                        {selectIis && <li>Servidor web (IIS) (incluye Consola de administración de IIS)</li>}
                        {!selectDns && !selectIis && <li>Ningún rol seleccionado</li>}
                      </ul>
                    </div>
                  </div>
                )}

                {wizardStep === 6 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm text-slate-900">Progreso de instalación</h4>
                    {installing ? (
                      <div className="p-4 border border-slate-200 rounded bg-slate-50 space-y-2">
                        <div className="text-slate-700 font-medium">Instalando roles y características seleccionados...</div>
                        <div className="w-full h-2.5 bg-slate-200 rounded overflow-hidden">
                          <div className="h-full bg-[#005A9E] w-3/4 animate-pulse" />
                        </div>
                      </div>
                    ) : installDone ? (
                      <div className="p-4 border border-emerald-200 rounded bg-emerald-50 text-emerald-900 flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold">Instalación correcta en {vm.hostname}</div>
                          <div className="text-[11px] mt-1">
                            Ya puedes abrir el Administrador de DNS o el Administrador de IIS desde la sección <strong>Herramientas</strong> inferior o desde <strong>Servicios (services.msc)</strong>.
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {/* Wizard Footer */}
            <div className="px-4 py-2.5 bg-[#F3F4F6] border-t border-slate-200 flex justify-end gap-2">
              {wizardStep > 1 && wizardStep < 6 && (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => s - 1)}
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                >
                  Anterior
                </button>
              )}
              {wizardStep < 5 && (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => s + 1)}
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Siguiente
                </button>
              )}
              {wizardStep === 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep(6);
                    handleInstall();
                  }}
                  disabled={!selectDns && !selectIis}
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578] disabled:opacity-40"
                >
                  Instalar
                </button>
              )}
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
              >
                {installDone ? 'Cerrar' : 'Cancelar'}
              </button>
            </div>
          </div>

          {/* Required Features Sub-Modal */}
          {featurePrompt && (
            <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
              <div className="w-full max-w-md bg-white border border-slate-300 shadow-2xl rounded overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F3F4F6] border-b border-slate-200 font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#005A9E]" />
                  <span>¿Agregar características requeridas para {featurePrompt === 'dns' ? 'Servidor DNS' : 'Servidor web (IIS)'}?</span>
                </div>
                <div className="p-4 text-slate-700 leading-relaxed">
                  Se requieren herramientas de administración adicionales (
                  {featurePrompt === 'dns' ? 'Herramientas del servidor DNS' : 'Consola de administración de IIS'}
                  ) para gestionar este rol.
                </div>
                <div className="px-4 py-2.5 bg-[#F3F4F6] border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (featurePrompt === 'dns') setSelectDns(true);
                      if (featurePrompt === 'iis') setSelectIis(true);
                      setFeaturePrompt(null);
                    }}
                    className="px-3 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                  >
                    Agregar características
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeaturePrompt(null)}
                    className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
