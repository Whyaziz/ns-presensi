import { result } from '../../../lib/api';
import { checkIn } from '../../../lib/data';
export const POST = request => result(async () => {
  const {participant,already} = await checkIn((await request.json())?.code);
  return {participant:{name:participant.name,checkedAt:participant.checkedAt},already};
});
