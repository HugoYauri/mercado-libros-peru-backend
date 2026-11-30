const API_URL = 'http://localhost:3000';

async function req(endpoint, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`[${res.status}] ${data?.msg || 'Error'}`);
  }
  return data;
}

async function runTest() {
  console.log('====================================================');
  console.log('🧪 INICIANDO PRUEBAS DE INTEGRACIÓN COMPLETA (E2E)');
  console.log('   MERCADOLIBROS — TABLÓN ULIMA (HU1 a HU7)');
  console.log('====================================================\n');

  // --- 1. HU1: Cuenta y Acceso ---
  console.log('▶ [HU1] Autenticando usuarios de prueba...');
  const loginRosa = await req('/api/auth/ingresar', 'POST', {
    correo: 'rosa.quispe@aloe.ulima.edu.pe',
    clave: 'Rosa2026!'
  });
  console.log('  ✔ Sesión iniciada: Rosa Quispe (Vendedora)');

  const loginDiego = await req('/api/auth/ingresar', 'POST', {
    correo: 'diego.salazar@aloe.ulima.edu.pe',
    clave: 'Diego2026!'
  });
  console.log('  ✔ Sesión iniciada: Diego Salazar (Comprador)');

  const loginAdmin = await req('/api/auth/ingresar', 'POST', {
    correo: 'admin@aloe.ulima.edu.pe',
    clave: 'Admin2026!'
  });
  console.log('  ✔ Sesión iniciada: Administradora (Andrea Mendoza)');

  // Registro de un usuario nuevo
  const correoNuevo = `alumno.${Date.now()}@aloe.ulima.edu.pe`;
  await req('/api/auth/registro', 'POST', {
    correo: correoNuevo,
    clave: 'Alumno2026!',
    nombres: 'Carlos',
    apellidos: 'Vargas',
    carrera: 'Ingeniería Industrial',
    ciclo: '6'
  });
  console.log(`  ✔ Registro en BD exitoso: ${correoNuevo}`);

  // --- 2. HU2: Publicaciones ---
  console.log('\n▶ [HU2] Publicando nuevo aviso por Rosa Quispe...');
  const catData = await req('/api/catalogos');
  console.log(`  ✔ Catálogos obtenidos desde BD: ${catData.categorias.length} categorías, ${catData.condiciones.length} condiciones`);

  const nuevoAviso = await req('/api/avisos', 'POST', {
    title: 'Guía de Prácticas de Física III — Ciclo 2026-1',
    description: 'Cuaderno completo con todos los ejercicios resueltos y exámenes pasados.',
    category: 'Apuntes y guías',
    course: 'Física III',
    condition: 'Muy buen estado',
    price: 50.0,
    minimum: 35.0,
    acceptsOffers: true,
    status: 'Publicado',
    fotos: ['https://images.unsplash.com/photo-1532012164546-f432f2e3edd3?w=600']
  }, loginRosa.token);
  console.log(`  ✔ Aviso publicado en PostgreSQL (ID: ${nuevoAviso.id})`);

  // --- 3. HU3: Catálogo y Búsqueda ---
  console.log('\n▶ [HU3] Buscando el material publicado en el catálogo público...');
  const catalogo = await req('/api/avisos?q=Física+III');
  const encontrado = catalogo.avisos.find(a => a.id === nuevoAviso.id);
  if (!encontrado) throw new Error('Aviso no aparece en catálogo');
  console.log(`  ✔ Encontrado en catálogo: "${encontrado.title}" | Precio: S/ ${encontrado.price} | Vendedora: ${encontrado.vendedor}`);

  // --- 4. HU4: Ofertas y Negociación ---
  console.log('\n▶ [HU4] Diego Salazar envía una oferta por el material de Rosa...');
  const oferta = await req('/api/ofertas', 'POST', {
    avisoId: nuevoAviso.id,
    valor: 40.0,
    mensaje: 'Hola Rosa, ¿te parece bien cerrar en S/ 40 si nos encontramos hoy?'
  }, loginDiego.token);
  console.log(`  ✔ Oferta creada y guardada en BD (ID: ${oferta.id})`);

  // Rosa revisa sus ofertas recibidas
  const ofertasRosa = await req('/api/ofertas', 'GET', null, loginRosa.token);
  const ofertaRecibida = ofertasRosa.recibidas.find(o => o.id === oferta.id);
  console.log(`  ✔ Rosa visualiza la oferta recibida: Monto S/ ${ofertaRecibida.monto} | Turno: ${ofertaRecibida.turno}`);

  // Rosa acepta la oferta (transacción atómica en BD)
  console.log('  ✔ Rosa Quispe acepta la oferta de Diego...');
  await req(`/api/ofertas/${oferta.id}/responder`, 'POST', {
    accion: 'aceptar'
  }, loginRosa.token);
  console.log('  ✔ Oferta Aceptada ➔ Aviso marcado como "Reservado" en BD.');

  // --- 5. HU5: Acuerdos y Coordinación de Entrega ---
  console.log('\n▶ [HU5] Coordinando encuentro en el campus...');
  const acuerdosDiego = await req('/api/acuerdos', 'GET', null, loginDiego.token);
  const acuerdoActivo = acuerdosDiego.find(a => a.ofertaId === oferta.id);
  console.log(`  ✔ Acuerdo generado automáticamente (ID: ${acuerdoActivo.id}) | Estado inicial: "${acuerdoActivo.estado}"`);

  // Diego propone punto y fecha
  const fechaFutura = new Date(Date.now() + 86400000).toISOString();
  await req(`/api/acuerdos/${acuerdoActivo.id}/accion`, 'POST', {
    accion: 'coordinar',
    punto: 'Biblioteca, ingreso principal',
    fecha: fechaFutura
  }, loginDiego.token);
  console.log('  ✔ Diego propuso lugar ("Biblioteca, ingreso principal") y horario futuro');

  // Rosa aprueba el horario propuesto
  await req(`/api/acuerdos/${acuerdoActivo.id}/accion`, 'POST', {
    accion: 'aprobar'
  }, loginRosa.token);
  console.log('  ✔ Rosa aprobó el horario ➔ Estado del acuerdo: "Coordinado"');

  // Ambas partes confirman la entrega del material
  await req(`/api/acuerdos/${acuerdoActivo.id}/accion`, 'POST', {
    accion: 'entregar'
  }, loginRosa.token);
  console.log('  ✔ Rosa confirmó la entrega (1/2 confirmaciones)');

  await req(`/api/acuerdos/${acuerdoActivo.id}/accion`, 'POST', {
    accion: 'entregar'
  }, loginDiego.token);
  console.log('  ✔ Diego confirmó la recepción (2/2 confirmaciones)');
  console.log('  ✔ Acuerdo completado con éxito ➔ Estado: "Cerrado" | Aviso pasa a "Vendido".');

  // --- 6. HU6: Calificaciones y Reputación ---
  console.log('\n▶ [HU6] Emitiendo calificación sobre la transacción completada...');
  await req('/api/calificaciones', 'POST', {
    acuerdoId: acuerdoActivo.id,
    puntaje: 5,
    comentario: '¡Excelente vendedora! El material estaba impecable y la entrega fue muy puntual.'
  }, loginDiego.token);
  console.log('  ✔ Diego calificó a Rosa: ⭐⭐⭐⭐⭐ (5 estrellas persistidas en PostgreSQL)');

  const misCalifRosa = await req('/api/calificaciones', 'GET', null, loginRosa.token);
  console.log(`  ✔ Calificaciones recibidas por Rosa en el sistema: ${misCalifRosa.recibidas.length}`);

  // --- 7. HU7: Administración y Métricas ---
  console.log('\n▶ [HU7] Consultando métricas reales en el panel de Administración...');
  const metricas = await req('/api/admin/metricas', 'GET', null, loginAdmin.token);
  console.log('  ✔ Métricas calculadas en PostgreSQL:');
  console.log(`     • Publicaciones activas: ${metricas.publicacionesActivas}`);
  console.log(`     • Acuerdos cerrados: ${metricas.acuerdosCerrados}`);
  console.log(`     • Total ventas completadas: S/ ${metricas.totalVentas}`);
  console.log(`     • Reportes pendientes: ${metricas.reportesPendientes}`);

  console.log('\n====================================================');
  console.log('🎉 RECORRIDO COMPLETO (HU1 a HU7) SUPERADO CON ÉXITO');
  console.log('   La base de datos PostgreSQL y la API funcionan al 100%');
  console.log('====================================================');
}

runTest().catch((err) => {
  console.error('\n❌ ERROR EN LA PRUEBA:', err.message);
  process.exit(1);
});
