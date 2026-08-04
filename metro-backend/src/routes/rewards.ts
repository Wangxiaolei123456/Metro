// 奖励模块路由：积分账户、任务进度、签到、活动报名、空投领取、排行榜、积分流水。
// 所有接口以 userId 为维度（userId 即 App 端 profile.id，guest/手机号皆可）。
import {Router} from 'express';
import * as repo from '../db/repo.js';
import {db} from '../store.js';

export const rewardsRouter = Router();

// 统一从 header/query 取 userId（App 端在每次请求带上 X-User-Id）
function getUserId(req: any): string | null {
  const id = (req.header('X-User-Id') || req.query.userId || req.body?.userId) as string | undefined;
  return id && id.length > 0 ? id : null;
}

function todayStr(): string {
  const d = new Date();
  // 用本地日期（与 App 端签到一致）
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

// ===================== 用户账户 =====================
/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: 获取当前用户（积分账户）
 *     tags: [Rewards]
 *     parameters:
 *       - in: header
 *         name: X-User-Id
 *         required: true
 *         schema: {type: string}
 *     responses:
 *       200:
 *         description: 用户积分账户
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id: {type: string}
 *                 name: {type: string}
 *                 balance: {type: integer}
 *                 totalStops: {type: integer}
 *                 totalRides: {type: integer}
 *                 rank: {type: integer, description: 积分榜排名}
 */
rewardsRouter.get('/users/me', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const u = await repo.ensureUser(userId);
  const ranking = await repo.pointsRanking(1000);
  const idx = ranking.findIndex(r => r.id === userId);
  const rank = idx >= 0 ? idx + 1 : ranking.length + 1;
  res.json({
    id: u.id,
    name: u.name,
    balance: u.balance,
    totalStops: u.total_stops,
    totalRides: u.total_rides,
    rank,
  });
});

// ===================== 积分流水 =====================
rewardsRouter.get('/points/transactions', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  await repo.ensureUser(userId);
  const rows = await repo.listPointTransactions(userId, Number(req.query.limit) || 50);
  res.json(
    rows.map(r => ({
      id: r.id,
      type: r.type,
      amount: r.amount,
      balanceAfter: r.balance_after,
      refId: r.ref_id ?? null,
      remark: r.remark ?? null,
      createdAt: String(r.created_at),
    })),
  );
});

// 乘车积分发放：前端在行程完成时调用，原子加积分并推进 ride 类任务进度
rewardsRouter.post('/points/ride', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const amount = Math.round(Number(req.body?.amount ?? 0));
  const stops = Math.max(0, Math.round(Number(req.body?.stops ?? 0)));
  const rides = Math.max(0, Math.round(Number(req.body?.rides ?? 0)));
  if (amount <= 0 || stops <= 0) return res.status(400).json({message: 'invalid ride payload'});
  await repo.ensureUser(userId);
  // 同一行程幂等：用 refId（行程 id）防止重复发放
  const refId = req.body?.tripId as string | undefined;
  if (refId && (await repo.isRideRecorded(userId, refId))) {
    return res.json({balance: (await repo.getUser(userId))?.balance ?? 0, duplicated: true});
  }
  const balance = await repo.addPoints(userId, 'ride', amount, {refId, remark: `乘车 ${stops} 站`});
  // 推进 ride 类任务进度（以 stops 计）
  const rideTasks = await repo.listTaskDefs();
  for (const def of rideTasks) {
    if (def.type === 'ride') {
      const ut = await repo.bumpUserTask(userId, def.id, stops);
      void ut;
    }
  }
  // 更新用户累计乘车数据（用于排行榜/等级）
  await repo.addRideStats(userId, stops, rides);
  res.json({balance, amount});
});

// ===================== 任务 =====================
// 任务列表（定义 + 当前用户进度 + 是否可领奖）
rewardsRouter.get('/tasks', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  await repo.ensureUser(userId);
  const defs = await repo.listTaskDefs();
  const userTasks = await repo.listUserTasks(userId);
  const map = new Map(userTasks.map(t => [t.task_id, t]));
  res.json(
    defs.map(d => {
      const ut = map.get(d.id);
      const progress = ut?.progress ?? 0;
      const completed = progress >= d.target;
      const claimed = ut?.reward_claimed ?? false;
      return {
        id: d.id,
        title: d.title,
        titleEn: d.title_en ?? null,
        descr: d.descr ?? null,
        type: d.type,
        target: d.target,
        rewardPoints: d.reward_points,
        progress,
        completed,
        claimed,
        claimable: completed && !claimed,
      };
    }),
  );
});

// 上报任务进度（App 端本地事件驱动，如乘车/邀请）
rewardsRouter.post('/tasks/:taskId/progress', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const {taskId} = req.params;
  const progress = Math.max(0, Number(req.body?.progress ?? 0));
  const def = await repo.getTaskDef(taskId);
  if (!def) return res.status(404).json({message: 'task not found'});
  const ut = await repo.bumpUserTask(userId, taskId, progress);
  const completed = ut.progress >= def.target;
  res.json({taskId, progress: ut.progress, completed, target: def.target});
});

