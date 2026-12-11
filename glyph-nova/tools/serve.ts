const root = new URL('../../glyph-nova-website/', import.meta.url).pathname;
const metadata=await Bun.file(new URL('../package.json',import.meta.url)).json();
const files = new Map<string, ReturnType<typeof Bun.file>>();
for await (const path of new Bun.Glob('**/*').scan({cwd: root, onlyFiles: true})) {
  files.set('/' + path, Bun.file(root + path));
}
const server = Bun.serve({
  hostname: '0.0.0.0', port: 4173,
  async fetch(request) {
    let path: string;
    try { path = decodeURIComponent(new URL(request.url).pathname); }
    catch { return new Response('Bad request', {status: 400}); }
    let file = files.get(path === '/' ? '/index.html' : path);
    // New hashed assets after a rebuild can be served without restarting this process.
    if (!file && /^\/assets\/[A-Za-z0-9._-]+$/.test(path)) {
      const candidate=Bun.file(root+path.slice(1));if(await candidate.exists()){file=candidate;files.set(path,file);}
    }
    return file ? new Response(file, {headers: {'Cache-Control': 'no-cache'}}) : new Response('Not found', {status: 404});
  },
});
console.log(`Glyph Nova ${metadata.version}: http://localhost:${server.port}`);
