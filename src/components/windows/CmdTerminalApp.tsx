import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'lucide-react';
import { ActiveWorkshop, FileEntry, VirtualMachine } from '../../types/lab';
import {
  createFolder,
  findVmByIp,
  getFile,
  isDnsServiceListening,
  isIisServiceListening,
  listChildren,
  normalizeWinPath,
  parseHostsFile,
  performNslookup,
} from '../../utils/networkEngine';

interface CmdTerminalAppProps {
  vm: VirtualMachine;
  allVms: Record<string, VirtualMachine>;
  workshop: ActiveWorkshop;
  onExecuteCommand: (command: string) => void;
  onUpdateFiles: (files: FileEntry[]) => void;
  onLogFailover: () => void;
}

export const CmdTerminalApp: React.FC<CmdTerminalAppProps> = ({
  vm,
  allVms,
  workshop,
  onExecuteCommand,
  onUpdateFiles,
  onLogFailover,
}) => {
  const [lines, setLines] = useState<string[]>([
    `Microsoft Windows [Versión 10.0.22621.3007]`,
    `(c) Microsoft Corporation. Todos los derechos reservados.`,
    `Escribe "help" para ver los comandos disponibles en este laboratorio.`,
    ``,
  ]);
  const [input, setInput] = useState('');
  const [cmdHistIdx, setCmdHistIdx] = useState<number>(-1);
  const [failoverDiagnostic, setFailoverDiagnostic] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines, failoverDiagnostic]);

  const appendOutput = (cmd: string, out: string[]) => {
    setLines((prev) => [...prev, `C:\\Users\\Administrador>${cmd}`, ...out, ``]);
  };

  const runCommand = (rawCmd: string) => {
    const normalized = rawCmd.trim().replace(/\s+/g, ' ');
    if (!normalized) {
      setLines((prev) => [...prev, `C:\\Users\\Administrador>`]);
      return;
    }

    onExecuteCommand(normalized);
    const lower = normalized.toLowerCase();

    if (lower === 'cls' || lower === 'clear') {
      setLines([]);
      setFailoverDiagnostic(null);
      return;
    }

    if (lower === 'help') {
      appendOutput(normalized, [
        'Comandos disponibles en la simulación:',
        '  ipconfig [/all | /flushdns]   Muestra configuración TCP/IPv4 o vacía la caché DNS.',
        '  nslookup <nombre|ip> [srv]    Consulta registros DNS directos e inversos.',
        '  netstat -ano [| findstr :53]  Comprueba puertos en escucha (:53 DNS, :80 IIS).',
        '  ping <nombre|ip>              Prueba conectividad ICMP y resolución de nombres.',
        '  dir [ruta]                    Lista archivos y carpetas.',
        '  mkdir <ruta>                  Crea una carpeta.',
        '  type <ruta>                   Muestra el contenido de un archivo de texto.',
        '  cls                           Limpia la pantalla.',
      ]);
      return;
    }

    if (lower === 'ipconfig') {
      appendOutput(normalized, [
        '',
        'Configuración IP de Windows',
        '',
        `Adaptador de Ethernet ${vm.network.adapterName}:`,
        '',
        `   Sufijo DNS específico para la conexión. . : ${workshop === 'taller1' ? 'pixel.local' : 'kicks.local'}`,
        `   Dirección IPv4. . . . . . . . . . . . . . : ${vm.network.ipAddress}`,
        `   Máscara de subred . . . . . . . . . . . . : ${vm.network.subnetMask}`,
        `   Puerta de enlace predeterminada . . . . . : ${vm.network.gateway || ''}`,
      ]);
      return;
    }

    if (lower === 'ipconfig /all') {
      appendOutput(normalized, [
        '',
        'Configuración IP de Windows',
        '',
        `   Nombre de host. . . . . . . . . : ${vm.hostname}`,
        `   Tipo de nodo. . . . . . . . . . : Híbrido`,
        '',
        `Adaptador de Ethernet ${vm.network.adapterName}:`,
        `   DHCP habilitado . . . . . . . . : ${vm.network.dhcpEnabled ? 'Sí' : 'No'}`,
        `   Dirección IPv4. . . . . . . . . : ${vm.network.ipAddress}`,
        `   Máscara de subred . . . . . . . : ${vm.network.subnetMask}`,
        `   Puerta de enlace predeterminada : ${vm.network.gateway || ''}`,
        `   Servidores DNS. . . . . . . . . : ${vm.network.dnsPreferred || '(ninguno)'}`,
        ...(vm.network.dnsAlternate ? [`                                     ${vm.network.dnsAlternate}`] : []),
      ]);
      return;
    }

    if (lower === 'ipconfig /flushdns') {
      appendOutput(normalized, [
        '',
        'Configuración IP de Windows',
        '',
        'Se vació correctamente la caché de resolución de DNS.',
      ]);
      return;
    }

    if (lower === 'netstat' || lower.startsWith('netstat ')) {
      const dnsUp = isDnsServiceListening(vm);
      const iisUp = isIisServiceListening(vm);
      const rows: string[] = [];
      if (dnsUp) {
        rows.push(`  TCP    ${vm.network.ipAddress}:53          0.0.0.0:0              LISTENING       1420`);
        rows.push(`  UDP    ${vm.network.ipAddress}:53          *:*                                    1420`);
      }
      if (iisUp) {
        rows.push(`  TCP    0.0.0.0:80             0.0.0.0:0              LISTENING       2188`);
      }
      rows.push(`  TCP    ${vm.network.ipAddress}:135         0.0.0.0:0              LISTENING       892`);
      rows.push(`  TCP    ${vm.network.ipAddress}:445         0.0.0.0:0              LISTENING       4`);

      let filtered = rows;
      const findMatch = normalized.match(/findstr\s+["']?([^\s"']+)["']?/i);
      if (findMatch) {
        const needle = findMatch[1].toLowerCase();
        filtered = rows.filter((r) => r.toLowerCase().includes(needle));
      }

      if (filtered.length === 0) {
        appendOutput(normalized, ['(No se encontraron conexiones o puertos coincidentes en escucha)']);
      } else {
        appendOutput(normalized, [
          '',
          'Conexiones activas',
          '',
          '  Proto  Dirección local        Dirección remota       Estado          PID',
          ...filtered,
        ]);
      }
      return;
    }

    if (lower === 'nslookup' || lower.startsWith('nslookup ')) {
      const parts = normalized.split(' ');
      const query = parts[1];
      const explicitSrv = parts[2];
      if (!query) {
        appendOutput(normalized, ['Uso: nslookup <nombre_o_ip> [servidor_dns]']);
        return;
      }
      const res = performNslookup(vm, allVms, query, explicitSrv);
      const out: string[] = [];

      if (res.timedOutServers.length > 0) {
        for (const tIp of res.timedOutServers) {
          out.push(`DNS request timed out.`);
          out.push(`    timeout was 2 seconds.`);
          if (res.success) {
            out.push(`[!] Tiempo de espera agotado en ${tIp}. Conmutando al servidor DNS alternativo...`);
          }
        }
        if (res.success && !explicitSrv) {
          onLogFailover();
        }
      }

      if (!res.success) {
        out.push(`Servidor:  ${res.serverName}`);
        out.push(`Address:  ${res.serverIp}`);
        out.push('');
        out.push(res.errorText || 'No se pudo resolver la consulta.');
        appendOutput(normalized, out);

        if (res.timedOutServers.length > 0 && !vm.network.dnsAlternate && !explicitSrv) {
          setFailoverDiagnostic(
            'El servidor DNS preferido (' +
              (vm.network.dnsPreferred || '192.168.10.10') +
              ') no responde porque su servicio está detenido. Al no haber configurado ningún "Servidor DNS alternativo" en ncpa.cpl (como 192.168.10.11), Windows agota el tiempo de espera y no puede conmutar al servidor DNS secundario.'
          );
        } else {
          setFailoverDiagnostic(null);
        }
        return;
      }

      setFailoverDiagnostic(null);
      out.push(`Servidor:  ${res.serverName}.${workshop === 'taller1' ? 'pixel.local' : 'kicks.local'}`);
      out.push(`Address:  ${res.serverIp}`);
      out.push('');
      if (!res.authoritative) {
        out.push('Respuesta no autoritativa:');
      }
      if (res.ptrName) {
        out.push(`Nombre:    ${res.ptrName}`);
        out.push(`Address:  ${res.ipAddress}`);
      } else if (res.aliases && res.aliases.length > 0) {
        out.push(`Nombre:    ${res.answerName}`);
        out.push(`Address:  ${res.ipAddress}`);
        out.push(`Aliases:  ${res.aliases.join(', ')}`);
      } else {
        out.push(`Nombre:    ${res.answerName}`);
        out.push(`Address:  ${res.ipAddress}`);
      }
      appendOutput(normalized, out);
      return;
    }

    if (lower.startsWith('ping ')) {
      const target = normalized.slice(5).trim();
      let targetIp = target;
      if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(target)) {
        const hostsMap = parseHostsFile(vm);
        if (hostsMap[target.toLowerCase()]) {
          targetIp = hostsMap[target.toLowerCase()];
        } else {
          const dns = performNslookup(vm, allVms, target);
          if (!dns.success || !dns.ipAddress) {
            appendOutput(normalized, [
              `La solicitud de ping no pudo encontrar el host ${target}. Compruebe el nombre y vuelva a intentarlo.`,
            ]);
            return;
          }
          targetIp = dns.ipAddress;
        }
      }

      const destVm = findVmByIp(allVms, targetIp, vm);
      if (!destVm || vm.network.dhcpEnabled) {
        appendOutput(normalized, [
          `Haciendo ping a ${target} [${targetIp}] con 32 bytes de datos:`,
          `Tiempo de espera agotado para esta solicitud.`,
          `Tiempo de espera agotado para esta solicitud.`,
          `Estadísticas de ping para ${targetIp}: Enviados = 2, Recibidos = 0, Perdidos = 2 (100% perdidos)`,
        ]);
        return;
      }

      appendOutput(normalized, [
        `Haciendo ping a ${target} [${targetIp}] con 32 bytes de datos:`,
        `Respuesta desde ${targetIp}: bytes=32 tiempo<1m TTL=128`,
        `Respuesta desde ${targetIp}: bytes=32 tiempo<1m TTL=128`,
        `Respuesta desde ${targetIp}: bytes=32 tiempo<1m TTL=128`,
        `Respuesta desde ${targetIp}: bytes=32 tiempo<1m TTL=128`,
        ``,
        `Estadísticas de ping para ${targetIp}: Enviados = 4, Recibidos = 4, Perdidos = 0 (0% perdidos)`,
      ]);
      return;
    }

    if (lower.startsWith('mkdir ') || lower.startsWith('md ')) {
      const rawPath = normalized.replace(/^(mkdir|md)\s+/i, '').trim();
      const fullPath = rawPath.includes(':') ? normalizeWinPath(rawPath) : `C:\\${normalizeWinPath(rawPath)}`;
      const parts = fullPath.split('\\');
      let nextFiles = vm.files;
      let acc = parts[0];
      for (let i = 1; i < parts.length; i++) {
        acc = `${acc}\\${parts[i]}`;
        nextFiles = createFolder(nextFiles, acc);
      }
      onUpdateFiles(nextFiles);
      appendOutput(normalized, [`Directorio creado: ${fullPath}`]);
      return;
    }

    if (lower === 'dir' || lower.startsWith('dir ')) {
      const rawPath = lower === 'dir' ? 'C:' : normalized.slice(4).trim();
      const targetPath = normalizeWinPath(rawPath);
      const children = listChildren(vm, targetPath);
      if (children.length === 0) {
        appendOutput(normalized, [` El volumen de la unidad C no tiene etiqueta.`, ` Directorio de ${targetPath}`, ` No se encuentra el archivo o la carpeta está vacía.`]);
      } else {
        appendOutput(normalized, [
          ` Directorio de ${targetPath}`,
          '',
          ...children.map(
            (c) =>
              `${c.modifiedAt}    ${c.type === 'folder' ? '<DIR>          ' : '         1.024 '}${c.name}`
          ),
        ]);
      }
      return;
    }

    if (lower.startsWith('type ')) {
      const targetPath = normalizeWinPath(normalized.slice(5).trim());
      const f = getFile(vm, targetPath);
      if (!f) {
        appendOutput(normalized, [`El sistema no puede encontrar el archivo especificado: ${targetPath}`]);
      } else {
        appendOutput(normalized, (f.content || '').split(/\r?\n/));
      }
      return;
    }

    appendOutput(normalized, [
      `"${normalized}" no se reconoce como un comando interno o externo, programa o archivo por lotes ejecutable.`,
    ]);
  };

  const quickCommands =
    workshop === 'taller1'
      ? [
          'ipconfig /flushdns',
          'nslookup www.pixel.local',
          'nslookup 192.168.10.10',
          'netstat -ano | findstr :53',
          'netstat -ano | findstr :80',
        ]
      : [
          'ipconfig /flushdns',
          'nslookup www.kicks.local',
          'nslookup tienda.kicks.local 192.168.10.11',
          'netstat -ano | findstr :53',
        ];

  return (
    <div
      className="flex flex-col h-full w-full min-w-0 overflow-x-hidden bg-[#0C0C0C] text-[#CCCCCC] font-mono text-xs"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Classic Windows cmd.exe Console Header */}
      <div className="px-3 py-1 bg-[#161616] border-b border-[#2D2D2D] flex items-center justify-between font-sans text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5 truncate">
          <Terminal className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span className="truncate font-mono">C:\Windows\System32\cmd.exe</span>
        </span>
        <span className="hidden sm:inline text-slate-400 shrink-0">{vm.hostname}</span>
      </div>

      {/* Quick Command Bar */}
      <div className="px-2.5 py-1.5 bg-[#1F1F1F] border-b border-[#333333] flex flex-wrap items-center gap-1.5 font-sans">
        <span className="text-[11px] text-slate-400 mr-1 flex items-center gap-1">
          Accesos rápidos:
        </span>
        {quickCommands.map((qc) => (
          <button
            key={qc}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              runCommand(qc);
            }}
            className="px-2 py-0.5 rounded bg-[#2D2D2D] hover:bg-[#3C3C3C] text-[11px] text-slate-200 font-mono border border-[#444444] break-all text-left"
          >
            {qc}
          </button>
        ))}
      </div>

      {/* Console Buffer */}
      <div className="flex-1 p-2.5 sm:p-3 overflow-y-auto overflow-x-hidden whitespace-pre-wrap leading-relaxed select-text min-w-0">
        {lines.map((line, i) => (
          <div
            key={i}
            className={`break-words [overflow-wrap:anywhere] ${
              line.includes('[!]') ? 'text-amber-400' : ''
            }`}
          >
            {line}
          </div>
        ))}

        {failoverDiagnostic && (
          <details className="my-2 bg-[#1A1A1A] border border-amber-500/50 rounded px-3 py-2 font-sans text-[11px] text-slate-200">
            <summary className="cursor-pointer font-semibold text-amber-300 select-none">
              ¿Por qué ocurre este fallo en la práctica real?
            </summary>
            <p className="mt-1.5 leading-relaxed text-slate-300">{failoverDiagnostic}</p>
          </details>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
            setInput('');
            setCmdHistIdx(-1);
          }}
          className="flex flex-wrap sm:flex-nowrap items-center gap-1 mt-1 min-w-0 w-full"
        >
          <span className="shrink-0 text-[#CCCCCC]">C:\Users\Administrador&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' && vm.commandHistory.length > 0) {
                e.preventDefault();
                const nextIdx =
                  cmdHistIdx === -1
                    ? vm.commandHistory.length - 1
                    : Math.max(0, cmdHistIdx - 1);
                setCmdHistIdx(nextIdx);
                setInput(vm.commandHistory[nextIdx] || '');
              } else if (e.key === 'ArrowDown' && cmdHistIdx !== -1) {
                e.preventDefault();
                if (cmdHistIdx >= vm.commandHistory.length - 1) {
                  setCmdHistIdx(-1);
                  setInput('');
                } else {
                  const nextIdx = cmdHistIdx + 1;
                  setCmdHistIdx(nextIdx);
                  setInput(vm.commandHistory[nextIdx] || '');
                }
              }
            }}
            autoFocus
            spellCheck={false}
            className="flex-1 min-w-[140px] w-full bg-transparent text-[#FFFFFF] focus:outline-none focus:bg-white/5 rounded px-1 font-mono"
          />
        </form>
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
