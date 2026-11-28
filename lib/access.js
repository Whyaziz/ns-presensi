import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual, createHash } from 'node:crypto';

export function sameValue(a,b) {
  const digest = value => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a),digest(b));
}
function sign(time) {
  return createHmac('sha256',process.env.PANITIA_SESSION_SECRET || process.env.PANITIA_PASSWORD).update(JSON.stringify(['admin', process.env.PANITIA_PASSWORD, time])).digest('hex');
}
export async function loggedIn() {
  if (!process.env.PANITIA_PASSWORD) return false;
  const token = (await cookies()).get('panitia')?.value ?? '';
  const [time, signature] = token.split('.');
  return Number(time) > Date.now() && sameValue(signature ?? '', sign(time));
}
export async function startSession() {
  const time = String(Date.now()+12*3600000);
  (await cookies()).set('panitia', time+'.'+sign(time),{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/',maxAge:43200});
}
