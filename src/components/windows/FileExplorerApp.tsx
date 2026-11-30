import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  Download,
  Edit3,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image,
  Lock,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { FileEntry, VirtualMachine } from '../../types/lab';
import {
  createFolder,
  deleteEntry,
  getParentPath,
  isProtectedSystemPath,
  listChildren,
  normalizeWinPath,
  renameEntry,
  upsertFile,
} from '../../utils/networkEngine';

interface FileExplorerAppProps {
  vm: VirtualMachine;
  initialPath?: string;
  onUpdateFiles: (files: FileEntry[]) => void;
  onOpenInNotepad: (filePath: string, isAdmin?: boolean) => void;
}

type ExplorerContextMenu =
  | { kind: 'entry'; x: number; y: number; entry: FileEntry }
  | { kind: 'empty'; x: number; y: number };

export const FileExplorerApp: React.FC<FileExplorerAppProps> = ({
  vm,
  initialPath = 'C:',
  onUpdateFiles,
  onOpenInNotepad,
}) => {
  const [currentPath, setCurrentPath] = useState<string>(normalizeWinPath(initialPath));
  const [history, setHistory] = useState<string[]>([normalizeWinPath(initialPath)]);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [creatingFile, setCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [deleteConfirmEntry, setDeleteConfirmEntry] = useState<FileEntry | null>(null);
  const [contextMenu, setContextMenu] = useState<ExplorerContextMenu | null>(null);
  const [addressInput, setAddressInput] = useState<string>(normalizeWinPath(initialPath));

  const rootRef = useRef<HTMLDivElement>(null);

  const navigateTo = (path: string) => {
    const norm = normalizeWinPath(path);
    setCurrentPath(norm);
    setAddressInput(norm);
    setHistory((prev) => [...prev, norm]);
    setSelectedEntry(null);
    setInfoNotice(null);
    setContextMenu(null);
    setRenamingPath(null);
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeWinPath(addressInput);
    const exists = vm.files.some(
      (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === norm.toLowerCase()
    );
    if (exists) {
      const exactFolder = vm.files.find(
        (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === norm.toLowerCase()
      );
      navigateTo(exactFolder?.path || norm);
    } else {
      setInfoNotice(`Windows no puede encontrar "${norm}". Comprueba la ruta e inténtalo de nuevo.`);
      setAddressInput(currentPath);
    }
  };

  const goBack = () => {
    if (history.length > 1) {
      const nextHist = history.slice(0, -1);
      const prevPath = nextHist[nextHist.length - 1];
      setHistory(nextHist);
      setCurrentPath(prevPath);
      setAddressInput(prevPath);
      setSelectedEntry(null);
      setContextMenu(null);
    }
  };

  const goUp = () => {
    if (currentPath.toUpperCase() === 'C:') return;
    navigateTo(getParentPath(currentPath));
  };

  const children = listChildren(vm, currentPath).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const selectedEntryObj = children.find((c) => c.path === selectedEntry) || null;

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim().replace(/[\\/:*?"<>|]/g, '');
    if (!clean) return;
    const targetPath = `${currentPath}\\${clean}`;
    onUpdateFiles(createFolder(vm.files, targetPath));
    setNewFolderName('');
    setCreatingFolder(false);
    setInfoNotice(null);
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFileName.trim().replace(/[\\/:*?"<>|]/g, '');
    if (!clean) return;
    const targetPath = `${currentPath}\\${clean}`;
    const alreadyExists = vm.files.some(
      (f) => normalizeWinPath(f.path).toLowerCase() === normalizeWinPath(targetPath).toLowerCase()
    );
    if (alreadyExists) {
      setInfoNotice(`Ya existe un elemento llamado "${clean}" en esta carpeta.`);
      return;
    }
    onUpdateFiles(upsertFile(vm.files, targetPath, ''));
    setNewFileName('');
    setCreatingFile(false);
    setSelectedEntry(normalizeWinPath(targetPath));
    setInfoNotice(null);
  };

  const requestDelete = (entry: FileEntry) => {
    setContextMenu(null);
    if (isProtectedSystemPath(entry.path)) {
      setInfoNotice(
        `No se puede eliminar "${entry.name}" porque es un elemento protegido del sistema operativo Windows.`
      );
      return;
    }
    setDeleteConfirmEntry(entry);
  };

  const confirmDelete = () => {
    if (!deleteConfirmEntry) return;
    const targetNorm = normalizeWinPath(deleteConfirmEntry.path).toLowerCase();
    onUpdateFiles(deleteEntry(vm.files, deleteConfirmEntry.path));
    if (selectedEntry && normalizeWinPath(selectedEntry).toLowerCase() === targetNorm) {
      setSelectedEntry(null);
    }
    if (
      normalizeWinPath(currentPath).toLowerCase() === targetNorm ||
      normalizeWinPath(currentPath).toLowerCase().startsWith(`${targetNorm}\\`)
    ) {
      navigateTo('C:');
    }
    setDeleteConfirmEntry(null);
    setInfoNotice(null);
  };

  const startRename = (entry: FileEntry) => {
    setContextMenu(null);
    if (isProtectedSystemPath(entry.path)) {
      setInfoNotice(`No se puede cambiar el nombre de "${entry.name}" porque es un elemento protegido del sistema.`);
      return;
    }
    setRenamingPath(entry.path);
    setRenameValue(entry.name);
  };

  const submitRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingPath) return;
    const clean = renameValue.trim().replace(/[\\/:*?"<>|]/g, '');
    if (!clean) {
      setRenamingPath(null);
      return;
    }
    const updated = renameEntry(vm.files, renamingPath, clean);
    onUpdateFiles(updated);
    const parent = getParentPath(renamingPath);
    setSelectedEntry(`${parent}\\${clean}`);
    setRenamingPath(null);
    setInfoNotice(null);
  };

  // Standard Windows computer navigation (no direct shortcuts to System32/drivers/etc/dns/wwwroot)
  const quickAccessItems = [
    {
      label: 'Escritorio',
      path: 'C:\\Users\\Administrador\\Desktop',
      icon: <Monitor className="w-3.5 h-3.5 text-sky-600 shrink-0" />,
    },
    {
      label: 'Descargas',
      path: 'C:\\Users\\Administrador\\Downloads',
      icon: <Download className="w-3.5 h-3.5 text-blue-600 shrink-0" />,
    },
    {
      label: 'Documentos',
      path: 'C:\\Users\\Administrador\\Documents',
      icon: <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
    },
    {
      label: 'Imágenes',
      path: 'C:\\Users\\Administrador\\Pictures',
      icon: <Image className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
    },
  ].filter((item) =>
    vm.files.some(
      (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === item.path.toLowerCase()
    )
  );

  const handleDoubleClick = (entry: FileEntry) => {
    if (entry.type === 'folder') {
      navigateTo(entry.path);
    } else {
      onOpenInNotepad(entry.path, false);
    }
  };

  const openContextMenuAt = (
    e: React.MouseEvent,
    menu: { kind: 'entry'; entry: FileEntry } | { kind: 'empty' }
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = rootRef.current?.getBoundingClientRect();
    const rawX = e.clientX - (rect?.left || 0);
    const rawY = e.clientY - (rect?.top || 0);
    const maxW = rect?.width || 680;
    const maxH = rect?.height || 400;
    const x = Math.max(4, Math.min(rawX, maxW - 210));
    const y = Math.max(4, Math.min(rawY, maxH - 170));
    setContextMenu(menu.kind === 'entry' ? { kind: 'entry', entry: menu.entry, x, y } : { kind: 'empty', x, y });
  };

  return (
    <div
      ref={rootRef}
      onClick={() => setContextMenu(null)}
      className="flex flex-col h-full bg-white text-slate-900 text-xs relative select-none"
    >
      {/* Command Bar */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-[#F3F4F6] border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            setCreatingFile(false);
            setCreatingFolder(true);
            setNewFolderName('Nueva carpeta');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-medium whitespace-nowrap"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[#005A9E]" />
          Nueva carpeta
        </button>
        <button
          type="button"
          onClick={() => {
            setCreatingFolder(false);
            setCreatingFile(true);
            setNewFileName('Nuevo documento de texto.txt');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-medium whitespace-nowrap"
        >
          <FilePlus className="w-3.5 h-3.5 text-[#005A9E]" />
          Nuevo archivo
        </button>

        {selectedEntryObj && (
          <>
            <button
              type="button"
              onClick={() => handleDoubleClick(selectedEntryObj)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 whitespace-nowrap"
            >
              Abrir
            </button>
            <button
              type="button"
              disabled={isProtectedSystemPath(selectedEntryObj.path)}
              onClick={() => startRename(selectedEntryObj)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 disabled:opacity-40 whitespace-nowrap"
              title="Cambiar nombre"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-600" />
              Renombrar
            </button>
            <button
              type="button"
              onClick={() => requestDelete(selectedEntryObj)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-red-200 hover:bg-red-50 text-red-700 font-medium whitespace-nowrap"
              title="Eliminar carpeta o archivo seleccionado"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Eliminar
            </button>
          </>
        )}

        <div className="ml-auto text-[11px] text-slate-500 hidden sm:block">
          Extensiones: <span className="font-semibold text-slate-700">Visibles</span>
        </div>
      </div>

      {/* Navigation + Address Bar */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-slate-200 bg-white">
        <button
          type="button"
          onClick={goBack}
          disabled={history.length <= 1}
          className="p-1 rounded hover:bg-slate-100 disabled:opacity-40"
          title="Atrás"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={goUp}
          disabled={currentPath.toUpperCase() === 'C:'}
          className="p-1 rounded hover:bg-slate-100 disabled:opacity-40"
          title="Subir un nivel"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <form
          onSubmit={handleAddressSubmit}
          className="flex-1 flex items-center gap-1.5 px-2.5 py-0.5 border border-slate-300 rounded bg-slate-50 focus-within:bg-white focus-within:border-[#005A9E]"
        >
          <HardDrive className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            className="w-full bg-transparent font-mono text-[11px] text-slate-800 focus:outline-none select-text"
            title="Ruta actual (puedes escribir una ruta y pulsar Enter)"
          />
        </form>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar (Windows PC style) */}
        <div className="w-44 border-r border-slate-200 bg-[#FAFAFA] p-2 overflow-y-auto shrink-0 space-y-3">
          {quickAccessItems.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-slate-500">
                <Star className="w-3 h-3 text-amber-500" />
                <span>Acceso rápido</span>
              </div>
              <div className="mt-0.5 space-y-0.5">
                {quickAccessItems.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigateTo(item.path)}
                    className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-left truncate ${
                      currentPath.toLowerCase() === item.path.toLowerCase()
                        ? 'bg-[#E1EFFA] text-[#005A9E] font-medium'
                        : 'text-slate-700 hover:bg-slate-200/60'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-slate-500">
              <Monitor className="w-3.5 h-3.5" />
              <span className="truncate">Este equipo ({vm.hostname})</span>
            </div>
            <div className="mt-0.5 space-y-0.5">
              <button
                type="button"
                onClick={() => navigateTo('C:')}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-left truncate ${
                  currentPath.toLowerCase() === 'c:'
                    ? 'bg-[#E1EFFA] text-[#005A9E] font-medium'
                    : 'text-slate-700 hover:bg-slate-200/60'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="truncate">Disco local (C:)</span>
              </button>
            </div>
          </div>
        </div>

        {/* File List */}
        <div
          className="flex-1 p-3 overflow-y-auto"
          onContextMenu={(e) => openContextMenuAt(e, { kind: 'empty' })}
        >
          {infoNotice && (
            <div className="mb-2 px-3 py-2 rounded border border-amber-300 bg-amber-50 text-amber-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                <span>{infoNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setInfoNotice(null)}
                className="text-[11px] font-semibold underline shrink-0"
              >
                Cerrar
              </button>
            </div>
          )}

          {deleteConfirmEntry && (
            <div className="mb-3 p-2.5 rounded border border-red-300 bg-red-50 text-red-900 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-700 shrink-0" />
                <span>
                  ¿Eliminar {deleteConfirmEntry.type === 'folder' ? 'la carpeta' : 'el documento'}{' '}
                  <strong>{deleteConfirmEntry.name}</strong>
                  {deleteConfirmEntry.type === 'folder' ? ' y todo su contenido' : ''}?
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-semibold"
                >
                  Sí, eliminar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmEntry(null)}
                  className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {creatingFolder && (
            <form
              onSubmit={handleCreateFolder}
              className="mb-3 flex items-center gap-2 p-2 rounded border border-[#005A9E] bg-[#F0F7FF]"
            >
              <Folder className="w-4 h-4 text-amber-500 shrink-0" />
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className="flex-1 px-2 py-1 border border-slate-300 rounded bg-white text-xs focus:outline-none focus:border-[#005A9E]"
                placeholder="Nombre de la carpeta"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
              >
                Crear
              </button>
              <button
                type="button"
                onClick={() => setCreatingFolder(false)}
                className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50"
              >
                Cancelar
              </button>
            </form>
          )}

          {creatingFile && (
            <form
              onSubmit={handleCreateFile}
              className="mb-3 flex items-center gap-2 p-2 rounded border border-[#005A9E] bg-[#F0F7FF]"
            >
              <FileText className="w-4 h-4 text-[#005A9E] shrink-0" />
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                className="flex-1 px-2 py-1 border border-slate-300 rounded bg-white text-xs font-mono focus:outline-none focus:border-[#005A9E]"
                placeholder="index.html o nota.txt"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded bg-[#005A9E] text-white font-medium hover:bg-[#004578]"
              >
                Crear
              </button>
              <button
                type="button"
                onClick={() => setCreatingFile(false)}
                className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50"
              >
                Cancelar
              </button>
            </form>
          )}

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                <th className="py-1.5 px-2 font-medium">Nombre</th>
                <th className="py-1.5 px-2 font-medium">Fecha de modificación</th>
                <th className="py-1.5 px-2 font-medium">Tipo</th>
                <th className="py-1.5 px-2 font-medium text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {children.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    Esta carpeta está vacía. Haz clic derecho para crear una carpeta o documento.
                  </td>
                </tr>
              ) : (
                children.map((entry) => {
                  const isSelected = selectedEntry === entry.path;
                  const isTxtMistake = entry.name.toLowerCase() === 'index.html.txt';
                  const protectedPath = isProtectedSystemPath(entry.path);
                  const isRenaming = renamingPath === entry.path;
                  return (
                    <tr
                      key={entry.path}
                      onClick={(e) => {
                        e.stopPropagation();
                        setContextMenu(null);
                        setSelectedEntry(entry.path);
                      }}
                      onDoubleClick={() => {
                        if (!isRenaming) handleDoubleClick(entry);
                      }}
                      onContextMenu={(e) => {
                        setSelectedEntry(entry.path);
                        openContextMenuAt(e, { kind: 'entry', entry });
                      }}
                      className={`cursor-pointer border-b border-slate-100 ${
                        isSelected ? 'bg-[#CCE8FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-2">
                        <div className="flex items-center gap-2">
                          {entry.type === 'folder' ? (
                            <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          {isRenaming ? (
                            <form
                              onSubmit={submitRename}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                className="px-1.5 py-0.5 border border-[#005A9E] rounded bg-white text-xs font-mono focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="px-1.5 py-0.5 rounded bg-[#005A9E] text-white text-[10px]"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingPath(null)}
                                className="px-1.5 py-0.5 rounded border border-slate-300 bg-white text-[10px]"
                              >
                                ×
                              </button>
                            </form>
                          ) : (
                            <span className="font-medium text-slate-800">{entry.name}</span>
                          )}
                          {entry.readOnly && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                              <Lock className="w-3 h-3" /> Solo lectura
                            </span>
                          )}
                          {isTxtMistake && (
                            <span className="text-[10px] text-red-700 font-medium">
                              (Extensión .txt detectada)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-1.5 px-2 text-slate-500 tabular-nums">{entry.modifiedAt}</td>
                      <td className="py-1.5 px-2 text-slate-500">
                        {entry.type === 'folder'
                          ? 'Carpeta de archivos'
                          : entry.name.endsWith('.html') || entry.name.endsWith('.htm')
                          ? 'Documento HTML'
                          : entry.name.endsWith('.dns')
                          ? 'Archivo de zona DNS'
                          : entry.name.endsWith('.txt')
                          ? 'Documento de texto'
                          : 'Archivo'}
                      </td>
                      <td className="py-1.5 px-2 text-right">
                        {!protectedPath && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              requestDelete(entry);
                            }}
                            title={`Eliminar ${entry.name}`}
                            className="p-1 rounded hover:bg-red-100 text-slate-400 hover:text-red-700 inline-flex items-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="absolute w-56 bg-white border border-slate-300 shadow-xl rounded py-1 z-50 text-xs text-slate-800"
        >
          {contextMenu.kind === 'entry' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const target = contextMenu.entry;
                  setContextMenu(null);
                  handleDoubleClick(target);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] font-semibold"
              >
                {contextMenu.entry.type === 'folder' ? 'Abrir carpeta' : 'Editar en Bloc de notas'}
              </button>
              {contextMenu.entry.type === 'file' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = contextMenu.entry;
                    setContextMenu(null);
                    onOpenInNotepad(target.path, true);
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-1.5 text-[#005A9E]"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  <span>Editar como Administrador</span>
                </button>
              )}
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                disabled={isProtectedSystemPath(contextMenu.entry.path)}
                onClick={() => startRename(contextMenu.entry)}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] disabled:opacity-40 flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                <span>Cambiar nombre</span>
              </button>
              <button
                type="button"
                onClick={() => requestDelete(contextMenu.entry)}
                className="w-full px-3 py-1.5 text-left hover:bg-red-50 text-red-700 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setContextMenu(null);
                  setCreatingFile(false);
                  setCreatingFolder(true);
                  setNewFolderName('Nueva carpeta');
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-1.5 font-medium"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#005A9E]" />
                <span>Nueva carpeta</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setContextMenu(null);
                  setCreatingFolder(false);
                  setCreatingFile(true);
                  setNewFileName('Nuevo documento de texto.txt');
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-1.5"
              >
                <FilePlus className="w-3.5 h-3.5 text-[#005A9E]" />
                <span>Nuevo documento de texto</span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                disabled={currentPath.toUpperCase() === 'C:'}
                onClick={() => {
                  setContextMenu(null);
                  goUp();
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] disabled:opacity-40 flex items-center gap-1.5"
              >
                <ArrowUp className="w-3.5 h-3.5 text-slate-500" />
                <span>Subir un nivel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setContextMenu(null);
                  setInfoNotice(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#E1EFFA] flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Actualizar</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Status bar */}
      <div className="px-3 py-1 bg-[#F3F4F6] border-t border-slate-200 text-[11px] text-slate-600 flex justify-between">
        <span>{children.length} elementos</span>
        <span>Clic derecho para opciones · Doble clic para abrir</span>
      </div>
    </div>
  );
};
