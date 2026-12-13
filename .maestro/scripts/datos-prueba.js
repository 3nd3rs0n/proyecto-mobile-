const stamp = Date.now().toString(36);

output.email = `e2e_${stamp}@example.com`;
output.password = 'PruebaE2E123';
output.taskTitle = `Tarea E2E ${stamp}`;
output.taskDescription = 'Creada por la prueba end-to-end en el emulador';
