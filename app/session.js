'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sameValue,startSession } from '../lib/access';
export async function login(form) {
  if (!process.env.PANITIA_PASSWORD) redirect('/?login=config');
  const validUsername = sameValue(String(form.get('username') ?? ''), 'admin');
  const validPassword = sameValue(String(form.get('password') ?? ''), process.env.PANITIA_PASSWORD);
  if (!validUsername || !validPassword) redirect('/?login=failed');
  await startSession();
  redirect('/');
}
export async function logout() {
  (await cookies()).delete('panitia');
  redirect('/');
}