// 领取任务奖励
rewardsRouter.post('/tasks/:taskId/claim', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const {taskId} = req.params;
  const ut = await repo.ensureUserTask(userId, taskId);
  const def = await repo.getTaskDef(taskId);
  if (!def) return res.status(404).json({message: 'task not found'});
  if (ut.progress < def.target) return res.status(400).json({message: 'task not completed'});
  if (ut.reward_claimed) return res.status(409).json({message: 'already claimed'});
  const balance = await repo.addPoints(userId, 'task', def.reward_points, {
    refId: taskId,
    remark: `任务奖励 ${def.title}`,
  });
  await repo.claimUserTask(userId, taskId);
  res.json({balance, reward: def.reward_points});
});

// ===================== 签到 =====================
rewardsRouter.get('/checkin/today', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  await repo.ensureUser(userId);
  const list = await repo.listCheckins(userId);
  const today = todayStr();
  const checkedToday = list.some(c => c.checkin_date === today);
  const streak = checkedToday ? await computeStreakToday(userId, today) : 0;
  const month = today.slice(0, 7);
  const monthCount = list.filter(c => String(c.checkin_date).startsWith(month)).length;
  res.json({checkedToday, streak, monthCount, history: list.slice(0, 31)});
});

rewardsRouter.post('/checkin', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  await repo.ensureUser(userId);
  const dateStr = (req.body?.date as string) || todayStr();
  const {isNew, streak, rewardPoints} = await repo.doCheckin(userId, dateStr);
  if (isNew && rewardPoints > 0) {
    await repo.addPoints(userId, 'signin', rewardPoints, {refId: dateStr, remark: `签到 +${rewardPoints}`});
  }
  const u = await repo.getUser(userId);
  res.json({isNew, streak, rewardPoints, balance: u?.balance ?? 0, checkedToday: true});
});

async function computeStreakToday(userId: string, today: string): Promise<number> {
  // 复用 repo 内部逻辑：这里简单通过签到列表回溯
  const list = await repo.listCheckins(userId);
  const set = new Set(list.map(c => String(c.checkin_date)));
  let streak = 0;
  let cur = new Date(today + 'T00:00:00Z');
  while (set.has(cur.toISOString().slice(0, 10))) {
    streak++;
    cur.setUTCDate(cur.getUTCDate() - 1);
  }
  return streak;
}

// ===================== 活动报名 =====================
rewardsRouter.get('/activities/my', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const ids = await repo.listUserActivitySignups(userId);
  res.json(ids);
});

rewardsRouter.post('/activities/:activityId/signup', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const {activityId} = req.params;
  const activities = (await db.getCollection('activities')) as any[];
  const act = activities.find(a => a.id === activityId);
  if (!act) return res.status(404).json({message: 'activity not found'});
  const {isNew} = await repo.signupActivity(userId, activityId);
  let balance = (await repo.getUser(userId))?.balance ?? 0;
  if (isNew && act.rewardPoints > 0) {
    balance = await repo.addPoints(userId, 'activity', act.rewardPoints, {
      refId: activityId,
      remark: `活动报名 ${act.title}`,
    });
  }
  res.json({isNew, balance, reward: isNew ? act.rewardPoints : 0});
});

// ===================== 空投领取 =====================
rewardsRouter.get('/airdrops/my', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const ids = await repo.listUserAirdropClaims(userId);
  res.json(ids);
});

rewardsRouter.post('/airdrops/:airdropId/claim', async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({message: 'X-User-Id required'});
  const {airdropId} = req.params;
  const u = await repo.ensureUser(userId);
  const airdrops = (await db.getCollection('airdrops')) as any[];
  const a = airdrops.find(x => x.id === airdropId);
  if (!a) return res.status(404).json({message: 'airdrop not found'});
  // 门槛校验
  if (a.minPoints && u.balance < a.minPoints) return res.status(403).json({message: '积分门槛未达成', need: a.minPoints});
  if (a.minStops && u.total_stops < a.minStops) return res.status(403).json({message: '乘车门槛未达成', need: a.minStops});
  const {isNew} = await repo.claimAirdrop(userId, airdropId, a.totalAmount);
  let balance = u.balance;
  if (isNew) {
    balance = await repo.addPoints(userId, 'airdrop', a.totalAmount, {
      refId: airdropId,
      remark: `空投 ${a.name}`,
    });
  }
  res.json({isNew, balance, reward: isNew ? a.totalAmount : 0});
});

// ===================== 排行榜 =====================
rewardsRouter.get('/ranking', async (req, res) => {
  const userId = getUserId(req);
  const rows = await repo.pointsRanking(Number(req.query.limit) || 20);
  const data = rows.map((r, i) => ({
    rank: i + 1,
    userId: r.id,
    name: r.name || '用户',
    balance: r.balance,
    totalStops: r.total_stops,
    totalRides: r.total_rides,
  }));
  let myRank: number | null = null;
  if (userId) {
    const idx = rows.findIndex(r => r.id === userId);
    myRank = idx >= 0 ? idx + 1 : null;
  }
  res.json({list: data, myRank});
});
