import { createServer } from 'vite';

// Vite resolves the application's existing TS aliases without a second TS runtime.
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const task = process.argv[2];
  const modules = { validate: '/scripts/validate-mcq-bank.ts', import: '/scripts/import-mcq-bank.ts', initialize: '/scripts/initialize-mcq-bank.ts', publish: '/scripts/publish-mcq-bank.ts' };
  if (!modules[task]) throw new Error('Expected validate, import, or initialize.');
  const mod = await server.ssrLoadModule(modules[task]);
  await mod.run(process.argv.slice(3));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await server.close();
}
