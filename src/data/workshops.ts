import { LabStep, VirtualMachine } from '../types/lab';
import { getFile, hasFolder, isDnsServiceListening, isIisServiceListening } from '../utils/networkEngine';

const DEFAULT_HOSTS = `# Copyright (c) 1993-2009 Microsoft Corp.
#
# Este es un ejemplo de archivo HOSTS utilizado por Microsoft TCP/IP para Windows.
#
# localhost name resolution is handled within DNS itself.
#\t127.0.0.1       localhost
#\t::1             localhost
`;

const DEFAULT_IIS_HTML = `<!DOCTYPE html>
<html>
<head><title>IIS Windows Server</title></head>
<body><h1>Internet Information Services</h1></body>
</html>`;

function createBaseFiles(isServer: boolean): VirtualMachine['files'] {
  const base: VirtualMachine['files'] = [
    { name: 'C:', path: 'C:', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Users', path: 'C:\\Users', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Administrador', path: 'C:\\Users\\Administrador', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Escritorio', path: 'C:\\Users\\Administrador\\Desktop', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Documentos', path: 'C:\\Users\\Administrador\\Documents', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Descargas', path: 'C:\\Users\\Administrador\\Downloads', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Imágenes', path: 'C:\\Users\\Administrador\\Pictures', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'Windows', path: 'C:\\Windows', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'System32', path: 'C:\\Windows\\System32', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'drivers', path: 'C:\\Windows\\System32\\drivers', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    { name: 'etc', path: 'C:\\Windows\\System32\\drivers\\etc', type: 'folder', modifiedAt: '14/03/2026 09:00' },
    {
      name: 'hosts',
      path: 'C:\\Windows\\System32\\drivers\\etc\\hosts',
      type: 'file',
      content: DEFAULT_HOSTS,
      requiresAdminToSave: true,
      modifiedAt: '14/03/2026 09:00',
    },
  ];
  if (isServer) {
    base.push(
      { name: 'dns', path: 'C:\\Windows\\System32\\dns', type: 'folder', modifiedAt: '14/03/2026 09:00' },
      { name: 'inetpub', path: 'C:\\inetpub', type: 'folder', modifiedAt: '14/03/2026 09:00' },
      { name: 'wwwroot', path: 'C:\\inetpub\\wwwroot', type: 'folder', modifiedAt: '14/03/2026 09:00' },
      {
        name: 'iisstart.htm',
        path: 'C:\\inetpub\\wwwroot\\iisstart.htm',
        type: 'file',
        content: DEFAULT_IIS_HTML,
        modifiedAt: '14/03/2026 09:00',
      }
    );
  }
  return base;
}

function createServerServices(roles: { dns: boolean; iis: boolean }): VirtualMachine['services'] {
  const list: VirtualMachine['services'] = [];
  if (roles.dns) {
    list.push({
      name: 'DNS',
      displayName: 'Servidor DNS',
      description: 'Responde a solicitudes de consulta y actualización de nombres DNS.',
      status: 'En ejecución',
      startupType: 'Automático',
    });
  }
  list.push(
    {
      name: 'W3SVC',
      displayName: 'Servicio de publicación World Wide Web (IIS)',
      description: 'Proporciona conectividad web HTTP/HTTPS y administración a través de IIS.',
      status: roles.iis ? 'En ejecución' : 'Detenido',
      startupType: roles.iis ? 'Automático' : 'Manual',
    },
    {
      name: 'DHCPServer',
      displayName: 'Servidor DHCP',
      description: 'Asigna direcciones IP dinámicas y parámetros TCP/IP a los clientes de la red.',
      status: 'Detenido',
      startupType: 'Manual',
    },
    {
      name: 'NTDS',
      displayName: 'Servicios de dominio de Active Directory (AD DS)',
      description: 'Proporciona autenticación de dominio, directorio LDAP y directivas de grupo.',
      status: 'Detenido',
      startupType: 'Manual',
    },
    {
      name: 'FTPSVC',
      displayName: 'Servidor FTP de Microsoft',
      description: 'Proporciona conectividad de transferencia de archivos mediante FTP en IIS.',
      status: 'Detenido',
      startupType: 'Manual',
    },
    {
      name: 'RemoteAccess',
      displayName: 'Enrutamiento y acceso remoto (RRAS / VPN)',
      description: 'Ofrece servicios de enrutamiento de red, NAT y acceso remoto VPN.',
      status: 'Detenido',
      startupType: 'Deshabilitado',
    },
    {
      name: 'LanmanServer',
      displayName: 'Servidor (Carpetas compartidas SMB)',
      description: 'Admite el uso compartido de archivos, impresoras y recursos en red.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'TermService',
      displayName: 'Servicios de Escritorio remoto (RDP)',
      description: 'Permite la conexión remota interactiva para administración del servidor.',
      status: 'Detenido',
      startupType: 'Manual',
    },
    {
      name: 'mpssvc',
      displayName: 'Firewall de Windows Defender',
      description: 'Protege el equipo frente a tráfico de red entrante y saliente no autorizado.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'W32Time',
      displayName: 'Hora de Windows (NTP)',
      description: 'Mantiene la sincronización de fecha y hora en los equipos de la red.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'Spooler',
      displayName: 'Cola de impresión',
      description: 'Administra trabajos de impresión locales y en red.',
      status: 'Detenido',
      startupType: 'Manual',
    },
    {
      name: 'RemoteRegistry',
      displayName: 'Registro remoto',
      description: 'Permite a usuarios remotos modificar la configuración del Registro.',
      status: 'Detenido',
      startupType: 'Deshabilitado',
    },
    {
      name: 'Dhcp',
      displayName: 'Cliente DHCP',
      description: 'Registra y actualiza direcciones IP y registros DNS en el adaptador.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'Dnscache',
      displayName: 'Cliente DNS',
      description: 'Resuelve y almacena en caché nombres del Sistema de nombres de dominio (DNS).',
      status: 'En ejecución',
      startupType: 'Automático',
    }
  );
  return list;
}

function createClientServices(): VirtualMachine['services'] {
  return [
    {
      name: 'Dnscache',
      displayName: 'Cliente DNS',
      description: 'Resuelve y almacena en caché nombres del Sistema de nombres de dominio (DNS).',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'Dhcp',
      displayName: 'Cliente DHCP',
      description: 'Administra la configuración de red recibida o asignada al equipo.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'mpssvc',
      displayName: 'Firewall de Windows Defender',
      description: 'Protege el equipo bloqueando conexiones no autorizadas.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'LanmanWorkstation',
      displayName: 'Estación de trabajo (Cliente SMB)',
      description: 'Crea y mantiene conexiones de red cliente hacia servidores remotos.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'W32Time',
      displayName: 'Hora de Windows',
      description: 'Mantiene la sincronización horaria del equipo cliente.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'Spooler',
      displayName: 'Cola de impresión',
      description: 'Gestiona los documentos enviados a las impresoras instaladas.',
      status: 'En ejecución',
      startupType: 'Automático',
    },
    {
      name: 'wuauserv',
      displayName: 'Windows Update',
      description: 'Habilita la detección y descarga de actualizaciones de Windows.',
      status: 'Detenido',
      startupType: 'Manual',
    },
  ];
}

export function createTaller1Vms(): Record<string, VirtualMachine> {
  return {
    'SRV-PADRE': {
      id: 'SRV-PADRE',
      hostname: 'SRV-PADRE',
      roleLabel: 'Windows Server · DNS Primario + IIS',
      os: 'Windows Server 2022',
      rolesInstalled: { dns: false, iis: false },
      network: {
        adapterName: 'Ethernet0',
        dhcpEnabled: false,
        ipAddress: '192.168.10.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.10.1',
        dnsPreferred: '192.168.10.10',
        dnsAlternate: '',
      },
      files: createBaseFiles(true),
      dnsZones: [],
      iis: {
        siteName: 'Default Web Site',
        physicalPath: 'C:\\inetpub\\wwwroot',
        port: 80,
        status: 'Iniciado',
      },
      services: createServerServices({ dns: false, iis: false }),
      dnsCache: {},
      commandHistory: [],
      browserVisitedUrls: [],
    },
    'SRV-DELEGADO': {
      id: 'SRV-DELEGADO',
      hostname: 'SRV-DELEGADO',
      roleLabel: 'Windows Server · Nodo Soporte',
      os: 'Windows Server 2022',
      rolesInstalled: { dns: false, iis: false },
      network: {
        adapterName: 'Ethernet0',
        dhcpEnabled: true,
        ipAddress: '169.254.12.40',
        subnetMask: '255.255.0.0',
        gateway: '',
        dnsPreferred: '',
        dnsAlternate: '',
      },
      files: createBaseFiles(true),
      dnsZones: [],
      iis: {
        siteName: 'Default Web Site',
        physicalPath: 'C:\\inetpub\\wwwroot',
        port: 80,
        status: 'Detenido',
      },
      services: createServerServices({ dns: false, iis: false }),
      dnsCache: {},
      commandHistory: [],
      browserVisitedUrls: [],
    },
    'CLI-WIN11': {
      id: 'CLI-WIN11',
      hostname: 'CLI-WIN11',
      roleLabel: 'Cliente Windows 11',
      os: 'Windows 11 Pro',
      rolesInstalled: { dns: false, iis: false },
      network: {
        adapterName: 'Ethernet0',
        dhcpEnabled: true,
        ipAddress: '169.254.44.81',
        subnetMask: '255.255.0.0',
        gateway: '',
        dnsPreferred: '',
        dnsAlternate: '',
      },
      files: createBaseFiles(false),
      dnsZones: [],
      iis: {
        siteName: 'N/A',
        physicalPath: '',
        port: 80,
        status: 'Detenido',
      },
      services: createClientServices(),
      dnsCache: {},
      commandHistory: [],
      browserVisitedUrls: [],
    },
  };
}

export function createTaller2Vms(): Record<string, VirtualMachine> {
  return {
    'KICKS-SERVER01': {
      id: 'KICKS-SERVER01',
      hostname: 'KICKS-SERVER01',
      roleLabel: 'Windows Server · DNS Primario + IIS',
      os: 'Windows Server 2022',
      rolesInstalled: { dns: true, iis: false },
      network: {
        adapterName: 'Ethernet0',
        dhcpEnabled: false,
        ipAddress: '192.168.10.10',
        subnetMask: '255.255.255.0',
        gateway: '192.168.10.1',
        dnsPreferred: '127.0.0.1',
        dnsAlternate: '',
      },
      files: createBaseFiles(true),
      dnsZones: [
        {
          id: 'zone-kicks-primary',
          name: 'kicks.local',
          direction: 'forward',
          zoneType: 'primary',
          dynamicUpdates: 'none',
          transferAllowed: false,
          transferMode: 'specific',
          allowedServers: [],
          soaSerial: 1,
          records: [
            { id: 'rec-soa-1', name: '(igual que la carpeta principal)', type: 'SOA', data: '[1], kicks-server01.kicks.local.' },
            { id: 'rec-ns-1', name: '(igual que la carpeta principal)', type: 'NS', data: 'kicks-server01.kicks.local.' },
            { id: 'rec-a-1', name: 'intranet', type: 'A', data: '192.168.10.10' },
            { id: 'rec-cname-1', name: 'www', type: 'CNAME', data: 'intranet.kicks.local.' },
            { id: 'rec-mx-1', name: 'mail', type: 'MX', data: 'intranet.kicks.local.', priority: 10 },
          ],
        },
      ],
      iis: {
        siteName: 'Default Web Site',
        physicalPath: 'C:\\inetpub\\wwwroot',
        port: 80,
        status: 'Iniciado',
      },
      services: createServerServices({ dns: true, iis: false }),
      dnsCache: {},
      commandHistory: [],
      browserVisitedUrls: [],
    },
    'KICKS-SERVER02': {
      id: 'KICKS-SERVER02',
      hostname: 'KICKS-SERVER02',
      roleLabel: 'Windows Server · DNS Secundario (Esclavo)',
      os: 'Windows Server 2022',
      rolesInstalled: { dns: false, iis: false },
      network: {
        adapterName: 'Ethernet0',
        dhcpEnabled: false,
        ipAddress: '192.168.10.11',
        subnetMask: '255.255.255.0',
        gateway: '192.168.10.1',
        dnsPreferred: '192.168.10.10',
        dnsAlternate: '127.0.0.1',
      },
      files: createBaseFiles(true),
      dnsZones: [],
      iis: {
        siteName: 'Default Web Site',
        physicalPath: 'C:\\inetpub\\wwwroot',
        port: 80,
        status: 'Detenido',
      },
      services: createServerServices({ dns: false, iis: false }),
      dnsCache: {},
      commandHistory: [],
      browserVisitedUrls: [],
    },
    'KICKS-CLI01': {
      id: 'KICKS-CLI01',
      hostname: 'KICKS-CLI01',
      roleLabel: 'Cliente Windows 11',
      os: 'Windows 11 Pro',
      rolesInstalled: { dns: false, iis: false },
      network: {
        adapterName: 'Ethernet0',
        dhcpEnabled: false,
        ipAddress: '192.168.10.20',
        subnetMask: '255.255.255.0',
        gateway: '192.168.10.1',
        dnsPreferred: '192.168.10.10',
        dnsAlternate: '',
      },
      files: createBaseFiles(false),
      dnsZones: [],
      iis: {
        siteName: 'N/A',
        physicalPath: '',
        port: 80,
        status: 'Detenido',
      },
      services: createClientServices(),
      dnsCache: {},
      commandHistory: [],
      browserVisitedUrls: [],
    },
  };
}

export const TALLER1_STEPS: LabStep[] = [
  {
    id: 't1-s1',
    workshop: 'taller1',
    number: 1,
    title: 'Estructura de directorios en los tres equipos',
    targetVms: ['SRV-PADRE', 'SRV-DELEGADO', 'CLI-WIN11'],
    summary: 'Prepara las carpetas de trabajo del proyecto en los servidores y el cliente antes de desplegar servicios.',
    impact: 'Evita mezclar archivos del sistema con la web corporativa, facilita las copias de seguridad y prepara las rutas de IIS y evidencias. Merece totalmente la pena organizarlo desde el inicio: en producción evita rutas rotas y errores de permisos.',
    conceptTerm: 'Directorio raíz del proyecto',
    conceptDef: 'Carpeta base dedicada en C:\\ donde se separan recursos web, configuración y registros para aislar el servicio del resto del sistema operativo.',
    instructions: [
      'En SRV-PADRE, abre el Explorador de archivos y crea C:\\Proyecto_Red\\Web, C:\\Proyecto_Red\\Config y C:\\Proyecto_Red\\Evidencias.',
      'Cambia a SRV-DELEGADO y crea la carpeta C:\\Proyecto_Red\\Evidencias.',
      'Cambia a CLI-WIN11 y crea la carpeta C:\\Taller_Cliente\\Evidencias.',
    ],
    commonPitfall: 'Revisa que las rutas coincidan exactamente (por ejemplo, Proyecto_Red con guion bajo y sin espacios).',
    recommendedTool: 'explorer',
    completedNote:
      'Se ha creado la jerarquía de carpetas en C: para alojar la web de IIS, configuraciones y capturas de evidencias en los tres equipos.',
    validate: (vms) => {
      const p = vms['SRV-PADRE'];
      const d = vms['SRV-DELEGADO'];
      const c = vms['CLI-WIN11'];
      const missing: string[] = [];
      if (!hasFolder(p, 'C:\\Proyecto_Red\\Web')) missing.push('SRV-PADRE: C:\\Proyecto_Red\\Web');
      if (!hasFolder(p, 'C:\\Proyecto_Red\\Config')) missing.push('SRV-PADRE: C:\\Proyecto_Red\\Config');
      if (!hasFolder(p, 'C:\\Proyecto_Red\\Evidencias')) missing.push('SRV-PADRE: C:\\Proyecto_Red\\Evidencias');
      if (!hasFolder(d, 'C:\\Proyecto_Red\\Evidencias')) missing.push('SRV-DELEGADO: C:\\Proyecto_Red\\Evidencias');
      if (!hasFolder(c, 'C:\\Taller_Cliente\\Evidencias')) missing.push('CLI-WIN11: C:\\Taller_Cliente\\Evidencias');

      if (missing.length > 0) {
        return {
          passed: false,
          message: `Faltan ${missing.length} carpeta(s) por crear.`,
          errorTitle: 'Estructura de directorios incompleta',
          errorDetail: `Pendiente: ${missing.join(' · ')}`,
          hint: 'Usa el botón "Nueva carpeta" dentro del Explorador de archivos o el comando mkdir en Símbolo del sistema.',
        };
      }
      return { passed: true, message: 'Estructura de directorios creada correctamente en los 3 equipos.' };
    },
  },
  {
    id: 't1-s2',
    workshop: 'taller1',
    number: 2,
    title: 'Archivo HOSTS en CLI-WIN11 como Administrador',
    targetVms: ['CLI-WIN11'],
    summary: 'Añade una entrada estática de prueba en el archivo hosts local ejecutando el Bloc de notas con privilegios elevados.',
    impact: 'Al consultar Windows primero el archivo hosts antes que al DNS, permite probar una web sin servidor DNS. No merece la pena usarlo para gestionar toda una empresa porque exige editar equipo por equipo, pero sí es muy útil para pruebas puntuales o emergencias.',
    conceptTerm: 'Archivo hosts y UAC',
    conceptDef: 'Fichero local de texto plano que asocia IP con nombres sin consultar al DNS; el Control de Cuentas de Usuario (UAC) exige permisos de Administrador para protegerlo frente a cambios no autorizados.',
    instructions: [
      'En CLI-WIN11, abre el menú Inicio, haz clic derecho sobre Bloc de notas y selecciona "Ejecutar como administrador".',
      'En Archivo → Abrir, navega a C:\\Windows\\System32\\drivers\\etc, cambia el filtro a "Todos los archivos (*.*)" y abre hosts.',
      'Añade al final la línea: 192.168.10.10 prueba.pixel.local y guarda el archivo.',
    ],
    commonPitfall: 'Si abres el Bloc de notas sin permisos de Administrador, Windows bloqueará el guardado con un diálogo de error de permisos.',
    recommendedTool: 'notepad',
    completedNote:
      'Se ha registrado una resolución estática local en el archivo hosts con privilegios de Administrador; Windows la consultará antes que al servidor DNS.',
    validate: (vms) => {
      const c = vms['CLI-WIN11'];
      const hosts = getFile(c, 'C:\\Windows\\System32\\drivers\\etc\\hosts');
      const content = hosts?.content || '';
      const hasEntry = content
        .split(/\r?\n/)
        .some((l) => {
          const clean = l.split('#')[0].trim();
          return /^192\.168\.10\.10\s+prueba\.pixel\.local\b/i.test(clean);
        });
      if (!hasEntry) {
        return {
          passed: false,
          message: 'El archivo hosts de CLI-WIN11 aún no contiene la entrada requerida.',
          errorTitle: 'Entrada HOSTS no encontrada',
          errorDetail: 'No se detectó "192.168.10.10 prueba.pixel.local" en C:\\Windows\\System32\\drivers\\etc\\hosts.',
          hint: 'Recuerda pulsar clic derecho → "Ejecutar como administrador" en Bloc de notas antes de abrir y guardar hosts.',
        };
      }
      return { passed: true, message: 'Archivo hosts guardado con éxito en CLI-WIN11.' };
    },
  },
  {
    id: 't1-s3',
    workshop: 'taller1',
    number: 3,
    title: 'Instalación de roles DNS e IIS en SRV-PADRE',
    targetVms: ['SRV-PADRE'],
    summary: 'Instala los roles Servidor DNS y Servidor web (IIS) en SRV-PADRE mediante el Administrador del Servidor.',
    impact: 'Convierte el equipo en un servidor capaz de atender consultas de nombres (puerto 53) y servir páginas web (puerto 80). Merece la pena instalar únicamente los roles estrictamente necesarios: reduce el consumo de RAM/CPU y disminuye la superficie de ataque.',
    conceptTerm: 'Rol de servidor y puerto en escucha',
    conceptDef: 'Función principal que asume Windows Server (como DNS o IIS); al activarse abre un puerto TCP/UDP en estado LISTENING para aceptar peticiones de red.',
    instructions: [
      'En SRV-PADRE, abre el Administrador del servidor (desde Inicio → Administrador del servidor o desde Servicios).',
      'Inicia "Agregar roles y características" y avanza hasta Selección de roles de servidor.',
      'Marca "Servidor DNS" y "Servidor web (IIS)" aceptando las características administrativas requeridas y completa la instalación.',
    ],
    commonPitfall: 'Olvidar marcar uno de los dos roles hará que el puerto 53 (DNS) o el 80 (HTTP) no queden escuchando (LISTENING).',
    recommendedTool: 'server-manager',
    completedNote:
      'Se han instalado los roles Servidor DNS y Servidor web (IIS) en SRV-PADRE, dejando activos los puertos TCP/UDP 53 y TCP 80.',
    validate: (vms) => {
      const p = vms['SRV-PADRE'];
      if (!p.rolesInstalled.dns || !p.rolesInstalled.iis) {
        const faltan = [
          !p.rolesInstalled.dns ? 'Servidor DNS' : null,
          !p.rolesInstalled.iis ? 'Servidor web (IIS)' : null,
        ].filter(Boolean);
        return {
          passed: false,
          message: `Falta instalar: ${faltan.join(' y ')}.`,
          errorTitle: 'Roles de servidor incompletos',
          errorDetail: `En SRV-PADRE aún no están instalados: ${faltan.join(', ')}.`,
          hint: 'Abre Servicios → "Administrador del Servidor" → "Agregar roles y características" y marca ambos roles.',
        };
      }
      return { passed: true, message: 'Roles Servidor DNS y Servidor web (IIS) instalados en SRV-PADRE.' };
    },
  },
  {
    id: 't1-s4',
    workshop: 'taller1',
    number: 4,
    title: 'Portal HTML y Ruta Física en IIS (inetmgr.exe)',
    targetVms: ['SRV-PADRE'],
    summary: 'Crea el portal web corporativo de Empresa Pixel y apunta Default Web Site en IIS hacia C:\\Proyecto_Red\\Web.',
    impact: 'Enlaza la carpeta del proyecto con el sitio web publicado en el puerto 80. Merece la pena mover la Ruta física fuera de C:\\inetpub\\wwwroot para separar la web corporativa de los archivos por defecto de IIS y evitar errores HTTP 403.14 por extensiones .txt ocultas.',
    conceptTerm: 'Ruta física y HTTP 403.14',
    conceptDef: 'Carpeta del disco desde la que IIS sirve la web. El error 403.14 aparece cuando no existe un documento predeterminado válido (como index.html) y el listado de directorio está desactivado.',
    instructions: [
      'En SRV-PADRE, abre Bloc de notas y escribe un documento HTML5 válido para Empresa Pixel (por ejemplo, con <h1>Empresa Pixel - Portal Corporativo</h1>).',
      'Guárdalo en C:\\Proyecto_Red\\Web\\index.html cambiando "Tipo" a "Todos los archivos (*.*)" para evitar que se guarde como index.html.txt.',
      'Abre Servicios o Administrador del servidor → Administrador de IIS (inetmgr.exe), selecciona Sitios → Default Web Site → Configuración avanzada y cambia la Ruta física a C:\\Proyecto_Red\\Web.',
    ],
    commonPitfall: 'Si guardas como index.html.txt o dejas C:\\inetpub\\wwwroot en IIS, el cliente verá error HTTP 403.14 o la página azul por defecto de IIS.',
    recommendedTool: 'iis-manager',
    completedNote:
      'Se ha creado el documento index.html sin extensión oculta .txt y enlazado en Default Web Site de IIS hacia C:\\Proyecto_Red\\Web.',
    validate: (vms) => {
      const p = vms['SRV-PADRE'];
      const txtFile = getFile(p, 'C:\\Proyecto_Red\\Web\\index.html.txt');
      const htmlFile = getFile(p, 'C:\\Proyecto_Red\\Web\\index.html');
      if (txtFile && !htmlFile) {
        return {
          passed: false,
          message: 'Se detectó index.html.txt en lugar de index.html.',
          errorTitle: 'Extensión oculta .txt detectada',
          errorDetail: 'El archivo se guardó como C:\\Proyecto_Red\\Web\\index.html.txt. Esto provocará HTTP 403.14 - Forbidden en IIS.',
          hint: 'Guarda de nuevo desde Bloc de notas eligiendo Tipo: "Todos los archivos (*.*)" y nombre "index.html".',
        };
      }
      if (!htmlFile) {
        return {
          passed: false,
          message: 'Falta el archivo C:\\Proyecto_Red\\Web\\index.html.',
          errorTitle: 'Archivo index.html no encontrado',
          errorDetail: 'Crea index.html en C:\\Proyecto_Red\\Web usando el Bloc de notas.',
          hint: 'Usa Guardar como → Tipo: Todos los archivos (*.*) → C:\\Proyecto_Red\\Web\\index.html.',
        };
      }
      if (p.iis.physicalPath.trim().toLowerCase() !== 'c:\\proyecto_red\\web') {
        return {
          passed: false,
          message: 'La Ruta física de Default Web Site sigue apuntando a otra carpeta.',
          errorTitle: 'Ruta física de IIS incorrecta',
          errorDetail: `Ruta actual: ${p.iis.physicalPath}. Debe ser C:\\Proyecto_Red\\Web.`,
          hint: 'En Administrador de IIS → Sitios → Default Web Site → Configuración avanzada → Ruta física.',
        };
      }
      return { passed: true, message: 'Portal index.html y Ruta física de IIS configurados correctamente.' };
    },
  },
  {
    id: 't1-s5',
    workshop: 'taller1',
    number: 5,
    title: 'Zonas Directa e Inversa en Administrador de DNS',
    targetVms: ['SRV-PADRE'],
    summary: 'Crea la zona primaria directa pixel.local y la zona primaria inversa 192.168.10 en el Administrador de DNS.',
    impact: 'Hace al servidor autoritativo para traducir nombres a IP (directa) e IP a nombres (inversa). Desactivar actualizaciones dinámicas sin Active Directory merece siempre la pena por seguridad, ya que impide que equipos no autenticados alteren la zona DNS.',
    conceptTerm: 'Zona directa vs. Zona inversa',
    conceptDef: 'La zona directa resuelve nombres a IP (www.pixel.local → IP); la inversa (in-addr.arpa) traduce IP a nombres de host para diagnóstico nslookup, auditoría y filtros de correo.',
    instructions: [
      'En SRV-PADRE, abre Servicios (services.msc) → "Administrador de DNS (dnsmgmt.msc)".',
      'En "Zonas de búsqueda directa", crea una Zona principal llamada pixel.local con "No permitir actualizaciones dinámicas".',
      'En "Zonas de búsqueda inversa", crea una Zona principal IPv4 introduciendo únicamente los 3 octetos del ID de red: 192.168.10 (resultará 10.168.192.in-addr.arpa).',
    ],
    commonPitfall: 'No introduzcas los 4 octetos (192.168.10.0) en el ID de red ni habilites actualizaciones dinámicas no seguras.',
    recommendedTool: 'dns-manager',
    completedNote:
      'Se han creado la zona directa pixel.local (nombres a IP) y la zona inversa 10.168.192.in-addr.arpa (IP a nombres) sin actualizaciones dinámicas.',
    validate: (vms) => {
      const p = vms['SRV-PADRE'];
      const fwd = p.dnsZones.find(
        (z) => z.direction === 'forward' && z.name.toLowerCase() === 'pixel.local'
      );
      const rev = p.dnsZones.find(
        (z) => z.direction === 'reverse' && z.name.toLowerCase() === '10.168.192.in-addr.arpa'
      );
      if (!fwd) {
        return {
          passed: false,
          message: 'Falta crear la zona directa pixel.local.',
          errorTitle: 'Zona directa ausente',
          errorDetail: 'Crea una Zona principal en Zonas de búsqueda directa con el nombre pixel.local.',
          hint: 'Clic derecho o botón "Nueva zona" sobre Zonas de búsqueda directa en dnsmgmt.msc.',
        };
      }
      if (fwd.dynamicUpdates !== 'none') {
        return {
          passed: false,
          message: 'La zona pixel.local debe tener "No permitir actualizaciones dinámicas".',
          errorTitle: 'Actualización dinámica insegura',
          errorDetail: 'Para este entorno sin Active Directory, debes seleccionar "No permitir actualizaciones dinámicas".',
          hint: 'Revisa las propiedades de la zona pixel.local o recréala seleccionando No permitir actualizaciones dinámicas.',
        };
      }
      if (!rev) {
        return {
          passed: false,
          message: 'Falta crear la zona inversa 10.168.192.in-addr.arpa.',
          errorTitle: 'Zona inversa ausente o mal formada',
          errorDetail: 'Crea una Zona principal en Zonas de búsqueda inversa introduciendo el ID de red 192.168.10.',
          hint: 'Solo debes escribir 3 octetos: 192.168.10.',
        };
      }
      return { passed: true, message: 'Zonas directa pixel.local e inversa 10.168.192.in-addr.arpa creadas.' };
    },
  },
  {
    id: 't1-s6',
    workshop: 'taller1',
    number: 6,
    title: 'Registros A (+PTR), CNAME y MX en pixel.local',
    targetVms: ['SRV-PADRE'],
    summary: 'Publica en pixel.local los registros Host A (+PTR), alias CNAME (www) y correo MX del servidor.',
    impact: 'Habilita el acceso web por nombre legible y define la ruta de correo del dominio. Merece mucho la pena usar alias CNAME (www) en lugar de duplicar registros A: si cambia la IP del servidor web, basta actualizar un solo registro A.',
    conceptTerm: 'Registros A, PTR, CNAME y MX',
    conceptDef: 'A asocia un nombre a una IPv4; PTR realiza la resolución inversa; CNAME crea un alias hacia otro nombre FQDN; MX indica el servidor encargado de recibir el correo.',
    instructions: [
      'En la zona pixel.local, crea un Host nuevo (A) con nombre srv-web, IP 192.168.10.10 y marca la casilla "Crear registro de puntero (PTR) asociado".',
      'Crea un Alias nuevo (CNAME) llamado www que apunte al FQDN srv-web.pixel.local.',
      'Crea un registro Intercambiador de correo (MX) dejando el host secundario en blanco, FQDN srv-web.pixel.local. y prioridad 10.',
    ],
    commonPitfall: 'Si olvidas marcar la casilla PTR al crear el registro A, la resolución inversa nslookup 192.168.10.10 fallará.',
    recommendedTool: 'dns-manager',
    completedNote:
      'Se han publicado los registros Host A (srv-web → 192.168.10.10), PTR inverso asociado, alias CNAME (www) y correo MX (prioridad 10).',
    validate: (vms) => {
      const p = vms['SRV-PADRE'];
      const fwd = p.dnsZones.find((z) => z.name.toLowerCase() === 'pixel.local');
      const rev = p.dnsZones.find((z) => z.name.toLowerCase() === '10.168.192.in-addr.arpa');
      if (!fwd || !rev) {
        return {
          passed: false,
          message: 'Debes completar primero las zonas DNS del paso 5.',
          errorTitle: 'Zonas no encontradas',
        };
      }
      const hasA = fwd.records.some(
        (r) => r.type === 'A' && r.name.toLowerCase() === 'srv-web' && r.data === '192.168.10.10'
      );
      const hasPtr = rev.records.some(
        (r) => r.type === 'PTR' && r.name === '10' && r.data.toLowerCase().startsWith('srv-web.pixel.local')
      );
      const hasCname = fwd.records.some(
        (r) => r.type === 'CNAME' && r.name.toLowerCase() === 'www' && r.data.toLowerCase().startsWith('srv-web.pixel.local')
      );
      const hasMx = fwd.records.some(
        (r) =>
          r.type === 'MX' &&
          (r.name === '' || r.name === '(igual que la carpeta principal)' || r.name === '@') &&
          r.data.toLowerCase().startsWith('srv-web.pixel.local') &&
          (r.priority ?? 10) === 10
      );

      if (!hasA) {
        return {
          passed: false,
          message: 'Falta el registro Host (A) srv-web → 192.168.10.10.',
          errorTitle: 'Registro A faltante',
          hint: 'En pixel.local pulsa "Host nuevo (A)", escribe srv-web y 192.168.10.10.',
        };
      }
      if (!hasPtr) {
        return {
          passed: false,
          message: 'Falta el registro PTR asociado en la zona inversa.',
          errorTitle: 'Registro PTR ausente',
          errorDetail: 'No se encontró el puntero PTR para 192.168.10.10 en 10.168.192.in-addr.arpa.',
          hint: 'Marca "Crear registro de puntero (PTR) asociado" al crear el Host A, o crea un PTR manual en la zona inversa.',
        };
      }
      if (!hasCname) {
        return {
          passed: false,
          message: 'Falta el alias CNAME www → srv-web.pixel.local.',
          errorTitle: 'Registro CNAME faltante',
        };
      }
      if (!hasMx) {
        return {
          passed: false,
          message: 'Falta el registro MX con host secundario en blanco, srv-web.pixel.local. y prioridad 10.',
          errorTitle: 'Registro MX faltante',
        };
      }
      return { passed: true, message: 'Registros A, PTR, CNAME y MX configurados correctamente.' };
    },
  },
  {
    id: 't1-s7',
    workshop: 'taller1',
    number: 7,
    title: 'Configuración TCP/IPv4 en CLI-WIN11 y SRV-DELEGADO',
    targetVms: ['CLI-WIN11', 'SRV-DELEGADO'],
    summary: 'Asigna direccionamiento IPv4 estático en la subred local y apunta el DNS Preferido a SRV-PADRE (192.168.10.10).',
    impact: 'Saca a los nodos del aislamiento APIPA (169.254.x.x) y los apunta al DNS interno. Merece la pena fijar IP estática en servidores e infraestructura para que su dirección no cambie, aunque en clientes reales suele compensar automatizarlo por DHCP.',
    conceptTerm: 'APIPA (169.254.x.x) y DNS Preferido',
    conceptDef: 'Dirección automática de enlace local que Windows asigna cuando no responde ningún DHCP; sin IP en subred ni DNS Preferido interno, los nombres .local no resuelven.',
    instructions: [
      'En CLI-WIN11, abre Conexiones de red (ncpa.cpl) → Ethernet0 → Propiedades → IPv4. Configura IP 192.168.10.30, Máscara 255.255.255.0, Puerta de enlace 192.168.10.1 y DNS Preferido 192.168.10.10.',
      'Cambia a SRV-DELEGADO y configura en ncpa.cpl la IP 192.168.10.20, Máscara 255.255.255.0, Puerta de enlace 192.168.10.1 y DNS Preferido 192.168.10.10.',
    ],
    commonPitfall: 'Dejar el DNS en blanco o usar un DNS externo (como 8.8.8.8) impedirá resolver el dominio interno pixel.local.',
    recommendedTool: 'network-settings',
    completedNote:
      'Se ha asignado IP estática en la subred 192.168.10.0/24 a CLI-WIN11 y SRV-DELEGADO apuntando su DNS preferido al servidor 192.168.10.10.',
    validate: (vms) => {
      const cli = vms['CLI-WIN11'].network;
      const del = vms['SRV-DELEGADO'].network;
      const errs: string[] = [];
      if (cli.dhcpEnabled || cli.ipAddress !== '192.168.10.30' || cli.subnetMask !== '255.255.255.0' || cli.gateway !== '192.168.10.1' || cli.dnsPreferred !== '192.168.10.10') {
        errs.push('CLI-WIN11 (esperado: 192.168.10.30 / 255.255.255.0 / GW 192.168.10.1 / DNS 192.168.10.10)');
      }
      if (del.dhcpEnabled || del.ipAddress !== '192.168.10.20' || del.subnetMask !== '255.255.255.0' || del.gateway !== '192.168.10.1' || del.dnsPreferred !== '192.168.10.10') {
        errs.push('SRV-DELEGADO (esperado: 192.168.10.20 / 255.255.255.0 / GW 192.168.10.1 / DNS 192.168.10.10)');
      }
      if (errs.length > 0) {
        return {
          passed: false,
          message: 'Configuración TCP/IPv4 incompleta o incorrecta.',
          errorTitle: 'Error en adaptador Ethernet0',
          errorDetail: `Revisa: ${errs.join(' · ')}`,
          hint: 'Abre Conexiones de red (ncpa.cpl), entra en Propiedades de Ethernet0 → TCP/IPv4.',
        };
      }
      return { passed: true, message: 'Red IPv4 y DNS preferido configurados en CLI-WIN11 y SRV-DELEGADO.' };
    },
  },
  {
    id: 't1-s8',
    workshop: 'taller1',
    number: 8,
    title: 'Verificación en consola CMD y navegador web',
    targetVms: ['CLI-WIN11', 'SRV-PADRE'],
    summary: 'Comprueba la resolución directa e inversa, los puertos en escucha en el servidor y el acceso al portal en el navegador.',
    impact: 'Confirma con pruebas objetivas que el cliente consulta al DNS correcto, los puertos 53/80 escuchan e IIS entrega la web. Merece siempre la pena validar en orden (caché → nslookup → netstat → navegador) para aislar en segundos dónde falla una red.',
    conceptTerm: 'Caché DNS (flushdns) y netstat',
    conceptDef: 'ipconfig /flushdns limpia resoluciones guardadas en memoria local; netstat -ano muestra las conexiones y puertos activos junto al PID del proceso.',
    instructions: [
      'En CLI-WIN11, abre Símbolo del sistema (cmd.exe) y ejecuta: ipconfig /flushdns, nslookup www.pixel.local y nslookup 192.168.10.10.',
      'En SRV-PADRE, abre cmd.exe y verifica los puertos con: netstat -ano | findstr :53 y netstat -ano | findstr :80.',
      'En CLI-WIN11, abre Microsoft Edge y navega a http://www.pixel.local para visualizar el portal de Empresa Pixel.',
    ],
    commonPitfall: 'Si el navegador muestra HTTP 403.14 o la página por defecto de IIS, vuelve al paso 4 para corregir la Ruta física o la extensión .txt.',
    recommendedTool: 'cmd',
    completedNote:
      'Se han comprobado la resolución directa e inversa con nslookup, la escucha de los puertos 53 y 80 en netstat y el acceso al portal en Edge.',
    validate: (vms, log) => {
      const cli = vms['CLI-WIN11'];
      const srv = vms['SRV-PADRE'];
      const hasFlush = cli.commandHistory.some((c) => /ipconfig\s+\/flushdns/i.test(c));
      const hasFwdLookup = cli.commandHistory.some((c) => /nslookup\s+www\.pixel\.local/i.test(c));
      const hasRevLookup = cli.commandHistory.some((c) => /nslookup\s+192\.168\.10\.10/i.test(c));
      const hasNet53 = srv.commandHistory.some((c) => /netstat.*:53/i.test(c));
      const hasNet80 = srv.commandHistory.some((c) => /netstat.*:80/i.test(c));
      const loadedWeb = log.edgeLoadedUrls.some((u) => /www\.pixel\.local/i.test(u));

      const missing: string[] = [];
      if (!hasFlush) missing.push('ipconfig /flushdns en CLI-WIN11');
      if (!hasFwdLookup) missing.push('nslookup www.pixel.local en CLI-WIN11');
      if (!hasRevLookup) missing.push('nslookup 192.168.10.10 en CLI-WIN11');
      if (!hasNet53) missing.push('netstat -ano | findstr :53 en SRV-PADRE');
      if (!hasNet80) missing.push('netstat -ano | findstr :80 en SRV-PADRE');
      if (!loadedWeb) missing.push('cargar http://www.pixel.local correctamente en Edge');

      if (!isDnsServiceListening(srv) || !isIisServiceListening(srv)) {
        return {
          passed: false,
          message: 'El servidor DNS o IIS en SRV-PADRE no están activos.',
          errorTitle: 'Servicios no activos',
        };
      }

      if (missing.length > 0) {
        return {
          passed: false,
          message: `Faltan comprobaciones finales (${missing.length}).`,
          errorTitle: 'Verificación pendiente',
          errorDetail: `Por completar: ${missing.join(' · ')}`,
          hint: 'Ejecuta los comandos indicados en cmd.exe y abre http://www.pixel.local en Microsoft Edge desde CLI-WIN11.',
        };
      }
      return { passed: true, message: 'Taller 1 superado: DNS Primario, IIS y cliente verificados al 100 %.' };
    },
  },
];

export const TALLER2_STEPS: LabStep[] = [
  {
    id: 't2-s1',
    workshop: 'taller2',
    number: 1,
    title: 'Estructura de directorios en KICKS',
    targetVms: ['KICKS-SERVER01', 'KICKS-SERVER02', 'KICKS-CLI01'],
    summary: 'Crea las carpetas de proyecto, web, registros y evidencias en los tres nodos de Empresa Kicks.',
    impact: 'Separa en cada nodo las carpetas de configuración, logs de auditoría y web antes de activar servicios críticos. Merece la pena mantener este orden en redes multi-servidor para depurar incidencias sin tocar archivos del sistema.',
    conceptTerm: 'Logs de servicio',
    conceptDef: 'Registros cronológicos donde DNS e IIS anotan consultas, errores HTTP y transferencias de zona para facilitar la auditoría y el diagnóstico.',
    instructions: [
      'En KICKS-SERVER01, crea C:\\Proyecto_Red\\Config, Web, Logs y Evidencias.',
      'En KICKS-SERVER02, crea C:\\Proyecto_Red\\Config, Logs y Evidencias.',
      'En KICKS-CLI01, crea C:\\Taller_Cliente\\Evidencias.',
    ],
    commonPitfall: 'Comprueba que KICKS-SERVER02 tiene Config, Logs y Evidencias dentro de C:\\Proyecto_Red.',
    recommendedTool: 'explorer',
    completedNote:
      'Se han creado los directorios de trabajo, registros y evidencias en KICKS-SERVER01, KICKS-SERVER02 y KICKS-CLI01.',
    validate: (vms) => {
      const s1 = vms['KICKS-SERVER01'];
      const s2 = vms['KICKS-SERVER02'];
      const c1 = vms['KICKS-CLI01'];
      const missing: string[] = [];
      for (const sub of ['Config', 'Web', 'Logs', 'Evidencias']) {
        if (!hasFolder(s1, `C:\\Proyecto_Red\\${sub}`)) missing.push(`KICKS-SERVER01: C:\\Proyecto_Red\\${sub}`);
      }
      for (const sub of ['Config', 'Logs', 'Evidencias']) {
        if (!hasFolder(s2, `C:\\Proyecto_Red\\${sub}`)) missing.push(`KICKS-SERVER02: C:\\Proyecto_Red\\${sub}`);
      }
      if (!hasFolder(c1, 'C:\\Taller_Cliente\\Evidencias')) missing.push('KICKS-CLI01: C:\\Taller_Cliente\\Evidencias');

      if (missing.length > 0) {
        return {
          passed: false,
          message: `Faltan ${missing.length} carpeta(s).`,
          errorTitle: 'Directorios incompletos',
          errorDetail: missing.join(' · '),
        };
      }
      return { passed: true, message: 'Estructura de directorios creada en KICKS-SERVER01, SERVER02 y CLI01.' };
    },
  },
  {
    id: 't2-s2',
    workshop: 'taller2',
    number: 2,
    title: 'IIS e Intranet Corporativa en KICKS-SERVER01',
    targetVms: ['KICKS-SERVER01'],
    summary: 'Instala el rol IIS en KICKS-SERVER01, crea la página HTML de la intranet corporativa y enlaza su Ruta física.',
    impact: 'Pone en marcha la intranet interna que visitarán los usuarios mediante www.kicks.local. Merece la pena verificar primero el HTML y la Ruta física en IIS antes de replicar DNS, evitando confundir un fallo web con un error de resolución.',
    conceptTerm: 'Intranet corporativa',
    conceptDef: 'Sitio web privado alojado en red local y accesible solo desde equipos internos mediante un dominio privado (como www.kicks.local).',
    instructions: [
      'En KICKS-SERVER01, abre el Administrador del servidor (desde Inicio → Administrador del servidor o desde Servicios) e instala el rol "Servidor web (IIS)".',
      'Crea con Bloc de notas el archivo C:\\Proyecto_Red\\Web\\index.html que incluya el texto "KICKS STORE - INTRANET CORPORATIVA" (seleccionando "Todos los archivos (*.*)").',
      'En Servicios o Administrador del servidor → Administrador de IIS (inetmgr.exe) → Default Web Site → Configuración avanzada, establece Ruta física = C:\\Proyecto_Red\\Web.',
    ],
    commonPitfall: 'Asegúrate de que el texto "KICKS STORE - INTRANET CORPORATIVA" aparezca en el HTML y no guardes con extensión .txt.',
    recommendedTool: 'server-manager',
    completedNote:
      'Se ha desplegado el rol IIS en KICKS-SERVER01 junto con la intranet KICKS STORE en C:\\Proyecto_Red\\Web.',
    validate: (vms) => {
      const s1 = vms['KICKS-SERVER01'];
      if (!s1.rolesInstalled.iis) {
        return {
          passed: false,
          message: 'Falta instalar el rol Servidor web (IIS) en KICKS-SERVER01.',
          errorTitle: 'Rol IIS no instalado',
        };
      }
      const html = getFile(s1, 'C:\\Proyecto_Red\\Web\\index.html');
      if (!html || !/KICKS STORE/i.test(html.content || '')) {
        return {
          passed: false,
          message: 'Falta C:\\Proyecto_Red\\Web\\index.html con el título "KICKS STORE - INTRANET CORPORATIVA".',
          errorTitle: 'Intranet HTML incompleta',
          hint: 'Abre Bloc de notas en KICKS-SERVER01 y guarda C:\\Proyecto_Red\\Web\\index.html con el título de KICKS STORE.',
        };
      }
      if (s1.iis.physicalPath.trim().toLowerCase() !== 'c:\\proyecto_red\\web') {
        return {
          passed: false,
          message: 'La Ruta física de Default Web Site debe apuntar a C:\\Proyecto_Red\\Web.',
          errorTitle: 'Ruta física IIS incorrecta',
        };
      }
      return { passed: true, message: 'Rol IIS e Intranet Kicks desplegados en KICKS-SERVER01.' };
    },
  },
  {
    id: 't2-s3',
    workshop: 'taller2',
    number: 3,
    title: 'Autorizar Transferencia de Zona en KICKS-SERVER01',
    targetVms: ['KICKS-SERVER01'],
    summary: 'Autoriza en la zona kicks.local que únicamente KICKS-SERVER02 (192.168.10.11) pueda replicar la zona DNS.',
    impact: 'Permite replicar la base de datos DNS hacia el secundario sin exponerla al resto de la red. Merece totalmente la pena restringirla solo a la IP autorizada (192.168.10.11): dejarla abierta a cualquiera filtraría toda la arquitectura interna de nombres.',
    conceptTerm: 'Transferencia de zona (AXFR)',
    conceptDef: 'Protocolo sobre TCP 53 por el que un servidor DNS secundario solicita y descarga una copia completa de la zona desde el servidor maestro.',
    instructions: [
      'En KICKS-SERVER01, abre Servicios (services.msc) → "Administrador de DNS (dnsmgmt.msc)".',
      'Haz clic derecho o pulsa Propiedades sobre la zona directa kicks.local.',
      'Ve a la pestaña "Transferencia de zonas", marca "Permitir transferencias de zona" → "Solo a los siguientes servidores" y añade 192.168.10.11.',
    ],
    commonPitfall: 'Si no autorizas la IP 192.168.10.11, el servidor secundario mostrará la pantalla roja de transferencia rechazada por el maestro.',
    recommendedTool: 'dns-manager',
    completedNote:
      'Se ha autorizado la transferencia de zona AXFR en kicks.local exclusivamente hacia la IP del servidor secundario (192.168.10.11).',
    validate: (vms) => {
      const s1 = vms['KICKS-SERVER01'];
      const z = s1.dnsZones.find((x) => x.name.toLowerCase() === 'kicks.local');
      if (!z || !z.transferAllowed || z.transferMode !== 'specific' || !z.allowedServers.includes('192.168.10.11')) {
        return {
          passed: false,
          message: 'La zona kicks.local aún no autoriza la transferencia exclusivamente a 192.168.10.11.',
          errorTitle: 'Transferencia de zona no autorizada',
          errorDetail: 'Configura Propiedades de kicks.local → Transferencia de zonas → Solo a los siguientes servidores → 192.168.10.11.',
        };
      }
      return { passed: true, message: 'Transferencia de zonas autorizada para 192.168.10.11.' };
    },
  },
  {
    id: 't2-s4',
    workshop: 'taller2',
    number: 4,
    title: 'Rol DNS y Zona Secundaria en KICKS-SERVER02',
    targetVms: ['KICKS-SERVER02'],
    summary: 'Instala el rol DNS en el servidor esclavo, crea la zona secundaria kicks.local y transfiere la réplica desde el maestro.',
    impact: 'Elimina el punto único de fallo creando una réplica sincronizada en otro servidor físico. Merece la pena desplegarlo en cualquier empresa: si el servidor primario se reinicia por actualizaciones o avería, la red sigue resolviendo nombres.',
    conceptTerm: 'Zona secundaria (Solo lectura)',
    conceptDef: 'Copia replicada desde un maestro y almacenada en archivo .dns; sus registros no se editan localmente, solo se actualizan desde el servidor primario.',
    instructions: [
      'En KICKS-SERVER02, instala el rol Servidor DNS desde Servicios → "Administrador del Servidor".',
      'Abre Servicios → "Administrador de DNS (dnsmgmt.msc)" y crea una "Zona secundaria" en Zonas de búsqueda directa llamada kicks.local, indicando como servidor maestro 192.168.10.10.',
      'Pulsa "Transferir desde maestro" sobre kicks.local y comprueba en Explorador de archivos que se ha generado el archivo de solo lectura C:\\Windows\\System32\\dns\\kicks.local.dns.',
    ],
    commonPitfall: 'Si el maestro no tenía autorizada la IP 192.168.10.11, aquí aparecerá el error rojo de Windows DNS "Transferencia de zona rechazada por el servidor maestro".',
    recommendedTool: 'dns-manager',
    completedNote:
      'Se ha instalado el rol DNS en KICKS-SERVER02 y replicado la zona secundaria kicks.local en el archivo de solo lectura kicks.local.dns.',
    validate: (vms) => {
      const s2 = vms['KICKS-SERVER02'];
      if (!s2.rolesInstalled.dns) {
        return {
          passed: false,
          message: 'Falta instalar el rol Servidor DNS en KICKS-SERVER02.',
          errorTitle: 'Rol DNS ausente en SERVER02',
        };
      }
      const sec = s2.dnsZones.find((z) => z.name.toLowerCase() === 'kicks.local' && z.zoneType === 'secondary');
      if (!sec) {
        return {
          passed: false,
          message: 'Falta crear la zona secundaria kicks.local en KICKS-SERVER02.',
          errorTitle: 'Zona secundaria ausente',
        };
      }
      if (sec.loadError) {
        return {
          passed: false,
          message: 'La zona secundaria presenta un error de carga.',
          errorTitle: 'Zona no cargada por el servidor DNS',
          errorDetail: sec.loadError,
          hint: 'Autoriza 192.168.10.11 en KICKS-SERVER01 y luego pulsa "Transferir desde maestro" en KICKS-SERVER02.',
        };
      }
      const dnsFile = getFile(s2, 'C:\\Windows\\System32\\dns\\kicks.local.dns');
      if (!dnsFile) {
        return {
          passed: false,
          message: 'Aún no se ha transferido la réplica de zona.',
          errorTitle: 'Archivo kicks.local.dns no generado',
          hint: 'Selecciona la zona kicks.local en KICKS-SERVER02 y pulsa "Transferir desde maestro".',
        };
      }
      return { passed: true, message: 'Zona secundaria kicks.local sincronizada y archivo kicks.local.dns verificado.' };
    },
  },
  {
    id: 't2-s5',
    workshop: 'taller2',
    number: 5,
    title: 'Configuración DNS Redundante en KICKS-CLI01',
    targetVms: ['KICKS-CLI01'],
    summary: 'Añade KICKS-SERVER02 (192.168.10.11) como servidor DNS Alternativo en la tarjeta de red del cliente.',
    impact: 'Hace efectiva la redundancia en el cliente: tener dos servidores DNS no sirve de nada si los equipos solo conocen la IP del primero. Merece siempre la pena configurar DNS Preferido y Alternativo (estático o vía DHCP) en todos los puestos.',
    conceptTerm: 'DNS Preferido vs. Alternativo',
    conceptDef: 'El servidor Preferido atiende todas las consultas normales; el Alternativo solo recibe peticiones si el primero agota el tiempo de espera o está caído.',
    instructions: [
      'En KICKS-CLI01, abre Conexiones de red (ncpa.cpl) → Ethernet0 → Propiedades → TCP/IPv4.',
      'Verifica que el Servidor DNS preferido es 192.168.10.10 y configura el Servidor DNS alternativo con 192.168.10.11.',
    ],
    commonPitfall: 'Sin DNS Alternativo, el cliente perderá conectividad de nombres en cuanto caiga SERVER01.',
    recommendedTool: 'network-settings',
    completedNote:
      'Se ha configurado DNS redundante en KICKS-CLI01 (preferido 192.168.10.10 y alternativo 192.168.10.11) para mantener la resolución ante caídas.',
    validate: (vms) => {
      const net = vms['KICKS-CLI01'].network;
      if (net.dnsPreferred !== '192.168.10.10' || net.dnsAlternate !== '192.168.10.11') {
        return {
          passed: false,
          message: 'El cliente debe tener DNS Preferido 192.168.10.10 y DNS Alternativo 192.168.10.11.',
          errorTitle: 'DNS redundante no configurado',
        };
      }
      return { passed: true, message: 'DNS Preferido y Alternativo configurados en KICKS-CLI01.' };
    },
  },
  {
    id: 't2-s6',
    workshop: 'taller2',
    number: 6,
    title: 'Simulación de caída y tolerancia a fallos',
    targetVms: ['KICKS-SERVER01', 'KICKS-CLI01'],
    summary: 'Detén el DNS primario para comprobar la conmutación automática al secundario desde el cliente y restáuralo después.',
    impact: 'Comprueba en condiciones reales que una caída del primario apenas provoca un breve timeout antes de que el secundario mantenga la intranet operativa. Merece la pena ensayar siempre estos cortes en laboratorio: una redundancia sin probar suele fallar en una avería real.',
    conceptTerm: 'Tolerancia a fallos (Failover)',
    conceptDef: 'Capacidad de un servicio de red para seguir operativo automáticamente mediante un nodo de respaldo cuando cae el servidor principal.',
    instructions: [
      'En KICKS-SERVER01, abre Servicios (services.msc), busca "Servidor DNS" y pulsa "Detener".',
      'En KICKS-CLI01, ejecuta en cmd.exe: ipconfig /flushdns y nslookup www.kicks.local. Observa el timeout en 192.168.10.10 y la respuesta automática desde 192.168.10.11.',
      'Abre http://www.kicks.local en Microsoft Edge desde KICKS-CLI01 para comprobar que la intranet sigue accesible.',
      'Finalmente, vuelve a KICKS-SERVER01 → services.msc e "Iniciar" de nuevo el servicio Servidor DNS.',
    ],
    commonPitfall: 'No olvides volver a iniciar el servicio Servidor DNS en KICKS-SERVER01 al terminar la prueba de caída.',
    recommendedTool: 'services',
    completedNote:
      'Se ha simulado la caída del DNS maestro, verificado la conmutación automática hacia 192.168.10.11 y restaurado el servicio principal.',
    validate: (vms, log) => {
      const s1 = vms['KICKS-SERVER01'];
      const c1 = vms['KICKS-CLI01'];
      const dnsSvc = s1.services.find((s) => s.name === 'DNS');
      if (!s1.dnsStoppedOnce) {
        return {
          passed: false,
          message: 'Aún no has detenido el servicio "Servidor DNS" en KICKS-SERVER01 para simular la caída.',
          errorTitle: 'Prueba de caída pendiente',
        };
      }
      if (!log.failoverObservedInCli) {
        return {
          passed: false,
          message: 'Ejecuta nslookup www.kicks.local en KICKS-CLI01 mientras SERVER01 está caído para comprobar la conmutación.',
          errorTitle: 'Conmutación por error no probada',
        };
      }
      const loadedWeb = log.edgeLoadedUrls.some((u) => /www\.kicks\.local/i.test(u));
      if (!loadedWeb) {
        return {
          passed: false,
          message: 'Abre http://www.kicks.local en Microsoft Edge desde KICKS-CLI01.',
          errorTitle: 'Verificación web pendiente',
        };
      }
      if (!dnsSvc || dnsSvc.status !== 'En ejecución') {
        return {
          passed: false,
          message: 'Vuelve a iniciar el servicio "Servidor DNS" en KICKS-SERVER01.',
          errorTitle: 'Servicio DNS primario aún detenido',
          hint: 'En KICKS-SERVER01 → services.msc → Servidor DNS → Iniciar.',
        };
      }
      return { passed: true, message: 'Tolerancia a fallos validada y servicio primario restaurado.' };
    },
  },
  {
    id: 't2-s7',
    workshop: 'taller2',
    number: 7,
    title: 'Reto de ampliación: CNAME tienda y serie SOA',
    targetVms: ['KICKS-SERVER01', 'KICKS-SERVER02', 'KICKS-CLI01'],
    summary: 'Crea un nuevo alias tienda en el primario, fuerza la transferencia en el secundario y verifica desde el cliente.',
    impact: 'Muestra el mantenimiento continuo: basta editar registros en el maestro para que suba el número de serie SOA y el secundario sincronice el cambio. Merece la pena centralizar modificaciones solo en el primario para evitar datos contradictorios entre servidores.',
    conceptTerm: 'Registro SOA y número de serie',
    conceptDef: 'Start of Authority; guarda los parámetros de control de la zona, incluido un número de serie que aumenta con cada cambio para avisar al secundario de que debe replicar.',
    instructions: [
      'En KICKS-SERVER01 (dnsmgmt.msc), añade en kicks.local un Alias (CNAME) llamado tienda que apunte a intranet.kicks.local. (incrementará el número de serie SOA).',
      'En KICKS-SERVER02 (dnsmgmt.msc), selecciona la zona secundaria kicks.local y pulsa "Transferir desde maestro" para sincronizar el nuevo registro.',
      'En KICKS-CLI01 (cmd.exe), ejecuta: nslookup tienda.kicks.local 192.168.10.11 para confirmar que el secundario ya resuelve tienda.',
    ],
    commonPitfall: 'Si no actualizas la zona en KICKS-SERVER02, el servidor secundario seguirá teniendo la versión SOA anterior sin el registro tienda.',
    recommendedTool: 'dns-manager',
    completedNote:
      'Se ha añadido el alias CNAME tienda en el maestro (incrementando el número de serie SOA), transferido al secundario y comprobado en KICKS-CLI01.',
    validate: (vms) => {
      const s1 = vms['KICKS-SERVER01'];
      const s2 = vms['KICKS-SERVER02'];
      const c1 = vms['KICKS-CLI01'];
      const z1 = s1.dnsZones.find((z) => z.name.toLowerCase() === 'kicks.local');
      const z2 = s2.dnsZones.find((z) => z.name.toLowerCase() === 'kicks.local');

      const hasCname1 = z1?.records.some(
        (r) => r.type === 'CNAME' && r.name.toLowerCase() === 'tienda' && r.data.toLowerCase().startsWith('intranet.kicks.local')
      );
      if (!hasCname1) {
        return {
          passed: false,
          message: 'Crea el CNAME tienda → intranet.kicks.local. en KICKS-SERVER01.',
          errorTitle: 'Registro tienda ausente en SERVER01',
        };
      }
      const hasCname2 = z2?.records.some(
        (r) => r.type === 'CNAME' && r.name.toLowerCase() === 'tienda'
      );
      if (!hasCname2) {
        return {
          passed: false,
          message: 'Sincroniza la zona secundaria en KICKS-SERVER02 pulsando "Transferir desde maestro".',
          errorTitle: 'Zona secundaria desactualizada',
        };
      }
      const verifiedCli = c1.commandHistory.some((cmd) =>
        /nslookup\s+tienda\.kicks\.local\s+192\.168\.10\.11/i.test(cmd)
      );
      if (!verifiedCli) {
        return {
          passed: false,
          message: 'Ejecuta nslookup tienda.kicks.local 192.168.10.11 en KICKS-CLI01.',
          errorTitle: 'Verificación final pendiente',
        };
      }
      return { passed: true, message: 'Reto de ampliación superado. ¡Laboratorio completado!' };
    },
  },
];
