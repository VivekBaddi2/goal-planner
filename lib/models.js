import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;
const userId = { type: Schema.Types.ObjectId, required: true, index: true };
const ref = { type: Schema.Types.ObjectId, default: null };
const define = (name, schema) => models[name] ?? model(name, schema);

export const User = define('User', new Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, default: '' },
  timeZone: { type: String, default: 'UTC' },
  restDays: { type: [Number], default: [] },
}, { timestamps: true }));

/** One collection for the whole tree: end goal > step > weekly goal > daily goal. */
export const Goal = define('Goal', new Schema({
  userId,
  type: { type: String, enum: ['end', 'step', 'weekly', 'daily'], required: true },
  parentId: ref,
  title: { type: String, required: true, maxlength: 140 },
  // end goal
  startDate: String,
  deadline: String,
  status: { type: String, enum: ['active', 'done', 'archived'], default: 'active' },
  // step
  order: { type: Number, default: 0 },
  doneDate: { type: String, default: null },
  // weekly goal
  weekStart: String,
  // daily goal
  days: [Number],
  startTime: { type: String, default: '' },
  endTime: { type: String, default: '' },
  priority: { type: String, enum: ['must', 'optional'], default: 'must' },
  minimum: { type: String, default: '', maxlength: 140 },
}, { timestamps: true }));

/** A daily goal on one date. Copies the details so history survives later edits. */
const actionSchema = new Schema({
  userId,
  goalId: ref,
  weeklyId: ref,
  date: { type: String, required: true },
  title: { type: String, required: true },
  startTime: { type: String, default: '' },
  endTime: { type: String, default: '' },
  priority: { type: String, enum: ['must', 'optional'], default: 'must' },
  minimum: { type: String, default: '' },
  useMinimum: { type: Boolean, default: false },
  bonus: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'done', 'minimum', 'partial', 'missed', 'skipped'], default: 'pending' },
  missReason: { type: String, default: '' },
});
actionSchema.index({ userId: 1, goalId: 1, date: 1, bonus: 1 }, { unique: true });
export const Action = define('Action', actionSchema);

export const Rule = define('Rule', new Schema({
  userId,
  goalId: ref, // null = every action
  trigger: { type: String, required: true },
  response: { type: String, required: true },
  backupTime: { type: String, default: '' },
  notStartedBy: { type: String, default: '' },
}));

export const Event = define('Event', new Schema({
  userId,
  date: String,
  trigger: String,
  actionIds: [Schema.Types.ObjectId],
}, { timestamps: true }));

const dayLogSchema = new Schema({ userId, date: { type: String, required: true }, paused: Boolean });
dayLogSchema.index({ userId: 1, date: 1 }, { unique: true });
export const DayLog = define('DayLog', dayLogSchema);
