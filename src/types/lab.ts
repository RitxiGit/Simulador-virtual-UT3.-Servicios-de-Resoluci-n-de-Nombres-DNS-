export type WorkshopMode = 'taller1' | 'taller2' | 'completo';
export type ActiveWorkshop = 'taller1' | 'taller2';
export type VisualTheme = 'windows' | 'cyber-neon';

export type OsType = 'Windows Server 2022' | 'Windows 11 Pro';

export type AppId =
  | 'explorer'
  | 'notepad'
  | 'server-manager'
  | 'dns-manager'
  | 'iis-manager'
  | 'network-settings'
  | 'services'
  | 'cmd'
  | 'edge';

export interface FileEntry {
  name: string;
  path: string; // e.g. C:\Proyecto_Red\Web
  type: 'folder' | 'file';
  content?: string;
  readOnly?: boolean;
  requiresAdminToSave?: boolean;
  modifiedAt: string;
}

export interface DnsRecord {
  id: string;
  name: string; // e.g. 'srv-web', 'www', '(igual que la carpeta principal)', '10'
  type: 'A' | 'CNAME' | 'MX' | 'PTR' | 'NS' | 'SOA';
  data: string; // IP or FQDN
  priority?: number; // for MX
}

export interface DnsZone {
  id: string;
  name: string; // e.g. 'pixel.local', '10.168.192.in-addr.arpa', 'kicks.local'
  direction: 'forward' | 'reverse';
  zoneType: 'primary' | 'secondary';
  dynamicUpdates: 'none' | 'nonsecure' | 'secure';
  masterIp?: string; // for secondary zones
  transferAllowed: boolean;
  transferMode: 'any' | 'ns' | 'specific';
  allowedServers: string[];
  loadError?: string | null; // e.g. 'Zona no cargada por el servidor DNS - Transferencia de zona rechazada por el servidor maestro'
  soaSerial: number;
  records: DnsRecord[];
}

export interface NetworkConfig {
  adapterName: string;
  dhcpEnabled: boolean;
  ipAddress: string;
  subnetMask: string;
  gateway: string;
  dnsPreferred: string;
  dnsAlternate: string;
}

export interface ServiceState {
  name: string;
  displayName: string;
  description: string;
  status: 'En ejecución' | 'Detenido';
  startupType: 'Automático' | 'Manual' | 'Deshabilitado';
}

export interface IisConfig {
  siteName: string;
  physicalPath: string;
  port: number;
  status: 'Iniciado' | 'Detenido';
}

export interface VirtualMachine {
  id: string;
  hostname: string;
  roleLabel: string;
  os: OsType;
  rolesInstalled: {
    dns: boolean;
    iis: boolean;
  };
  network: NetworkConfig;
  files: FileEntry[];
  dnsZones: DnsZone[];
  iis: IisConfig;
  services: ServiceState[];
  dnsCache: Record<string, string>;
  commandHistory: string[];
  browserVisitedUrls: string[];
  failoverTested?: boolean;
  dnsStoppedOnce?: boolean;
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  vmId: string;
  title: string;
  isAdmin?: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  payload?: Record<string, unknown>;
}

export interface StepCheckResult {
  passed: boolean;
  message: string;
  errorTitle?: string;
  errorDetail?: string;
  hint?: string;
}

export interface LabStep {
  id: string;
  workshop: ActiveWorkshop;
  number: number;
  title: string;
  targetVms: string[];
  summary: string;
  impact: string;
  conceptTerm: string;
  conceptDef: string;
  instructions: string[];
  commonPitfall: string;
  recommendedTool: AppId;
  completedNote?: string;
  validate: (vms: Record<string, VirtualMachine>, workshopLog: WorkshopLog) => StepCheckResult;
}

export interface WorkshopLog {
  hostsSavedAsAdmin: boolean;
  hostsPermissionErrorTriggered: boolean;
  iisTxtErrorTriggered: boolean;
  zoneTransferErrorTriggered: boolean;
  failoverObservedInCli: boolean;
  edgeLoadedUrls: string[];
  executedCommands: { vmId: string; command: string; timestamp: string }[];
  errorsEncountered: { title: string; detail: string; timestamp: string }[];
  skippedStepIds: string[];
}

export interface StepTimingEntry {
  stepId: string;
  stepNumber: number;
  title: string;
  activeMs: number;
  failedChecks: number;
}

export interface InactivityPause {
  startedAt: number;
  endedAt: number;
  durationMs: number;
}

export interface SessionTelemetry {
  startTime: number;
  endTime: number | null;
  stepDurations: StepTimingEntry[];
  inactivityPauses: InactivityPause[];
}
