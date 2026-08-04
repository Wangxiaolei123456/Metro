// MetroChain 后端入口
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import {createRequire} from 'module';
import {metroRouter} from './routes/metro.js';
import {collectionsRouter} from './routes/collections.js';
import {productsRouter} from './routes/products.js';
import {ordersRouter} from './routes/orders.js';
import {uptickRouter} from './routes/uptick.js';
import {rewardsRouter} from './routes/rewards.js';
import {swaggerSpec} from './swagger.js';
import {db} from './store.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
// 全局 JSON 解析；但 Uptick 回调需「原始 body」做签名验签，故对该路径跳过（路由内用 raw 解析）。
app.use((req, res, next) => {
  if (req.path === '/api/uptick/notify') return next();
  express.json()(req, res, next);
});

// ===== Swagger 交互式文档 =====
// 方案：自带 HTML 页面内联 spec，静态资源来自 swagger-ui-dist（避免 swagger-ui-express 在 express5 下的注入问题）。
const require = createRequire(import.meta.url);
const swaggerUiDist = path.dirname(require.resolve('swagger-ui-dist/package.json'));
app.use('/api-docs-assets', express.static(swaggerUiDist));
app.get('/api-docs.json', (_req, res) => {
  res.json(swaggerSpec);
});
app.get('/api-docs', (_req, res) => {
  const html = `<!DOCTYPE html>
<html lang="zh">
  <head>
    <meta charset="UTF-8" />
    <title>MetroChain API Docs</title>
    <link rel="stylesheet" type="text/css" href="/api-docs-assets/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/api-docs-assets/swagger-ui-bundle.js" charset="UTF-8"></script>
    <script src="/api-docs-assets/swagger-ui-standalone-preset.js" charset="UTF-8"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          spec: ${JSON.stringify(swaggerSpec)},
          dom_id: '#swagger-ui',
          presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
          layout: 'StandaloneLayout',
        });
      };
    </script>
  </body>
</html>`;
  res.type('html').send(html);
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: 健康检查
 *     description: 返回服务状态及核心集合计数（验证 MySQL 连接是否正常）
 *     tags: [System]
 *     responses:
 *       200:
 *         description: 服务正常
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok: {type: boolean, example: true}
 *                 cities: {type: array, items: {type: string}, example: ['demo', 'hk']}
 *                 counts:
 *                   type: object
 *                   properties:
 *                     activities: {type: integer, example: 4}
 *                     airdrops: {type: integer, example: 1}
 *                     users: {type: integer, example: 4}
 *                     metrics: {type: integer, example: 7}
 *                     pushes: {type: integer, example: 3}
 *       500:
 *         description: 数据库错误
 *         content:
 *           application/json:
 *             schema: {$ref: '#/components/schemas/Error'}
 */
app.get('/health', async (_req, res) => {
  try {
    const metro = await db.getMetro();
    const activities = await db.getCollection('activities');
    const airdrops = await db.getCollection('airdrops');
    const users = await db.getCollection('users');
    const metrics = await db.getCollection('metrics');
    const pushes = await db.getCollection('pushes');
    res.json({
      ok: true,
      cities: Object.keys(metro),
      counts: {
        activities: activities.length,
        airdrops: airdrops.length,
        users: users.length,
        metrics: metrics.length,
        pushes: pushes.length,
      },
    });
  } catch (e: any) {
    res.status(500).json({ok: false, message: e?.message || 'db error'});
  }
});

app.use('/api/metro', metroRouter);
// rewards 必须在 collections 之前：否则 GET /users/me 会被 /users/:id 当成 id=me → 404，
// 导致 App 积分同步整段失败、一直显示本地旧账本。
app.use('/api', rewardsRouter);
app.use('/api', collectionsRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/uptick', uptickRouter);

app.listen(PORT, () => {
  console.log(`[metro-backend] listening on http://localhost:${PORT}`);
});
