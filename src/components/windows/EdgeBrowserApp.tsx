import React, { useState } from 'react';
import { AlertTriangle, Globe, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { ActiveWorkshop, VirtualMachine } from '../../types/lab';
import { HttpFetchResult, resolveHttpRequest } from '../../utils/networkEngine';

interface EdgeBrowserAppProps {
  vm: VirtualMachine;
  allVms: Record<string, VirtualMachine>;
  workshop: ActiveWorkshop;
  onSuccessLoadUrl: (url: string) => void;
}

function renderSafeHtmlPreview(rawHtml: string): React.ReactNode {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const titleText = doc.querySelector('title')?.textContent?.trim();

  const convertNode = (node: ChildNode, key: number): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    const children = Array.from(el.childNodes).map((c, idx) => convertNode(c, idx));

    switch (tag) {
      case 'h1':
        return (
          <h1 key={key} className="text-2xl font-bold text-[#005A9E] mb-3">
            {children}
          </h1>
        );
      case 'h2':
        return (
          <h2 key={key} className="text-xl font-semibold text-slate-900 mb-2">
            {children}
          </h2>
        );
      case 'h3':
        return (
          <h3 key={key} className="text-base font-semibold text-slate-800 mb-2">
            {children}
          </h3>
        );
      case 'p':
        return (
          <p key={key} className="text-sm text-slate-700 mb-2 leading-relaxed">
            {children}
          </p>
        );
      case 'ul':
        return (
          <ul key={key} className="list-disc pl-5 mb-3 text-sm text-slate-700 space-y-1">
            {children}
          </ul>
        );
      case 'li':
        return <li key={key}>{children}</li>;
      case 'strong':
      case 'b':
        return (
          <strong key={key} className="font-semibold text-slate-900">
            {children}
          </strong>
        );
      case 'em':
        return <em key={key}>{children}</em>;
      case 'br':
        return <br key={key} />;
      case 'header':
      case 'main':
      case 'footer':
      case 'section':
      case 'div':
        return (
          <div key={key} className="mb-2">
            {children}
          </div>
        );
      default:
        return <span key={key}>{children}</span>;
    }
  };

  const bodyNodes = Array.from(doc.body.childNodes).map((c, idx) => convertNode(c, idx));
  const hasVisible = doc.body.textContent?.trim();

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {titleText && (
        <div className="text-xs text-slate-500 pb-3 mb-4 border-b border-slate-200">
          Título del documento: <span className="font-semibold text-slate-700">{titleText}</span>
        </div>
      )}
      {hasVisible ? bodyNodes : <pre className="text-sm text-slate-700 whitespace-pre-wrap">{rawHtml}</pre>}
    </div>
  );
}

