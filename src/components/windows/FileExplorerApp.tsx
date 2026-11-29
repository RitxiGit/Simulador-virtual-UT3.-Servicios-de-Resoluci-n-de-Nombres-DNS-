import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Lock,
  Monitor,
  AlertTriangle,
} from 'lucide-react';
import { FileEntry, VirtualMachine } from '../../types/lab';
import { createFolder, listChildren, normalizeWinPath, getParentPath } from '../../utils/networkEngine';

interface FileExplorerAppProps {
  vm: VirtualMachine;
  initialPath?: string;
  onUpdateFiles: (files: FileEntry[]) => void;
  onOpenInNotepad: (filePath: string) => void;
}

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
  const [selectedEntry, setSelectedEntry] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const navigateTo = (path: string) => {
    const norm = normalizeWinPath(path);
    setCurrentPath(norm);
    setHistory((prev) => [...prev, norm]);
    setSelectedEntry(null);
    setInfoNotice(null);
  };

  const goBack = () => {
    if (history.length > 1) {
      const nextHist = history.slice(0, -1);
      setHistory(nextHist);
      setCurrentPath(nextHist[nextHist.length - 1]);
      setSelectedEntry(null);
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

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim().replace(/[\\/:*?"<>|]/g, '');
    if (!clean) return;
    const targetPath = `${currentPath}\\${clean}`;
    onUpdateFiles(createFolder(vm.files, targetPath));
    setNewFolderName('');
    setCreatingFolder(false);
  };

  const quickShortcuts = [
    { label: 'Disco local (C:)', path: 'C:' },
    { label: 'Proyecto_Red', path: 'C:\\Proyecto_Red' },
    { label: 'Taller_Cliente', path: 'C:\\Taller_Cliente' },
    { label: 'drivers\\etc (hosts)', path: 'C:\\Windows\\System32\\drivers\\etc' },
    ...(vm.os === 'Windows Server 2022'
      ? [
          { label: 'System32\\dns', path: 'C:\\Windows\\System32\\dns' },
          { label: 'inetpub\\wwwroot', path: 'C:\\inetpub\\wwwroot' },
        ]
      : []),
  ];

  const handleDoubleClick = (entry: FileEntry) => {
    if (entry.type === 'folder') {
      navigateTo(entry.path);
    } else {
      onOpenInNotepad(entry.path);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 text-xs select-none">
      {/* Command Bar */}
      <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F3F4F6] border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            setCreatingFolder(true);
            setNewFolderName('Nueva carpeta');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-medium whitespace-nowrap"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[#005A9E]" />
          Nueva carpeta
        </button>
        {selectedEntry && (
          <button
            type="button"
            onClick={() => {
              const found = children.find((c) => c.path === selectedEntry);
              if (found) handleDoubleClick(found);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 whitespace-nowrap"
          >
            Abrir seleccionado
          </button>
        )}
        <div className="ml-auto text-[11px] text-slate-500">
          Extensiones de nombre de archivo: <span className="font-semibold text-slate-700">Visibles</span>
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
        <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1 border border-slate-300 rounded bg-slate-50 font-mono text-[11px] text-slate-800">
          <HardDrive className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>{currentPath}</span>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        <div className="w-44 border-r border-slate-200 bg-[#FAFAFA] p-2 overflow-y-auto shrink-0">
          <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-slate-500">
            <Monitor className="w-3.5 h-3.5" />
            <span>{vm.hostname}</span>
          </div>
          <div className="mt-1 space-y-0.5">
            {quickShortcuts.map((sc) => {
              const exists =
                sc.path === 'C:' ||
                vm.files.some(
                  (f) => f.type === 'folder' && normalizeWinPath(f.path).toLowerCase() === sc.path.toLowerCase()
                );
              return (
                <button
                  key={sc.path}
                  type="button"
                  onClick={() => {
                    if (exists) {
                      navigateTo(sc.path);
                    } else {
                      setInfoNotice(`La carpeta ${sc.path} aún no existe. Créala desde C: usando "Nueva carpeta".`);
                    }
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-left truncate ${
                    currentPath.toLowerCase() === sc.path.toLowerCase()
                      ? 'bg-[#E1EFFA] text-[#005A9E] font-medium'
                      : 'text-slate-700 hover:bg-slate-200/60'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">{sc.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* File List */}
        <div className="flex-1 p-3 overflow-y-auto">
          {infoNotice && (
            <div className="mb-2 px-3 py-2 rounded border border-amber-300 bg-amber-50 text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{infoNotice}</span>
            </div>
          )}

          {creatingFolder && (
            <form onSubmit={handleCreateFolder} className="mb-3 flex items-center gap-2 p-2 rounded border border-[#005A9E] bg-[#F0F7FF]">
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

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                <th className="py-1.5 px-2 font-medium">Nombre</th>
                <th className="py-1.5 px-2 font-medium">Fecha de modificación</th>
                <th className="py-1.5 px-2 font-medium">Tipo</th>
              </tr>
            </thead>
            <tbody>
              {children.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-400">
                    Esta carpeta está vacía.
                  </td>
                </tr>
              ) : (
                children.map((entry) => {
                  const isSelected = selectedEntry === entry.path;
                  const isTxtMistake = entry.name.toLowerCase() === 'index.html.txt';
                  return (
                    <tr
                      key={entry.path}
                      onClick={() => setSelectedEntry(entry.path)}
                      onDoubleClick={() => handleDoubleClick(entry)}
                      className={`cursor-pointer border-b border-slate-100 ${
                        isSelected ? 'bg-[#CCE8FF]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-1.5 px-2 flex items-center gap-2">
                        {entry.type === 'folder' ? (
                          <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span className="font-medium text-slate-800">{entry.name}</span>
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
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status bar */}
      <div className="px-3 py-1 bg-[#F3F4F6] border-t border-slate-200 text-[11px] text-slate-600 flex justify-between">
        <span>{children.length} elementos</span>
        <span>Doble clic para abrir carpeta o archivo</span>
      </div>
    </div>
  );
};
