import GoalsView from '@/components/views/GoalsView';
import { requireUser, getEndGoal, plain } from '@/lib/data';
import { Goal } from '@/lib/models';

export default async function GoalsPage({ searchParams }) {
  const user = await requireUser();
  const { error } = await searchParams;
  const [{ goal, steps }, past] = await Promise.all([
    getEndGoal(user),
    Goal.find({ userId: user.id, type: 'end', status: { $ne: 'active' } }).sort({ createdAt: -1 }).lean(),
  ]);
  return <GoalsView goal={goal} steps={steps} past={plain(past)} today={user.today} error={error} />;
}
