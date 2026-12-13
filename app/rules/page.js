import RulesView from '@/components/views/RulesView';
import { requireUser, plain } from '@/lib/data';
import { Goal, Rule } from '@/lib/models';
import { weekStart } from '@/lib/dates';

export default async function RulesPage({ searchParams }) {
  const user = await requireUser();
  const { error } = await searchParams;
  const weeklies = await Goal.find({ userId: user.id, type: 'weekly', weekStart: { $gte: weekStart(user.today) } }, '_id').lean();
  const [rules, dailies] = await Promise.all([
    Rule.find({ userId: user.id }).lean(),
    Goal.find({ userId: user.id, type: 'daily', parentId: { $in: weeklies.map((w) => w._id) } }).lean(),
  ]);
  return <RulesView rules={plain(rules)} dailies={plain(dailies)} error={error} />;
}
