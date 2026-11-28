import { respond } from '../../../lib/api';
import { listParticipants, createParticipant } from '../../../lib/data';
export const GET = () => respond(async () => ({participants:await listParticipants()}));
export const POST = request => respond(async () => ({participant:await createParticipant(await request.json())}));
