import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Folder, ShieldAlert, X } from 'lucide-react';
import { ActiveWorkshop, FileEntry, VirtualMachine } from '../../types/lab';
import { getFile, listChildren, normalizeWinPath, upsertFile } from '../../utils/networkEngine';

interface NotepadAppProps {
  vm: VirtualMachine;
  isAdmin: boolean;
  workshop: ActiveWorkshop;
  initialFilePath?: string;
  onUpdateFiles: (files: FileEntry[]) => void;
  onLogEvent: (event: {
    type: 'hosts_admin_saved' | 'hosts_perm_error' | 'iis_txt_mistake';
    detail?: string;
  }) => void;
}

export const NotepadApp: React.FC<NotepadAppProps> = ({
  vm,
  isAdmin,
  workshop,
  initialFilePath,
  onUpdateFiles,
  onLogEvent,
}) => {
  const [currentPath, setCurrentPath] = useState<string | null>(initialFilePath || null);
  const [content, setContent] = useState<string>('');
  const [openMenu, setOpenMenu] = useState<'archivo' | 'edicion' | null>(null);

  // Open / Save As modal state
  const [dialogMode, setDialogMode] = useState<'open' | 'save' | null>(null);
  const [dialogFolder, setDialogFolder] = useState<string>('C:\\Proyecto_Red\\Web');
  const [dialogFilename, setDialogFilename] = useState<string>('index.html');
  const [fileFilter, setFileFilter] = useState<'txt' | 'all'>('txt');

  // Native Windows Error / Info Modal
  const [winError, setWinError] = useState<{
    title: string;
    message: string;
    pedagogicalReason?: string;
  } | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    text: string;
    isWarning?: boolean;
    pedagogicalReason?: string;
  } | null>(null);

  useEffect(() => {
    if (initialFilePath) {
      const f = getFile(vm, initialFilePath);
      if (f) {
        setCurrentPath(f.path);
        setContent(f.content || '');
      }
    }
  }, [initialFilePath]);

  const activeFile = currentPath ? getFile(vm, currentPath) : undefined;
  const availableFolders = vm.files
    .filter((f) => f.type === 'folder')
    .map((f) => f.path);

  const attemptSave = (targetPath: string, text: string) => {
    const norm = normalizeWinPath(targetPath);
    const existing = getFile(vm, norm);

    if (existing?.readOnly) {
      setWinError({
        title: 'Bloc de notas',
        message: `El archivo "${norm}" es de solo lectura. No se puede modificar directamente una zona secundaria replicada.`,
      });
      return;
    }

    const isHosts = norm.toLowerCase() === 'c:\\windows\\system32\\drivers\\etc\\hosts';
    if (isHosts && !isAdmin) {
      onLogEvent({ type: 'hosts_perm_error' });
      setWinError({
        title: 'Guardar como',
        message:
          'No tiene permiso para guardar en esta ubicación.\nPóngase en contacto con el administrador para obtener permiso.\n\n¿Desea guardar en la carpeta Documentos en su lugar?',
        pedagogicalReason:
          'La carpeta C:\\Windows\\System32\\drivers\\etc está protegida por el sistema operativo y el Control de cuentas de usuario (UAC). Si abres el Bloc de notas como usuario estándar, Windows bloquea cualquier escritura en el archivo hosts; debes hacer clic derecho sobre Bloc de notas y elegir "Ejecutar como administrador".',
      });
      return;
    }

    const parent = norm.slice(0, norm.lastIndexOf('\\'));
    const parentExists = vm.files.some(
      (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === parent.toLowerCase()
    );
    if (!parentExists) {
      setWinError({
        title: 'Guardar como',
        message: `La ruta "${parent}" no existe. Crea primero la carpeta en el Explorador de archivos.`,
      });
      return;
    }

    onUpdateFiles(
      upsertFile(vm.files, norm, text, {
        requiresAdminToSave: isHosts,
      })
    );
    setCurrentPath(norm);
    setDialogMode(null);

    if (isHosts && isAdmin) {
      onLogEvent({ type: 'hosts_admin_saved' });
    }
    if (norm.toLowerCase().endsWith('index.html.txt')) {
      onLogEvent({ type: 'iis_txt_mistake' });
      setStatusBanner({
        text: `Guardado como "${norm}". Windows ha añadido automáticamente la extensión .txt al nombre del archivo.`,
        isWarning: true,
        pedagogicalReason:
          'En el Bloc de notas de Windows, si dejas "Tipo: Documentos de texto (*.txt)", el editor añade ".txt" al final aunque escribas "index.html". Como resultado se crea "index.html.txt" y, al visitar la web en IIS, el servidor no encuentra "index.html" y devuelve "Error HTTP 403.14 - Forbidden". Solución: cambia Tipo a "Todos los archivos (*.*)" antes de guardar.',
      });
    } else {
      setStatusBanner({ text: `Archivo guardado en ${norm}` });
    }
  };

  const handleSaveMenu = () => {
    setOpenMenu(null);
    if (currentPath) {
      attemptSave(currentPath, content);
    } else {
      setDialogFolder(
        vm.files.some((f) => f.path.toLowerCase() === 'c:\\proyecto_red\\web')
          ? 'C:\\Proyecto_Red\\Web'
          : 'C:'
      );
      setDialogFilename('index.html');
      setFileFilter('txt');
      setDialogMode('save');
    }
  };

  const handleSaveAsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let name = dialogFilename.trim();
    if (!name) return;
    if (fileFilter === 'txt' && !name.toLowerCase().endsWith('.txt')) {
      name = `${name}.txt`;
    }
    attemptSave(`${normalizeWinPath(dialogFolder)}\\${name}`, content);
  };

  const handleOpenFileSelect = (file: FileEntry) => {
    setCurrentPath(file.path);
    setContent(file.content || '');
    setDialogMode(null);
    setStatusBanner(null);
  };

  const insertHtmlTemplate = () => {
    setOpenMenu(null);
    if (workshop === 'taller1') {
      setContent(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Empresa Pixel - Portal Corporativo</title>
</head>
<body>
  <h1>Bienvenido a Empresa Pixel</h1>
  <p>Portal corporativo servido desde IIS en SRV-PADRE (192.168.10.10).</p>
  <p>Dominio DNS activo: www.pixel.local</p>
</body>
</html>`);
    } else {
      setContent(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>KICKS STORE - INTRANET CORPORATIVA</title>
</head>
<body>
  <h1>KICKS STORE - INTRANET CORPORATIVA</h1>
  <p>Portal interno de alta disponibilidad resuelto mediante DNS Primario/Secundario.</p>
  <p>Servidor Web: KICKS-SERVER01 (192.168.10.10)</p>
</body>
</html>`);
    }
  };

  const filesInDialogFolder = listChildren(vm, dialogFolder).filter((f) => {
    if (f.type !== 'file') return false;
    if (fileFilter === 'txt') return f.name.toLowerCase().endsWith('.txt');
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs relative select-none">
      {/* Privilege strip */}
      <div
        className={`px-3 py-1 border-b flex items-center justify-between text-[11px] ${
          isAdmin
            ? 'bg-amber-50 border-amber-200 text-amber-900'
            : 'bg-slate-50 border-slate-200 text-slate-600'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {isAdmin ? (
            <>
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              <span className="font-semibold">Modo Administrador activo</span>
              <span>· Puedes editar archivos protegidos del sistema (hosts)</span>
            </>
          ) : (
            <span>Modo usuario estándar · Archivo actual: {currentPath || 'Sin título'}</span>
          )}
        </div>
        {activeFile?.readOnly && (
          <span className="font-semibold text-red-700">Solo lectura</span>
        )}
      </div>

      {/* Menu Bar */}
      <div className="flex items-center gap-1 px-2 py-1 bg-[#F3F4F6] border-b border-slate-200 relative">
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'archivo' ? null : 'archivo')}
            className="px-2.5 py-1 rounded hover:bg-slate-200 font-medium text-slate-800"
          >
            Archivo
          </button>
          {openMenu === 'archivo' && (
            <div className="absolute left-0 top-full mt-0.5 w-52 bg-white border border-slate-300 shadow-lg rounded py-1 z-30">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setCurrentPath(null);
                  setContent('');
                  setStatusBanner(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
              >
                Nuevo
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setDialogFolder('C:\\Windows\\System32\\drivers\\etc');
                  setFileFilter('txt');
                  setDialogMode('open');
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
              >
                Abrir...
              </button>
              <button
                type="button"
                onClick={handleSaveMenu}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setDialogFolder(
                    vm.files.some((f) => f.path.toLowerCase() === 'c:\\proyecto_red\\web')
                      ? 'C:\\Proyecto_Red\\Web'
                      : 'C:'
                  );
                  setDialogFilename('index.html');
                  setFileFilter('txt');
                  setDialogMode('save');
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
              >
                Guardar como...
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'edicion' ? null : 'edicion')}
            className="px-2.5 py-1 rounded hover:bg-slate-200 font-medium text-slate-800"
          >
            Edición
          </button>
          {openMenu === 'edicion' && (
            <div className="absolute left-0 top-full mt-0.5 w-60 bg-white border border-slate-300 shadow-lg rounded py-1 z-30">
              <button
                type="button"
                onClick={insertHtmlTemplate}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA]"
              >
                Insertar plantilla HTML del taller
              </button>
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={insertHtmlTemplate}
            className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[11px] text-slate-700"
          >
            Plantilla HTML
          </button>
          <button
            type="button"
            onClick={handleSaveMenu}
            className="px-2.5 py-1 rounded bg-[#005A9E] text-white hover:bg-[#004578] text-[11px] font-medium"
          >
            Guardar
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`px-3 py-2 border-b text-[11px] space-y-1.5 ${
            statusBanner.isWarning
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {statusBanner.isWarning ? (
                <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              )}
              <span>{statusBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-slate-600 hover:text-slate-900 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {statusBanner.pedagogicalReason && (
            <details className="bg-white/80 border border-amber-300 rounded px-2.5 py-1.5 text-slate-800">
              <summary className="cursor-pointer font-semibold text-amber-900 select-none">
                ¿Por qué ocurre este fallo en la práctica real?
              </summary>
              <p className="mt-1.5 leading-relaxed text-slate-700">
                {statusBanner.pedagogicalReason}
              </p>
            </details>
          )}
        </div>
      )}

      {/* Textarea */}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        readOnly={Boolean(activeFile?.readOnly)}
        spellCheck={false}
        onClick={() => setOpenMenu(null)}
        placeholder="Escribe aquí el contenido del archivo..."
        className="flex-1 w-full p-3 font-mono text-[12px] leading-relaxed text-slate-900 bg-white resize-none focus:outline-none select-text"
      />

      {/* Open / Save As Modal */}
      {dialogMode && (
        <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center p-2 sm:p-4 z-40">
          <div className="w-full max-w-md max-h-full overflow-y-auto bg-white border border-slate-300 shadow-2xl rounded">
            <div className="px-3 py-2 bg-[#F3F4F6] border-b border-slate-200 flex items-center justify-between font-semibold">
              <span>{dialogMode === 'open' ? 'Abrir' : 'Guardar como'}</span>
              <button type="button" onClick={() => setDialogMode(null)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="p-3 space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Carpeta actual:
                </label>
                <select
                  value={dialogFolder}
                  onChange={(e) => setDialogFolder(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white font-mono text-[11px]"
                >
                  {availableFolders.map((folder) => (
                    <option key={folder} value={folder}>
                      {folder}
                    </option>
                  ))}
                </select>
              </div>

              {dialogMode === 'open' && (
                <div className="border border-slate-200 rounded h-36 overflow-y-auto p-1 bg-slate-50">
                  {filesInDialogFolder.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center px-4">
                      <Folder className="w-5 h-5 mb-1" />
                      <span>
                        No hay elementos que coincidan con el filtro ({fileFilter === 'txt' ? '*.txt' : '*.*'}).
                      </span>
                      {fileFilter === 'txt' && (
                        <span className="text-[10px] text-amber-700 mt-1">
                          Pista: Cambia el filtro inferior a &quot;Todos los archivos (*.*)&quot; para ver archivos sin extensión como hosts.
                        </span>
                      )}
                    </div>
                  ) : (
                    filesInDialogFolder.map((file) => (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => handleOpenFileSelect(file)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-[#CCE8FF] text-left"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-mono text-[11px]">{file.name}</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              <form onSubmit={handleSaveAsSubmit} className="space-y-2.5">
                {dialogMode === 'save' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Nombre:
                    </label>
                    <input
                      type="text"
                      value={dialogFilename}
                      onChange={(e) => setDialogFilename(e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-300 rounded font-mono text-[11px]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tipo:
                  </label>
                  <select
                    value={fileFilter}
                    onChange={(e) => setFileFilter(e.target.value as 'txt' | 'all')}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white text-[11px]"
                  >
                    <option value="txt">Documentos de texto (*.txt)</option>
                    <option value="all">Todos los archivos (*.*)</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                  {dialogMode === 'save' && (
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
                    >
                      Guardar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDialogMode(null)}
                    className="px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Windows Error Dialog */}
      {winError && (
        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="w-full max-w-md max-h-full overflow-y-auto bg-white border border-slate-300 shadow-2xl rounded">
            <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between font-semibold text-slate-800">
              <span>{winError.title}</span>
              <button type="button" onClick={() => setWinError(null)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-7 h-7 text-red-600 shrink-0" />
                <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                  {winError.message}
                </p>
              </div>
              {winError.pedagogicalReason && (
                <details className="bg-[#F4F6F9] border border-slate-200 rounded px-3 py-2 text-[11px] text-slate-700">
                  <summary className="cursor-pointer font-semibold text-[#005A9E] select-none">
                    ¿Por qué ocurre este fallo en la práctica real?
                  </summary>
                  <p className="mt-1.5 leading-relaxed">{winError.pedagogicalReason}</p>
                </details>
              )}
            </div>
            <div className="px-4 py-2.5 bg-[#F3F4F6] border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setWinError(null)}
                className="px-5 py-1.5 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
