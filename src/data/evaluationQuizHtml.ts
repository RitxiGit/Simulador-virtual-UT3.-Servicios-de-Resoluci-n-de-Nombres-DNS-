export const EVALUATION_QUIZ_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cuestionario de Evaluación del Simulador · SERE UT3 (DNS e IIS)</title>
  <style>
    :root {
      --bg: #F4F6F9;
      --surface: #FFFFFF;
      --border: #D8DEE6;
      --primary: #005A9E;
      --primary-hover: #004578;
      --text: #0F172A;
      --muted: #475569;
      --ok-bg: #ECFDF5;
      --ok-border: #A7F3D0;
      --ok-text: #065F46;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 48px;
      background: var(--bg);
      color: var(--text);
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      line-height: 1.5;
    }
    .container {
      max-width: 820px;
      margin: 0 auto;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 24px;
      margin-bottom: 18px;
    }
    h1 {
      margin: 0 0 6px;
      font-size: 22px;
      color: var(--primary);
    }
    h2 {
      margin: 0 0 12px;
      font-size: 16px;
      color: var(--text);
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .subtitle {
      margin: 0;
      font-size: 13px;
      color: var(--muted);
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 14px;
    }
    label.field-label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 6px;
      color: var(--text);
    }
    input[type="text"], select, textarea {
      width: 100%;
      padding: 9px 11px;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-family: inherit;
      font-size: 13px;
      color: var(--text);
      background: #FFFFFF;
    }
    input[type="text"]:focus, select:focus, textarea:focus {
      outline: 2px solid #93C5FD;
      border-color: var(--primary);
    }
    textarea {
      min-height: 84px;
      resize: vertical;
    }
    .rating-row {
      padding: 12px 0;
      border-bottom: 1px solid #EEF2F6;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .rating-row:last-child { border-bottom: none; }
    .rating-label {
      flex: 1 1 320px;
      font-size: 13px;
    }
    .rating-label strong { display: block; color: var(--text); }
    .rating-label span { font-size: 12px; color: var(--muted); }
    .scale {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .scale label {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 6px 10px;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 12px;
      cursor: pointer;
      background: #F9FAFB;
    }
    .scale input:checked + span {
      font-weight: 700;
      color: var(--primary);
    }
    .scale label:has(input:checked) {
      border-color: var(--primary);
      background: #F0F7FF;
    }
    .check-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 8px;
      margin-bottom: 14px;
    }
    .check-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 13px;
      cursor: pointer;
      background: #FFFFFF;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      justify-content: flex-end;
      margin-top: 16px;
    }
    button {
      padding: 10px 18px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
    }
    .btn-primary {
      background: var(--primary);
      color: #FFFFFF;
    }
    .btn-primary:hover { background: var(--primary-hover); }
    .btn-secondary {
      background: #FFFFFF;
      color: var(--text);
      border-color: var(--border);
    }
    .btn-secondary:hover { background: #F8FAFC; }
    .summary-box {
      display: none;
      background: var(--ok-bg);
      border: 1px solid var(--ok-border);
      color: var(--ok-text);
      border-radius: 8px;
      padding: 16px;
      margin-top: 16px;
      font-size: 13px;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .actions { display: none; }
      .card { border: 1px solid #CBD5E1; break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <p class="subtitle">CFGM Sistemas Microinformáticos y Redes (SMR) · Servicios en Red (0227) · UT3 DNS e IIS</p>
      <h1>Cuestionario de Evaluación del Simulador Virtual</h1>
      <p class="subtitle">
        Completa esta ficha al terminar la práctica para valorar la funcionalidad, el dinamismo y los posibles fallos de la aplicación.
      </p>
    </div>

    <form id="evalForm">
      <div class="card">
        <h2>1. Datos de identificación</h2>
        <div class="grid-2">
          <div>
            <label class="field-label" for="alumno">Nombre y apellidos (o alias)</label>
            <input type="text" id="alumno" name="alumno" placeholder="Ej. Lucía García" required />
          </div>
          <div>
            <label class="field-label" for="grupo">Grupo / Curso</label>
            <input type="text" id="grupo" name="grupo" placeholder="Ej. 2º SMR A" required />
          </div>
          <div>
            <label class="field-label" for="taller">Taller realizado</label>
            <select id="taller" name="taller">
              <option value="Taller 1: Empresa Pixel">Taller 1: Empresa Pixel (DNS Primario e IIS)</option>
              <option value="Taller 2: Empresa Kicks">Taller 2: Empresa Kicks (DNS Secundario y Failover)</option>
              <option value="Laboratorio Completo">Laboratorio Completo (Talleres 1 y 2)</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="completado">¿Hasta qué punto completaste la práctica?</label>
            <select id="completado" name="completado">
              <option value="100% completado">Todos los pasos completados</option>
              <option value="Parcial (>50%)">Más de la mitad de los pasos</option>
              <option value="Inicial (<50%)">Menos de la mitad por bloqueos o errores</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card">
        <h2>2. Valoración de funcionalidad y dinamismo (1 = Muy deficiente · 5 = Excelente)</h2>

        <div class="rating-row">
          <div class="rating-label">
            <strong>Funcionalidad general de las consolas simuladas</strong>
            <span>dnsmgmt.msc, inetmgr.exe, ncpa.cpl, services.msc, Bloc de notas y cmd.exe</span>
          </div>
          <div class="scale" data-q="funcionalidad">
            <label><input type="radio" name="q_funcionalidad" value="1" required /><span>1</span></label>
            <label><input type="radio" name="q_funcionalidad" value="2" /><span>2</span></label>
            <label><input type="radio" name="q_funcionalidad" value="3" /><span>3</span></label>
            <label><input type="radio" name="q_funcionalidad" value="4" /><span>4</span></label>
            <label><input type="radio" name="q_funcionalidad" value="5" /><span>5</span></label>
          </div>
        </div>

        <div class="rating-row">
          <div class="rating-label">
            <strong>Dinamismo y fluidez de la interfaz</strong>
            <span>Cambio entre servidores/clientes, apertura de ventanas y respuesta inmediata</span>
          </div>
          <div class="scale" data-q="dinamismo">
            <label><input type="radio" name="q_dinamismo" value="1" required /><span>1</span></label>
            <label><input type="radio" name="q_dinamismo" value="2" /><span>2</span></label>
            <label><input type="radio" name="q_dinamismo" value="3" /><span>3</span></label>
            <label><input type="radio" name="q_dinamismo" value="4" /><span>4</span></label>
            <label><input type="radio" name="q_dinamismo" value="5" /><span>5</span></label>
          </div>
        </div>

        <div class="rating-row">
          <div class="rating-label">
            <strong>Realismo respecto a Windows Server y Windows 11 reales</strong>
            <span>Diálogos, permisos de Administrador en hosts, puertos :53/:80 y nslookup</span>
          </div>
          <div class="scale" data-q="realismo">
            <label><input type="radio" name="q_realismo" value="1" required /><span>1</span></label>
            <label><input type="radio" name="q_realismo" value="2" /><span>2</span></label>
            <label><input type="radio" name="q_realismo" value="3" /><span>3</span></label>
            <label><input type="radio" name="q_realismo" value="4" /><span>4</span></label>
            <label><input type="radio" name="q_realismo" value="5" /><span>5</span></label>
          </div>
        </div>

        <div class="rating-row">
          <div class="rating-label">
            <strong>Claridad de las instrucciones y mensajes de error al comprobar cada paso</strong>
            <span>Utilidad de la pantalla de diagnóstico y pistas DUA</span>
          </div>
          <div class="scale" data-q="claridad">
            <label><input type="radio" name="q_claridad" value="1" required /><span>1</span></label>
            <label><input type="radio" name="q_claridad" value="2" /><span>2</span></label>
            <label><input type="radio" name="q_claridad" value="3" /><span>3</span></label>
            <label><input type="radio" name="q_claridad" value="4" /><span>4</span></label>
            <label><input type="radio" name="q_claridad" value="5" /><span>5</span></label>
          </div>
        </div>
      </div>

      <div class="card">
        <h2>3. Detección de errores, bloqueos o fallos en la aplicación</h2>
        <label class="field-label">Marca las herramientas o zonas donde encontraste algún problema o fallo:</label>
        <div class="check-grid">
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Explorador de archivos" /> Explorador de archivos</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Bloc de notas / hosts" /> Bloc de notas / hosts</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Administrador del Servidor" /> Administrador del Servidor</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Administrador de DNS" /> Administrador de DNS</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Administrador de IIS" /> Administrador de IIS</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Conexiones de red (ncpa.cpl)" /> Conexiones de red (ncpa.cpl)</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Servicios (services.msc)" /> Servicios (services.msc)</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Consola cmd.exe" /> Consola cmd.exe</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Navegador Microsoft Edge" /> Navegador Microsoft Edge</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Validación / Botón Comprobar paso" /> Validación / Comprobar paso</label>
          <label class="check-item"><input type="checkbox" name="fallo_area" value="Ningún fallo encontrado" /> Ningún fallo encontrado</label>
        </div>

        <div class="grid-2" style="margin-bottom: 12px;">
          <div>
            <label class="field-label" for="pasoError">¿En qué paso concreto tuviste más dificultad o error?</label>
            <input type="text" id="pasoError" name="pasoError" placeholder="Ej. Taller 1 - Paso 4 (IIS) o Ninguno" />
          </div>
          <div>
            <label class="field-label" for="recomendaria">¿La aplicación te parece dinámica y útil para aprender UT3?</label>
            <select id="recomendaria" name="recomendaria">
              <option value="Sí, muy útil y dinámica">Sí, muy útil y dinámica</option>
              <option value="Útil, pero necesita mejoras">Útil, pero necesita mejoras</option>
              <option value="Poco dinámica / confusa">Poco dinámica o confusa</option>
            </select>
          </div>
        </div>

        <label class="field-label" for="detalleError">Describe los errores o fallos detectados (qué hiciste, qué esperabas y qué ocurrió):</label>
        <textarea id="detalleError" name="detalleError" placeholder="Explica con detalle cualquier fallo técnico de la app, botón que no respondía o duda de funcionamiento..."></textarea>

        <div style="margin-top: 12px;">
          <label class="field-label" for="mejoras">Propuestas de mejora para próximas versiones del simulador:</label>
          <textarea id="mejoras" name="mejoras" placeholder="¿Qué añadirías o cambiarías para hacerlo más claro o dinámico?"></textarea>
        </div>

        <div class="actions">
          <button type="button" class="btn-secondary" onclick="window.print()">Imprimir / Guardar PDF</button>
          <button type="button" class="btn-secondary" id="downloadBtn">Descargar respuestas (.html)</button>
          <button type="submit" class="btn-primary">Registrar y calcular valoración</button>
        </div>

        <div id="summaryBox" class="summary-box"></div>
      </div>
    </form>
  </div>

  <script>
    const form = document.getElementById('evalForm');
    const summaryBox = document.getElementById('summaryBox');
    const downloadBtn = document.getElementById('downloadBtn');

    function collectData() {
      const fd = new FormData(form);
      const areas = fd.getAll('fallo_area');
      const ratings = [
        Number(fd.get('q_funcionalidad') || 0),
        Number(fd.get('q_dinamismo') || 0),
        Number(fd.get('q_realismo') || 0),
        Number(fd.get('q_claridad') || 0)
      ];
      const validRatings = ratings.filter(Boolean);
      const avg = validRatings.length
        ? (validRatings.reduce((a, b) => a + b, 0) / validRatings.length).toFixed(2)
        : 'Sin valorar';

      return {
        alumno: fd.get('alumno') || '',
        grupo: fd.get('grupo') || '',
        taller: fd.get('taller') || '',
        completado: fd.get('completado') || '',
        funcionalidad: fd.get('q_funcionalidad') || '-',
        dinamismo: fd.get('q_dinamismo') || '-',
        realismo: fd.get('q_realismo') || '-',
        claridad: fd.get('q_claridad') || '-',
        media: avg,
        areas: areas.length ? areas.join(', ') : 'Sin seleccionar',
        pasoError: fd.get('pasoError') || 'No indicado',
        recomendaria: fd.get('recomendaria') || '',
        detalleError: fd.get('detalleError') || 'Sin comentarios',
        mejoras: fd.get('mejoras') || 'Sin comentarios',
        fecha: new Date().toLocaleString('es-ES')
      };
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const d = collectData();
      summaryBox.style.display = 'block';
      summaryBox.innerHTML =
        '<strong>Valoración registrada correctamente.</strong><br>' +
        'Alumno/a: ' + escapeHtml(d.alumno) + ' (' + escapeHtml(d.grupo) + ') · ' +
        'Media global: <strong>' + escapeHtml(d.media) + ' / 5</strong>.<br>' +
        'Ya puedes pulsar <em>"Descargar respuestas (.html)"</em> o <em>"Imprimir / Guardar PDF"</em> para entregarla al profesorado.';
    });

    downloadBtn.addEventListener('click', function () {
      if (!form.reportValidity()) return;
      const d = collectData();
      const outHtml = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Evaluación - ' +
        escapeHtml(d.alumno) + '</title><style>body{font-family:Segoe UI,system-ui,sans-serif;margin:2rem;color:#0F172A;background:#F4F6F9}.box{background:#fff;border:1px solid #D8DEE6;border-radius:8px;padding:1.5rem;max-width:760px;margin:0 auto}h1{color:#005A9E;margin-top:0}table{width:100%;border-collapse:collapse;margin-top:1rem}th,td{border:1px solid #D8DEE6;padding:8px 10px;text-align:left;font-size:14px}th{background:#F8FAFC;width:36%}</style></head><body><div class="box"><h1>Ficha de Evaluación · Simulador SERE UT3</h1><table>' +
        row('Fecha', d.fecha) +
        row('Alumno/a', d.alumno) +
        row('Grupo', d.grupo) +
        row('Taller realizado', d.taller) +
        row('Grado de finalización', d.completado) +
        row('Funcionalidad consolas', d.funcionalidad + ' / 5') +
        row('Dinamismo y fluidez', d.dinamismo + ' / 5') +
        row('Realismo Windows', d.realismo + ' / 5') +
        row('Claridad y diagnóstico', d.claridad + ' / 5') +
        row('Puntuación media', d.media + ' / 5') +
        row('¿Es dinámica y útil?', d.recomendaria) +
        row('Zonas con fallos/errores', d.areas) +
        row('Paso problemático', d.pasoError) +
        row('Descripción de fallos', d.detalleError) +
        row('Propuestas de mejora', d.mejoras) +
        '</table></div></body></html>';

      const blob = new Blob([outHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'evaluacion-simulador-' + (d.alumno.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'alumno') + '.html';
      a.click();
      URL.revokeObjectURL(url);
    });

    function row(k, v) {
      return '<tr><th>' + escapeHtml(k) + '</th><td>' + escapeHtml(v) + '</td></tr>';
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  </script>
</body>
</html>`;

export function downloadEvaluationQuizHtml() {
  const blob = new Blob([EVALUATION_QUIZ_HTML], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cuestionario-evaluacion-sere-ut3.html';
  a.click();
  URL.revokeObjectURL(url);
}
