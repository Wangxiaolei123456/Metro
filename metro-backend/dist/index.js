// MetroChain 后端入口
import express from 'express';
import cors from 'cors';
import { metroRouter } from './routes/metro.js';
import { collectionsRouter } from './routes/collections.js';
import { db } from './store.js';
const app = express();
const PORT = Number(process.env.PORT) || 3000;
app.use(cors());
app.use(express.json());
app.get('/health', (_req, res) => {
    const root = db.root();
    res.json({
        ok: true,
        cities: Object.keys(root.metro),
        counts: {
            activities: root.activities.length,
            airdrops: root.airdrops.length,
            users: root.users.length,
            metrics: root.metrics.length,
            pushes: root.pushes.length,
        },
    });
});
app.use('/api/metro', metroRouter);
app.use('/api', collectionsRouter);
app.listen(PORT, () => {
    console.log(`[metro-backend] listening on http://localhost:${PORT}`);
    console.log(`[metro-backend] cities: ${Object.keys(db.root().metro).join(', ')}`);
});
