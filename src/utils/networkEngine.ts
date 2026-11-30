import { DnsZone, FileEntry, VirtualMachine } from '../types/lab';

export function normalizeWinPath(p: string): string {
  return p.trim().replace(/\//g, '\\').replace(/\\+$/, '') || 'C:';
}

export function getParentPath(p: string): string {
  const norm = normalizeWinPath(p);
  const idx = norm.lastIndexOf('\\');
  if (idx <= 0) return 'C:';
  return norm.slice(0, idx);
}

export function getBaseName(p: string): string {
  const norm = normalizeWinPath(p);
  const idx = norm.lastIndexOf('\\');
  return idx === -1 ? norm : norm.slice(idx + 1);
}

export function hasFolder(vm: VirtualMachine, folderPath: string): boolean {
  const target = normalizeWinPath(folderPath).toLowerCase();
  return vm.files.some(
    (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === target
  );
}

export function getFile(vm: VirtualMachine, filePath: string): FileEntry | undefined {
  const target = normalizeWinPath(filePath).toLowerCase();
  return vm.files.find(
    (f) => f.type === 'file' && normalizeWinPath(f.path).toLowerCase() === target
  );
}

export function listChildren(vm: VirtualMachine, folderPath: string): FileEntry[] {
  const parent = normalizeWinPath(folderPath).toLowerCase();
  return vm.files.filter((f) => {
    const fPath = normalizeWinPath(f.path).toLowerCase();
    if (fPath === parent) return false;
    return getParentPath(fPath).toLowerCase() === parent;
  });
}

export function upsertFile(
  files: FileEntry[],
  filePath: string,
  content: string,
  options?: { readOnly?: boolean; requiresAdminToSave?: boolean }
): FileEntry[] {
  const norm = normalizeWinPath(filePath);
  const name = getBaseName(norm);
  const now = new Date().toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Ensure parent folders exist automatically only when needed, or preserve existing
  const existingIdx = files.findIndex(
    (f) => f.type === 'file' && normalizeWinPath(f.path).toLowerCase() === norm.toLowerCase()
  );
  if (existingIdx >= 0) {
    const next = [...files];
    next[existingIdx] = {
      ...next[existingIdx],
      content,
      modifiedAt: now,
      readOnly: options?.readOnly ?? next[existingIdx].readOnly,
    };
    return next;
  }
  return [
    ...files,
    {
      name,
      path: norm,
      type: 'file',
      content,
      readOnly: options?.readOnly ?? false,
      requiresAdminToSave: options?.requiresAdminToSave ?? false,
      modifiedAt: now,
    },
  ];
}

export function createFolder(files: FileEntry[], folderPath: string): FileEntry[] {
  const norm = normalizeWinPath(folderPath);
  const exists = files.some(
    (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === norm.toLowerCase()
  );
  if (exists) return files;
  const now = new Date().toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return [
    ...files,
    {
      name: getBaseName(norm),
      path: norm,
      type: 'folder',
      modifiedAt: now,
    },
  ];
}

const PROTECTED_SYSTEM_PATHS = new Set([
  'c:',
  'c:\\users',
  'c:\\users\\administrador',
  'c:\\users\\administrador\\desktop',
  'c:\\users\\administrador\\documents',
  'c:\\users\\administrador\\downloads',
  'c:\\users\\administrador\\pictures',
  'c:\\windows',
  'c:\\windows\\system32',
  'c:\\windows\\system32\\drivers',
  'c:\\windows\\system32\\drivers\\etc',
  'c:\\windows\\system32\\drivers\\etc\\hosts',
  'c:\\windows\\system32\\dns',
  'c:\\inetpub',
  'c:\\inetpub\\wwwroot',
]);

export function isProtectedSystemPath(targetPath: string): boolean {
  return PROTECTED_SYSTEM_PATHS.has(normalizeWinPath(targetPath).toLowerCase());
}

export function deleteEntry(files: FileEntry[], targetPath: string): FileEntry[] {
  const norm = normalizeWinPath(targetPath).toLowerCase();
  if (PROTECTED_SYSTEM_PATHS.has(norm)) return files;
  return files.filter((f) => {
    const fNorm = normalizeWinPath(f.path).toLowerCase();
    return fNorm !== norm && !fNorm.startsWith(`${norm}\\`);
  });
}

export function renameEntry(
  files: FileEntry[],
  targetPath: string,
  newName: string
): FileEntry[] {
  const cleanName = newName.trim().replace(/[\\/:*?"<>|]/g, '');
  if (!cleanName) return files;
  const norm = normalizeWinPath(targetPath);
  const normLower = norm.toLowerCase();
  if (PROTECTED_SYSTEM_PATHS.has(normLower)) return files;

  const parent = getParentPath(norm);
  const nextPath = `${parent}\\${cleanName}`;
  const nextPathLower = nextPath.toLowerCase();

  // Prevent collision with another existing entry
  const collision = files.some(
    (f) =>
      normalizeWinPath(f.path).toLowerCase() === nextPathLower &&
      normalizeWinPath(f.path).toLowerCase() !== normLower
  );
  if (collision) return files;

  const now = new Date().toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return files.map((f) => {
    const fNorm = normalizeWinPath(f.path);
    const fLower = fNorm.toLowerCase();
    if (fLower === normLower) {
      return {
        ...f,
        name: cleanName,
        path: nextPath,
        modifiedAt: now,
      };
    }
    if (fLower.startsWith(`${normLower}\\`)) {
      const suffix = fNorm.slice(norm.length);
      return {
        ...f,
        path: `${nextPath}${suffix}`,
      };
    }
    return f;
  });
}

export function parseHostsFile(vm: VirtualMachine): Record<string, string> {
  const hosts = getFile(vm, 'C:\\Windows\\System32\\drivers\\etc\\hosts');
  const map: Record<string, string> = {};
  if (!hosts?.content) return map;
  const lines = hosts.content.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.split('#')[0].trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    if (parts.length >= 2) {
      const ip = parts[0];
      for (let i = 1; i < parts.length; i++) {
        map[parts[i].toLowerCase()] = ip;
      }
    }
  }
  return map;
}

export function findVmByIp(
  vms: Record<string, VirtualMachine>,
  ip: string,
  originVm?: VirtualMachine
): VirtualMachine | undefined {
  if (ip === '127.0.0.1' && originVm) return originVm;
  return Object.values(vms).find((v) => v.network.ipAddress.trim() === ip.trim());
}

export function isDnsServiceListening(vm: VirtualMachine): boolean {
  if (!vm.rolesInstalled.dns) return false;
  const dnsSvc = vm.services.find((s) => s.name === 'DNS');
  return dnsSvc ? dnsSvc.status === 'En ejecución' : false;
}

export function isIisServiceListening(vm: VirtualMachine): boolean {
  if (!vm.rolesInstalled.iis) return false;
  return vm.iis.status === 'Iniciado';
}

export interface DnsQueryResult {
  success: boolean;
  serverName: string;
  serverIp: string;
  timedOutServers: string[];
  answerName?: string;
  aliases?: string[];
  ipAddress?: string;
  ptrName?: string;
  errorText?: string;
  authoritative: boolean;
}

export function queryDnsServer(
  dnsVm: VirtualMachine,
  query: string
): {
  found: boolean;
  answerName?: string;
  aliases?: string[];
  ipAddress?: string;
  ptrName?: string;
  authoritative: boolean;
  errorText?: string;
} {
  const clean = query.trim().toLowerCase().replace(/\.$/, '');
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(clean);

  if (isIp) {
    const octets = clean.split('.');
    const reverseZoneName = `${octets[2]}.${octets[1]}.${octets[0]}.in-addr.arpa`;
    const hostOctet = octets[3];
    const zone = dnsVm.dnsZones.find(
      (z) => z.direction === 'reverse' && z.name.toLowerCase() === reverseZoneName && !z.loadError
    );
    if (!zone) {
      return {
        found: false,
        authoritative: false,
        errorText: `*** ${dnsVm.hostname} no encuentra ${clean}: Non-existent domain`,
      };
    }
    const ptr = zone.records.find((r) => r.type === 'PTR' && r.name === hostOctet);
    if (!ptr) {
      return {
        found: false,
        authoritative: zone.zoneType === 'primary',
        errorText: `*** ${dnsVm.hostname} no encuentra ${clean}: Non-existent domain (falta registro PTR)`,
      };
    }
    return {
      found: true,
      ptrName: ptr.data.replace(/\.$/, ''),
      ipAddress: clean,
      authoritative: zone.zoneType === 'primary',
    };
  }

  // Forward lookup
  const matchingZone = dnsVm.dnsZones.find((z) => {
    if (z.direction !== 'forward' || z.loadError) return false;
    const zName = z.name.toLowerCase();
    return clean === zName || clean.endsWith(`.${zName}`);
  });

  if (!matchingZone) {
    return {
      found: false,
      authoritative: false,
      errorText: `*** ${dnsVm.hostname} no encuentra ${clean}: Non-existent domain`,
    };
  }

  const zName = matchingZone.name.toLowerCase();
  const hostPart = clean === zName ? '@' : clean.slice(0, clean.length - zName.length - 1);

  // Check A directly
  const aRec = matchingZone.records.find(
    (r) => r.type === 'A' && r.name.toLowerCase() === hostPart
  );
  if (aRec) {
    return {
      found: true,
      answerName: `${hostPart === '@' ? zName : `${hostPart}.${zName}`}`,
      ipAddress: aRec.data,
      authoritative: matchingZone.zoneType === 'primary',
    };
  }

  // Check CNAME
  const cnameRec = matchingZone.records.find(
    (r) => r.type === 'CNAME' && r.name.toLowerCase() === hostPart
  );
  if (cnameRec) {
    const targetFqdn = cnameRec.data.trim().toLowerCase().replace(/\.$/, '');
    const targetHostPart = targetFqdn.endsWith(`.${zName}`)
      ? targetFqdn.slice(0, targetFqdn.length - zName.length - 1)
      : targetFqdn;
    const targetA = matchingZone.records.find(
      (r) => r.type === 'A' && r.name.toLowerCase() === targetHostPart
    );
    if (targetA) {
      return {
        found: true,
        answerName: targetFqdn,
        aliases: [`${hostPart}.${zName}`],
        ipAddress: targetA.data,
        authoritative: matchingZone.zoneType === 'primary',
      };
    }
  }

  return {
    found: false,
    authoritative: matchingZone.zoneType === 'primary',
    errorText: `*** ${dnsVm.hostname} no encuentra ${clean}: Non-existent domain`,
  };
}

export function performNslookup(
  originVm: VirtualMachine,
  vms: Record<string, VirtualMachine>,
  query: string,
  explicitServerIp?: string
): DnsQueryResult {
  const serversToTry: string[] = [];
  if (explicitServerIp) {
    serversToTry.push(explicitServerIp);
  } else {
    if (originVm.network.dnsPreferred) serversToTry.push(originVm.network.dnsPreferred);
    if (
      originVm.network.dnsAlternate &&
      originVm.network.dnsAlternate !== originVm.network.dnsPreferred
    ) {
      serversToTry.push(originVm.network.dnsAlternate);
    }
  }

  if (serversToTry.length === 0) {
    return {
      success: false,
      serverName: 'Desconocido',
      serverIp: '0.0.0.0',
      timedOutServers: [],
      authoritative: false,
      errorText:
        '*** No hay servidores DNS configurados en el adaptador de red (ncpa.cpl).',
    };
  }

  const timedOutServers: string[] = [];
  for (const srvIp of serversToTry) {
    const targetVm = findVmByIp(vms, srvIp, originVm);
    if (!targetVm || !isDnsServiceListening(targetVm)) {
      timedOutServers.push(srvIp);
      continue;
    }

    const res = queryDnsServer(targetVm, query);
    return {
      success: res.found,
      serverName: `${targetVm.hostname}`,
      serverIp: srvIp === '127.0.0.1' ? '127.0.0.1' : targetVm.network.ipAddress,
      timedOutServers,
      answerName: res.answerName,
      aliases: res.aliases,
      ipAddress: res.ipAddress,
      ptrName: res.ptrName,
      errorText: res.errorText,
      authoritative: res.authoritative,
    };
  }

  return {
    success: false,
    serverName: 'UnKnown',
    serverIp: timedOutServers[timedOutServers.length - 1] || serversToTry[0],
    timedOutServers,
    authoritative: false,
    errorText: `DNS request timed out.\n    timeout was 2 seconds.\n*** Request to UnKnown timed-out`,
  };
}

export interface HttpFetchResult {
  status: 'ok' | 'dns_error' | 'conn_refused' | 'iis_default' | 'http_403_14';
  resolvedIp?: string;
  resolvedVia?: 'hosts' | 'dns-primary' | 'dns-secondary' | 'ip' | 'localhost';
  failoverUsed?: boolean;
  htmlContent?: string;
  physicalPath?: string;
  serverHostname?: string;
}

export function resolveHttpRequest(
  originVm: VirtualMachine,
  vms: Record<string, VirtualMachine>,
  rawUrl: string
): HttpFetchResult {
  let host = rawUrl.trim();
  host = host.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0].toLowerCase();
  if (!host) return { status: 'dns_error' };

  let targetIp: string | undefined;
  let resolvedVia: HttpFetchResult['resolvedVia'] = 'dns-primary';
  let failoverUsed = false;

  if (host === 'localhost' || host === '127.0.0.1') {
    targetIp = originVm.network.ipAddress;
    resolvedVia = 'localhost';
  } else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    targetIp = host;
    resolvedVia = 'ip';
  } else {
    // 1. Check hosts file first
    const hostsMap = parseHostsFile(originVm);
    if (hostsMap[host]) {
      targetIp = hostsMap[host];
      resolvedVia = 'hosts';
    } else {
      // 2. DNS lookup
      const dnsRes = performNslookup(originVm, vms, host);
      if (dnsRes.success && dnsRes.ipAddress) {
        targetIp = dnsRes.ipAddress;
        failoverUsed = dnsRes.timedOutServers.length > 0;
        resolvedVia = failoverUsed ? 'dns-secondary' : 'dns-primary';
      }
    }
  }

  if (!targetIp) {
    return { status: 'dns_error' };
  }

  const serverVm = findVmByIp(vms, targetIp, originVm);
  if (!serverVm || !isIisServiceListening(serverVm)) {
    return { status: 'conn_refused', resolvedIp: targetIp, resolvedVia, failoverUsed };
  }

  const physPath = normalizeWinPath(serverVm.iis.physicalPath);
  if (physPath.toLowerCase() === 'c:\\inetpub\\wwwroot') {
    return {
      status: 'iis_default',
      resolvedIp: targetIp,
      resolvedVia,
      failoverUsed,
      physicalPath: physPath,
      serverHostname: serverVm.hostname,
    };
  }

  const indexFile = getFile(serverVm, `${physPath}\\index.html`);
  if (indexFile) {
    return {
      status: 'ok',
      resolvedIp: targetIp,
      resolvedVia,
      failoverUsed,
      htmlContent: indexFile.content || '',
      physicalPath: physPath,
      serverHostname: serverVm.hostname,
    };
  }

  // Check if index.html.txt exists (classic mistake!)
  const txtMistake = getFile(serverVm, `${physPath}\\index.html.txt`);
  if (txtMistake || hasFolder(serverVm, physPath)) {
    return {
      status: 'http_403_14',
      resolvedIp: targetIp,
      resolvedVia,
      failoverUsed,
      physicalPath: physPath,
      serverHostname: serverVm.hostname,
    };
  }

  return {
    status: 'http_403_14',
    resolvedIp: targetIp,
    resolvedVia,
    failoverUsed,
    physicalPath: physPath,
    serverHostname: serverVm.hostname,
  };
}

export function transferZoneFromMaster(
  secondaryVm: VirtualMachine,
  zoneId: string,
  vms: Record<string, VirtualMachine>
): { ok: boolean; updatedZones: DnsZone[]; updatedFiles: FileEntry[]; error?: string } {
  const zone = secondaryVm.dnsZones.find((z) => z.id === zoneId);
  if (!zone || zone.zoneType !== 'secondary' || !zone.masterIp) {
    return { ok: false, updatedZones: secondaryVm.dnsZones, updatedFiles: secondaryVm.files };
  }

  const masterVm = findVmByIp(vms, zone.masterIp, secondaryVm);
  if (!masterVm || !isDnsServiceListening(masterVm)) {
    const err =
      'Zona no cargada por el servidor DNS - No se pudo contactar con el servidor DNS maestro (tiempo de espera agotado).';
    return {
      ok: false,
      error: err,
      updatedZones: secondaryVm.dnsZones.map((z) =>
        z.id === zoneId ? { ...z, loadError: err } : z
      ),
      updatedFiles: secondaryVm.files,
    };
  }

  const masterZone = masterVm.dnsZones.find(
    (z) => z.name.toLowerCase() === zone.name.toLowerCase()
  );
  if (!masterZone) {
    const err = 'Zona no cargada por el servidor DNS - La zona no existe en el servidor maestro.';
    return {
      ok: false,
      error: err,
      updatedZones: secondaryVm.dnsZones.map((z) =>
        z.id === zoneId ? { ...z, loadError: err } : z
      ),
      updatedFiles: secondaryVm.files,
    };
  }

  const secondaryIp = secondaryVm.network.ipAddress;
  const isAuthorized =
    masterZone.transferAllowed &&
    (masterZone.transferMode === 'any' ||
      (masterZone.transferMode === 'specific' &&
        masterZone.allowedServers.includes(secondaryIp)));

  if (!isAuthorized) {
    const err =
      'Zona no cargada por el servidor DNS - Transferencia de zona rechazada por el servidor maestro.';
    return {
      ok: false,
      error: err,
      updatedZones: secondaryVm.dnsZones.map((z) =>
        z.id === zoneId ? { ...z, loadError: err } : z
      ),
      updatedFiles: secondaryVm.files,
    };
  }

  // Success! Replicate records and write read-only .dns file
  const replicatedRecords = masterZone.records.map((r) => ({ ...r }));
  const dnsFileText = [
    `; Archivo de zona secundaria replicado desde ${zone.masterIp}`,
    `; Zona: ${masterZone.name} | Serie SOA: ${masterZone.soaSerial}`,
    `; SOLO LECTURA - No editar manualmente en servidor secundario`,
    ``,
    `@       IN  SOA  ${masterVm.hostname.toLowerCase()}.${masterZone.name}. hostmaster.${masterZone.name}. (`,
    `                 ${masterZone.soaSerial} ; numero de serie`,
    `                 900        ; actualizar`,
    `                 600        ; reintento`,
    `                 86400      ; expira`,
    `                 3600 )     ; TTL minimo`,
    ``,
    ...replicatedRecords.map((r) => {
      if (r.type === 'MX') return `${r.name.padEnd(10)} IN  MX  ${r.priority ?? 10} ${r.data}`;
      return `${r.name.padEnd(10)} IN  ${r.type.padEnd(5)} ${r.data}`;
    }),
  ].join('\n');

  const updatedZones = secondaryVm.dnsZones.map((z) =>
    z.id === zoneId
      ? {
          ...z,
          loadError: null,
          soaSerial: masterZone.soaSerial,
          records: replicatedRecords,
        }
      : z
  );

  const updatedFiles = upsertFile(
    secondaryVm.files,
    `C:\\Windows\\System32\\dns\\${masterZone.name}.dns`,
    dnsFileText,
    { readOnly: true }
  );

  return { ok: true, updatedZones, updatedFiles };
}
