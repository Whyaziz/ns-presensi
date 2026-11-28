import { respond } from '../../../../lib/api';
import { updateParticipant, deleteParticipant } from '../../../../lib/data';
export const PATCH = (request,{params}) => respond(async () => ({participant:await updateParticipant((await params).id,await request.json())}));
export const DELETE = (_request,{params}) => respond(async () => {await deleteParticipant((await params).id);return {success:true};});
