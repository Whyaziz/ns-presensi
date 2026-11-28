import { loggedIn } from './access';
export async function respond(operation) {
  if (!await loggedIn()) return Response.json({error:'Silakan masuk kembali sebagai panitia.'},{status:401});
  return result(operation);
}
export async function result(operation) {
  try { return Response.json(await operation(),{headers:{'Cache-Control':'no-store'}}); }
  catch (error) {
    const status = error.status || (error instanceof SyntaxError ? 400 : 500);
    return Response.json({error:status<500 ? (error instanceof SyntaxError ? 'Format data tidak valid.' : error.message) : 'Layanan presensi belum dapat diakses. Silakan coba kembali.'},{status});
  }
}
