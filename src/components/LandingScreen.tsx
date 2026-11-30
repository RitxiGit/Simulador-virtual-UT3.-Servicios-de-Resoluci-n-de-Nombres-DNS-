import React, { useState } from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  Download,
  Globe,
  Layers,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { VisualTheme, WorkshopMode } from '../types/lab';
import { EVALUATION_QUIZ_HTML, downloadEvaluationQuizHtml } from '../data/evaluationQuizHtml';
import { ThemeSwitcher } from './ThemeSwitcher';

interface LandingScreenProps {
  onStartWorkshop: (mode: WorkshopMode) => void;
  theme: VisualTheme;
  onChangeTheme: (theme: VisualTheme) => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  onStartWorkshop,
  theme,
  onChangeTheme,
}) => {
  const [quizPreviewOpen, setQuizPreviewOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="bg-white border-b border-[#D8DEE6] px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Laboratorio SERE · UT3
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#talleres" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Talleres
            </a>
            <a href="#herramientas" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Consolas simuladas
            </a>
            <a href="#cuestionario" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Cuestionario alumnos
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <ThemeSwitcher theme={theme} onChange={onChangeTheme} />
            <button
              type="button"
              onClick={() => onStartWorkshop('taller1')}
              className="px-4 py-2 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Iniciar Taller 1
            </button>
          </div>
        </div>
      </header>

      {/* Main Academic Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-10">
        {/* Hero */}
        <section className="bg-white border border-[#D8DEE6] rounded-lg p-8">
          <div className="text-xs text-slate-500 mb-2">
            CFGM Sistemas Microinformáticos y Redes (SMR) · Servicios en Red (Código 0227) · Unidad de Trabajo 3
          </div>
          <h1 className="text-3xl font-bold text-slate-900 max-w-3xl leading-tight mb-3">
            Simulador Interactivo de DNS e IIS en Windows Server y Windows 11
          </h1>
          <p className="text-base text-slate-600 max-w-3xl leading-relaxed mb-6">
            Practica la administración real de zonas directas e inversas, registros A, PTR, CNAME y MX, publicación web en IIS, transferencia de zonas y conmutación por error con diagnósticos fieles al comportamiento real del sistema.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <div>
              <strong className="text-slate-900 block mb-0.5">Entorno multi-máquina</strong>
              Alterna al instante entre servidores Windows Server 2022 y clientes Windows 11 Pro en la subred 192.168.10.0/24.
            </div>
            <div>
              <strong className="text-slate-900 block mb-0.5">Simulación de fallos reales</strong>
              Bloqueo UAC en hosts, extensión oculta .txt (HTTP 403.14), rechazo de transferencia DNS y timeout en nslookup.
            </div>
            <div>
              <strong className="text-slate-900 block mb-0.5">Guía DUA paso a paso</strong>
              Verificación inmediata de cada hito e informe descargable de evidencias al finalizar.
            </div>
          </div>
        </section>

        {/* Workshop Cards */}
        <section id="talleres" className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">
            Selecciona el itinerario de práctica
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {/* Taller 1 */}
            <div className="bg-white border border-[#D8DEE6] rounded-lg p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 mb-2">
                  Taller 1 · 8 pasos guiados · Nivel base
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Server className="w-5 h-5 text-[#005A9E]" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    Empresa Pixel: DNS Primario e IIS
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Despliega el dominio <code className="text-slate-800 font-mono">pixel.local</code> desde cero con zona directa e inversa, registros A+PTR, CNAME y MX, archivo hosts como Administrador y portal corporativo en IIS.
                </p>
                <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                  <div>· SRV-PADRE (192.168.10.10) · DNS + IIS</div>
                  <div>· SRV-DELEGADO (192.168.10.20) · Soporte</div>
                  <div>· CLI-WIN11 (192.168.10.30) · Cliente</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartWorkshop('taller1')}
                className="mt-6 w-full py-2.5 px-4 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <span>Comenzar Taller 1</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Taller 2 */}
            <div className="bg-white border border-[#D8DEE6] rounded-lg p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500 mb-2">
                  Taller 2 · 7 pasos guiados · Alta disponibilidad
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-5 h-5 text-[#005A9E]" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    Empresa Kicks: DNS Secundario y Failover
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Configura la transferencia de zona segura hacia un servidor esclavo, replica <code className="text-slate-800 font-mono">kicks.local</code>, detén el servidor maestro y comprueba la conmutación automática en el cliente.
                </p>
                <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                  <div>· KICKS-SERVER01 (192.168.10.10) · Primario + IIS</div>
                  <div>· KICKS-SERVER02 (192.168.10.11) · Secundario</div>
                  <div>· KICKS-CLI01 (192.168.10.20) · Cliente</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartWorkshop('taller2')}
                className="mt-6 w-full py-2.5 px-4 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <span>Comenzar Taller 2</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Laboratorio Completo */}
            <div className="bg-white border border-[#005A9E] rounded-lg p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-[#005A9E] font-medium mb-2">
                  Itinerario completo · 15 pasos encadenados
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Layers className="w-5 h-5 text-[#005A9E]" />
                  <h3 className="text-lg font-semibold text-slate-900">
                    Laboratorio Completo (Talleres 1 y 2)
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Realiza ambos talleres de forma secuencial con registro unificado de comandos, incidencias resueltas e informe final de evaluación descargable.
                </p>
                <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                  <div>· Parte A: Despliegue Empresa Pixel</div>
                  <div>· Parte B: Alta Disponibilidad Empresa Kicks</div>
                  <div>· Informe final de evidencias HTML</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartWorkshop('completo')}
                className="mt-6 w-full py-2.5 px-4 rounded border border-[#005A9E] bg-[#F0F7FF] hover:bg-[#E1EFFA] text-[#005A9E] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Iniciar Laboratorio Completo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Simulated Tools & Real Errors Overview */}
        <section id="herramientas" className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#D8DEE6] rounded-lg p-6">
            <div className="flex items-center gap-2 mb-3">
              <Globe className="w-5 h-5 text-[#005A9E]" />
              <h3 className="text-base font-semibold text-slate-900">
                Herramientas administrativas integradas
              </h3>
            </div>
            <ul className="text-sm text-slate-600 space-y-2">
              <li>· Administrador del Servidor (Asistente para agregar roles DNS e IIS)</li>
              <li>· Administrador de DNS (<code className="font-mono text-xs">dnsmgmt.msc</code>) con zonas directas, inversas y transferencias</li>
              <li>· Administrador de IIS (<code className="font-mono text-xs">inetmgr.exe</code>) y configuración avanzada</li>
              <li>· Conexiones de red (<code className="font-mono text-xs">ncpa.cpl</code>), Servicios (<code className="font-mono text-xs">services.msc</code>) y Bloc de notas elevado</li>
              <li>· Consola <code className="font-mono text-xs">cmd.exe</code> (<code className="font-mono text-xs">ipconfig</code>, <code className="font-mono text-xs">nslookup</code>, <code className="font-mono text-xs">netstat</code>) y Microsoft Edge</li>
            </ul>
          </div>

          <div id="evaluacion" className="bg-white border border-[#D8DEE6] rounded-lg p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-3">
              Diagnóstico realista de errores frecuentes
            </h3>
            <ul className="text-sm text-slate-600 space-y-2">
              <li>· Guardar <code className="font-mono text-xs">hosts</code> sin ejecutar como Administrador bloquea el guardado</li>
              <li>· Dejar filtro <code className="font-mono text-xs">*.txt</code> al guardar <code className="font-mono text-xs">index.html</code> provoca error HTTP 403.14</li>
              <li>· No cambiar la Ruta física de IIS muestra la página azul por defecto</li>
              <li>· Introducir 4 octetos en la zona inversa o rechazar transferencias en el maestro genera alertas reales</li>
              <li>· Detener <code className="font-mono text-xs">Servidor DNS</code> muestra timeout de 2 s y conmutación automática</li>
            </ul>
          </div>
        </section>

        {/* Student Evaluation Questionnaire Section */}
        <section id="cuestionario" className="bg-white border border-[#D8DEE6] rounded-lg p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-[#005A9E]" />
              <h3 className="text-base font-semibold text-slate-900">
                Cuestionario de evaluación para el alumnado (HTML en 1 página)
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Formulario independiente autocontenido para que los estudiantes valoren la funcionalidad, el dinamismo y registren cualquier error o fallo detectado durante la práctica. Permite rellenar online, imprimir en PDF o descargar las respuestas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setQuizPreviewOpen(true)}
              className="px-4 py-2 rounded border border-[#005A9E] bg-[#F0F7FF] hover:bg-[#E1EFFA] text-[#005A9E] text-sm font-medium whitespace-nowrap"
            >
              Abrir cuestionario
            </button>
            <button
              type="button"
              onClick={downloadEvaluationQuizHtml}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#005A9E] hover:bg-[#004578] text-white text-sm font-medium whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Descargar HTML
            </button>
          </div>
        </section>
      </main>

      {/* Questionnaire Preview Modal */}
      {quizPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-4xl h-[90vh] bg-white border border-[#D8DEE6] rounded-lg shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-[#005A9E] text-white flex items-center justify-between">
              <span className="font-semibold text-sm">
                Cuestionario de Evaluación para Alumnos · SERE UT3
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadEvaluationQuizHtml}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-white/15 hover:bg-white/25 text-xs font-medium text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar .html
                </button>
                <button
                  type="button"
                  onClick={() => setQuizPreviewOpen(false)}
                  className="p-1 rounded hover:bg-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              srcDoc={EVALUATION_QUIZ_HTML}
              title="Cuestionario de evaluación para alumnos"
              className="flex-1 w-full border-0 bg-[#F4F6F9]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