export const EdgeBrowserApp: React.FC<EdgeBrowserAppProps> = ({
  vm,
  allVms,
  workshop,
  onSuccessLoadUrl,
}) => {
  const defaultUrl = workshop === 'taller1' ? 'http://www.pixel.local' : 'http://www.kicks.local';
  const [urlInput, setUrlInput] = useState(defaultUrl);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [result, setResult] = useState<HttpFetchResult | null>(null);

  const navigate = (targetUrl: string) => {
    const clean = targetUrl.trim();
    if (!clean) return;
    const normalized = /^https?:\/\//i.test(clean) ? clean : `http://${clean}`;
    setUrlInput(normalized);
    setCurrentUrl(normalized);
    const res = resolveHttpRequest(vm, allVms, normalized);
    setResult(res);
    if (res.status === 'ok') {
      onSuccessLoadUrl(normalized);
    }
  };

  const bookmarks =
    workshop === 'taller1'
      ? ['http://www.pixel.local', 'http://prueba.pixel.local', 'http://192.168.10.10']
      : ['http://www.kicks.local', 'http://tienda.kicks.local', 'http://192.168.10.10'];

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs">
      {/* Address Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate(urlInput);
        }}
        className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 py-2 bg-[#F3F4F6] border-b border-slate-200"
      >
        <button
          type="button"
          onClick={() => currentUrl && navigate(currentUrl)}
          className="p-1.5 rounded hover:bg-slate-200 text-slate-600 shrink-0"
          title="Actualizar"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
        <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-300 focus-within:border-[#005A9E] focus-within:ring-2 focus-within:ring-[#005A9E]/20">
          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Escribe una URL (ej. http://www.pixel.local)"
            className="flex-1 min-w-0 text-xs bg-transparent focus:outline-none font-mono"
          />
        </div>
        <button
          type="submit"
          className="px-3.5 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578] shrink-0"
        >
          Ir
        </button>
      </form>

      {/* Bookmarks Bar */}
      <div className="px-3 py-1 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-500">Favoritos:</span>
        {bookmarks.map((bm) => (
          <button
            key={bm}
            type="button"
            onClick={() => navigate(bm)}
            className="px-2 py-0.5 rounded hover:bg-slate-200 text-[#005A9E] font-mono break-all"
          >
            {bm.replace('http://', '')}
          </button>
        ))}
      </div>

      {/* Resolution Diagnostic Strip */}
      {result && (
        <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[11px] text-slate-700 flex flex-wrap items-center gap-3">
          <span>
            Equipo origen: <strong>{vm.hostname}</strong>
          </span>
          {result.resolvedIp && (
            <span className="font-mono tabular-nums">
              IP resuelta: <strong>{result.resolvedIp}</strong>
            </span>
          )}
          {result.resolvedVia && (
            <span>
              Resuelto mediante:{' '}
              <strong>
                {result.resolvedVia === 'hosts'
                  ? 'Archivo HOSTS local'
                  : result.resolvedVia === 'dns-secondary'
                  ? 'DNS Secundario (Conmutación por error tras caída del primario)'
                  : result.resolvedVia === 'dns-primary'
                  ? 'DNS Primario'
                  : result.resolvedVia === 'localhost'
                  ? 'Loopback local'
                  : 'IP directa'}
              </strong>
            </span>
          )}
        </div>
      )}

      {/* Viewport */}
      <div className="flex-1 overflow-y-auto bg-white">
        {!result ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-500">
            <Globe className="w-10 h-10 text-slate-300 mb-3" />
            <div className="text-sm font-semibold text-slate-800 mb-1">
              Microsoft Edge · Navegador del Laboratorio
            </div>
            <p className="max-w-md mb-4">
              Introduce una dirección web en la barra superior o pulsa en uno de los favoritos para comprobar la resolución DNS y el servidor web IIS.
            </p>
            <button
              type="button"
              onClick={() => navigate(defaultUrl)}
              className="px-4 py-2 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
            >
              Cargar {defaultUrl}
            </button>
          </div>
        ) : result.status === 'dns_error' ? (
          <div className="p-5 sm:p-8 max-w-lg mx-auto mt-4 space-y-3">
            <AlertTriangle className="w-10 h-10 text-amber-600" />
            <h3 className="text-lg font-semibold text-slate-900">
              Vaya... no se puede acceder a esta página
            </h3>
            <p className="text-slate-600 break-words">
              No se encontró la dirección IP del servidor de <strong className="font-mono">{currentUrl}</strong>.
            </p>
            <div className="p-3 bg-slate-100 rounded font-mono text-[11px] text-slate-700">
              ERR_NAME_NOT_RESOLVED
            </div>
            <p className="text-[11px] text-slate-500">
              Revisa que el DNS preferido/alternativo está bien configurado en <code>ncpa.cpl</code>, que el servicio DNS está iniciado y que existen los registros en <code>dnsmgmt.msc</code> o <code>hosts</code>.
            </p>
            <details className="bg-[#F4F6F9] border border-slate-200 rounded px-3 py-2 text-[11px] text-slate-700">
              <summary className="cursor-pointer font-semibold text-[#005A9E] select-none">
                ¿Por qué ocurre este fallo en la práctica real?
              </summary>
              <p className="mt-1.5 leading-relaxed">
                {workshop === 'taller2' && !vm.network.dnsAlternate
                  ? 'El cliente tiene vacío el campo "Servidor DNS alternativo" en ncpa.cpl. Si el servidor DNS primario (192.168.10.10) cae o se detiene, Windows no tiene a qué segundo servidor acudir y devuelve ERR_NAME_NOT_RESOLVED en lugar de conmutar al secundario (192.168.10.11).'
                  : 'El navegador no pudo traducir el nombre de dominio a una dirección IP porque ni el archivo hosts local ni los servidores DNS configurados en ncpa.cpl tienen un registro válido o el servicio Servidor DNS está detenido.'}
              </p>
            </details>
          </div>
        ) : result.status === 'conn_refused' ? (
          <div className="p-5 sm:p-8 max-w-lg mx-auto mt-4 space-y-3">
            <ShieldAlert className="w-10 h-10 text-red-600" />
            <h3 className="text-lg font-semibold text-slate-900 break-words">
              {currentUrl} rechazó la conexión
            </h3>
            <div className="p-3 bg-red-50 border border-red-200 rounded font-mono text-[11px] text-red-800">
              ERR_CONNECTION_REFUSED (Puerto 80 cerrado en {result.resolvedIp})
            </div>
            <p className="text-[11px] text-slate-600">
              El DNS resolvió correctamente hacia <strong>{result.resolvedIp}</strong>, pero el rol Servidor web (IIS) no está instalado o el sitio Default Web Site está detenido.
            </p>
          </div>
        ) : result.status === 'iis_default' ? (
          /* Classic Blue IIS Default Welcome Page */
          <div className="h-full bg-[#005A9E] text-white flex flex-col items-center justify-center p-6 sm:p-8 text-center">
            <div className="max-w-lg bg-[#004578] border border-white/20 p-6 rounded shadow-lg">
              <div className="text-2xl font-light tracking-wide mb-2">IIS Windows Server</div>
              <div className="text-sm text-sky-100 mb-4">
                Internet Information Services (Página por defecto)
              </div>
              <div className="p-3 bg-white/10 rounded text-xs text-left font-mono text-amber-200 break-words">
                Aviso de diagnóstico: El sitio sigue apuntando a Ruta física = {result.physicalPath}. Cambia la Ruta física de Default Web Site a C:\Proyecto_Red\Web en inetmgr.exe.
              </div>
            </div>
          </div>
        ) : result.status === 'http_403_14' ? (
          /* Real HTTP 403.14 Forbidden Error */
          <div className="p-4 sm:p-6 max-w-2xl mx-auto">
            <div className="bg-[#5C5C5C] text-white px-4 py-2 text-sm font-semibold">
              Error de servidor en la aplicación &quot;DEFAULT WEB SITE&quot;
            </div>
            <div className="border border-slate-300 p-4 sm:p-5 space-y-3 bg-[#FAFAFA]">
              <h3 className="text-base font-bold text-[#CC0000]">
                Error HTTP 403.14 - Forbidden
              </h3>
              <p className="text-slate-800 font-medium">
                El servidor web está configurado para no mostrar una lista del contenido de este directorio.
              </p>
              <div className="p-3 bg-white border border-slate-200 text-[11px] space-y-1 break-words">
                <div>
                  <strong>Ruta física consultada:</strong>{' '}
                  <span className="font-mono">{result.physicalPath}</span>
                </div>
                <div>
                  <strong>Causas más probables:</strong> No se encontró <code>index.html</code> en esa carpeta (¿lo guardaste por error como <code>index.html.txt</code> desde Bloc de notas?).
                </div>
              </div>
              <details className="bg-white border border-slate-300 rounded px-3 py-2 text-[11px] text-slate-700">
                <summary className="cursor-pointer font-semibold text-[#005A9E] select-none">
                  ¿Por qué ocurre este fallo en la práctica real?
                </summary>
                <p className="mt-1.5 leading-relaxed">
                  IIS busca automáticamente un documento predeterminado (como <code>index.html</code>) dentro de la Ruta física configurada. Si guardaste el archivo desde el Bloc de notas sin cambiar el tipo a <em>&quot;Todos los archivos (*.*)&quot;</em>, Windows creó <code>index.html.txt</code>. Como IIS tiene deshabilitado el examen de directorios por seguridad, devuelve <strong>HTTP 403.14 - Forbidden</strong>. Renombra el archivo a <code>index.html</code> en el Explorador o guárdalo de nuevo con el filtro <code>*.*</code>.
                </p>
              </details>
            </div>
          </div>
        ) : (
          /* Student Portal Rendered! */
          <div className="min-h-full bg-white">
            <div className="px-6 py-3 bg-[#F0F7FF] border-b border-[#CCE8FF] flex items-center justify-between text-[11px] text-[#005A9E]">
              <span className="font-semibold">
                Conexión HTTP 200 OK · Servido por {result.serverHostname} ({result.physicalPath}\index.html)
              </span>
              {result.failoverUsed && (
                <span className="font-semibold text-emerald-700">
                  Alta disponibilidad: resuelto vía DNS Secundario
                </span>
              )}
            </div>
            {renderSafeHtmlPreview(result.htmlContent || '')}
          </div>
        )}
      </div>
    </div>
  );
};
