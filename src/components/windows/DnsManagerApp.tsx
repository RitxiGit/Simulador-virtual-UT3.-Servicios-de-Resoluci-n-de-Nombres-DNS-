import React, { useRef, useState } from 'react';
import {
  AlertOctagon,
  Folder,
  Globe,
  Plus,
  RefreshCw,
  Server,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { DnsRecord, DnsZone, FileEntry, VirtualMachine } from '../../types/lab';
import { isDnsServiceListening, transferZoneFromMaster } from '../../utils/networkEngine';

interface DnsManagerAppProps {
  vm: VirtualMachine;
  allVms: Record<string, VirtualMachine>;
  onUpdateDns: (zones: DnsZone[], updatedFiles?: FileEntry[]) => void;
  onLogZoneTransferError: () => void;
}

export const DnsManagerApp: React.FC<DnsManagerAppProps> = ({
  vm,
  allVms,
  onUpdateDns,
  onLogZoneTransferError,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<'forward' | 'reverse'>('forward');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(
    vm.dnsZones[0]?.id || null
  );
  const [zoneToDelete, setZoneToDelete] = useState<DnsZone | null>(null);
  const [dnsContextMenu, setDnsContextMenu] = useState<
    | { kind: 'folder'; direction: 'forward' | 'reverse'; x: number; y: number }
    | { kind: 'zone'; zone: DnsZone; x: number; y: number }
    | { kind: 'record'; record: DnsRecord; x: number; y: number }
    | null
  >(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // New Zone Wizard State
  const [zoneWizardOpen, setZoneWizardOpen] = useState(false);
  const [zwDirection, setZwDirection] = useState<'forward' | 'reverse'>('forward');
  const [zwType, setZwType] = useState<'primary' | 'secondary'>('primary');
  const [zwName, setZwName] = useState('');
  const [zwNetworkId, setZwNetworkId] = useState('');
  const [zwDynamic, setZwDynamic] = useState<'none' | 'nonsecure'>('none');
  const [zwMasterIp, setZwMasterIp] = useState('192.168.10.10');
  const [zwError, setZwError] = useState<string | null>(null);

  // New Record Modal State
  const [recordModal, setRecordModal] = useState<'A' | 'CNAME' | 'MX' | 'PTR' | null>(null);
  const [recName, setRecName] = useState('');
  const [recData, setRecData] = useState('');
  const [recPtrCheck, setRecPtrCheck] = useState(false);
  const [recPriority, setRecPriority] = useState('10');

  // Zone Properties Modal State
  const [propsOpen, setPropsOpen] = useState(false);
  const [propsTab, setPropsTab] = useState<'general' | 'soa' | 'transfer'>('transfer');
  const [propTransferAllowed, setPropTransferAllowed] = useState(false);
  const [propTransferMode, setPropTransferMode] = useState<'any' | 'ns' | 'specific'>('specific');
  const [propServers, setPropServers] = useState<string[]>([]);
  const [newAllowedIp, setNewAllowedIp] = useState('');

  if (!vm.rolesInstalled.dns) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#F4F6F9] text-slate-700 p-6 text-xs text-center gap-2">
        <Server className="w-8 h-8 text-slate-400" />
        <div className="font-semibold text-sm text-slate-900">
          El rol Servidor DNS no está instalado en {vm.hostname}
        </div>
        <p className="max-w-md text-slate-600">
          Abre el Administrador del Servidor → Agregar roles y características para instalar Servidor DNS.
        </p>
      </div>
    );
  }

  const dnsRunning = isDnsServiceListening(vm);
  const selectedZone = vm.dnsZones.find((z) => z.id === selectedZoneId) || null;
  const forwardZones = vm.dnsZones.filter((z) => z.direction === 'forward');
  const reverseZones = vm.dnsZones.filter((z) => z.direction === 'reverse');

  const openNewZoneWizard = (dir: 'forward' | 'reverse') => {
    setZwDirection(dir);
    setZwType('primary');
    setZwName('');
    setZwNetworkId('');
    setZwDynamic('none');
    setZwMasterIp('192.168.10.10');
    setZwError(null);
    setZoneWizardOpen(true);
  };

  const computeReverseZoneName = (netId: string): string => {
    const parts = netId.trim().split('.').filter(Boolean);
    if (parts.length !== 3) return '';
    return `${parts[2]}.${parts[1]}.${parts[0]}.in-addr.arpa`;
  };

  const handleCreateZone = (e: React.FormEvent) => {
    e.preventDefault();
    setZwError(null);

    let zoneName = zwName.trim().toLowerCase();
    if (zwDirection === 'reverse') {
      const octets = zwNetworkId.trim().split('.').filter(Boolean);
      if (octets.length === 4) {
        setZwError(
          'Error de formato: Has introducido 4 octetos (ej. 192.168.10.0). En el campo Id. de red debes introducir únicamente los 3 primeros octetos (ej. 192.168.10).'
        );
        return;
      }
      if (octets.length !== 3 || octets.some((o) => isNaN(Number(o)) || Number(o) > 255)) {
        setZwError('Introduce un Id. de red IPv4 válido de 3 octetos (ej. 192.168.10).');
        return;
      }
      zoneName = computeReverseZoneName(zwNetworkId);
    } else if (!zoneName) {
      setZwError('Debes especificar un nombre de zona (ej. pixel.local o kicks.local).');
      return;
    }

    if (vm.dnsZones.some((z) => z.name.toLowerCase() === zoneName)) {
      setZwError(`La zona "${zoneName}" ya existe en este servidor.`);
      return;
    }

    const newZoneId = `zone-${Date.now()}`;
    const newZone: DnsZone = {
      id: newZoneId,
      name: zoneName,
      direction: zwDirection,
      zoneType: zwType,
      dynamicUpdates: zwDynamic,
      masterIp: zwType === 'secondary' ? zwMasterIp.trim() : undefined,
      transferAllowed: false,
      transferMode: 'specific',
      allowedServers: [],
      soaSerial: 1,
      records:
        zwType === 'primary'
          ? [
              {
                id: `soa-${Date.now()}`,
                name: '(igual que la carpeta principal)',
                type: 'SOA',
                data: `[1], ${vm.hostname.toLowerCase()}.${zoneName}.`,
              },
              {
                id: `ns-${Date.now()}`,
                name: '(igual que la carpeta principal)',
                type: 'NS',
                data: `${vm.hostname.toLowerCase()}.${zoneName}.`,
              },
            ]
          : [],
    };

    const nextZones = [...vm.dnsZones, newZone];
    if (zwType === 'secondary') {
      // Attempt transfer immediately to simulate real Windows behavior
      const tempVm: VirtualMachine = { ...vm, dnsZones: nextZones };
      const res = transferZoneFromMaster(tempVm, newZoneId, allVms);
      if (!res.ok) onLogZoneTransferError();
      onUpdateDns(res.updatedZones, res.updatedFiles);
    } else {
      onUpdateDns(nextZones);
    }

    setSelectedFolder(zwDirection);
    setSelectedZoneId(newZoneId);
    setZoneWizardOpen(false);
  };

  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedZone || selectedZone.zoneType === 'secondary') return;

    const cleanName = recName.trim();
    const cleanData = recData.trim();
    if (!cleanData) return;

    const newRec: DnsRecord = {
      id: `rec-${Date.now()}`,
      name:
        recordModal === 'MX' && cleanName === ''
          ? '(igual que la carpeta principal)'
          : cleanName,
      type: recordModal!,
      data: cleanData,
      priority: recordModal === 'MX' ? Number(recPriority) || 10 : undefined,
    };

    const nextSerial = selectedZone.soaSerial + 1;
    let updatedZones = vm.dnsZones.map((z) => {
      if (z.id !== selectedZone.id) return z;
      const updatedRecords = z.records.map((r) =>
        r.type === 'SOA'
          ? { ...r, data: `[${nextSerial}], ${vm.hostname.toLowerCase()}.${z.name}.` }
          : r
      );
      return {
        ...z,
        soaSerial: nextSerial,
        records: [...updatedRecords, newRec],
      };
    });

    // If Host A + create PTR checkbox checked
    if (recordModal === 'A' && recPtrCheck) {
      const octets = cleanData.split('.');
      if (octets.length === 4) {
        const revName = `${octets[2]}.${octets[1]}.${octets[0]}.in-addr.arpa`;
        const hostOctet = octets[3];
        const fqdn = `${cleanName}.${selectedZone.name}.`;
        updatedZones = updatedZones.map((z) => {
          if (z.direction === 'reverse' && z.name.toLowerCase() === revName.toLowerCase()) {
            return {
              ...z,
              soaSerial: z.soaSerial + 1,
              records: [
                ...z.records,
                {
                  id: `ptr-${Date.now()}`,
                  name: hostOctet,
                  type: 'PTR',
                  data: fqdn,
                },
              ],
            };
          }
          return z;
        });
      }
    }

    onUpdateDns(updatedZones);
    setRecordModal(null);
    setRecName('');
    setRecData('');
    setRecPtrCheck(false);
  };

  const openZoneProperties = () => {
    if (!selectedZone) return;
    setPropTransferAllowed(selectedZone.transferAllowed);
    setPropTransferMode(selectedZone.transferMode);
    setPropServers([...selectedZone.allowedServers]);
    setPropsTab('transfer');
    setPropsOpen(true);
  };

  const handleSaveProps = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedZone) return;
    const updatedZones = vm.dnsZones.map((z) =>
      z.id === selectedZone.id
        ? {
            ...z,
            transferAllowed: propTransferAllowed,
            transferMode: propTransferMode,
            allowedServers: propServers,
          }
        : z
    );
    onUpdateDns(updatedZones);
    setPropsOpen(false);
  };

  const handleTransferFromMaster = () => {
    if (!selectedZone || selectedZone.zoneType !== 'secondary') return;
    const res = transferZoneFromMaster(vm, selectedZone.id, allVms);
    if (!res.ok) onLogZoneTransferError();
    onUpdateDns(res.updatedZones, res.updatedFiles);
  };

  const handleConfirmDeleteZone = () => {
    if (!zoneToDelete) return;
    const remaining = vm.dnsZones.filter((z) => z.id !== zoneToDelete.id);
    // Also remove secondary .dns replica file if secondary zone
    let nextFiles = vm.files;
    if (zoneToDelete.zoneType === 'secondary') {
      const dnsPath = `c:\\windows\\system32\\dns\\${zoneToDelete.name.toLowerCase()}.dns`;
      nextFiles = vm.files.filter((f) => f.path.toLowerCase() !== dnsPath);
    }
    onUpdateDns(remaining, nextFiles);
    if (selectedZoneId === zoneToDelete.id) {
      const sameDir = remaining.find((z) => z.direction === zoneToDelete.direction);
      setSelectedZoneId(sameDir?.id || remaining[0]?.id || null);
    }
    setZoneToDelete(null);
  };

  const handleDeleteRecord = (recordId: string) => {
    if (!selectedZone || selectedZone.zoneType === 'secondary') return;
    const targetRec = selectedZone.records.find((r) => r.id === recordId);
    if (!targetRec || targetRec.type === 'SOA' || targetRec.type === 'NS') return;
    const nextSerial = selectedZone.soaSerial + 1;
    const updatedZones = vm.dnsZones.map((z) => {
      if (z.id !== selectedZone.id) return z;
      return {
        ...z,
        soaSerial: nextSerial,
        records: z.records
          .filter((r) => r.id !== recordId)
          .map((r) =>
            r.type === 'SOA'
              ? { ...r, data: `[${nextSerial}], ${vm.hostname.toLowerCase()}.${z.name}.` }
              : r
          ),
      };
    });
    onUpdateDns(updatedZones);
  };

  const openContextAt = (
    e: React.MouseEvent,
    menu:
      | { kind: 'folder'; direction: 'forward' | 'reverse' }
      | { kind: 'zone'; zone: DnsZone }
      | { kind: 'record'; record: DnsRecord }
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = rootRef.current?.getBoundingClientRect();
    const rawX = e.clientX - (rect?.left || 0);
    const rawY = e.clientY - (rect?.top || 0);
    const maxW = rect?.width || 720;
    const maxH = rect?.height || 420;
    const x = Math.max(4, Math.min(rawX, maxW - 220));
    const y = Math.max(4, Math.min(rawY, maxH - 180));
    setDnsContextMenu({ ...menu, x, y } as typeof dnsContextMenu);
  };

  return (
    <div
      ref={rootRef}
      onClick={() => setDnsContextMenu(null)}
      className="flex flex-col h-full bg-white text-slate-900 text-xs relative select-none"
    >
      {/* Classic MMC Console Strip */}
      <div className="px-3 py-1 bg-[#EAECEF] border-b border-slate-300 flex items-center justify-between text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5 font-medium truncate">
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-emerald-700 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <rect x="2" y="2" width="12" height="5" rx="1" />
            <rect x="2" y="9" width="12" height="5" rx="1" />
            <circle cx="4.5" cy="4.5" r="0.7" fill="currentColor" />
            <circle cx="4.5" cy="11.5" r="0.7" fill="currentColor" />
          </svg>
          <span className="truncate">Consola de administración (MMC) · dnsmgmt.msc</span>
        </div>
        <span className="hidden sm:inline font-mono text-[10px] text-slate-500">Puerto TCP/UDP 53</span>
      </div>

      {/* Toolbar */}
      <div className="px-3 py-1.5 bg-[#F3F4F6] border-b border-slate-200 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => openNewZoneWizard(selectedFolder)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
        >
          <Plus className="w-3.5 h-3.5" />
          Zona nueva...
        </button>

        {selectedZone && selectedZone.zoneType === 'primary' && selectedZone.direction === 'forward' && (
          <>
            <button
              type="button"
              onClick={() => {
                setRecName('');
                setRecData('');
                setRecPtrCheck(false);
                setRecordModal('A');
              }}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium"
            >
              Host nuevo (A)...
            </button>
            <button
              type="button"
              onClick={() => {
                setRecName('');
                setRecData('');
                setRecordModal('CNAME');
              }}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium"
            >
              Alias nuevo (CNAME)...
            </button>
            <button
              type="button"
              onClick={() => {
                setRecName('');
                setRecData('');
                setRecPriority('10');
                setRecordModal('MX');
              }}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium"
            >
              MX nuevo...
            </button>
          </>
        )}

        {selectedZone && selectedZone.zoneType === 'primary' && selectedZone.direction === 'reverse' && (
          <button
            type="button"
            onClick={() => {
              setRecName('');
              setRecData('');
              setRecordModal('PTR');
            }}
            className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium"
          >
            Puntero nuevo (PTR)...
          </button>
        )}

        {selectedZone && (
          <>
            <button
              type="button"
              onClick={openZoneProperties}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium"
            >
              <Settings className="w-3.5 h-3.5" />
              Propiedades
            </button>
            <button
              type="button"
              onClick={() => setZoneToDelete(selectedZone)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 bg-white hover:bg-red-50 text-red-700 font-medium"
              title="Eliminar la zona DNS seleccionada"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Eliminar zona
            </button>
          </>
        )}

        {selectedZone && selectedZone.zoneType === 'secondary' && (
          <button
            type="button"
            onClick={handleTransferFromMaster}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#005A9E] bg-[#F0F7FF] text-[#005A9E] hover:bg-[#E1EFFA] font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Transferir desde maestro
          </button>
        )}
      </div>

      {!dnsRunning && (
        <div className="px-3 py-1.5 bg-red-50 border-b border-red-200 text-red-900 flex items-center gap-2 text-[11px]">
          <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" />
          <span>
            El servicio <strong>Servidor DNS</strong> está detenido en {vm.hostname}. Las consultas externas devolverán error de tiempo de espera hasta que se inicie en <code>services.msc</code>.
          </span>
        </div>
      )}

      {/* MMC Split Pane */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* Left Tree */}
        <div className="w-full md:w-60 max-h-36 md:max-h-none border-b md:border-b-0 md:border-r border-slate-200 bg-[#FAFAFA] p-2 overflow-y-auto shrink-0">
          <div className="flex items-center gap-1.5 px-2 py-1 font-semibold text-slate-800">
            <Server className="w-3.5 h-3.5 text-[#005A9E]" />
            <span>{vm.hostname}</span>
          </div>
          <div className="pl-3 mt-1 space-y-1">
            {/* Forward Lookup Zones */}
            <div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFolder('forward');
                  setSelectedZoneId(forwardZones[0]?.id || null);
                }}
                onContextMenu={(e) => {
                  setSelectedFolder('forward');
                  openContextAt(e, { kind: 'folder', direction: 'forward' });
                }}
                className={`w-full flex items-center gap-1.5 px-2 py-1 rounded text-left ${
                  selectedFolder === 'forward' && !selectedZoneId
                    ? 'bg-[#CCE8FF] font-semibold'
                    : 'hover:bg-slate-200/60 font-medium text-slate-700'
                }`}
              >
                <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Zonas de búsqueda directa</span>
              </button>
              <div className="pl-4 mt-0.5 space-y-0.5">
                {forwardZones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setSelectedFolder('forward');
                      setSelectedZoneId(z.id);
                    }}
                    onContextMenu={(e) => {
                      setSelectedFolder('forward');
                      setSelectedZoneId(z.id);
                      openContextAt(e, { kind: 'zone', zone: z });
                    }}
                    className={`w-full flex items-center justify-between px-2 py-1 rounded text-left ${
                      selectedZoneId === z.id
                        ? 'bg-[#CCE8FF] text-[#005A9E] font-semibold'
                        : 'hover:bg-slate-200/60 text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Globe className={`w-3.5 h-3.5 shrink-0 ${z.loadError ? 'text-red-600' : 'text-[#005A9E]'}`} />
                      <span className="truncate">{z.name}</span>
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {z.zoneType === 'primary' ? 'Pri' : 'Sec'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Reverse Lookup Zones */}
            <div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFolder('reverse');
                  setSelectedZoneId(reverseZones[0]?.id || null);
                }}
                onContextMenu={(e) => {
                  setSelectedFolder('reverse');
                  openContextAt(e, { kind: 'folder', direction: 'reverse' });
                }}
                className={`w-full flex items-center gap-1.5 px-2 py-1 rounded text-left ${
                  selectedFolder === 'reverse' && !selectedZoneId
                    ? 'bg-[#CCE8FF] font-semibold'
                    : 'hover:bg-slate-200/60 font-medium text-slate-700'
                }`}
              >
                <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Zonas de búsqueda inversa</span>
              </button>
              <div className="pl-4 mt-0.5 space-y-0.5">
                {reverseZones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setSelectedFolder('reverse');
                      setSelectedZoneId(z.id);
                    }}
                    onContextMenu={(e) => {
                      setSelectedFolder('reverse');
                      setSelectedZoneId(z.id);
                      openContextAt(e, { kind: 'zone', zone: z });
                    }}
                    className={`w-full flex items-center justify-between px-2 py-1 rounded text-left ${
                      selectedZoneId === z.id
                        ? 'bg-[#CCE8FF] text-[#005A9E] font-semibold'
                        : 'hover:bg-slate-200/60 text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Globe className="w-3.5 h-3.5 text-[#005A9E] shrink-0" />
                      <span className="truncate">{z.name}</span>
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {z.zoneType === 'primary' ? 'Pri' : 'Sec'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Pane */}
        <div className="flex-1 p-3 overflow-y-auto bg-white">
          {!selectedZone ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-6">
              <p className="mb-3">
                Selecciona una zona existente o pulsa <strong>&quot;Zona nueva...&quot;</strong> para crear una zona directa o inversa.
              </p>
            </div>
          ) : selectedZone.loadError ? (
            /* REAL WINDOWS DNS RED ERROR SCREEN */
            <div className="border-2 border-red-600 bg-red-50 rounded p-4 sm:p-5 max-w-xl mx-auto mt-3">
              <div className="flex items-start gap-3">
                <AlertOctagon className="w-8 h-8 text-red-600 shrink-0" />
                <div className="space-y-2 min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-red-900">
                    Zona no cargada por el servidor DNS
                  </h4>
                  <p className="text-xs text-red-800 font-medium">
                    {selectedZone.loadError}
                  </p>
                  <p className="text-[11px] text-red-700 leading-relaxed">
                    El servidor DNS maestro (<span className="font-mono">{selectedZone.masterIp}</span>) no ha autorizado la transferencia de zona hacia este servidor (<span className="font-mono">{vm.network.ipAddress}</span>).
                  </p>

                  <details className="bg-white border border-red-200 rounded px-3 py-2 text-[11px] text-slate-700">
                    <summary className="cursor-pointer font-semibold text-red-900 select-none">
                      ¿Por qué ocurre este fallo en la práctica real?
                    </summary>
                    <p className="mt-1.5 leading-relaxed">
                      Por seguridad, Windows Server bloquea por defecto las transferencias de zona (AXFR) en las zonas principales para evitar que un equipo externo descargue todo el mapa DNS de la empresa. Para que el servidor secundario (<strong>{vm.network.ipAddress}</strong>) pueda replicar la zona, debes ir al servidor maestro (<strong>{selectedZone.masterIp}</strong>), abrir <strong>Propiedades de la zona → Transferencia de zonas</strong>, marcar <em>&quot;Permitir transferencias de zona&quot;</em> y autorizar explícitamente la IP <strong>{vm.network.ipAddress}</strong>.
                    </p>
                  </details>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleTransferFromMaster}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-700 text-white font-medium hover:bg-red-800"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reintentar transferencia desde maestro
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-200">
                <div>
                  <span className="font-semibold text-sm text-slate-900">{selectedZone.name}</span>
                  <span className="ml-2 text-[11px] text-slate-500">
                    {selectedZone.zoneType === 'primary' ? 'Zona principal' : `Zona secundaria (Maestro: ${selectedZone.masterIp})`}
                    {' · '}Serie SOA: <strong className="tabular-nums">{selectedZone.soaSerial}</strong>
                  </span>
                </div>
                {selectedZone.zoneType === 'secondary' && (
                  <span className="text-[11px] text-slate-600 font-medium">Solo lectura (réplica)</span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[420px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                      <th className="py-1.5 px-2 font-medium">Nombre</th>
                      <th className="py-1.5 px-2 font-medium">Tipo</th>
                      <th className="py-1.5 px-2 font-medium">Datos</th>
                      {selectedZone.zoneType === 'primary' && (
                        <th className="py-1.5 px-2 font-medium text-right">Acción</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedZone.records.map((rec) => {
                      const canDeleteRecord =
                        selectedZone.zoneType === 'primary' && rec.type !== 'SOA' && rec.type !== 'NS';
                      return (
                        <tr
                          key={rec.id}
                          onContextMenu={(e) => {
                            if (canDeleteRecord) {
                              openContextAt(e, { kind: 'record', record: rec });
                            }
                          }}
                          className="border-b border-slate-100 hover:bg-slate-50"
                        >
                          <td className="py-1.5 px-2 font-mono text-[11px]">{rec.name}</td>
                          <td className="py-1.5 px-2 font-semibold text-slate-700">
                            {rec.type === 'A'
                              ? 'Host (A)'
                              : rec.type === 'CNAME'
                              ? 'Alias (CNAME)'
                              : rec.type === 'MX'
                              ? 'Intercambiador de correo (MX)'
                              : rec.type === 'PTR'
                              ? 'Puntero (PTR)'
                              : rec.type === 'SOA'
                              ? 'Inicio de autoridad (SOA)'
                              : 'Servidor de nombres (NS)'}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-[11px] tabular-nums">
                            {rec.type === 'MX' ? `[${rec.priority ?? 10}] ${rec.data}` : rec.data}
                          </td>
                          {selectedZone.zoneType === 'primary' && (
                            <td className="py-1.5 px-2 text-right">
                              {canDeleteRecord && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecord(rec.id)}
                                  title="Eliminar registro"
                                  className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-700 inline-flex items-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Zone Wizard Modal */}
      {zoneWizardOpen && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-2 sm:p-4 z-40">
          <div className="w-full max-w-lg max-h-full overflow-y-auto bg-white border border-slate-400 shadow-2xl rounded">
            <div className="px-4 py-2.5 bg-[#005A9E] text-white flex items-center justify-between font-semibold">
              <span>Asistente para zona nueva</span>
              <button type="button" onClick={() => setZoneWizardOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateZone} className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Categoría de búsqueda</label>
                  <select
                    value={zwDirection}
                    onChange={(e) => setZwDirection(e.target.value as 'forward' | 'reverse')}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                  >
                    <option value="forward">Zona de búsqueda directa</option>
                    <option value="reverse">Zona de búsqueda inversa (IPv4)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tipo de zona</label>
                  <select
                    value={zwType}
                    onChange={(e) => setZwType(e.target.value as 'primary' | 'secondary')}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                  >
                    <option value="primary">Zona principal</option>
                    <option value="secondary">Zona secundaria</option>
                  </select>
                </div>
              </div>

              {zwDirection === 'forward' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nombre de zona:</label>
                  <input
                    type="text"
                    value={zwName}
                    onChange={(e) => setZwName(e.target.value)}
                    placeholder="Ejemplo: pixel.local o kicks.local"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Id. de red (solo los 3 primeros octetos):
                    </label>
                    <input
                      type="text"
                      value={zwNetworkId}
                      onChange={(e) => setZwNetworkId(e.target.value)}
                      placeholder="Ejemplo: 192.168.10"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
                    Nombre de zona inversa resultante:{' '}
                    <span className="font-mono font-semibold text-[#005A9E]">
                      {computeReverseZoneName(zwNetworkId) || '---.in-addr.arpa'}
                    </span>
                  </div>
                </div>
              )}

              {zwType === 'secondary' ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Servidor DNS maestro (IP):
                  </label>
                  <input
                    type="text"
                    value={zwMasterIp}
                    onChange={(e) => setZwMasterIp(e.target.value)}
                    placeholder="192.168.10.10"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Actualización dinámica:</label>
                  <select
                    value={zwDynamic}
                    onChange={(e) => setZwDynamic(e.target.value as 'none' | 'nonsecure')}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                  >
                    <option value="none">No permitir actualizaciones dinámicas</option>
                    <option value="nonsecure">Permitir actualizaciones dinámicas no seguras y seguras</option>
                  </select>
                </div>
              )}

              {zwError && (
                <div className="p-2.5 rounded border border-red-300 bg-red-50 text-red-900 text-[11px]">
                  {zwError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Finalizar
                </button>
                <button
                  type="button"
                  onClick={() => setZoneWizardOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Record Modal */}
      {recordModal && selectedZone && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-2 sm:p-4 z-40">
          <div className="w-full max-w-md max-h-full overflow-y-auto bg-white border border-slate-400 shadow-2xl rounded">
            <div className="px-4 py-2.5 bg-[#F3F4F6] border-b border-slate-200 flex items-center justify-between font-semibold">
              <span>
                {recordModal === 'A' && 'Host nuevo (A)'}
                {recordModal === 'CNAME' && 'Alias nuevo (CNAME)'}
                {recordModal === 'MX' && 'Nuevo registro de recurso (MX)'}
                {recordModal === 'PTR' && 'Nuevo registro de puntero (PTR)'}
              </span>
              <button type="button" onClick={() => setRecordModal(null)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateRecord} className="p-4 space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {recordModal === 'A'
                    ? 'Nombre (usa el nombre del dominio primario si se deja en blanco):'
                    : recordModal === 'CNAME'
                    ? 'Nombre de alias:'
                    : recordModal === 'MX'
                    ? 'Host o dominio secundario (dejar en blanco para usar dominio principal):'
                    : 'Número de host IPv4 (último octeto, ej. 10):'}
                </label>
                <input
                  type="text"
                  value={recName}
                  onChange={(e) => setRecName(e.target.value)}
                  placeholder={
                    recordModal === 'A'
                      ? 'srv-web'
                      : recordModal === 'CNAME'
                      ? 'www o tienda'
                      : recordModal === 'MX'
                      ? '(en blanco)'
                      : '10'
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {recordModal === 'A'
                    ? 'Dirección IP:'
                    : recordModal === 'CNAME'
                    ? 'Nombre de dominio completo (FQDN) del host de destino:'
                    : recordModal === 'MX'
                    ? 'Nombre de dominio completo (FQDN) del servidor de correo:'
                    : 'Nombre de host (FQDN):'}
                </label>
                <input
                  type="text"
                  value={recData}
                  onChange={(e) => setRecData(e.target.value)}
                  placeholder={
                    recordModal === 'A'
                      ? '192.168.10.10'
                      : recordModal === 'CNAME'
                      ? `srv-web.${selectedZone.name}.`
                      : `srv-web.${selectedZone.name}.`
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                />
              </div>

              {recordModal === 'A' && (
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={recPtrCheck}
                    onChange={(e) => setRecPtrCheck(e.target.checked)}
                    className="w-4 h-4 accent-[#005A9E]"
                  />
                  <span>Crear registro de puntero (PTR) asociado</span>
                </label>
              )}

              {recordModal === 'MX' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Prioridad del servidor de correo:
                  </label>
                  <input
                    type="number"
                    value={recPriority}
                    onChange={(e) => setRecPriority(e.target.value)}
                    className="w-28 px-2.5 py-1.5 border border-slate-300 rounded font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Agregar host / Aceptar
                </button>
                <button
                  type="button"
                  onClick={() => setRecordModal(null)}
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Zone Properties Modal */}
      {propsOpen && selectedZone && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-2 sm:p-4 z-40">
          <div className="w-full max-w-lg max-h-full overflow-y-auto bg-[#F0F0F0] border border-slate-400 shadow-2xl rounded">
            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between font-semibold">
              <span className="truncate">Propiedades de {selectedZone.name}</span>
              <button type="button" onClick={() => setPropsOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="flex flex-wrap border-b border-slate-300 bg-[#F0F0F0] px-3 pt-2 gap-1">
              {[
                { id: 'general', label: 'General' },
                { id: 'soa', label: 'Inicio de autoridad (SOA)' },
                { id: 'transfer', label: 'Transferencia de zonas' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPropsTab(t.id as 'general' | 'soa' | 'transfer')}
                  className={`px-3 py-1.5 rounded-t border-t border-l border-r text-[11px] ${
                    propsTab === t.id
                      ? 'bg-white border-slate-300 font-semibold text-slate-900 -mb-px'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveProps} className="p-4 bg-white space-y-3">
              {propsTab === 'general' && (
                <div className="space-y-2 text-slate-700">
                  <div>
                    Estado: <strong className="text-emerald-700">En ejecución</strong>
                  </div>
                  <div>
                    Tipo: <strong>{selectedZone.zoneType === 'primary' ? 'Principal' : 'Secundaria'}</strong>
                  </div>
                  <div>
                    Actualizaciones dinámicas:{' '}
                    <strong>
                      {selectedZone.dynamicUpdates === 'none'
                        ? 'No permitir actualizaciones dinámicas'
                        : 'No seguras y seguras'}
                    </strong>
                  </div>
                </div>
              )}

              {propsTab === 'soa' && (
                <div className="space-y-2 text-slate-700">
                  <div>
                    Número de serie actual: <strong className="font-mono tabular-nums">{selectedZone.soaSerial}</strong>
                  </div>
                  <div>
                    Servidor principal: <strong className="font-mono">{vm.hostname.toLowerCase()}.{selectedZone.name}.</strong>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Cada modificación en la zona primaria incrementa automáticamente el número de serie SOA para notificar a los servidores secundarios.
                  </div>
                </div>
              )}

              {propsTab === 'transfer' && (
                <div className="space-y-3">
                  <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={propTransferAllowed}
                      onChange={(e) => setPropTransferAllowed(e.target.checked)}
                      className="w-4 h-4 accent-[#005A9E]"
                    />
                    <span>Permitir transferencias de zona</span>
                  </label>

                  {propTransferAllowed && (
                    <div className="pl-5 space-y-2 border-l border-slate-200">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          checked={propTransferMode === 'any'}
                          onChange={() => setPropTransferMode('any')}
                          className="accent-[#005A9E]"
                        />
                        <span>A cualquier servidor</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          checked={propTransferMode === 'specific'}
                          onChange={() => setPropTransferMode('specific')}
                          className="accent-[#005A9E]"
                        />
                        <span>Solo a los siguientes servidores:</span>
                      </label>

                      {propTransferMode === 'specific' && (
                        <div className="pl-2 sm:pl-5 space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newAllowedIp}
                              onChange={(e) => setNewAllowedIp(e.target.value)}
                              placeholder="192.168.10.11"
                              className="flex-1 min-w-0 px-2.5 py-1 border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#005A9E]/25 focus:border-[#005A9E]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const ip = newAllowedIp.trim();
                                if (ip && !propServers.includes(ip)) {
                                  setPropServers((prev) => [...prev, ip]);
                                  setNewAllowedIp('');
                                }
                              }}
                              className="px-3 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 font-medium"
                            >
                              Agregar
                            </button>
                          </div>
                          <div className="border border-slate-200 rounded bg-slate-50 p-2 min-h-[54px] space-y-1">
                            {propServers.length === 0 ? (
                              <div className="text-[11px] text-slate-400">Ninguna IP autorizada aún.</div>
                            ) : (
                              propServers.map((ip) => (
                                <div key={ip} className="flex items-center justify-between font-mono text-[11px]">
                                  <span>{ip}</span>
                                  <button
                                    type="button"
                                    onClick={() => setPropServers((p) => p.filter((x) => x !== ip))}
                                    className="text-red-600 hover:underline"
                                  >
                                    Quitar
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                >
                  Aceptar
                </button>
                <button
                  type="button"
                  onClick={() => setPropsOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Zone Confirmation Modal */}
      {zoneToDelete && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-white border border-slate-400 shadow-2xl rounded overflow-hidden">
            <div className="px-4 py-2.5 bg-red-700 text-white flex items-center justify-between font-semibold">
              <span>Eliminar zona DNS</span>
              <button type="button" onClick={() => setZoneToDelete(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2 text-xs text-slate-800">
              <p>
                ¿Seguro que deseas eliminar la zona{' '}
                <strong>{zoneToDelete.name}</strong> (
                {zoneToDelete.direction === 'forward'
                  ? 'Zona de búsqueda directa'
                  : 'Zona de búsqueda inversa'}
                )?
              </p>
              <p className="text-[11px] text-slate-600">
                Se borrarán todos los registros de recurso almacenados en esta zona en {vm.hostname}.
              </p>
            </div>
            <div className="px-4 py-2.5 bg-[#F3F4F6] border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleConfirmDeleteZone}
                className="px-3.5 py-1.5 rounded bg-red-700 hover:bg-red-800 text-white font-semibold"
              >
                Sí, eliminar zona
              </button>
              <button
                type="button"
                onClick={() => setZoneToDelete(null)}
                className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Right-Click Context Menu */}
      {dnsContextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: dnsContextMenu.x, top: dnsContextMenu.y }}
          className="absolute w-56 bg-white border border-slate-300 shadow-xl rounded py-1 z-50 text-xs text-slate-800"
        >
          {dnsContextMenu.kind === 'folder' && (
            <button
              type="button"
              onClick={() => {
                const dir = dnsContextMenu.direction;
                setDnsContextMenu(null);
                openNewZoneWizard(dir);
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] font-semibold text-[#005A9E] flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Zona nueva...</span>
            </button>
          )}

          {dnsContextMenu.kind === 'zone' && (
            <>
              {dnsContextMenu.zone.zoneType === 'primary' &&
                dnsContextMenu.zone.direction === 'forward' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(dnsContextMenu.zone.id);
                        setDnsContextMenu(null);
                        setRecName('');
                        setRecData('');
                        setRecPtrCheck(false);
                        setRecordModal('A');
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] font-medium"
                    >
                      Host nuevo (A)...
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(dnsContextMenu.zone.id);
                        setDnsContextMenu(null);
                        setRecName('');
                        setRecData('');
                        setRecordModal('CNAME');
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
                    >
                      Alias nuevo (CNAME)...
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(dnsContextMenu.zone.id);
                        setDnsContextMenu(null);
                        setRecName('');
                        setRecData('');
                        setRecPriority('10');
                        setRecordModal('MX');
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
                    >
                      MX nuevo...
                    </button>
                    <div className="my-1 border-t border-slate-200" />
                  </>
                )}

              {dnsContextMenu.zone.zoneType === 'primary' &&
                dnsContextMenu.zone.direction === 'reverse' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(dnsContextMenu.zone.id);
                        setDnsContextMenu(null);
                        setRecName('');
                        setRecData('');
                        setRecordModal('PTR');
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] font-medium"
                    >
                      Puntero nuevo (PTR)...
                    </button>
                    <div className="my-1 border-t border-slate-200" />
                  </>
                )}

              {dnsContextMenu.zone.zoneType === 'secondary' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const z = dnsContextMenu.zone;
                      setDnsContextMenu(null);
                      const res = transferZoneFromMaster(vm, z.id, allVms);
                      if (!res.ok) onLogZoneTransferError();
                      onUpdateDns(res.updatedZones, res.updatedFiles);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] text-[#005A9E] font-semibold flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Transferir desde maestro</span>
                  </button>
                  <div className="my-1 border-t border-slate-200" />
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedZoneId(dnsContextMenu.zone.id);
                  setDnsContextMenu(null);
                  openZoneProperties();
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500" />
                <span>Propiedades</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const z = dnsContextMenu.zone;
                  setDnsContextMenu(null);
                  setZoneToDelete(z);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-red-50 text-red-700 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar zona</span>
              </button>
            </>
          )}

          {dnsContextMenu.kind === 'record' && (
            <button
              type="button"
              onClick={() => {
                const id = dnsContextMenu.record.id;
                setDnsContextMenu(null);
                handleDeleteRecord(id);
              }}
              className="w-full px-3 py-1.5 text-left hover:bg-red-50 text-red-700 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar registro ({dnsContextMenu.record.name})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
