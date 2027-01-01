// v13.10: la foto de tu máquina se agrega desde el ejercicio (cámara o galería) y sale en las listas, para saber cuál es cuál.
const BASE = process.env.E2E_URL || 'http://localhost:8770/';
const { chromium } = require('playwright');
const path = require('path'), IMG = path.join(__dirname, '..', '..', 'icon-512.png');
const FOTOS = process.env.FOTOS || '', TEMA = process.env.TEMA === 'dark' ? 'dark' : 'light';
const casos = []; const ok = (n, c, info) => casos.push((c ? '✓ ' : '✗ ') + n + (info !== undefined ? ' · ' + JSON.stringify(info).slice(0, 900) : ''));
const PERFIL = { objetivo: 'musculo', nombre: 'Ana', edad: '26', sexo: 'h', peso: 84, talla: 176, cuerpo: 2, meta: 1, pesoMeta: 78, zonas: [], exp: 1, dias: [1, 2, 3, 4, 5, 6], min: 60, equipo: 'c', molestias: [], medico: false, actividad: 0 };
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 412, height: 915 }, hasTouch: true, colorScheme: TEMA }); ctx.setDefaultTimeout(6000);
    await ctx.route(x => x.protocol === 'https:', r => r.abort());
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const S = p.locator('#sheet'), V = p.locator('#vEntrenar'), foto = async n => { if (FOTOS) { await p.waitForTimeout(350); await p.screenshot({ path: path.join(FOTOS, n + '-' + TEMA + '.png') }); } };
    await p.goto(BASE + 'index.html'); await p.waitForTimeout(500); await p.evaluate(r => { Object.assign(BN.r, r); bnTerminar(); }, PERFIL); await p.waitForTimeout(1200);
    await p.evaluate(() => { diaTipo('Push'); diaSugerida(); diaEmpezar(); }); await p.waitForTimeout(300);
    const n = await p.evaluate(() => rutinaHoy().ej.find(x => !exDe(x).sinPeso)), corto = await p.evaluate(n => exDe(n).ejercicio, n);
    ok('Sin foto, la lista enseña el músculo', await V.locator('.fig-foto').count() === 0 && await V.locator('.dia-fila .fig').count() > 0);
    await p.evaluate(n => diaAbrir(n), n); await p.waitForTimeout(400);
    ok('El ejercicio ofrece agregarla a la vista', await V.locator('.exfoto-vacia').isVisible()); await foto('fo1-ejercicio');
    await V.locator('.exfoto-vacia').click(); await p.waitForTimeout(300); await foto('fo2-elegir');
    const pedir = async t => { const [fc] = await Promise.all([p.waitForEvent('filechooser'), S.locator('.btn', { hasText: t }).click()]); return { fc, camara: await p.evaluate(() => document.getElementById('fotoEj').hasAttribute('capture')) }; };
    const c = await pedir('Tomar foto'); ok('«Tomar foto» pide la cámara', c.camara);
    const g = await pedir('Elegir de la galería'); ok('«Elegir de la galería» no abre la cámara', !g.camara);
    await g.fc.setFiles(IMG); await p.waitForFunction(() => document.querySelector('#vEntrenar img.exfoto'));
    ok('Sale en el ejercicio y el botón se quita', await V.locator('.exfoto-vacia').count() === 0 && await p.evaluate(() => !document.getElementById('modal').classList.contains('show'))); await foto('fo3-puesta');
    await p.evaluate(() => diaSalir()); await p.waitForTimeout(250);
    const fila = V.locator('.dia-fila', { hasText: corto }).first();
    ok('Sale en la lista entrenando, solo en ese', await fila.locator('.fig-foto').count() === 1 && await V.locator('.fig-foto').count() === 1); await foto('fo4-lista');
    await p.reload(); await p.waitForTimeout(1300); ok('Sigue ahí al volver a abrir', await V.locator('.fig-foto').count() === 1);
    await p.evaluate(() => diaQuitarRutina()); await p.evaluate(() => { diaTipo('Push'); diaSugerida(); }); await p.waitForTimeout(300); ok('También antes de empezar', await V.locator('.fig-foto').count() === 1); await V.locator('.fig-foto').scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 250)); await foto('fo5-antes');
    await p.evaluate(n => { diaQuitar(n); diaElegir(); }, n); await p.waitForTimeout(250); await p.locator('#diaQ').fill(corto); await p.waitForTimeout(300); ok('Y al buscar ejercicios', await V.locator('#diaLista .fig-foto').count() === 1);
    ok('Un ejercicio sin peso no pide foto', await p.evaluate(() => { const e = DATA.exercises.find(x => x.sinPeso); return !/exfoto-vacia/.test(String(cuerpoEjercicio(e, state[e.name]))); }));
    ok('Sin errores', !errs.length, errs);
  } catch (e) { ok('Sin tropiezos', false, String(e && e.stack || e)); }
  console.log(casos.join('\n')); await b.close(); process.exit(casos.some(c => c.startsWith('✗')) ? 1 : 0);
})();
